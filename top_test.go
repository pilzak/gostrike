package main

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"
	"time"
)

func tid(n int) string { return fmt.Sprintf("u_%020x", n) }
func thub() *hub {
	return &hub{rooms: map[string]map[string]*member{}, conns: map[*conn]bool{}, staff: map[string]staffRec{}, holo: map[string]*holoRec{}, dirty: make(chan struct{}, 1), logs: make(chan string, 999), top: map[string]*topRec{}, topWait: map[string]topRec{}, topDirty: map[string]bool{}, best: map[string]int{}, play: map[string]float64{}, playTo: map[string]time.Time{}, ready: true, topReady: true, acc: newAccounts("", "")}
}
func (h *hub) tconn(n int) *conn {
	c := &conn{out: make(chan []byte, 9999), quit: make(chan struct{}), by: tid(n), peer: fmt.Sprint(n), rooms: map[string]bool{}}
	h.conns[c] = true
	return c
}
func put(h *hub, n int, kill, win, death int64) {
	h.top[tid(n)] = &topRec{N: fmt.Sprint("h", n), V: [tN]int64{tKill: kill, tWin: win, tDeath: death, tTime: kill * 9, tMatch: win + 1}}
}

// poslední zpráva daného druhu
func last(c *conn, t string) map[string]any {
	var m map[string]any
	for len(c.out) > 0 {
		var x map[string]any
		json.Unmarshal(<-c.out, &x)
		if x["t"] == t {
			m = x
		}
	}
	return m
}
func on(h *hub, n int) string {
	if r := h.holo[tid(n)]; r != nil {
		return r.On
	}
	return ""
}
func say(h *hub, c *conn, s string) { h.handle(c, []byte(s)) }

const eq = `{"t":"holo","a":"equip","k":"knight"}`

func TestTop5(t *testing.T) {
	h := thub()
	C := map[int]*conn{}
	for i := 1; i <= 8; i++ {
		put(h, i, int64(900-i*100), 3, 5)
		C[i] = h.tconn(i)
	}
	C[99] = h.tconn(99)
	h.topBest()
	want := map[int]string{1: holoKnight, 5: holoKnight, 6: "", 8: "", 99: ""}
	for n, w := range want {
		say(h, C[n], eq)
		if on(h, n) != w {
			t.Errorf("místo %d: %q", n, on(h, n))
		}
		if w == "" {
			if m := last(C[n], "holono"); m == nil || m["e"] != "top" {
				t.Errorf("místo %d nedostalo odmítnutí: %v", n, m)
			}
		}
	}
	// podvržené údaje: místo, cizí id, vlastní „on“, pole ve stavu
	for _, s := range []string{`{"t":"holo","a":"equip","k":"knight","rank":1,"id":"` + tid(1) + `","n":"h1"}`, `{"t":"holo","a":"grant","k":"knight","id":"` + tid(6) + `"}`, `{"t":"holo","on":true,"k":"knight"}`} {
		say(h, C[6], s)
		if on(h, 6) != "" {
			t.Errorf("podvrh prošel: %s", s)
		}
	}
	// admin ani majitel ho nemají automaticky a nejde udělit
	h.staff[tid(7)] = staffRec{R: "owner"}
	h.holoTidy()
	say(h, C[7], eq)
	say(h, C[7], `{"t":"holo","a":"grant","k":"knight","id":"`+tid(7)+`"}`)
	if on(h, 7) == holoKnight || h.holoOwns(tid(7), holoKnight) {
		t.Error("majitel mimo Top 5 má rytíře")
	}
	// šestý předběhne pátého: pátý o rytíře hned přijde, šestý si ho může nasadit
	h.play[tid(6)] = 5000
	h.topSet(tid(6), "h6", [tN]int64{tKill: 450, tTime: 5000, tWin: 3}, h.top[tid(6)])
	if on(h, 5) != "" || h.best[tid(5)] != 0 || h.best[tid(6)] != 5 {
		t.Errorf("po změně pořadí: %v %q", h.best, on(h, 5))
	}
	if m := last(C[8], "holo"); m == nil || m["on"].(map[string]any)[tid(5)] != nil {
		t.Error("ostatní pořád vidí rytíře na pátém")
	}
	say(h, C[6], eq)
	if on(h, 6) != holoKnight {
		t.Error("nový pátý si rytíře nenasadil")
	}
	// smazaný žebříček (nová sezóna): nikdo nemá nárok
	h.top = map[string]*topRec{}
	h.topBest()
	for i := 1; i <= 8; i++ {
		if on(h, i) == holoKnight {
			t.Errorf("po smazání žebříčku má rytíře %d", i)
		}
	}
	h.topReady = false
	say(h, C[1], eq)
	if m := last(C[1], "holono"); m == nil || m["e"] != "load" {
		t.Error("bez načteného žebříčku se má čekat")
	}
}

