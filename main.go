// GOSTRIKE server: podává hru a propojuje hráče přes WebSocket. Bez účtů, bez cizích knihoven.
// Nastavení: PORT (doplní hosting), OWNER_KEY (heslo majitele hry)
// a UPSTASH_REDIS_REST_URL s UPSTASH_REDIS_REST_TOKEN (databáze pro účty hráčů).
package main

import (
	"bytes"
	"compress/gzip"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"embed"
	"encoding/hex"
	"encoding/json"
	"io/fs"
	"log"
	"mime"
	"net/http"
	"os"
	"os/signal"
	"path"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
)

//go:embed hra net.js ikona.png
var files embed.FS

const (
	maxConns = 300  // víc hráčů najednou server nepustí
	maxState = 4096 // největší stav jednoho hráče v bajtech
)

type member struct {
	c     *conn
	state map[string]json.RawMessage
}
type staffRec struct {
	R string `json:"r"`
	N string `json:"n,omitempty"`
}
type hub struct {
	sync.Mutex
	rooms    map[string]map[string]*member // místnost → peer → stav
	conns    map[*conn]bool
	staff    map[string]staffRec
	key      string
	attempts int // špatná hesla v této minutě
	acc      *accounts
	holo     map[string]*holoRec
	ready    bool // seznamy z databáze jsou načtené
	dirty    chan struct{}
	logs     chan string
	top      map[string]*topRec
	topWait  map[string]topRec // přišlo dřív, než se načetla databáze
	topDirty map[string]bool
	topReady bool
	best     map[string]int     // kdo je v Top 5 a na kolikátém místě
	play     map[string]float64 // vteřiny na herních serverech, které ještě nejsou v žebříčku
	playTo   map[string]time.Time
}

var (
	roomRe   = regexp.MustCompile(`^[a-z0-9][a-z0-9_.-]{0,47}$`)
	secretRe = regexp.MustCompile(`^[0-9a-f]{32}$`)
	idRe     = regexp.MustCompile(`^u_[0-9a-f]{20}$`)
	fieldRe  = regexp.MustCompile(`^[A-Za-z]{1,12}$`)
)

func randHex(n int) string { b := make([]byte, n); rand.Read(b); return hex.EncodeToString(b) }

type msg struct {
	T      string                     `json:"t"`
	Room   string                     `json:"r,omitempty"`
	Secret string                     `json:"key,omitempty"`
	Owner  string                     `json:"adm,omitempty"`
	Ses    string                     `json:"ses,omitempty"`
	Quiet  bool                       `json:"quiet,omitempty"`
	ID     string                     `json:"id,omitempty"`
	Name   string                     `json:"n,omitempty"`
	On     bool                       `json:"on,omitempty"`
	Act    string                     `json:"a,omitempty"`
	Skin   string                     `json:"k,omitempty"`
	Full   bool                       `json:"full,omitempty"`
	V      []int64                    `json:"v,omitempty"`
	Key    int                        `json:"by,omitempty"`
	From   int                        `json:"from,omitempty"`
	D      map[string]json.RawMessage `json:"d,omitempty"`
}

func enc(v any) []byte { b, _ := json.Marshal(v); return b }

// volá se se zamčeným hubem
func (h *hub) cast(room string, except *conn, b []byte) {
	for _, m := range h.rooms[room] {
		if m.c != except {
			m.c.push(b)
		}
	}
}
func (h *hub) sendStaff() {
	b := enc(map[string]any{"t": "staff", "all": h.staff})
	for c := range h.conns {
		if c.by != "" {
			c.push(b)
		}
	}
	h.sendHolo()
}
func (h *hub) leave(c *conn, room string) {
	if r := h.rooms[room]; r != nil && r[c.peer] != nil {
		delete(r, c.peer)
		if len(r) == 0 {
			delete(h.rooms, room)
		}
		h.cast(room, c, enc(map[string]any{"t": "x", "r": room, "p": c.peer}))
	}
	delete(c.rooms, room)
	if strings.HasPrefix(room, "odpal-") {
		h.playTick(c)
		c.playAt = time.Time{}
		for r := range c.rooms {
			if strings.HasPrefix(r, "odpal-") {
				c.playAt = time.Now()
			}
		}
	}
}

