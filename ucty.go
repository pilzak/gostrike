// Účty hráčů: jméno, heslo a uložený postup. Data leží v databázi Upstash Redis, volá se přes HTTPS.
// Hesla se ukládají jen jako PBKDF2-SHA256 s náhodnou solí, přihlašovací klíče jen jako otisk.
package main

import (
	"bytes"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const (
	rounds  = 210000
	maxData = 60000 // největší uložený postup v bajtech
	sesLife = 180 * 24 * 3600
)

var nameRe = regexp.MustCompile(`^[\p{L}\p{N}_-]{3,16}$`)

type account struct {
	Name string `json:"n"`
	Salt string `json:"s"`
	Hash string `json:"h"`
	ID   string `json:"id"`
	Ver  int    `json:"v"` // změna hesla odhlásí ostatní zařízení
}
type session struct {
	key, id, name string
	at            time.Time
	saved         time.Time
}
type accounts struct {
	url, token string
	http       http.Client
	heavy      chan struct{} // hesla se počítají po jednom, server je malý
	mu         sync.Mutex
	ses        map[string]*session
	tries      map[string]int
}

func newAccounts(u, t string) *accounts {
	a := &accounts{url: strings.TrimRight(strings.Trim(strings.TrimSpace(u), `"`), "/"), token: strings.Trim(strings.TrimSpace(t), `"`), http: http.Client{Timeout: 8 * time.Second}, heavy: make(chan struct{}, 1), ses: map[string]*session{}, tries: map[string]int{}}
	go func() {
		for range time.Tick(10 * time.Minute) {
			a.mu.Lock()
			a.tries = map[string]int{}
			for k, s := range a.ses {
				if time.Since(s.at) > 10*time.Minute {
					delete(a.ses, k)
				}
			}
			a.mu.Unlock()
		}
	}()
	return a
}
func (a *accounts) on() bool { return a.url != "" && a.token != "" }

func (a *accounts) cmd(args ...any) (any, error) {
	b, _ := json.Marshal(args)
	r, err := http.NewRequest("POST", a.url, bytes.NewReader(b))
	if err != nil {
		return nil, errors.New("špatná adresa databáze")
	}
	r.Header.Set("Authorization", "Bearer "+a.token)
	r.Header.Set("Content-Type", "application/json")
	res, err := a.http.Do(r)
	if err != nil {
		return nil, errors.New("databáze neodpovídá")
	}
	defer res.Body.Close()
	var o struct {
		Result any    `json:"result"`
		Error  string `json:"error"`
	}
	if json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&o) != nil || res.StatusCode != 200 || o.Error != "" {
		return nil, errors.New("databáze vrátila chybu " + strconv.Itoa(res.StatusCode) + " " + o.Error)
	}
	return o.Result, nil
}

// PBKDF2-HMAC-SHA256, jeden blok
func derive(pw string, salt []byte, n int) []byte {
	m := hmac.New(sha256.New, []byte(pw))
	m.Write(salt)
	m.Write(binary.BigEndian.AppendUint32(nil, 1))
	u := m.Sum(nil)
	out := append([]byte{}, u...)
	for i := 1; i < n; i++ {
		m.Reset()
		m.Write(u)
		u = m.Sum(u[:0])
		for k := range out {
			out[k] ^= u[k]
		}
	}
	return out
}
func (a *accounts) hash(pw, salt string) string {
	a.heavy <- struct{}{}
	defer func() { <-a.heavy }()
	s, _ := hex.DecodeString(salt)
	return hex.EncodeToString(derive(pw, s, rounds))
}
func (a *accounts) allow(k string, max int) bool { // pokusy za deset minut
	a.mu.Lock()
	defer a.mu.Unlock()
	a.tries[k]++
	return a.tries[k] <= max
}
func digest(s string) string    { h := sha256.Sum256([]byte(s)); return hex.EncodeToString(h[:]) }
func (s *session) by() string   { return "u_" + digest("ucet:" + s.id)[:20] }
func accKey(name string) string { return "ucet:" + strings.ToLower(name) }