func TestTies(t *testing.T) {
	h := thub()
	for i := 1; i <= 4; i++ {
		put(h, i, 500, 9, 1)
	}
	put(h, 10, 100, 2, 50) // víc výher
	put(h, 14, 9000, 1, 1) // spousta zabití, ale míň výher
	put(h, 11, 100, 1, 10) // stejně výher i zabití, méně smrtí
	put(h, 12, 100, 1, 20)
	put(h, 13, 100, 1, 10)
	h.topBest()
	if len(h.best) != 5 || h.best[tid(10)] != 5 {
		t.Errorf("shoda: %v", h.best)
	}
	L := h.topOrder(topRank)
	if L[5].id != tid(14) {
		t.Error("při stejných výhrách má být výš ten s víc zabitími")
	}
	got := []string{L[6].id, L[7].id, L[8].id}
	if strings.Join(got, "") != tid(11)+tid(13)+tid(12) {
		t.Errorf("pořadí při shodě: %v", got)
	}
}

func TestRestoreAndRestart(t *testing.T) {
	h := thub()
	put(h, 1, 50, 1, 1)
	h.topBest()
	h.staff[tid(1)] = staffRec{R: "admin"}
	h.holoGive(tid(1), holoZombie)
	c := h.tconn(1)
	say(h, c, `{"t":"holo","a":"equip","k":"zombie"}`)
	say(h, c, eq)
	if on(h, 1) != holoKnight || !h.holoOwns(tid(1), holoZombie) {
		t.Fatal("rytíř přes zombie")
	}
	saved := enc(h.holo)
	// restart: dokud není žebříček načtený, rytíř se nikomu neukáže, ale ani nezahodí
	h2 := thub()
	h2.topReady = false
	json.Unmarshal(saved, &h2.holo)
	h2.staff[tid(1)] = staffRec{R: "admin"}
	h2.holoTidy()
	c2 := h2.tconn(1)
	if string(h2.holoMsg(c2)) == "" || strings.Contains(string(h2.holoMsg(c2)), `:"knight"`) || on(h2, 1) != holoKnight {
		t.Errorf("po restartu: %s", h2.holoMsg(c2))
	}
	put(h2, 1, 50, 1, 1)
	h2.topReady = true
	h2.topBest()
	if !strings.Contains(string(h2.holoMsg(c2)), `:"knight"`) {
		t.Error("po načtení žebříčku se rytíř nevrátil")
	}
	for i := 2; i <= 6; i++ {
		put(h2, i, 100, 1, 1)
	}
	h2.topBest()
	if on(h2, 1) != holoZombie || !h2.holoOwns(tid(1), holoZombie) {
		t.Errorf("po ztrátě nároku se má vrátit zombie, je %q", on(h2, 1))
	}
}

