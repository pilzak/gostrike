package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"
)

// malá náhrada databáze: jen příkazy, které tu jsou potřeba
func fakeDB(t *testing.T) (*accounts, map[string]string) {
	m, mu := map[string]string{}, sync.Mutex{}
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var a []any
		json.NewDecoder(r.Body).Decode(&a)
		mu.Lock()
		defer mu.Unlock()
		var out any
		switch k, _ := a[1].(string); a[0] {
		case "SET":
			m[k], out = a[2].(string), "OK"
		case "GETDEL":
			if v, ok := m[k]; ok {
				out = v
				delete(m, k)
			}
		case "HSET":
			for i := 2; i+1 < len(a); i += 2 {
				m[k+"/"+a[i].(string)] = a[i+1].(string)
			}
		}
		json.NewEncoder(w).Encode(map[string]any{"result": out})
	}))
	t.Cleanup(s.Close)
	return newAccounts(s.URL, "x"), m
}

// aktualizace serveru uprostřed zápasu: nový server uzná čas odehraný na starém, a jen jednou
func TestShutdown(t *testing.T) {
	db, m := fakeDB(t)
	old := thub()
	old.acc = db
	c := old.tconn(1)
	c.playAt = time.Now().Add(-400 * time.Second)
	put(old, 2, 10, 1, 1)
	old.topDirty[tid(2)] = true
	old.shutdown()
	if m["top/"+tid(2)] == "" {
		t.Error("žebříček se při vypnutí neuložil")
	}
	h := thub()
	h.acc = db
	h.playLoad()
	h.playLoad()
	if p := h.play[tid(1)]; p < 399 || p > 402 {
		t.Errorf("převzatý čas %v", p)
	}
	h.topSet(tid(1), "a", [tN]int64{tTime: 380, tKill: 20, tMatch: 1, tWin: 1}, nil)
	if r := h.top[tid(1)]; r == nil || r.V[tKill] != 20 || r.V[tWin] != 1 {
		t.Errorf("zápas přes restart se neuznal: %+v", r)
	}
}

func TestClientIP(t *testing.T) {
	r := httptest.NewRequest("POST", "/", nil)
	r.Header.Set("X-Forwarded-For", "1.1.1.1, 2.2.2.2")
	if clientIP(r) != "1.1.1.1" {
		t.Error("bez Cloudflare")
	}
	r.Header.Set("CF-Connecting-IP", "9.9.9.9")
	if clientIP(r) != "9.9.9.9" {
		t.Error("podvržená adresa prošla")
	}
}
