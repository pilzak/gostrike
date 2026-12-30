// Hráči, statistiky, chat, pozice admin a posílání coinů.
// Všechno mezi hráči jde přes jejich živý stav v lobby (nic se neukládá na serveru); jen seznam adminů je v databázi a zapisovat do něj smí pouze majitel hry.
'use strict';
const Soc = { db: null, owner: false, staff: new Map(), mods: new Map(), cm: [], sel: null, unread: 0, t0: Date.now(), last: 0, timer: 0, seen: new Set(), log: [], mine: [], known: {}, said: 0 };
const cleanTxt = (s, n) => str(s, n).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
{ // co si tenhle prohlížeč pamatuje
  const l = store.get('chat', []), m = store.get('cme', []), k = store.get('known', {});
  if (Array.isArray(l)) Soc.log = l.filter(q => q && typeof q.k === 'string' && typeof q.s === 'string').slice(-80); for (const q of Soc.log) Soc.seen.add(q.k);
  if (Array.isArray(m)) Soc.mine = m.filter(a => Array.isArray(a) && Date.now() - a[1] < 36e5).slice(-8); if (k && typeof k === 'object' && !Array.isArray(k)) Soc.known = k;
}

// ---------- kdo je kdo ----------
// totožnost ručí platforma (by); kdo ji nemá, má náhodné číslo ze svého profilu
const pidOf = p => p.by || (/^[a-z0-9]{8,16}$/.test(p.presence.u || '') ? 'g:' + p.presence.u : 'p:' + p.peer), verified = pid => !/^[gp]:/.test(pid);
const myPid = () => { const p = Net.lobby && Net.lobby.peers().find(p => p.sameTab); return p?.by || 'g:' + pf.uid; };
const roleOf = pid => verified(pid) ? Soc.staff.get(pid)?.r || null : null, myRole = () => Soc.owner ? 'owner' : roleOf(myPid());
const isMod = (type, pid) => (Soc.mods.get(type + ':' + pid)?.until || 0) > Date.now();
const lvlOf = xp => Math.floor(Math.sqrt(xp / 120)) + 1;
function people() {
  const M = new Map(); if (!netOn()) return M; const me = myPid();
  for (const p of Net.lobby.peers()) { if (p.kind !== 'viewer') continue; const pid = p.sameTab ? me : pidOf(p), d = p.presence, o = M.get(pid), srv = srvOk(d.srv) ? d.srv : -1; if (o && (o.srv >= 0 || srv < 0)) continue;
    M.set(pid, { pid, n: p.sameTab ? cfg.nick : cleanTxt(d.n, 16) || tr('noname'), srv: p.sameTab ? -1 : srv, s: p.sameTab ? packSt() : arr(d.s).map(v => num(v, 0, 0, 1e9) | 0), me: pid === me }); } return M;
}