func (h *hub) handle(c *conn, raw []byte) bool {
	var m msg
	if json.Unmarshal(raw, &m) != nil {
		return false
	}
	var who *session // přihlášený hráč; databáze se ptá bez zámku
	lost := false
	if m.T == "hi" && m.Ses != "" && h.acc.on() {
		var err error
		who, err = h.acc.who(m.Ses)
		lost = who == nil && err == nil
		if err != nil {
			log.Println("účty:", err)
			return false // zkusí to znovu, aby hráč nespadl mezi hosty
		}
	}
	h.Lock()
	defer h.Unlock()
	if m.T == "hi" {
		if c.by != "" || !secretRe.MatchString(m.Secret) {
			return false
		}
		sum := sha256.Sum256([]byte("gostrike:" + m.Secret))
		c.by = "u_" + hex.EncodeToString(sum[:10])
		if who != nil {
			c.guest = c.by
			c.by, c.acc = who.by(), true
			if !m.Quiet {
				for o := range h.conns {
					if o != c && o.acc && o.by == c.by {
						o.push([]byte(`{"t":"dup"}`))
					}
				}
			}
		}
		bad := false
		if m.Owner != "" { // heslo majitele, nejvýš 20 omylů za minutu na celý server
			a, b := sha256.Sum256([]byte(m.Owner)), sha256.Sum256([]byte(h.key))
			if h.attempts < 20 && subtle.ConstantTimeCompare(a[:], b[:]) == 1 {
				c.owner = true
				for id, s := range h.staff {
					if s.R == "owner" && id != c.by {
						delete(h.staff, id)
						h.holoMove(id, c.by)
					}
				}
				if h.staff[c.by].R != "owner" {
					h.staff[c.by] = staffRec{R: "owner"}
					h.holoTidy()
					h.save()
				}
			} else {
				h.attempts++
				bad = true
			}
		}
		c.push(enc(map[string]any{"t": "me", "peer": c.peer, "by": c.by, "own": c.owner, "bad": bad, "lost": lost, "now": time.Now().UnixMilli()}))
		h.sendStaff()
		return true
	}
	if c.by == "" {
		return false
	}
	switch m.T {
	case "t": // hodiny pro srovnání kola
		if a := m.D["a"]; len(a) > 0 && len(a) < 20 {
			c.push(enc(map[string]any{"t": "t", "a": a, "now": time.Now().UnixMilli()}))
		}
	case "j":
		if !roomRe.MatchString(m.Room) || (len(c.rooms) >= 4 && !c.rooms[m.Room]) {
			return true
		}
		r := h.rooms[m.Room]
		if r == nil {
			r = map[string]*member{}
			h.rooms[m.Room] = r
		}
		list := [][]any{}
		for id, x := range r {
			if x.c != c {
				list = append(list, []any{id, x.c.by, x.state})
			}
		}
		if r[c.peer] == nil {
			r[c.peer] = &member{c, map[string]json.RawMessage{}}
			h.cast(m.Room, c, enc(map[string]any{"t": "u", "r": m.Room, "p": c.peer, "b": c.by, "full": true, "d": map[string]any{}}))
		}
		c.rooms[m.Room] = true
		if strings.HasPrefix(m.Room, "odpal-") && c.playAt.IsZero() {
			c.playAt = time.Now()
		}
		c.push(enc(map[string]any{"t": "s", "r": m.Room, "peers": list}))
	case "l":
		h.leave(c, m.Room)
	case "p":
		r := h.rooms[m.Room]
		if r == nil || r[c.peer] == nil {
			return true
		}
		next := map[string]json.RawMessage{}
		if !m.Full {
			for k, v := range r[c.peer].state {
				next[k] = v
			}
		}
		for k, v := range m.D {
			if !fieldRe.MatchString(k) || strings.EqualFold(k, "holo") { // skin se nehlásí ve stavu, jen přes server
				return true
			}
			if string(v) == "null" {
				delete(next, k)
			} else {
				next[k] = v
			}
		}
		size := 2
		for k, v := range next {
			size += len(k) + len(v) + 4
		}
		if size > maxState {
			return true
		}
		r[c.peer].state = next
		h.cast(m.Room, c, enc(map[string]any{"t": "u", "r": m.Room, "p": c.peer, "b": c.by, "full": m.Full, "d": m.D}))
	case "staff": // adminy smí měnit jen majitel
		if !c.owner || !idRe.MatchString(m.ID) || m.ID == c.by || h.role(m.ID) == "owner" || len(m.Name) > 80 || len(h.staff) > 200 {
			return true
		}
		if m.On {
			h.staff[m.ID] = staffRec{R: "admin", N: m.Name}
		} else {
			delete(h.staff, m.ID)
		}
		h.holoTidy()
		h.save()
		h.sendStaff()
	case "top":
		switch m.Act {
		case "put":
			h.topPut(c, m.Name, m.V)
		case "mv":
			h.topMove(c)
		default:
			h.topGet(c, m.Key, m.From)
		}
	case "holo":
		h.handleHolo(c, m.Act, m.Skin, m.ID)
	}
	return true
}

func (h *hub) drop(c *conn) {
	h.Lock()
	defer h.Unlock()
	for r := range c.rooms {
		h.leave(c, r)
	}
	delete(h.conns, c)
}

// ---------- soubory hry ----------
type asset struct {
	typ, tag string
	raw      []byte
	gz       atomic.Pointer[[]byte] // nil, dokud se nezabalí
}

