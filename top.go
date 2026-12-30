// Žebříček: statistiky všech hráčů, přihlášených i hostů. Klíčem je totožnost, kterou přidělil server.
// Zápasy počítá hra v prohlížeči, server proto nové součty ořízne podle času, který hráč opravdu strávil na herním serveru
// (měří ho server sám podle připojení do místnosti), takže se výsledky nedají jen tak vymyslet.
package main

import (
	"encoding/json"
	"fmt"
	"log"
	"sort"
	"strings"
	"time"
	"unicode"
)

const (
	topMax  = 5000
	topPage = 50
	topTop  = 5    // kolik prvních má nárok na Holo Temný rytíř
	winGap  = 540  // zápas trvá 10 minut, častěji než jednou za 9 minut se výhra neuzná
	topRank = tWin // podle čeho se to počítá: stejné pořadí, jaké žebříček ukáže po otevření
	topKD   = 20   // do pořadí podle K/D až od tolika zabití, jinak by vedl ten, kdo má 1:0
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

type topRec struct {
	N  string    `json:"n"`
	V  [tN]int64 `json:"v"`
	At int64     `json:"t"`           // poslední přijatá změna
	W  int64     `json:"w,omitempty"` // kdy se naposledy uznala výhra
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

// součty jen rostou; play = kolik nevyužitých vteřin ve hře má hráč podle serveru
func topMerge(old *topRec, v [tN]int64, play int64) [tN]int64 {
	var o [tN]int64
	if old != nil {
		o = old.V
	}
	var d [tN]int64
	for i := range v {
		d[i] = max(0, v[i]-o[i])
	}
	lim := func(i int, m int64) { d[i] = min(d[i], max(0, m)) }
	lim(tTime, play)
	t := d[tTime]
	few := int64(0)
	if t >= 20 {
		few = 1
	}
	lim(tKill, t/3+4*few)
	lim(tDeath, t/2+4*few)
	lim(tMatch, t/60+few)
	lim(tWin, d[tMatch])
	lim(tHead, d[tKill])
	lim(tAssist, t/3+4*few)
	lim(tDmg, t*150+1000*few)
	lim(tCoin, t*20+1500*few)
	lim(tXP, t*60+3000*few)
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
	h.playTick(c)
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
	n, won, had := topMerge(old, v, int64(h.play[id])), int64(0), int64(0)
	if old != nil {
		won, had = old.W, old.V[tWin]
	}
	if n[tWin] > had {
		if now-won >= winGap {
			n[tWin], won = had+1, now
		} else {
			n[tWin] = had // zbytek počká na příště
		}
	}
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
	if old != nil {
		h.play[id] -= float64(n[tTime] - old.V[tTime])
	} else {
		h.play[id] -= float64(n[tTime])
	}
	h.top[id] = &topRec{N: name, V: n, At: now, W: won}
	h.topDirty[id] = true
	h.topBest()
}

// připíše čas strávený v herní místnosti; dvě okna téhož hráče se počítají jednou
func (h *hub) playTick(c *conn) {
	if c.playAt.IsZero() {
		return
	}
	now, from := time.Now(), c.playAt
	if u := h.playTo[c.by]; u.After(from) {
		from = u
	}
	if d := now.Sub(from).Seconds(); d > 0 {
		h.play[c.by] = min(h.play[c.by]+d, 6*3600)
	}
	h.playTo[c.by], c.playAt = now, now
}

// Kdo má nárok na rytíře: přesně prvních pět řádků žebříčku podle výher. Shodu rozhodují zabití, pak méně smrtí
// a nakonec totožnost, takže nárok má vždy nejvýš pět hráčů. Volá se po každé změně žebříčku, po jeho načtení i smazání.
func (h *hub) topBest() {
	if !h.topReady {
		return
	}
	best := map[string]int{}
	for i, x := range h.topOrder(topRank) {
		if i == topTop {
			break
		}
		best[x.id] = i + 1
	}
	same := len(best) == len(h.best)
	for id, n := range best {
		if h.best[id] != n {
			same = false
		}
		if h.best[id] == 0 {
			h.holoLog(fmt.Sprintf("nárok získán (%d. místo)", n), "server", id, holoKnight)
		}
	}
	for id := range h.best {
		if best[id] == 0 {
			h.holoLog("nárok ztracen", "server", id, holoKnight)
		}
	}
	if same {
		return
	}
	h.best = best
	h.holoTidy()
	if h.ready {
		h.save()
	}
	h.sendHolo()
}

// host si založil účet a postup si vzal s sebou: jeho starý řádek zmizí, ať tam není dvakrát
func (h *hub) topMove(c *conn) {
	if c.guest == "" || c.guest == c.by {
		return
	}
	delete(h.topWait, c.guest)
	if r := h.holo[c.guest]; r != nil { // koupené skiny jdou s ním
		for k := range holoSale {
			if !r.Buy[k] {
				continue
			}
			h.holoGive(c.by, k)
			h.holo[c.by].setBuy(k)
			delete(r.Own, k)
			delete(r.Buy, k)
			if r.On == k {
				r.On, h.holo[c.by].On = "", k
			}
		}
	}
	if g := h.top[c.guest]; g != nil {
		if h.top[c.by] == nil {
			h.top[c.by] = g
			h.topDirty[c.by] = true
			if r := h.holo[c.guest]; r != nil && r.On == holoKnight && h.holo[c.by] == nil {
				h.holo[c.by] = &holoRec{Own: map[string]bool{}, On: holoKnight}
			}
		}
		delete(h.top, c.guest)
	}
	h.play[c.by] += h.play[c.guest]
	delete(h.play, c.guest)
	h.topDirty[c.guest] = true
	h.topBest()
	h.holoTidy()
	if h.ready {
		h.save()
	}
	h.sendHolo() // skin je teď pod novou totožností, bez téhle zprávy by hráči zmizel z těla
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

type topRow struct {
	id string
	r  *topRec
	s  float64
}

// jediné pořadí ve hře: řídí se jím tabulka i nárok na rytíře
func (h *hub) topOrder(k int) []topRow {
	L := make([]topRow, 0, len(h.top))
	for id, r := range h.top {
		L = append(L, topRow{id, r, r.score(k)})
	}
	sort.Slice(L, func(i, j int) bool {
		a, b := L[i], L[j]
		if a.s != b.s {
			return a.s > b.s
		}
		for _, k := range []int{tKill, tWin} {
			if a.r.V[k] != b.r.V[k] {
				return a.r.V[k] > b.r.V[k]
			}
		}
		if a.r.V[tDeath] != b.r.V[tDeath] {
			return a.r.V[tDeath] < b.r.V[tDeath]
		}
		return a.id < b.id
	})
	return L
}
func (h *hub) topGet(c *conn, k, from int) {
	if k < 0 || k > tN || from < 0 || time.Since(c.topAsk) < 150*time.Millisecond {
		return
	}
	c.topAsk = time.Now()
	L := h.topOrder(k)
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
			h.topBest()
			h.holoTidy()
			h.sendHolo()
			h.Unlock()
			break
		}
		log.Println("žebříček:", err)
		time.Sleep(wait)
	}
	h.playLoad()
	for n := 0; ; n++ {
		time.Sleep(5 * time.Second)
		h.topFlush()
		if n < 60 { // při aktualizaci chvíli běží starý i nový server, starý svůj čas předá až na konci
			h.playLoad()
		}
	}
}

// Server se vypíná (aktualizace nebo uspání): uloží žebříček a rozehraný čas, aby hráčům dohraný zápas nepropadl.
func (h *hub) shutdown() {
	log.Println("server končí, ukládám")
	h.Lock()
	for c := range h.conns {
		h.playTick(c)
	}
	play := map[string]int64{}
	for id, s := range h.play {
		if s >= 1 {
			play[id] = int64(s)
		}
	}
	ready := h.topReady
	h.Unlock()
	if h.acc.on() && ready {
		h.topFlush()
		if len(play) > 0 {
			if _, err := h.acc.cmd("SET", "play", string(enc(play)), "EX", 3600); err != nil {
				log.Println("čas ve hře:", err)
			}
		}
	}
	h.Lock()
	defer h.Unlock()
	for c := range h.conns {
		if c.nc != nil {
			c.close() // hra se sama připojí k novému serveru
		}
	}
}

// čas, který předal předchozí server; vyzvedne se jen jednou
func (h *hub) playLoad() {
	v, err := h.acc.cmd("GETDEL", "play")
	s, ok := v.(string)
	if err != nil || !ok {
		return
	}
	play := map[string]float64{}
	if json.Unmarshal([]byte(s), &play) != nil {
		return
	}
	h.Lock()
	defer h.Unlock()
	for id, t := range play {
		if !idRe.MatchString(id) || t <= 0 {
			continue
		}
		h.play[id] = min(h.play[id]+t, 6*3600)
		if _, ok := h.playTo[id]; !ok {
			h.playTo[id] = time.Now().Add(-30 * time.Minute) // nevyužitý čas za půl hodiny propadne
		}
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