func (a *accounts) load(key string) (*account, error) {
	v, err := a.cmd("GET", key)
	if err != nil {
		return nil, err
	}
	s, ok := v.(string)
	var c account
	if !ok || json.Unmarshal([]byte(s), &c) != nil {
		return nil, nil
	}
	return &c, nil
}
func (a *accounts) open(key string, c *account) (string, error) {
	b := make([]byte, 32)
	rand.Read(b)
	t := hex.EncodeToString(b)
	_, err := a.cmd("SET", "ses:"+digest(t), key+"|"+strconv.Itoa(c.Ver), "EX", sesLife)
	return t, err
}

// podle přihlašovacího klíče najde hráče; nil bez chyby = klíč už neplatí
func (a *accounts) who(t string) (*session, error) {
	if len(t) != 64 {
		return nil, nil
	}
	d := digest(t)
	a.mu.Lock()
	s := a.ses[d]
	a.mu.Unlock()
	if s != nil && time.Since(s.at) < 10*time.Minute {
		return s, nil
	}
	v, err := a.cmd("GETEX", "ses:"+d, "EX", sesLife)
	if err != nil {
		return nil, err
	}
	str, _ := v.(string)
	i := strings.LastIndex(str, "|")
	if i < 0 {
		return nil, nil
	}
	c, err := a.load(str[:i])
	if err != nil || c == nil || strconv.Itoa(c.Ver) != str[i+1:] {
		return nil, err
	}
	s = &session{key: str[:i], id: c.ID, name: c.Name, at: time.Now()}
	a.mu.Lock()
	a.ses[d] = s
	a.mu.Unlock()
	return s, nil
}
func (a *accounts) forget(match func(d string, s *session) bool) {
	a.mu.Lock()
	defer a.mu.Unlock()
	for d, s := range a.ses {
		if match(d, s) {
			delete(a.ses, d)
		}
	}
}

