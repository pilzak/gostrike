// Malá obsluha WebSocketu podle RFC 6455.
package main

import (
	"bufio"
	"crypto/sha1"
	"encoding/base64"
	"encoding/binary"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

type conn struct {
	nc            net.Conn
	br            *bufio.Reader
	out           chan []byte
	quit          chan struct{}
	once          sync.Once
	peer, by      string
	owner         bool
	refused       int    // odmítnuté žádosti o Holo skin
	guest         string // totožnost bez účtu
	topAt, topAsk time.Time
	playAt        time.Time // od kdy se počítá čas na herním serveru
	acc           bool      // přihlášený účtem
	rooms         map[string]bool
}

// posílají se jen změny, takže se nic nesmí ztratit: kdo nestíhá, je odpojen a načte se znovu
func (c *conn) push(b []byte) {
	select {
	case c.out <- b:
	default:
		c.close()
	}
}
func (c *conn) close() { c.once.Do(func() { close(c.quit); c.nc.Close() }) }

func (c *conn) frame(op byte, b []byte) error {
	h := []byte{0x80 | op, 0}
	switch n := len(b); {
	case n < 126:
		h[1] = byte(n)
	case n < 65536:
		h[1] = 126
		h = binary.BigEndian.AppendUint16(h, uint16(n))
	default:
		h[1] = 127
		h = binary.BigEndian.AppendUint64(h, uint64(n))
	}
	c.nc.SetWriteDeadline(time.Now().Add(10 * time.Second))
	_, err := c.nc.Write(append(h, b...))
	return err
}

func (c *conn) writer() {
	ping := time.NewTicker(20 * time.Second)
	defer ping.Stop()
	defer c.close()
	for {
		var err error
		select {
		case b := <-c.out:
			if b == nil {
				continue
			}
			if len(b) == 1 { // odpověď na ping
				err = c.frame(10, nil)
			} else {
				err = c.frame(1, b)
			}
		case <-ping.C:
			err = c.frame(9, nil)
		case <-c.quit:
			return
		}
		if err != nil {
			return
		}
	}
}

func (c *conn) read() ([]byte, error) { // jedna celá textová zpráva
	var full []byte
	for {
		c.nc.SetReadDeadline(time.Now().Add(60 * time.Second))
		var h [2]byte
		if _, err := io.ReadFull(c.br, h[:]); err != nil {
			return nil, err
		}
		op, n := h[0]&15, uint64(h[1]&127)
		if h[0]&0x70 != 0 || h[1]&0x80 == 0 {
			return nil, errors.New("špatný rámec")
		}
		if n == 126 {
			var b [2]byte
			if _, err := io.ReadFull(c.br, b[:]); err != nil {
				return nil, err
			}
			n = uint64(binary.BigEndian.Uint16(b[:]))
		} else if n == 127 {
			return nil, errors.New("moc dlouhé")
		}
		if n+uint64(len(full)) > 8192 || (op >= 8 && n > 125) {
			return nil, errors.New("moc dlouhé")
		}
		var k [4]byte
		if _, err := io.ReadFull(c.br, k[:]); err != nil {
			return nil, err
		}
		b := make([]byte, n)
		if _, err := io.ReadFull(c.br, b); err != nil {
			return nil, err
		}
		for i := range b {
			b[i] ^= k[i&3]
		}
		switch op {
		case 8:
			return nil, io.EOF
		case 9:
			c.push([]byte{0})
			continue
		case 10:
			continue
		case 0, 1:
			full = append(full, b...)
			if h[0]&0x80 != 0 {
				return full, nil
			}
		default:
			return nil, errors.New("neznámý rámec")
		}
	}
}

func (h *hub) serveWS(w http.ResponseWriter, r *http.Request) {
	o, err := url.Parse(r.Header.Get("Origin"))
	key := r.Header.Get("Sec-WebSocket-Key")
	if err != nil || o.Host != r.Host || key == "" || !strings.EqualFold(r.Header.Get("Upgrade"), "websocket") {
		http.Error(w, "zakázáno", http.StatusForbidden)
		return
	}
	hj, ok := w.(http.Hijacker)
	if !ok {
		http.Error(w, "nejde", 500)
		return
	}
	c := &conn{out: make(chan []byte, 512), quit: make(chan struct{}), peer: randHex(8), rooms: map[string]bool{}}
	h.Lock()
	if len(h.conns) >= maxConns {
		h.Unlock()
		http.Error(w, "plno", http.StatusServiceUnavailable)
		return
	}
	h.conns[c] = true
	h.Unlock()
	defer h.drop(c)
	nc, rw, err := hj.Hijack()
	if err != nil {
		return
	}
	c.nc, c.br = nc, rw.Reader
	nc.SetDeadline(time.Time{})
	s := sha1.Sum([]byte(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))
	nc.Write([]byte("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + base64.StdEncoding.EncodeToString(s[:]) + "\r\n\r\n"))
	defer c.close()
	go c.writer()
	budget, last := 150.0, time.Now() // nejvýš 100 zpráv za sekundu
	for {
		b, err := c.read()
		if err != nil {
			return
		}
		t := time.Now()
		budget = min(150, budget+t.Sub(last).Seconds()*100) - 1
		last = t
		if budget < 0 || !h.handle(c, b) {
			return
		}
	}
}