func TestForgedStats(t *testing.T) {
	h := thub()
	c := h.tconn(1)
	fake := `{"t":"top","a":"put","n":"Podvodnik","v":[999999,99999,999,999,0,9999,9999,9999999,99,99999,99999]}`
	for i := 0; i < 50; i++ {
		c.topAt = time.Time{}
		say(h, c, fake)
	}
	if h.top[tid(1)] != nil {
		t.Errorf("bez hraní se do žebříčku dostalo %v", h.top[tid(1)].V)
	}
	// deset minut na serveru, dvě okna zároveň se nepočítají dvakrát
	d := h.tconn(1)
	c.playAt, d.playAt = time.Now().Add(-10*time.Minute), time.Now().Add(-10*time.Minute)
	h.playTick(c)
	h.playTick(d)
	for i := 0; i < 50; i++ {
		c.topAt = time.Time{}
		say(h, c, fake)
	}
	v := h.top[tid(1)].V
	if v[tTime] > 601 || v[tKill] > 205 {
		t.Errorf("za 10 minut uznáno %v", v)
	}
	// výhry: ani s hodinami hraní ne víc než jedna za devět minut
	if v[tWin] != 1 {
		t.Errorf("uznáno výher %d", v[tWin])
	}
	h.play[tid(1)] = 6 * 3600
	c.topAt = time.Time{}
	say(h, c, fake)
	if w := h.top[tid(1)].V[tWin]; w != 1 {
		t.Errorf("druhá výhra hned po první: %d", w)
	}
	h.top[tid(1)].W -= winGap
	h.play[tid(1)] = 600
	c.topAt = time.Time{}
	say(h, c, fake)
	if w := h.top[tid(1)].V[tWin]; w != 2 {
		t.Errorf("výhra po dalším zápase: %d", w)
	}
	// poctivý zápas projde celý
	e := h.tconn(2)
	e.playAt = time.Now().Add(-605 * time.Second)
	say(h, e, `{"t":"top","a":"put","n":"Poctivy","v":[600,34,1,1,12,9,8,4100,5,700,900]}`)
	if r := h.top[tid(2)]; r == nil || r.V != [tN]int64{600, 34, 1, 1, 12, 9, 8, 4100, 5, 700, 900} {
		t.Errorf("poctivý zápas: %+v", r)
	}
}

func TestMoveToAccount(t *testing.T) {
	h := thub()
	put(h, 1, 50, 1, 1)
	h.topBest()
	g := h.tconn(1)
	say(h, g, eq)
	c := h.tconn(2)
	c.guest = tid(1)
	say(h, c, `{"t":"top","a":"mv"}`)
	if h.top[tid(1)] != nil || h.top[tid(2)] == nil || on(h, 2) != holoKnight || on(h, 1) != "" {
		t.Errorf("přesun na účet: %v %q %q", h.best, on(h, 1), on(h, 2))
	}
}

func TestHoloBuy(t *testing.T) {
	h := thub()
	c, a := h.tconn(1), h.tconn(2)
	h.staff[a.by] = staffRec{R: "admin"}
	h.handleHolo(c, "equip", holoZombie, "")
	if m := last(c, "holono"); m == nil {
		t.Error("nekoupený skin šel nasadit")
	}
	for _, k := range []string{holoFox, holoKnight, "x"} {
		h.handleHolo(c, "buy", k, "")
		if h.holoOwns(c.by, k) {
			t.Error("šlo koupit", k)
		}
	}
	h.handleHolo(c, "buy", holoZombie, "")
	if m := last(c, "holo"); m == nil || fmt.Sprint(m["sold"]) != "[zombie]" || m["own"] != nil {
		t.Error("po nákupu", m)
	}
	h.handleHolo(c, "equip", holoZombie, "")
	h.holoTidy()
	if on(h, 1) != holoZombie {
		t.Error("koupený skin se nedrží bez role")
	}
	h.staff[c.by] = staffRec{R: "admin"}
	h.staff[a.by] = staffRec{R: "owner"}
	h.handleHolo(a, "revoke", holoZombie, c.by)
	if !h.holoOwns(c.by, holoZombie) {
		t.Error("koupený skin šel vzít")
	}
	delete(h.staff, c.by)
	b, _ := json.Marshal(h.holo)
	h.holo = map[string]*holoRec{}
	json.Unmarshal(b, &h.holo)
	h.holoTidy()
	n := h.tconn(3)
	n.guest = c.by
	for len(h.dirty) > 0 {
		<-h.dirty
	}
	h.topMove(n)
	if on(h, 3) != holoZombie || h.holoOwns(c.by, holoZombie) {
		t.Error("účet si koupený skin nevzal")
	}
	if m := last(n, "holo"); m == nil || fmt.Sprint(m["sold"]) != "[zombie]" || fmt.Sprint(m["on"]) != "map["+n.by+":zombie]" {
		t.Error("hra se o přesunu skinu na účet nedozvěděla", m)
	}
	if len(h.dirty) == 0 {
		t.Error("přesun skinu se neuloží")
	}
}

