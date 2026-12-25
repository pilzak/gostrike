// Spojení se serverem GOSTRIKE. Nahrazuje místnosti od Claude, takže hráči nepotřebují žádný účet.
'use strict';
{
  const ls = { get(k) { try { return localStorage.getItem('gostrike.' + k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('gostrike.' + k) : localStorage.setItem('gostrike.' + k, v); } catch { } } };
  let key = ls.get('key'); if (!/^[0-9a-f]{32}$/.test(key || '')) { key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); ls.set('key', key); } // tajné číslo hráče, podle něj ho server pozná příště
  let ws = null, up = false, me = null, wait = 500, own = false, staff = {}; const rooms = new Map(), conn = [], staffCb = [], first = []; let ready; const meP = new Promise(r => ready = r);
  const send = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  class Room {
    constructor(name) { this.name = name; this.P = new Map(); this.mine = Object.freeze({}); this.sent = {}; this.cb = []; this.list = []; this.t = 0; this.dirty = false; this.full = true; this.joined = null; this.build(); }
    build() { this.list = Object.freeze([...(me ? [{ peer: me.peer, by: me.by, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: this.mine }] : []), ...this.P.values()]); }
    changed() { this.build(); if (this.raf) return; this.raf = setTimeout(() => { this.raf = 0; for (const f of this.cb) f({ peers: this.list }); }, 16); }
    peers() { return this.list; } connected() { return up; }
    onPeers(f) { this.cb.push(f); return () => { this.cb = this.cb.filter(x => x !== f); }; } onConnection(f) { conn.push(f); Promise.resolve().then(() => f(up)); return () => { }; }
    async presence(x) { const d = { ...this.mine, ...x }; for (const k in d) if (d[k] === null || d[k] === undefined) delete d[k]; if (new TextEncoder().encode(JSON.stringify(d)).length > 4000) throw { code: 'invalid_argument' }; this.mine = Object.freeze(d); this.build(); this.dirty = true; if (!this.t) this.t = setTimeout(() => this.flush(), 0); }
    flush() { // posílá jen změněná pole, nejvýš třicetkrát za sekundu
      this.t = 0; if (!this.dirty || !up) return; this.dirty = false; const d = {}, now = {}; for (const k in this.mine) { const s = now[k] = JSON.stringify(this.mine[k]); if (this.full || this.sent[k] !== s) d[k] = this.mine[k]; } if (!this.full) for (const k in this.sent) if (!(k in now)) d[k] = null;
      if (this.full || Object.keys(d).length) send({ t: 'p', r: this.name, full: this.full || undefined, d }); this.full = false; this.sent = now; this.t = setTimeout(() => this.flush(), 33); }
    async leave() { send({ t: 'l', r: this.name }); clearTimeout(this.t); rooms.delete(this.name); this.cb = []; }
    join(name) { let r = rooms.get(name); if (!r) { r = new Room(name); rooms.set(name, r); } return new Promise((ok, no) => { r.joined = () => ok(r); setTimeout(no, 7000); send({ t: 'j', r: name }); }); }
  }
  const lobby = new Room('lobby'); rooms.set('lobby', lobby);
  const on = {
    me(m) { me = m; own = m.own; if (m.bad) { ls.set('owner', null); setTimeout(() => ask(true), 300); } up = true; wait = 500; for (const r of rooms.values()) { r.P.clear(); r.full = r.dirty = true; r.sent = {}; r.changed(); send({ t: 'j', r: r.name }); } ready(); conn.forEach(f => f(true)); },
    s(m) { const r = rooms.get(m.r); if (!r) return; r.P.clear(); for (const [p, by, d] of m.peers) r.P.set(p, wrap(p, by, d)); r.joined?.(); r.joined = null; r.flush(); r.changed(); },
    u(m) { const r = rooms.get(m.r); if (!r) return; const o = r.P.get(m.p), d = m.full ? {} : { ...o?.presence }; for (const k in m.d) if (m.d[k] === null) delete d[k]; else d[k] = m.d[k]; r.P.set(m.p, wrap(m.p, m.b, d)); r.changed(); },
    x(m) { const r = rooms.get(m.r); if (r?.P.delete(m.p)) r.changed(); },
    staff(m) { staff = m.all || {}; if (own) { // server po uspání zapomíná, seznam adminů mu vrátí majitelův prohlížeč
        if (!on.back) { on.back = true; let c = {}; try { c = JSON.parse(ls.get('staff')) || {}; } catch { } for (const id in c) if (!staff[id]) send({ t: 'staff', id, n: c[id], on: true }); }
        const c = {}; for (const id in staff) if (staff[id].r === 'admin') c[id] = staff[id].n || ''; if (Object.keys(c).length || on.kept) { ls.set('staff', JSON.stringify(c)); on.kept = true; } }
      staffCb.forEach(f => f()); }
  };
  const wrap = (peer, by, d) => Object.freeze({ peer, by, isMe: by === me?.by, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(d || {}) });
  function open() {
    ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); const w = ws; w.onopen = () => { on.back = false; send({ t: 'hi', key, adm: ls.get('owner') || undefined }); };
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } on[m.t]?.(m); };
    w.onclose = () => { if (w !== ws) return; const was = up; up = false; for (const r of rooms.values()) { r.P.clear(); r.changed(); } if (was) conn.forEach(f => f(false)); setTimeout(open, wait); wait = Math.min(8000, wait * 1.7); };
  }
  open();
  const doc = p => ({ get: async () => ({ exists: false, data: () => undefined, metadata: { fromCache: true } }), set: async d => { if (p.startsWith('staff/') && d.r === 'admin') { on.kept = true; send({ t: 'staff', id: p.slice(6), n: d.n, on: true }); } }, delete: async () => { on.kept = true; send({ t: 'staff', id: p.slice(6), on: false }); } });
  const db = { doc, collection: () => ({ onSnapshot(f) { const go = () => f({ docs: Object.entries(staff).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } }); staffCb.push(go); go(); return () => { }; } }) };
  const user = { isOwner: async () => { await meP; return own; }, id: async () => { await meP; return me.by; } };
  window.claude = Object.freeze({ use: async n => ({ room: lobby, db, user })[n] || null });

  // texty bez zmínky o Claude a tlačítko Sdílet, které zkopíruje adresu
  const W = { share: ['Sdílet odkaz', 'Share link', 'Поділитися посиланням'], done: ['Zkopírováno', 'Copied', 'Скопійовано'], pw: ['Heslo majitele', 'Owner password', 'Пароль власника'], bad: ['Heslo nesedí, zkus to znovu', 'Wrong password, try again', 'Неправильний пароль, спробуй ще раз'], ok: ['Přihlásit', 'Sign in', 'Увійти'], no: ['Zrušit', 'Cancel', 'Скасувати'] };
  TX['net.off'] = TX['net.wait']; TX['net.on'] = ['Vyber server a hraj. Kamarádům stačí poslat adresu této stránky, nikdo se nepřihlašuje.', 'Pick a server and play. Just send your friends the address of this page, nobody has to sign in.', 'Вибери сервер і грай. Друзям досить надіслати адресу цієї сторінки, входити нікому не треба.'];
  const sh = document.getElementById('sh'), b = document.createElement('button'); sh.textContent = ''; b.type = 'button'; b.className = 'act'; const lab = () => { b.textContent = W.share[LANG]; }; lab(); sh.append(b); new MutationObserver(lab).observe(document.documentElement, { attributeFilter: ['lang'] });
  b.onclick = async () => { const u = location.origin + '/'; try { await navigator.clipboard.writeText(u); b.textContent = W.done[LANG]; } catch { b.textContent = u; } setTimeout(lab, 2500); };
  function ask(bad) { // majitel otevře adresu s #majitel a zadá heslo
    document.getElementById('odlg')?.remove(); const D = document.createElement('dialog'), F = document.createElement('form'), l = document.createElement('label'), i = document.createElement('input'), a = document.createElement('div'), y = document.createElement('button'), n = document.createElement('button'); D.id = 'odlg'; D.style.cssText = 'background:#0b0e14;color:inherit;border:2px solid #51647f;padding:24px;width:min(380px,92vw)'; l.textContent = bad ? W.bad[LANG] : W.pw[LANG]; i.type = 'password'; i.autocomplete = 'current-password'; i.required = true; i.style.cssText = 'width:100%;min-height:44px;margin:8px 0 14px;padding:0 12px;background:#090b0f;border:1.5px solid #3d495c'; a.className = 'acts'; a.style.margin = 0; y.className = n.className = 'act'; y.textContent = W.ok[LANG]; n.textContent = W.no[LANG]; n.type = 'button'; n.onclick = () => D.remove(); l.append(i); a.append(y, n); F.append(l, a); D.append(F); document.body.append(D); D.showModal();
    F.onsubmit = ev => { ev.preventDefault(); ls.set('owner', i.value.trim()); history.replaceState(null, '', location.pathname); location.reload(); };
  }
  const hash = () => { if (location.hash === '#majitel') ask(false); }; addEventListener('hashchange', hash); hash();
}