func (a *accounts) serve(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	say := func(v map[string]any) { json.NewEncoder(w).Encode(v) }
	fail := func(e string) { say(map[string]any{"err": e}) }
	act := strings.TrimPrefix(r.URL.Path, "/ucet/")
	if act == "stav" {
		say(map[string]any{"on": a.on()})
		return
	}
	o, err := url.Parse(r.Header.Get("Origin"))
	if err != nil || r.Method != "POST" || o.Host != r.Host {
		http.Error(w, `{"err":"zakaz"}`, http.StatusForbidden)
		return
	}
	if !a.on() {
		fail("off")
		return
	}
	var q struct {
		Name string          `json:"n"`
		Pass string          `json:"p"`
		New  string          `json:"new"`
		Ses  string          `json:"s"`
		D    json.RawMessage `json:"d"`
	}
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, maxData+2000)).Decode(&q) != nil {
		fail("bad")
		return
	}
	dbErr := func(err error) { log.Println("účty:", err); fail("db") }
	ip := strings.TrimSpace(strings.Split(r.Header.Get("X-Forwarded-For")+","+r.RemoteAddr, ",")[0])
	okPass := func(p string) bool { n := utf8.RuneCountInString(p); return n >= 8 && n <= 100 }
	switch act {
	case "novy":
		if !nameRe.MatchString(q.Name) {
			fail("name")
			return
		}
		if !okPass(q.Pass) {
			fail("pass")
			return
		}
		if !a.allow("novy:"+ip, 8) || !a.allow("novy", 60) {
			fail("many")
			return
		}
		key := accKey(q.Name)
		if c, err := a.load(key); err != nil {
			dbErr(err)
			return
		} else if c != nil {
			fail("taken")
			return
		}
		c := &account{Name: q.Name, Salt: randHex(16), ID: randHex(12)}
		c.Hash = a.hash(q.Pass, c.Salt)
		v, err := a.cmd("SET", key, string(enc(c)), "NX") // NX: jméno dostane jen první
		if err != nil {
			dbErr(err)
			return
		}
		if v == nil {
			fail("taken")
			return
		}
		t, err := a.open(key, c)
		if err != nil {
			dbErr(err)
			return
		}
		say(map[string]any{"s": t, "n": c.Name})
	case "vstup":
		if !nameRe.MatchString(q.Name) || q.Pass == "" || len(q.Pass) > 400 {
			fail("wrong")
			return
		}
		key := accKey(q.Name)
		if !a.allow("ip:"+ip, 30) || !a.allow("jm:"+key, 12) {
			fail("many")
			return
		}
		c, err := a.load(key)
		if err != nil {
			dbErr(err)
			return
		}
		salt, want := "00", ""
		if c != nil {
			salt, want = c.Salt, c.Hash
		}
		if got := a.hash(q.Pass, salt); subtle.ConstantTimeCompare([]byte(got), []byte(want)) != 1 { // stejně dlouho i u neznámého jména
			fail("wrong")
			return
		}
		d, err := a.cmd("GET", "hra:"+c.ID)
		if err != nil {
			dbErr(err)
			return
		}
		t, err := a.open(key, c)
		if err != nil {
			dbErr(err)
			return
		}
		out := map[string]any{"s": t, "n": c.Name}
		if s, ok := d.(string); ok && json.Valid([]byte(s)) {
			out["d"] = json.RawMessage(s)
		}
		say(out)
	default:
		s, err := a.who(q.Ses)
		if err != nil {
			dbErr(err)
			return
		}
		if s == nil {
			fail("ses")
			return
		}
		switch act {
		case "data":
			d, err := a.cmd("GET", "hra:"+s.id)
			if err != nil {
				dbErr(err)
				return
			}
			out := map[string]any{"n": s.name}
			if str, ok := d.(string); ok && json.Valid([]byte(str)) {
				out["d"] = json.RawMessage(str)
			}
			say(out)
		case "uloz":
			if len(q.D) < 2 || q.D[0] != '{' || len(q.D) > maxData {
				fail("bad")
				return
			}
			a.mu.Lock()
			fast := time.Since(s.saved) < 300*time.Millisecond
			s.saved = time.Now()
			a.mu.Unlock()
			if fast {
				fail("many")
				return
			}
			if _, err := a.cmd("SET", "hra:"+s.id, string(q.D)); err != nil {
				dbErr(err)
				return
			}
			say(map[string]any{"ok": true})
		case "ven":
			d := digest(q.Ses)
			a.forget(func(k string, _ *session) bool { return k == d })
			if _, err := a.cmd("DEL", "ses:"+d); err != nil {
				dbErr(err)
				return
			}
			say(map[string]any{"ok": true})
		case "heslo":
			if !okPass(q.New) {
				fail("pass")
				return
			}
			if !a.allow("jm:"+s.key, 12) {
				fail("many")
				return
			}
			c, err := a.load(s.key)
			if err != nil || c == nil {
				dbErr(errors.New("účet se nenačetl"))
				return
			}
			if subtle.ConstantTimeCompare([]byte(a.hash(q.Pass, c.Salt)), []byte(c.Hash)) != 1 {
				fail("wrong")
				return
			}
			c.Salt, c.Ver = randHex(16), c.Ver+1
			c.Hash = a.hash(q.New, c.Salt)
			if _, err := a.cmd("SET", s.key, string(enc(c))); err != nil {
				dbErr(err)
				return
			}
			a.forget(func(_ string, x *session) bool { return x.id == s.id })
			t, err := a.open(s.key, c)
			if err != nil {
				dbErr(err)
				return
			}
			say(map[string]any{"s": t, "n": c.Name})
		default:
			fail("bad")
		}
	}
}

// ---------- seznam adminů přežije restart ----------
func (h *hub) loadStaff() {
	for wait := time.Second; ; wait *= 2 {
		v, err := h.acc.cmd("GET", "staff")
		if err != nil {
			log.Println("admini:", err)
			if wait > time.Minute {
				return
			}
			time.Sleep(wait)
			continue
		}
		m := map[string]staffRec{}
		if s, ok := v.(string); ok && json.Unmarshal([]byte(s), &m) == nil {
			h.Lock()
			for id, r := range m {
				if _, ok := h.staff[id]; !ok && idRe.MatchString(id) {
					h.staff[id] = r
				}
			}
			h.sendStaff()
			h.Unlock()
		}
		return
	}
}

// volá se se zamčeným hubem
func (h *hub) saveStaff() {
	if !h.acc.on() {
		return
	}
	b := string(enc(h.staff))
	go func() {
		if _, err := h.acc.cmd("SET", "staff", b); err != nil {
			log.Println("admini:", err)
		}
	}()
}
