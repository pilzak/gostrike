// Holo skiny jen pro adminy. O vlastnictví i nasazení rozhoduje server: hráč pošle žádost,
// server ověří jeho roli a vlastnictví a výsledek rozešle všem pod totožností, kterou sám přidělil.
// Pole ve stavu hráče nic neznamenají, takže podvržený skin nikdo jiný neuvidí.
package main

import (
	"encoding/json"
	"log"
	"sort"
	"time"
)

const (
	holoFox    = "fox"    // jediný kus, patří majiteli hry (tomu, kdo zná OWNER_KEY)
	holoZombie = "zombie" // majitel nebo admin ho může dát jinému adminovi
	holoLogMax = 500
)

var holoAll = map[string]bool{holoFox: true, holoZombie: true}

type holoRec struct {
	Own map[string]bool `json:"own"`
	On  string          `json:"on,omitempty"`
}

// role podle seznamu na serveru; volá se se zamčeným hubem
func (h *hub) role(id string) string { return h.staff[id].R }

func (h *hub) holoLog(what, by, to, k string) {
	log.Printf("holo: %s skin=%s kdo=%s komu=%s", what, k, by, to)
	if !h.acc.on() {
		return
	}
	b := string(enc(map[string]string{"t": time.Now().UTC().Format(time.RFC3339), "co": what, "skin": k, "kdo": by, "komu": to}))
	select {
	case h.logs <- b:
	default: // plná fronta, záznam zůstal v logu serveru
	}
}
func (h *hub) holoLogger() {
	for b := range h.logs {
		if _, err := h.acc.cmd("RPUSH", "holo:log", b); err != nil {
			log.Println("holo log:", err)
			continue
		}
		h.acc.cmd("LTRIM", "holo:log", -holoLogMax, -1)
	}
}

// srovná vlastnictví s rolemi: kdo není admin, o všechno přijde; liška patří jen majiteli
func (h *hub) holoTidy() {
	if !h.ready {
		return
	}
	for id, r := range h.holo {
		role := h.role(id)
		for k := range r.Own {
			if !holoAll[k] || role == "" || (k == holoFox && role != "owner") {
				delete(r.Own, k)
				h.holoLog("odebráno (role)", "server", id, k)
			}
		}
		if !r.Own[r.On] {
			r.On = ""
		}
		if len(r.Own) == 0 {
			delete(h.holo, id)
		}
	}
	for id, s := range h.staff {
		if s.R == "owner" && !h.holoOwns(id, holoFox) {
			h.holoGive(id, holoFox)
			h.holoLog("uděleno (zakladatel)", "server", id, holoFox)
		}
	}
}
func (h *hub) holoOwns(id, k string) bool { r := h.holo[id]; return r != nil && r.Own[k] }
func (h *hub) holoGive(id, k string) {
	r := h.holo[id]
	if r == nil {
		r = &holoRec{Own: map[string]bool{}}
		h.holo[id] = r
	}
	r.Own[k] = true
}

// majitel se přihlásil pod jinou totožností (třeba nově přes účet): skiny jdou s ním
func (h *hub) holoMove(from, to string) {
	r := h.holo[from]
	if r == nil {
		return
	}
	for k := range r.Own {
		h.holoGive(to, k)
	}
	if h.holo[to].On == "" {
		h.holo[to].On = r.On
	}
	delete(h.holo, from)
	h.holoLog("přesun majitele", from, to, "*")
}

// kdo má co na sobě vidí všichni, kdo co vlastní jen admini
func (h *hub) holoMsg(c *conn) []byte {
	on, own := map[string]string{}, map[string][]string{}
	staff := h.role(c.by) != ""
	for id, r := range h.holo {
		if r.On != "" {
			on[id] = r.On
		}
		if staff {
			for k := range r.Own {
				own[id] = append(own[id], k)
			}
			sort.Strings(own[id])
		}
	}
	m := map[string]any{"t": "holo", "on": on}
	if staff {
		m["own"] = own
	}
	return enc(m)
}
func (h *hub) sendHolo() {
	for c := range h.conns {
		if c.by != "" {
			c.push(h.holoMsg(c))
		}
	}
}

