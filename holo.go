// Holo skiny: liška patří majiteli a adminům, zombie, loutka a oba Obsidiany se kupují za coiny (nebo je dá admin adminovi), temný rytíř jen pro prvních pět v žebříčku (nárok počítá top.go).
// O vlastnictví i nasazení rozhoduje server: hráč pošle žádost,
// server ověří jeho roli a vlastnictví a výsledek rozešle všem pod totožností, kterou sám přidělil.
// Pole ve stavu hráče nic neznamenají, takže podvržený skin nikdo jiný neuvidí.
package main

import (
	"encoding/json"
	"fmt"
	"log"
	"sort"
	"time"
)

const (
	holoFox      = "fox"      // má ji automaticky majitel a každý admin, dokud adminem je
	holoZombie   = "zombie"   // kdokoli si ho koupí, nebo ho dá admin adminovi
	holoPuppet   = "puppet"   // stejně jako zombie
	holoCrawler  = "crawler"  // Obsidian, stejně jako zombie
	holoCrawlerF = "crawlerf" // Obsidian, ženská varianta
	holoKnight   = "knight"   // odměna za Top 5, nedá se udělit ani koupit
	holoLogMax   = 500
)

var holoAll = map[string]bool{holoFox: true, holoZombie: true, holoPuppet: true, holoCrawler: true, holoCrawlerF: true, holoKnight: true}

// co se kupuje a co může admin rozdávat
var holoSale = map[string]bool{holoZombie: true, holoPuppet: true, holoCrawler: true, holoCrawlerF: true}

type holoRec struct {
	Own map[string]bool `json:"own"`
	Buy map[string]bool `json:"buy,omitempty"` // koupené za coiny: nezávisí na roli a nejde odebrat
	On  string          `json:"on,omitempty"`
	Was string          `json:"was,omitempty"` // co měl na sobě před rytířem, vrátí se mu po ztrátě nároku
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

// srovná vlastnictví s rolemi: kdo není admin, přijde o všechno nekoupené; liška patří majiteli a každému adminovi
func (h *hub) holoTidy() {
	if !h.ready {
		return
	}
	for id, r := range h.holo {
		role := h.role(id)
		for k := range r.Own {
			if !holoAll[k] || k == holoKnight || (role == "" && !r.Buy[k]) {
				delete(r.Own, k)
				h.holoLog("odebráno (role)", "server", id, k)
			}
		}
		if !r.Own[r.Was] {
			r.Was = ""
		}
		if r.On == holoKnight {
			if h.topReady && h.best[id] == 0 { // dokud není načtený žebříček, nárok se neposuzuje
				r.On, r.Was = r.Was, ""
				h.holoLog("sundáno (mimo Top 5)", "server", id, holoKnight)
			}
		} else if !r.Own[r.On] {
			r.On = ""
		}
		if len(r.Own) == 0 && r.On == "" {
			delete(h.holo, id)
		}
	}
	for id, s := range h.staff {
		if (s.R == "owner" || s.R == "admin") && !h.holoOwns(id, holoFox) {
			h.holoGive(id, holoFox)
			h.holoLog("uděleno (role)", "server", id, holoFox)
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

func (r *holoRec) setBuy(k string) {
	if r.Buy == nil {
		r.Buy = map[string]bool{}
	}
	r.Buy[k] = true
}

// majitel se přihlásil pod jinou totožností (třeba nově přes účet): skiny jdou s ním
func (h *hub) holoMove(from, to string) {
	r := h.holo[from]
	if r == nil {
		return
	}
	for k := range r.Own {
		h.holoGive(to, k)
		if r.Buy[k] {
			h.holo[to].setBuy(k)
		}
	}
	if h.holo[to] == nil {
		h.holo[to] = &holoRec{Own: map[string]bool{}}
	}
	if on := r.On; h.holo[to].On == "" {
		if on == holoKnight { // místo v žebříčku se nestěhuje, jen skiny
			on = r.Was
		}
		h.holo[to].On = on
	}
	delete(h.holo, from)
	h.holoLog("přesun majitele", from, to, "*")
}

// kdo má co na sobě vidí všichni, kdo co vlastní jen admini
func (h *hub) holoMsg(c *conn) []byte {
	on, own := map[string]string{}, map[string][]string{}
	staff := h.role(c.by) != ""
	for id, r := range h.holo {
		if r.On != "" && (r.On != holoKnight || h.best[id] > 0) {
			on[id] = r.On
		}
		if staff {
			for k := range r.Own {
				own[id] = append(own[id], k)
			}
			sort.Strings(own[id])
		}
	}
	m := map[string]any{"t": "holo", "on": on, "rank": h.best[c.by]}
	if r := h.holo[c.by]; r != nil && len(r.Buy) > 0 {
		sold := []string{}
		for k := range r.Buy {
			sold = append(sold, k)
		}
		sort.Strings(sold)
		m["sold"] = sold
	}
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
	if role == "" && act != "buy" && !(act == "equip" && (k == "" || k == holoKnight || h.holoOwns(c.by, k))) {
		no("role")
		return
	}
	switch act {
	case "equip":
		if r := h.holo[c.by]; k == "" {
			if r == nil || r.On == "" {
				return
			}
			h.holoLog("sundáno", c.by, c.by, r.On)
			r.On, r.Was = "", ""
			if len(r.Own) == 0 {
				delete(h.holo, c.by)
			}
		} else if k == holoKnight { // rozhoduje jen místo, které spočítal server; tvrzení hráče se nečtou
			if !h.topReady {
				no("load")
				return
			}
			if h.best[c.by] == 0 {
				no("top")
				return
			}
			if r == nil {
				r = &holoRec{Own: map[string]bool{}}
				h.holo[c.by] = r
			}
			if r.On == k {
				return
			}
			r.Was, r.On = r.On, k
			h.holoLog(fmt.Sprintf("nasazeno (%d. místo)", h.best[c.by]), c.by, c.by, k)
		} else {
			if !holoAll[k] || !h.holoOwns(c.by, k) {
				no("own")
				return
			}
			if r.On == k {
				return
			}
			r.On, r.Was = k, ""
			h.holoLog("nasazeno", c.by, c.by, k)
		}
	case "buy": // coiny má hráč ve svém profilu, server si je ověřit neumí; hlídá jen, co je na prodej
		if !holoSale[k] {
			no("unique")
			return
		}
		if h.holoOwns(c.by, k) {
			c.push(h.holoMsg(c)) // hra o tom neví, tak jí to server připomene
			return
		}
		h.holoGive(c.by, k)
		h.holo[c.by].setBuy(k)
		h.holoLog("koupeno", c.by, c.by, k)
	case "grant", "revoke":
		if !holoSale[k] || !idRe.MatchString(id) { // liška se nerozdává ani nebere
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
		if r := h.holo[id]; act == "revoke" && r != nil && r.Buy[k] {
			no("paid")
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