// ---------- statistiky ----------
const ST0 = () => ({ k: 0, d: 0, hs: 0, d2: 0, d3: 0, d4: 0, d5: 0, m: 0, w: 0, t: 0, e: 0, b: 0, a: 0, g: 0, wk: {} });
function cleanSt(o) { const s = ST0(); if (o && typeof o === 'object') { for (const k in s) if (k !== 'wk') s[k] = int(o[k]); if (o.wk && typeof o.wk === 'object') for (const w in o.wk) if (WPN[w] && int(o.wk[w])) s.wk[w] = int(o.wk[w]); } return s; }
const favW = s => { let b = -1, n = 0; for (const w in s.wk) if (s.wk[w] > n) { n = s.wk[w]; b = +w; } return b; };
const packSt = () => { const s = pf.stat; return [pf.xp, s.k, s.d, s.hs, s.m, s.w, s.b, s.d5, favW(s) + 1]; };
function statAdd(st, win, sum) { const s = pf.stat; for (const k of ['k', 'd', 'hs', 'd2', 'd3', 'd4', 'd5']) s[k] += int(st[k]); s.a += int(st.as); s.g += int(st.dm); s.m++; if (win) s.w++; s.e += sum; s.t += Math.round(G.playT || 0); G.playT = 0; }
function statKill(w) { const s = pf.stat; s.wk[w] = (s.wk[w] || 0) + 1; s.b = Math.max(s.b, G.streak); }
const nf = v => v.toLocaleString(loc()), pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–', kd = (k, d) => (k / Math.max(1, d)).toFixed(2);
const statRow = (k, v) => { const r = el('div', 'strow'); r.append(el('span', '', tr(k)), el('b', '', v)); return r; };
function lvlBar(xp) { const l = lvlOf(xp), a = 120 * (l - 1) ** 2, b = 120 * l ** 2, d = el('div', 'lvl'), t = el('p'), q = el('span', 'bar'), f = el('i'); f.style.width = (xp - a) / (b - a) * 100 + '%'; q.append(f); t.append(el('b', '', tr('level', l)), el('span', '', tr('xpto', nf(b - xp)))); d.append(t, q); return d; }
const badge = r => r ? el('span', 'role ' + r, tr('role.' + r)) : '';
function statUi() {
  const B = $('tstat'), s = pf.stat; B.textContent = ''; const h = el('div', 'shead'), n = el('h2', '', cfg.nick); h.append(n, badge(myRole())); B.append(h, lvlBar(pf.xp), el('p', 'mute', tr('nextlvl', lvlOf(pf.xp) + 1, nf(lvlCoins(lvlOf(pf.xp) + 1)))));
  const A = el('div', 'stgrid'); A.append(statRow('kills', nf(s.k)), statRow('deaths', nf(s.d)), statRow('s.kd', kd(s.k, s.d)), statRow('assists', nf(s.a)), statRow('st.dmg', nf(s.g)), statRow('r.hs', nf(s.hs) + ' (' + pct(s.hs, s.k) + ')'), statRow('s.m', nf(s.m)), statRow('s.w', nf(s.w) + ' (' + pct(s.w, s.m) + ')'), statRow('s.b', nf(s.b)), statRow('s.t', (s.t >= 3600 ? Math.floor(s.t / 3600) + ' h ' : '') + Math.floor(s.t % 3600 / 60) + ' min'), statRow('s.e', nf(s.e)), statRow('coinsnow', rich ? '∞' : nf(pf.coins))); B.append(A);
  B.append(el('h3', '', tr('s.multi'))); const C = el('div', 'stgrid'); C.append(...['d2', 'd3', 'd4', 'd5'].map(k => statRow('r.' + k, nf(s[k])))); B.append(C);
  B.append(el('h3', '', tr('s.guns'))); const W = Object.entries(s.wk).sort((a, b) => b[1] - a[1]).slice(0, 6); if (!W.length) B.append(el('p', 'mute', tr('s.none')));
  for (const [w, c] of W) { const r = el('div', 'gunrow'), q = el('span', 'bar'), f = el('i'); f.style.width = c / W[0][1] * 100 + '%'; q.append(f); r.append(el('span', '', WPN[w].name), q, el('b', '', nf(c))); B.append(r); }
}