var slow []func()

func pack(name string, b []byte) *asset {
	t := mime.TypeByExtension(path.Ext(name))
	switch path.Ext(name) {
	case ".js":
		t = "text/javascript; charset=utf-8"
	case ".html":
		t = "text/html; charset=utf-8"
	case ".png":
		t = "image/png"
	case ".mp3":
		t = "audio/mpeg"
	case ".bin":
		t = "application/octet-stream"
	}
	s := sha256.Sum256(b)
	a := &asset{typ: t, tag: `"` + hex.EncodeToString(s[:8]) + `"`, raw: b}
	zip := func() {
		var z bytes.Buffer
		w, _ := gzip.NewWriterLevel(&z, 6)
		w.Write(b)
		w.Close()
		g := z.Bytes()
		a.gz.Store(&g)
	}
	if len(b) > 1<<20 { // velké modely až na pozadí, ať server naběhne hned
		slow = append(slow, zip)
	} else {
		zip()
	}
	return a
}

func load() map[string]*asset {
	m := map[string]*asset{}
	fs.WalkDir(files, ".", func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		b, _ := files.ReadFile(p)
		name := strings.TrimPrefix(p, "hra/")
		if name == "index.html" {
			s := strings.Replace(string(b), `<script src="i18n.js"></script>`, `<script src="i18n.js"></script><script src="net.js"></script>`, 1)
			if !strings.Contains(s, `src="net.js"`) {
				log.Fatal("v index.html chybí i18n.js")
			}
			b = []byte(strings.Replace(s, "<head>", `<head><link rel="icon" href="ikona.png">`, 1))
		}
		m["/"+name] = pack(name, b)
		return nil
	})
	m["/"] = m["/index.html"]
	return m
}

func main() {
	h := &hub{rooms: map[string]map[string]*member{}, conns: map[*conn]bool{}, staff: map[string]staffRec{}, holo: map[string]*holoRec{}, dirty: make(chan struct{}, 1), logs: make(chan string, 64), top: map[string]*topRec{}, topWait: map[string]topRec{}, topDirty: map[string]bool{}, best: map[string]int{}, play: map[string]float64{}, playTo: map[string]time.Time{}, key: strings.TrimSpace(os.Getenv("OWNER_KEY")), acc: newAccounts(os.Getenv("UPSTASH_REDIS_REST_URL"), os.Getenv("UPSTASH_REDIS_REST_TOKEN"))}
	if h.acc.on() {
		go h.loadStaff()
		go h.holoLogger()
		go h.topLoad()
	} else {
		h.ready, h.topReady = true, true
		log.Println("Účty hráčů jsou vypnuté, chybí UPSTASH_REDIS_REST_URL a UPSTASH_REDIS_REST_TOKEN")
	}
	if len(h.key) < 8 {
		h.key = randHex(8)
		log.Println("OWNER_KEY chybí nebo je kratší než 8 znaků, platí dočasné heslo majitele:", h.key)
	}
	go func() {
		for range time.Tick(time.Minute) {
			h.Lock()
			h.attempts = 0
			for id, t := range h.playTo { // kdo hodinu nehrál, o nevyužitý čas přijde
				if time.Since(t) > time.Hour {
					delete(h.playTo, id)
					delete(h.play, id)
				}
			}
			h.Unlock()
		}
	}()
	assets := load()
	go func() {
		for _, f := range slow {
			f()
		}
	}()
	http.HandleFunc("/zdravi", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })
	http.HandleFunc("/ws", h.serveWS)
	http.HandleFunc("/ucet/", h.acc.serve)
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		a := assets[r.URL.Path]
		if a == nil || (r.Method != "GET" && r.Method != "HEAD") {
			http.NotFound(w, r)
			return
		}
		H := w.Header()
		H.Set("Content-Type", a.typ)
		H.Set("ETag", a.tag)
		H.Set("Cache-Control", "no-cache")
		H.Set("Vary", "Accept-Encoding")
		H.Set("X-Content-Type-Options", "nosniff")
		H.Set("Referrer-Policy", "same-origin")
		H.Set("Content-Security-Policy", "frame-ancestors 'self'")
		if r.Header.Get("If-None-Match") == a.tag {
			w.WriteHeader(304)
			return
		}
		b := a.raw
		if g := a.gz.Load(); g != nil && strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			H.Set("Content-Encoding", "gzip")
			b = *g
		}
		w.Write(b)
	})
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("GOSTRIKE server běží na portu", port)
	s := &http.Server{Addr: ":" + port, ReadHeaderTimeout: 10 * time.Second}
	go func() {
		q := make(chan os.Signal, 1)
		signal.Notify(q, syscall.SIGTERM, os.Interrupt)
		<-q
		h.shutdown()
		os.Exit(0)
	}()
	log.Fatal(s.ListenAndServe())
}