func (h *hub) handleHolo(c *conn, act, k, id string) {
	no := func(why string) {
		if c.refused++; c.refused <= 20 { // ať odmítnuté žádosti nezahltí záznam
			if !holoAll[k] {
				k = "?"
			}
			if !idRe.MatchString(id) {
				id = "-"
			}
			h.holoLog("ODMÍTNUTO "+why, c.by, id, k)
		}
		c.push(enc(map[string]any{"t": "holono", "e": why}))
	}
	role := h.role(c.by)
	if !h.ready {
		no("load")
		return
	}
	if role == "" {
		no("role")
		return
	}
	switch act {
	case "equip":
		if r := h.holo[c.by]; k == "" {
			if r == nil || r.On == "" {
				return
			}
			r.On = ""
		} else {
			if !holoAll[k] || !h.holoOwns(c.by, k) {
				no("own")
				return
			}
			if r.On == k {
				return
			}
			r.On = k
		}
	case "grant", "revoke":
		if k != holoZombie || !idRe.MatchString(id) { // liška se nerozdává ani nebere
			no("unique")
			return
		}
		if h.role(id) == "" {
			no("target")
			return
		}
		if role != "owner" && (id == c.by || h.role(id) == "owner") { // admin nedává sám sobě a nesahá na majitele
			no("rank")
			return
		}
		has := h.holoOwns(id, k)
		if has == (act == "grant") {
			return
		}
		if act == "grant" {
			h.holoGive(id, k)
			h.holoLog("uděleno", c.by, id, k)
		} else {
			delete(h.holo[id].Own, k)
			h.holoLog("odebráno", c.by, id, k)
			h.holoTidy()
		}
	default:
		return
	}
	h.save()
	h.sendHolo()
}

// ---------- ukládání adminů a skinů ----------
// Ukládá jeden zapisovač, aby se zápisy nepředběhly, a nikdy dřív, než se načte, co už v databázi je.
func (h *hub) save() {
	select {
	case h.dirty <- struct{}{}:
	default:
	}
}
func (h *hub) saver() {
	for range h.dirty {
		for wait := time.Second; ; wait = min(wait*2, time.Minute) {
			h.Lock()
			s, o := string(enc(h.staff)), string(enc(h.holo))
			h.Unlock()
			_, err := h.acc.cmd("SET", "staff", s)
			if err == nil {
				_, err = h.acc.cmd("SET", "holo", o)
			}
			if err == nil {
				break
			}
			log.Println("ukládání adminů:", err)
			time.Sleep(wait)
		}
	}
}
func (h *hub) get(k string, to any) error {
	v, err := h.acc.cmd("GET", k)
	if err != nil {
		return err
	}
	if s, ok := v.(string); ok {
		if json.Unmarshal([]byte(s), to) != nil {
			log.Println("poškozený záznam", k)
		}
	}
	return nil
}
func (h *hub) loadStaff() {
	staff, holo := map[string]staffRec{}, map[string]*holoRec{}
	for wait := time.Second; ; wait = min(wait*2, time.Minute) {
		err := h.get("staff", &staff)
		if err == nil {
			err = h.get("holo", &holo)
		}
		if err == nil {
			break
		}
		log.Println("admini:", err)
		time.Sleep(wait)
	}
	h.Lock()
	for id, r := range holo {
		if idRe.MatchString(id) && r != nil && r.Own != nil {
			h.holo[id] = r
		}
	}
	now := ""
	for id, r := range h.staff {
		if r.R == "owner" {
			now = id
		}
	}
	for id, r := range staff {
		if _, ok := h.staff[id]; ok || !idRe.MatchString(id) {
			continue
		}
		if r.R == "owner" && now != "" { // majitel se mezitím přihlásil odjinud
			h.holoMove(id, now)
			continue
		}
		h.staff[id] = r
	}
	h.ready = true
	h.holoTidy()
	h.sendStaff()
	h.Unlock()
	h.save()
	go h.saver()
}