// ---------- žebříček ----------
// pořadí hodnot stejné jako v top.go: [klíč textu, je to hlavní sloupec]
const TOPK = ['s.t', 'kills', 's.w', 's.m', 'deaths', 'r.hs', 'assists', 'st.dmg', 's.b', 's.e', 'top.lvl', 's.kd'], TOPC = [2, 1, 11, 0, 3, 5, 6, 10];
const Top = { by: 2, rows: [], all: 0, me: null, ok: true, busy: false, t: 0, pt: 0, sent: '' };
const hrs = t => t >= 36000 ? nf(Math.floor(t / 3600)) + ' h' : t >= 3600 ? (t / 3600).toLocaleString(loc(), { maximumFractionDigits: 1 }) + ' h' : Math.floor(t / 60) + ' min';
const topVal = (v, k) => k === 0 ? hrs(v[0]) : k === 11 ? kd(v[1], v[4]) : k === 10 ? nf(lvlOf(v[10])) : nf(v[k]);
// po zápase a po připojení se pošlou součty; server je sám zkontroluje
function topSend(ms = 1500) { if (!window.TopNet) return; clearTimeout(Top.pt); Top.pt = setTimeout(() => { const s = pf.stat; if (!TopNet.up() || !(s.m || s.k)) return; TopNet.put(cfg.nick, [s.t, s.k, s.w, s.m, s.d, s.hs, s.a, s.g, s.b, s.e, pf.xp]); if (L.tab === 'top' && G.mode === 'menu') setTimeout(topAsk, 400); }, ms); }
function topAsk(more) { clearTimeout(Top.t); if (L.tab !== 'top' || G.mode !== 'menu') return; Top.busy = true; window.TopNet?.ask(Top.by, more ? Top.rows.length : 0); if (!more) Top.t = setTimeout(() => { if (Top.rows.length <= 50) topAsk(); }, 20000); }
function topGot(m) { if (m.k !== Top.by) return; Top.busy = false; Top.rows = m.from ? Top.rows.slice(0, m.from).concat(m.rows) : m.rows; Top.all = m.all; Top.me = m.me; Top.ok = m.ok; topUi(); }
function topUi() {
  const B = $('ttop'); if (L.tab !== 'top' || G.mode !== 'menu') return; const old = B.querySelector('.topw'), y = $('ttop').parentNode.scrollTop, x = old?.scrollLeft || 0; B.textContent = ''; const h = el('div', 'shead'), me = Top.me; h.append(el('h2', '', tr('tab.top')), el('span', 'cnt', tr('top.n', nf(Top.all)))); B.append(h);
  if (!Top.rows.length) { B.append(el('p', 'mute', tr(Top.busy || !Top.ok ? 'top.load' : 'top.none'))); return; }
  B.append(el('p', 'mute', (me ? tr('top.me', nf(me[0])) : tr('top.nome')) + ' ' + tr(Top.by === 11 ? 'top.kd' : Top.by === 2 ? 'top.knight' : 'top.hint')));
  const W = el('div', 'topw'), T = el('table', 'top'), H = el('tr'), th = (t, c) => { const q = el('th', c, t); q.scope = 'col'; H.append(q); return q; }; th('#', 'rk'); th(tr('top.p'), 'nm');
  for (const k of TOPC) { const q = th('', Top.by === k ? 'on' : ''), b = el('button', '', tr(TOPK[k])); b.type = 'button'; if (Top.by === k) q.ariaSort = 'descending'; b.onclick = () => { if (Top.by === k) return; Top.by = k; Snd.start(); Snd.play('sw', .5); topAsk(); document.querySelectorAll('#ttop th').forEach(x => x.classList.toggle('on', x === q)); }; q.append(b); }
  const D = el('thead'), Y = el('tbody'); D.append(H); const row = ([n, id, name, v]) => { const r = el('tr', (id === myPid() ? 'me' : '') + (Top.by === 2 && n <= 5 ? ' k5' : '')), c = el('td', 'nm'), i = el('td', 'rk' + (n < 4 ? ' r' + n : '')); i.append(el('i', '', nf(n))); const d = el('div'); d.append(el('b', '', cleanTxt(name, 16) || tr('noname')), badge(roleOf(id))); c.append(d); r.append(i, c); for (const k of TOPC) r.append(el('td', Top.by === k ? 'on' : '', topVal(v, k))); return r; };
  Y.append(...Top.rows.map(row)); if (me && !Top.rows.some(r => r[1] === me[1])) { const g = el('tr', 'gap'), c = el('td', '', '…'); c.colSpan = TOPC.length + 2; g.append(c); Y.append(g, row(me)); } T.append(D, Y); W.append(T); B.append(W); W.scrollLeft = x;
  if (Top.rows.length < Top.all) { const b = el('button', 'act', tr('top.more')); b.type = 'button'; b.style.width = '100%'; b.onclick = () => { b.disabled = true; topAsk(true); }; B.append(b); } $('ttop').parentNode.scrollTop = y;
}

