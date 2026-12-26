// Žebříček: statistiky všech hráčů, přihlášených i hostů. Klíčem je totožnost, kterou přidělil server.
// Zápasy počítá hra v prohlížeči, server proto nové součty jen přijme a ořízne na to, co se za uplynulý čas dá stihnout.
package main

import (
	"encoding/json"
	"log"
	"sort"
	"strings"
	"time"
	"unicode"
)

const (
	topMax  = 5000
	topPage = 50
	topKD   = 20 // do pořadí podle K/D až od tolika zabití, jinak by vedl ten, kdo má 1:0
)

// pořadí hodnot stejné jako TOPK v hra/social.js
const (
	tTime = iota // sekundy ve hře
	tKill
	tWin
	tMatch
	tDeath
	tHead
	tAssist
	tDmg
	tStreak
	tCoin
	tXP
	tN
)

var topStart = time.Date(2026, 12, 20, 0, 0, 0, 0, time.UTC).Unix() // dřív hra nebyla

type topRec struct {
	N  string    `json:"n"`
	V  [tN]int64 `json:"v"`
	At int64     `json:"t"` // poslední přijatá změna
}

func topName(s string) string {
	s = strings.TrimSpace(strings.Map(func(r rune) rune {
		if !unicode.IsPrint(r) {
			return -1
		}
		return r
	}, s))
	if r := []rune(s); len(r) > 16 {
		s = string(r[:16])
	}
	return s
}

// součty jen rostou a nikdy víc, než dovolí čas
func topMerge(old *topRec, v [tN]int64, now int64) [tN]int64 {
	var o [tN]int64
	since := topStart
	if old != nil {
		o, since = old.V, old.At
	}
	var d [tN]int64
	for i := range v {
		d[i] = max(0, v[i]-o[i])
	}
	lim := func(i int, m int64) { d[i] = min(d[i], max(0, m)) }
	lim(tTime, now-since+60)
	t := d[tTime]
	lim(tKill, t/2+15)
	lim(tDeath, t/2+15)
	lim(tMatch, t/20+2)
	lim(tWin, d[tMatch])
	lim(tHead, d[tKill])
	lim(tAssist, t/2+15)
	lim(tDmg, t*150+2000)
	lim(tCoin, t*20+3000)
	lim(tXP, t*60+6000)
	d[tStreak] = 0
	for i := range d {
		o[i] += d[i]
	}
	o[tStreak] = max(o[tStreak], min(v[tStreak], o[tKill]))
	return o
}

func (h *hub) topPut(c *conn, name string, vals []int64) {
	name = topName(name)
	if len(vals) != tN || name == "" || time.Since(c.topAt) < 2*time.Second {
		return
	}
	c.topAt = time.Now()
	var v [tN]int64
	for i, x := range vals {
		if x < 0 || x > 1<<40 {
			return
		}
		v[i] = x
	}
	old := h.top[c.by]
	if !h.topReady { // než se načte databáze, jen si to pamatuje
		h.topWait[c.by] = topRec{N: name, V: v}
		return
	}
	h.topSet(c.by, name, v, old)
}
func (h *hub) topSet(id, name string, v [tN]int64, old *topRec) {
	now := time.Now().Unix()
	n := topMerge(old, v, now)
	if old == nil {
		if n[tMatch] == 0 && n[tKill] == 0 { // kdo ještě nehrál, v žebříčku není
			return
		}
		if len(h.top) >= topMax { // plno: vypadne ten, kdo nahrál nejmíň
			low, lt := "", int64(1<<62)
			for id, r := range h.top {
				if r.V[tTime] < lt {
					low, lt = id, r.V[tTime]
				}
			}
			delete(h.top, low)
			h.topDirty[low] = true
		}
	} else if n == old.V && name == old.N {
		return
	}
	h.top[id] = &topRec{N: name, V: n, At: now}
	h.topDirty[id] = true
}

// host si založil účet a postup si vzal s sebou: jeho starý řádek zmizí, ať tam není dvakrát
func (h *hub) topMove(c *conn) {
	if c.guest == "" || c.guest == c.by {
		return
	}
	delete(h.topWait, c.guest)
	if h.top[c.guest] != nil {
		delete(h.top, c.guest)
	}
	h.topDirty[c.guest] = true
}

func (r *topRec) score(k int) float64 {
	if k == tN { // K/D
		x := float64(r.V[tKill]) / float64(max(1, r.V[tDeath]))
		if r.V[tKill] < topKD {
			return x/1e6 - 1
		}
		return x
	}
	return float64(r.V[k])
}
func (h *hub) topGet(c *conn, k, from int) {
	if k < 0 || k > tN || from < 0 || time.Since(c.topAsk) < 150*time.Millisecond {
		return
	}
	c.topAsk = time.Now()
	type row struct {
		id string
		r  *topRec
		s  float64
	}
	L := make([]row, 0, len(h.top))
	for id, r := range h.top {
		L = append(L, row{id, r, r.score(k)})
	}
	sort.Slice(L, func(i, j int) bool {
		a, b := L[i], L[j]
		if a.s != b.s {
			return a.s > b.s
		}
		if a.r.V[tKill] != b.r.V[tKill] {
			return a.r.V[tKill] > b.r.V[tKill]
		}
		return a.id < b.id
	})
	out := func(i int) []any { return []any{i + 1, L[i].id, L[i].r.N, L[i].r.V} }
	rows, me := [][]any{}, []any(nil)
	for i := range L {
		if i >= from && i < from+topPage {
			rows = append(rows, out(i))
		}
		if L[i].id == c.by {
			me = out(i)
		}
	}
	c.push(enc(map[string]any{"t": "top", "k": k, "from": from, "all": len(L), "rows": rows, "me": me, "ok": h.topReady}))
}

// ---------- ukládání ----------
func (h *hub) topLoad() {
	for wait := time.Second; ; wait = min(wait*2, time.Minute) {
		v, err := h.acc.cmd("HGETALL", "top")
		if err == nil {
			h.Lock()
			L, _ := v.([]any)
			for i := 0; i+1 < len(L); i += 2 {
				id, _ := L[i].(string)
				s, _ := L[i+1].(string)
				var r topRec
				if idRe.MatchString(id) && json.Unmarshal([]byte(s), &r) == nil && r.N != "" && !h.topDirty[id] {
					h.top[id] = &r
				}
			}
			h.topReady = true
			for id, w := range h.topWait {
				h.topSet(id, w.N, w.V, h.top[id])
			}
			h.topWait = nil
			h.Unlock()
			break
		}
		log.Println("žebříček:", err)
		time.Sleep(wait)
	}
	for range time.Tick(5 * time.Second) {
		h.topFlush()
	}
}
func (h *hub) topFlush() {
	h.Lock()
	set, del, ids := []any{"HSET", "top"}, []any{"HDEL", "top"}, []string{}
	for id := range h.topDirty {
		if len(ids) >= 200 {
			break
		}
		ids = append(ids, id)
		if r := h.top[id]; r != nil {
			set = append(set, id, string(enc(r)))
		} else {
			del = append(del, id)
		}
		delete(h.topDirty, id)
	}
	h.Unlock()
	for _, q := range [][]any{set, del} {
		if len(q) < 3 {
			continue
		}
		if _, err := h.acc.cmd(q...); err != nil {
			log.Println("žebříček:", err)
			h.Lock()
			for _, id := range ids {
				h.topDirty[id] = true
			}
			h.Unlock()
			return
		}
	}
}