// loutka i zombie se dají koupit, založení účtu je přenese a koupené admin nevezme
func TestBuyHolo(t *testing.T) {
	h := thub()
	h.staff[tid(9)] = staffRec{R: "owner"}
	o, c := h.tconn(9), h.tconn(1)
	for _, k := range []string{holoPuppet, holoZombie} {
		say(h, c, `{"t":"holo","a":"buy","k":"`+k+`"}`)
	}
	say(h, c, `{"t":"holo","a":"buy","k":"fox"}`)
	say(h, c, `{"t":"holo","a":"equip","k":"puppet"}`)
	if on(h, 1) != holoPuppet || h.holoOwns(tid(1), holoFox) || !strings.Contains(string(h.holoMsg(c)), `"sold":["puppet","zombie"]`) {
		t.Fatalf("nákup: %s", h.holoMsg(c))
	}
	h.staff[tid(1)] = staffRec{R: "admin"}
	say(h, o, `{"t":"holo","a":"revoke","k":"puppet","id":"`+tid(1)+`"}`)
	delete(h.staff, tid(1))
	h.holoTidy()
	if !h.holoOwns(tid(1), holoPuppet) {
		t.Error("koupená loutka zmizela")
	}
	c.guest, c.by = c.by, tid(2)
	h.topMove(c)
	if on(h, 2) != holoPuppet || !h.holoOwns(tid(2), holoZombie) || h.holoOwns(tid(1), holoPuppet) {
		t.Error("po založení účtu skiny nepřešly")
	}
	h.staff[tid(3)] = staffRec{R: "admin"}
	say(h, o, `{"t":"holo","a":"grant","k":"puppet","id":"`+tid(3)+`"}`)
	if !h.holoOwns(tid(3), holoPuppet) {
		t.Error("majitel nedal loutku adminovi")
	}
}

// liška patří majiteli i všem adminům a s rolí zase zmizí; koupené skiny zůstanou
func TestFoxStaff(t *testing.T) {
	h := thub()
	h.staff[tid(1)], h.staff[tid(2)] = staffRec{R: "admin"}, staffRec{R: "owner"}
	h.holoTidy()
	c, d := h.tconn(1), h.tconn(3)
	say(h, c, `{"t":"holo","a":"buy","k":"zombie"}`)
	say(h, c, `{"t":"holo","a":"equip","k":"fox"}`)
	say(h, d, `{"t":"holo","a":"equip","k":"fox"}`)
	if on(h, 1) != holoFox || !h.holoOwns(tid(2), holoFox) || on(h, 3) != "" || h.holoOwns(tid(3), holoFox) {
		t.Fatalf("liška podle role: %v", h.holo)
	}
	delete(h.staff, tid(1))
	h.holoTidy()
	if on(h, 1) != "" || h.holoOwns(tid(1), holoFox) || !h.holoOwns(tid(1), holoZombie) {
		t.Errorf("po odebrání role: %+v", h.holo[tid(1)])
	}
}