// ---------- posílání coinů ----------
// Odesílateli se coiny odečtou hned a převod drží ve svém stavu, dokud ho příjemce nepotvrdí. Každý převod má číslo, takže se připíše jen jednou.
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 12);
function sendCoins(pid, n, name) {
  const old = window.AccOld?.(); if (old) return note(old); // odečtení by se neuložilo
  if (!Number.isInteger(n) || n < 1 || n > 1e6) return note(tr('c.bad')); if (pid === myPid() || !people().has(pid)) return note(tr('c.off')); if (!pays(n)) return note(tr('c.low', nf(pf.coins))); if (pf.tx.length >= 5) return note(tr('c.wait'));
  take(n); pf.tx.push([rid(), pid, n, name]); savePf(); lobbyHello(); Snd.start(); Snd.play('kill', .6); note(tr('c.sent', nf(n), name)); return true;
}
function socCoins(P, me) {
  // z víc otevřených oken téhož hráče připisuje jen jedno, a nikdy to, které se už neukládá (coiny by se ztratily)
  const first = !window.AccOld?.() && P.filter(p => (p.isMe || pidOf(p) === me) && !p.presence.old).every(p => p.sameTab || Net.lobby.peers().find(q => q.sameTab).peer < p.peer); let ch = false, ak = [];
  for (const p of P) { if (p.sameTab) continue; const from = pidOf(p); if (from === me) continue;
    for (const a of arr(p.presence.tx).slice(0, 5)) { if (!Array.isArray(a) || typeof a[0] !== 'string' || !/^[a-z0-9]{8,12}$/.test(a[0]) || a[1] !== me || !Number.isInteger(a[2]) || a[2] < 1 || a[2] > 1e6) continue;
      if (!pf.rx.includes(a[0])) { if (!first) continue; pf.rx.push(a[0]); if (pf.rx.length > 200) pf.rx.shift(); pf.coins += a[2]; ch = true; const s = tr('c.got', cleanTxt(p.presence.n, 16) || tr('noname'), nf(a[2])); note(s); if (G.mode === 'play') toast(s); Snd.play('pick', .8); } ak.push(a[0]); }
    const ok = arr(p.presence.ak); if (ok.length) { const l = pf.tx.length; pf.tx = pf.tx.filter(t => t[1] !== from || !ok.includes(t[0])); if (pf.tx.length !== l) ch = true; } }
  ak = ak.slice(0, 8); if (ch) savePf(); if (ch || ak + '' !== (Soc.ak || []) + '') { Soc.ak = ak; lobbyHello(); }
}

// ---------- admini ----------
async function staffInit() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return; Soc.db = db; const own = await user.isOwner(), id = await user.id(); Soc.owner = !!own;
    db.collection('staff').onSnapshot(s => {
      Soc.staff = new Map(s.docs.map(d => [d.id, d.data()]).filter(([, d]) => d && (d.r === 'admin' || d.r === 'owner')));
      if (own && id && !s.metadata.fromCache && Soc.staff.get(id)?.r !== 'owner') db.doc('staff/' + id).set({ r: 'owner' }).catch(() => { }); // aby ostatní poznali majitele
      socTick();
    }, () => { });
  } catch { }
}
async function setAdmin(pid, on, name) { if (!Soc.owner || !Soc.db || !verified(pid)) return; try { const d = Soc.db.doc('staff/' + pid); if (on) await d.set({ r: 'admin', n: name }); else await d.delete(); note(tr(on ? 'a.on' : 'a.off', name)); } catch { note(tr('a.err')); } }
const canMod = pid => { const a = myRole(), b = roleOf(pid); return !!a && pid !== myPid() && b !== 'owner' && (a === 'owner' || b !== 'admin'); };
function command(type, pid, on) { if (!canMod(pid)) return; const id = Date.now(); Soc.cm = Soc.cm.filter(c => c[1] !== type || c[2] !== pid).slice(-5); Soc.cm.push([id, type, pid, on ? id + 6e5 : 0]); Soc.mods.set(type + ':' + pid, { id, until: on ? id + 6e5 : 0 }); lobbyHello(); socTick(); }
function socMods(P) {
  const T = Date.now(); for (const p of P) { if (p.sameTab || !p.by) continue; const r = roleOf(p.by); if (!r) continue;
    for (const c of arr(p.presence.cm)) { if (!Array.isArray(c) || !Number.isFinite(c[0]) || (c[1] !== 'mute' && c[1] !== 'kick') || typeof c[2] !== 'string') continue; const t = roleOf(c[2]); if (t === 'owner' || (t === 'admin' && r !== 'owner')) continue; const k = c[1] + ':' + c[2], o = Soc.mods.get(k); if (!o || c[0] > o.id) Soc.mods.set(k, { id: c[0], until: Math.min(num(c[3], 0, 0, 1e15), T + 66e4) }); } }
}
function kickedOut() { if (!isMod('kick', myPid())) return false; note(tr('a.kicked')); return true; }

// ---------- chat ----------
const bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;
function say(s) {
  s = cleanTxt(s, 160); if (!s) return false; if (isMod('mute', myPid())) { note(tr('a.muted')); return false; } if (Date.now() - Soc.said < 900) return false; const t = Soc.said = Date.now();
  Soc.mine.push([t, t, s]); if (Soc.mine.length > 8) Soc.mine.shift(); while (Soc.mine.length > 1 && bytes(Soc.mine) > 1900) Soc.mine.shift(); store.set('cme', Soc.mine); addMsg({ k: myPid() + ':' + t, p: myPid(), n: cfg.nick, t, s }); lobbyHello(); chatUi(); return true;
}
function addMsg(m) { if (Soc.seen.has(m.k)) return false; Soc.seen.add(m.k); Soc.log.push(m); Soc.log.sort((a, b) => a.t - b.t); while (Soc.log.length > 80) Soc.log.shift(); store.set('chat', Soc.log); return true; }
function socChat(P, me) {
  const T = Date.now(); let ch = false; for (const p of P) { if (p.sameTab) continue; const pid = pidOf(p); for (const a of arr(p.presence.c).slice(-8)) { if (!Array.isArray(a) || !Number.isFinite(a[0])) continue; const s = cleanTxt(a[2], 160), t = clamp(num(a[1], T, 0, 1e15), T - 36e5, T); if (!s) continue;
    if (addMsg({ k: pid + ':' + a[0], p: pid, n: cleanTxt(p.presence.n, 16) || tr('noname'), t, s })) { ch = true; if (pid !== me && t > Soc.t0 - 6e4 && !isMod('mute', pid) && !(G.mode === 'menu' && L.tab === 'chat')) { Soc.unread++; Snd.play('sw', .4); } } } } return ch;
}
function chatUi() {
  navBadge(); const U = $('unread'); U.hidden = !Soc.unread; U.textContent = Soc.unread > 9 ? '9+' : Soc.unread; if (G.mode !== 'menu' || L.tab !== 'chat') return; const on = netOn(), I = $('csay'); I.disabled = $('cgo').disabled = !on; I.placeholder = tr(on ? 'say.ph' : 'chat.off'); I.ariaLabel = tr('say');
  const V = Soc.log.filter(m => !isMod('mute', m.p)), me = myPid(), sig = JSON.stringify([LANG, V.length, V[V.length - 1]?.k, [...Soc.staff.keys()], me]); const C = $('clog'); if (C._s === sig) return; C._s = sig; const low = C.scrollHeight - C.scrollTop - C.clientHeight < 60 || !C.childElementCount; C.textContent = '';
  if (!V.length) C.append(el('p', 'mute', tr('chat.none')));
  for (const m of V) { const p = el('p', m.p === me ? 'me' : ''), d = new Date(m.t); p.append(el('time', '', d.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' })), badge(roleOf(m.p)), el('b', '', m.n), el('span', '', m.s)); C.append(p); } if (low) C.scrollTop = 1e6;
}

// ---------- seznam hráčů ----------
function peopleUi() {
  if (G.mode !== 'menu' || L.tab !== 'people') return; const P = [...people().values()], me = myPid(), rk = p => p.me ? 0 : { owner: 1, admin: 2 }[roleOf(p.pid)] || 3; P.sort((a, b) => rk(a) - rk(b) || a.n.localeCompare(b.n));
  const here = new Set(P.map(p => p.pid)), away = Object.entries(Soc.known).filter(([k, v]) => !here.has(k) && k !== me && v && typeof v.n === 'string').map(([pid, v]) => ({ pid, n: v.n, s: arr(v.s), t: num(v.t, 0, 0, 1e15), off: true }));
  for (const [pid, d] of Soc.staff) if (d.r === 'admin' && !here.has(pid) && pid !== me && !away.some(a => a.pid === pid)) away.push({ pid, n: cleanTxt(d.n, 16) || tr('noname'), s: [], t: 0, off: true }); away.sort((a, b) => b.t - a.t);
  const all = P.concat(away.slice(0, 30)), sel = all.find(p => p.pid === Soc.sel), sig = JSON.stringify([LANG, all.map(p => [p.pid, p.n, p.srv, roleOf(p.pid), p.s, isMod('mute', p.pid), isMod('kick', p.pid), ...Object.keys(HOLO_SALE).map(k => holoOwn(p.pid, k))]), Soc.sel, myRole(), rich || pf.coins, pf.tx, netOn(), Net.dead]);
  const B = $('tpeople'); if (B._s === sig) return; B._s = sig; const inp = $('camt'), keep = inp && { v: inp.value, f: document.activeElement === inp, p: B._p }; B._p = Soc.sel; B.textContent = '';
  const H = (k, n) => { const h = el('div', 'shead'); h.append(el('h2', '', tr(k)), el('span', 'cnt', n)); return h; }; B.append(H('p.on', netOn() ? P.length : '')); if (!netOn()) B.append(el('p', 'mute', tr(Net.dead ? 'net.off' : 'net.wait'))); else if (P.length < 2) B.append(el('p', 'mute', tr('p.alone')));
  const row = p => {
    const b = el('button', 'person'); b.type = 'button'; b.ariaExpanded = p === sel; const t = el('span', 'tx'), n = el('b', '', p.n); t.append(n, el('span', '', p.me ? tr('p.me') : p.off ? p.t ? tr('p.seen', new Date(p.t).toLocaleDateString(loc())) : tr('p.away') : p.srv >= 0 ? tr('p.srv', srvOf(p.srv).name) : tr('p.lobby'))); b.append(el('i', 'dot' + (p.off ? ' off' : '')), t, badge(roleOf(p.pid)), el('em', '', p.s[0] !== undefined ? tr('level', lvlOf(p.s[0])) : '')); b.onclick = () => { if (p.me) return setTab('stats'); Soc.sel = p === sel ? null : p.pid; peopleUi(); }; B.append(b); if (p === sel) B.append(detail(p));
  }; P.forEach(row);
  if (pf.tx.length) { B.append(el('p', 'mute', tr('c.pend') + ' ' + pf.tx.map(t => t[3] + ' ' + nf(t[2])).join(', '))); }
  if (away.length) { B.append(H('p.was', '')); away.slice(0, 30).forEach(row); }
  if (keep && keep.p === Soc.sel && $('camt')) { $('camt').value = keep.v; if (keep.f) $('camt').focus(); }
}
function detail(p) {
  const D = el('div', 'pdet'), s = p.s.map(v => num(v, 0, 0, 1e9));
  const btn = (k, f, c) => { const b = el('button', 'act ' + (c || ''), tr(k)); b.type = 'button'; b.onclick = f; return b; };
  if (!p.off) { const F = el('form', 'give'), i = el('input'); i.id = 'camt'; i.type = 'number'; i.min = 1; i.max = 1e6; i.step = 1; i.placeholder = tr('c.how'); i.ariaLabel = tr('c.how'); const b = btn('c.send', null, 'gold'); b.type = 'submit'; F.append(i, b); F.onsubmit = ev => { ev.preventDefault(); if (sendCoins(p.pid, Math.floor(+i.value), p.n)) { i.value = ''; peopleUi(); } }; D.append(F); }
  const A = el('div', 'acts'); if (!p.off && p.srv >= 0) A.append(btn('p.join', () => start(p.srv)));
  if (Soc.owner && roleOf(p.pid) !== 'owner') { if (verified(p.pid)) { const on = roleOf(p.pid) === 'admin'; A.append(btn(on ? 'a.take' : 'a.give', () => setAdmin(p.pid, !on, p.n))); } else D.append(el('p', 'mute', tr('a.anon'))); }
  for (const k in HOLO_SALE) { const b = holoGrantBtn(p, btn, k); if (b) A.append(b); }
  if (canMod(p.pid) && !p.off) for (const [t, a, b] of [['mute', 'a.mute', 'a.unmute'], ['kick', 'a.kick', 'a.unkick']]) { const on = isMod(t, p.pid); A.append(btn(on ? b : a, () => command(t, p.pid, !on), 'red')); } if (A.childElementCount) D.append(A);
  if (s.length >= 9) { D.append(lvlBar(s[0])); const Z = el('div', 'stgrid'); Z.append(statRow('kills', nf(s[1])), statRow('deaths', nf(s[2])), statRow('s.kd', kd(s[1], s[2])), statRow('r.hs', pct(s[3], s[1])), statRow('s.m', nf(s[4])), statRow('s.w', nf(s[5]) + ' (' + pct(s[5], s[4]) + ')'), statRow('s.b', nf(s[6])), statRow('r.d5', nf(s[7]))); D.append(Z); if (WPN[s[8] - 1]) D.append(statRow('s.fav', WPN[s[8] - 1].name)); } return D;
}

// ---------- společné ----------
let noteT = 0; function note(s) { const n = $('note'); n.textContent = s; n.hidden = false; clearTimeout(noteT); noteT = setTimeout(() => n.hidden = true, 7000); }
const socPresence = () => ({ u: pf.uid, s: packSt(), c: Soc.mine, old: window.AccOld?.() ? 1 : null, tx: pf.tx.map(t => t.slice(0, 3)), ak: Soc.ak || [], cm: Soc.cm.filter(c => Date.now() - c[0] < 66e4) });
function socTick() { // nejvýš čtyřikrát za sekundu
  const w = 250 - (Date.now() - Soc.last); if (w > 0) { clearTimeout(Soc.timer); Soc.timer = setTimeout(socTick, w); return; } Soc.last = Date.now(); clearTimeout(Soc.timer);
  if (netOn()) {
    const P = Net.lobby.peers().filter(p => p.kind === 'viewer'), me = myPid(); socMods(P); socChat(P, me); if (P.some(p => p.sameTab)) socCoins(P, me); if (G.mode === 'play' && isMod('kick', me)) { leave(); note(tr('a.kicked')); }
    let ch = false; for (const p of people().values()) { if (p.me || p.pid[0] === 'p') continue; const o = Soc.known[p.pid]; if (!o || o.n !== p.n || o.s + '' !== p.s + '' || Date.now() - o.t > 6e4) { Soc.known[p.pid] = { n: p.n, s: p.s, t: Date.now() }; ch = true; } }
    if (ch) { const k = Object.entries(Soc.known).sort((a, b) => b[1].t - a[1].t).slice(0, 60); Soc.known = Object.fromEntries(k); store.set('known', Soc.known); }
  } chatUi(); peopleUi(); holoUi();
}
function wireSocial() {
  if (window.TopNet) { TopNet.cb = topGot; document.querySelector('#tabs [data-t=top]').hidden = false; topSend(4000); }
  HoloNet.cb = holoMsg; holoMsg(); // zprávy ze serveru mohly přijít dřív, než se hra načetla
  $('cform').onsubmit = ev => { ev.preventDefault(); const i = $('csay'); if (say(i.value)) i.value = ''; }; setInterval(socTick, 5000);
  // stejný profil otevřený ve dvou oknech: převezmi novější stav
  addEventListener('storage', ev => { if (ev.key !== 'odpal.pf' || !ev.newValue) return; try { const c = cleanPf(JSON.parse(ev.newValue)); if (c.rev > pf.rev) { pf = c; wallet(); peopleUi(); } } catch { } });
}
