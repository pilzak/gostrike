// Lobby: profil hráče, coiny, šatna, obchod a výběr arény.
'use strict';

// ---------- profil (prohlížeč + účet, když to stránka dovolí) ----------
const REW = [['k', 10], ['as', 5], ['hs', 5], ['d2', 10], ['d3', 25], ['d4', 50], ['d5', 100], ['d', -3]], WIN = 50, PER_DMG = 40, PER_MIN = 4; // coin za 40 poškození, 4 coiny za minutu hraní
const newSt = () => ({ k: 0, hs: 0, d2: 0, d3: 0, d4: 0, d5: 0, d: 0, as: 0, dm: 0, tm: 0, ar: 0 }); // ar = Arms Race: coiny a mise ano, statistiky a žebříček ne
const OLD = [0, 6, 4, 2, 15, 3, 13, 9]; // barvy původních obleků
const int = (v, d = 0) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
function cleanPf(o) {
  o = o && typeof o === 'object' ? o : {}; const own = {}; if (o.own && typeof o.own === 'object') for (const k in o.own) if (/^[a-z]+\.\d+$/.test(k)) { const m = /^(prim|sec|snip)\.(\d+)$/.exec(k), w = m && OLD_ARMS[m[1]][m[2]]; own[m ? 'arm.' + w : k] = 1; }
  const p = { coins: int(o.coins), xp: int(o.xp), lv: Math.max(1, int(o.lv, Math.floor(Math.sqrt(int(o.xp) / 120)) + 1)), own, look: cleanLook(o.look), lo: DEF_LO.slice(), rev: int(o.rev), look2: 1, sk: {}, base: int(o.base, 0), stat: cleanSt(o.stat), mis: cleanMis(o.mis), uid: /^[a-z0-9]{8,16}$/.test(o.uid || '') ? o.uid : rid(), rx: Array.isArray(o.rx) ? o.rx.filter(x => typeof x === 'string').slice(-200) : [], tx: Array.isArray(o.tx) ? o.tx.filter(t => Array.isArray(t) && t.length === 4).slice(0, 5) : [], srv: srvOk(o.srv) ? o.srv : 0 };
  if (o.sk && typeof o.sk === 'object') for (const w in o.sk) if (WPN[w] && SKINS[o.sk[w]] && own['skin.' + (w * 100 + o.sk[w])]) p.sk[w] = o.sk[w];
  if (!o.look2 && p.look + '' === '2,0,1,0,1,12,1,14,0,13') p.look = DEF_LOOK.slice(); // původní oranžový začátek → vojenský
  const lo = Array.isArray(o.lo) ? o.lo.slice() : []; if (lo.length === 3 && [0, 15, 17].includes(lo[1])) { lo[3] = lo[1]; lo[1] = 7; } // zbraně nablízko se přestěhovaly do vlastního slotu
  WS.forEach((s, i) => { const w = lo[i]; if (ARMS[s].some(a => a.w === w && has(s, ARMS[s].indexOf(a), own))) p.lo[i] = w; }); GS.forEach((s, i) => { const k = i * 2; if (!hasV(s, p.look[k], p.look[k + 1], own)) { const v = isSet(s, p.look[k]) ? PALS.findIndex((_, v) => hasV(s, p.look[k], v, own)) : -1; if (v >= 0) p.look[k + 1] = v; else { p.look[k] = DEF_LOOK[k]; p.look[k + 1] = DEF_LOOK[k + 1]; } } }); return p;
}
const items = s => GEAR[s] || ARMS[s], ownKey = (s, i) => ARMS[s] ? 'arm.' + ARMS[s][i].w : s + '.' + i, has = (s, i, own = pf.own) => !items(s)[i].p || !!own[ownKey(s, i)];
// skiny: každá barevná varianta je samostatný kus. Zbraň má 16 vzhledů, sada výstroje 5 palet, základní kus výstroje 16 barev (ty jsou k němu zdarma).
// Kdo koupil sadu dřív, má dál všech 5 palet (klíč helm.20); nově koupená varianta má vlastní klíč (helmv.203 = kus 20, paleta 3).
const skKey = (w, v) => 'skin.' + (w * 100 + v), setKey = (s, i, v) => s + 'v.' + (i * 10 + v % 5);
const vars = (s, i) => ARMS[s] ? SKINS.length : isSet(s, i) ? PALS.length : isKol(s, i) || s === 'glass' && !i ? 1 : PAL.length;
const hasV = (s, i, v, own = pf.own) => ARMS[s] ? has(s, i, own) && (!v || !!own[skKey(ARMS[s][i].w, v)]) : has(s, i, own) || isSet(s, i) && !!own[setKey(s, i, v)];
const priceV = (s, i, v) => ARMS[s] ? (has(s, i) ? 0 : ARMS[s][i].p) + (pf.own[skKey(ARMS[s][i].w, v)] ? 0 : SKINS[v][1]) : isSet(s, i) ? Math.round(GEAR[s][i].p / 20) * 10 : GEAR[s][i].p;
let pf = (() => { const s = store.get('pf', null); if (s) return cleanPf(s); const x = store.get('xp', 0), c = OLD[cfg.suit] ?? 0, p = cleanPf({ coins: 300 + Math.floor(x / 2), xp: x, rev: 1 }); if (c) p.look[1] = p.look[3] = c; return p; })();
const Cloud = { doc: null, ok: false, busy: false, again: false };
function savePf() { pf.rev++; store.set('pf', pf); cloudPush(); wallet(); }
async function cloudPush() {
  if (!Cloud.ok) return; if (Cloud.busy) { Cloud.again = true; return; } Cloud.busy = true; const rev = pf.rev;
  try { const { base, ...d } = pf; await Cloud.doc.set(JSON.parse(JSON.stringify(d))); pf.base = rev; store.set('pf', pf); } catch (e) { if (/permission|not_|revoked|denied|disabled/.test(e?.code || '')) Cloud.ok = false; }
  Cloud.busy = false; if (Cloud.again) { Cloud.again = false; setTimeout(cloudPush, 600); }
}
// majitel hry má coiny bez omezení; skutečný zůstatek se mu při nákupu nemění
let rich = false; const pays = c => rich || pf.coins >= c, take = c => { if (!rich) pf.coins -= c; };
async function richInit() { try { const u = await window.claude?.use?.('user'); if (await u?.isOwner?.()) { rich = true; if (G.mode === 'menu') menu(); else wallet(); } } catch { } }
async function cloudInit() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    Cloud.doc = db.doc('data/users/' + id + '/odpal'); const s = await Cloud.doc.get(); if (s.metadata?.fromCache && !s.exists) return;
    if (s.exists) { const c = cleanPf(s.data()), mine = pf.rev > pf.base, mm = misMerge(c.mis, pf.mis); if (!mine || !pf.base) { const l = pf; c.rx = [...new Set([...c.rx, ...l.rx])].slice(-200); for (const t of l.tx) if (!c.tx.some(x => x[0] === t[0])) c.tx.push(t); if (l.stat.k + l.stat.d > c.stat.k + c.stat.d) c.stat = l.stat; c.lv = Math.max(c.lv, l.lv); if (c.rev >= l.rev || !l.base) { pf = c; if (mine && l.rev > 1) { pf.coins = Math.max(c.coins, l.coins); pf.xp = Math.max(c.xp, l.xp); Object.assign(pf.own, l.own); } } } else if (c.rev > pf.base) { Object.assign(pf.own, c.own); pf.rx = [...new Set([...pf.rx, ...c.rx])].slice(-200); if (c.stat.k + c.stat.d > pf.stat.k + pf.stat.d) pf.stat = c.stat; pf.coins = Math.max(pf.coins, c.coins); pf.xp = Math.max(pf.xp, c.xp); pf.lv = Math.max(pf.lv, c.lv); pf.rev = Math.max(pf.rev, c.rev); } pf.mis = mm; pf.base = c.rev; }
    Cloud.ok = true; topSend(); store.set('pf', pf); if (pf.rev > pf.base || !s.exists) cloudPush(); if (G.mode === 'menu') { menu(); lobbyHello(); }
  } catch (e) { console.warn('ukládání k účtu není dostupné', e?.code || e); }
}

// ---------- výplata ----------
function payout(st, win) { const rows = REW.map(([k, v]) => ({ k, c: st[k], v, s: st[k] * v })).filter(r => r.c); const dm = Math.floor(st.dm / PER_DMG), mi = Math.floor(st.tm / 60), tm = Math.floor(st.tm / 60 * PER_MIN); if (dm) rows.push({ k: 'dm', c: Math.round(st.dm), s: dm, u: 1 }); if (tm) rows.push({ k: 'tm', c: mi, s: tm, u: 1 }); if (win) rows.push({ k: 'win', c: 1, v: WIN, s: WIN }); return { rows, sum: Math.max(0, rows.reduce((a, r) => a + r.s, 0)) }; }
function settle(win) { const st = G.st; if (!st || !(win || st.tm >= 20 || Object.keys(st).some(k => k !== 'tm' && k !== 'ar' && st[k]))) { G.st = newSt(); return; } G.st = newSt(); store.set('pend', null); G.pay = payout(st, win); pf.coins += G.pay.sum; if (!st.ar) statAdd(st, win, G.pay.sum); misMatch(st, win); savePf(); topSend(); lobbyHello(); showPay($('pay')); showPay($('lastpay')); }
function showPay(b) {
  b.hidden = !G.pay; if (!G.pay) return; b.textContent = ''; const h = el('p', 'sum'); h.append(tr('match'), el('b', 'coin', '+' + G.pay.sum)); b.append(h);
  const u = el('p', 'det'); for (const r of G.pay.rows) { const s = el('span'); s.append(r.u ? tr('r.' + r.k, r.c.toLocaleString(loc())) + ' ' : tr('r.' + r.k) + (r.c > 1 ? ' ' + r.c + '×' : '') + ' ', el('b', '', (r.s > 0 ? '+' + r.s : '−' + -r.s))); u.append(s); } b.append(u);
}
const notePend = () => store.set('pend', G.st);

// ---------- šatna ----------
const isShop = () => L.tab === 'gear' || L.tab === 'arms' || L.tab === 'inv';
// čtyři hlavní položky vlevo a záložky, které pod ně patří
const SEC = { play: ['play', 'mis', 'people', 'chat'], shop: ['gear', 'arms', 'holo'], inv: ['inv'], top: ['top', 'stats'], set: ['set'] }, secOf = t => Object.keys(SEC).find(s => SEC[s].includes(t));
const L = { tab: 'home', gm: 'all', off: 0, slot: 'helm', prev: null, cards: [], flt: -1,  rot: 0, vr: 0, cam: null, me: null, others: [] };
const FOC = { all: [.90, 3.5, 0], helm: [1.66, 1.2, 0], glass: [1.66, .85, 0], armor: [1.28, 1.85, .15], pants: [.62, 2.1, .3], boots: [.2, 1.3, .5], prim: [1.32, 1.75, .95], sec: [1.36, 1.5, .95], snip: [1.32, 1.95, .95], melee: [1.3, 2.3, .5] };
const POS = [[1.75, -1.1], [-1.75, -1.3], [3.1, -2.1], [-3.1, -2.3]], PED = .3;
const curLook = () => { const a = pf.look.slice(), p = L.prev; if (p && GS.includes(p.s)) { a[GS.indexOf(p.s) * 2] = p.i; a[GS.indexOf(p.s) * 2 + 1] = p.v; } return a; };
const curW = () => { const p = L.prev; if (p && WS.includes(p.s)) return ARMS[p.s][p.i].w; const i = WS.indexOf(L.slot); if (L.tab === 'gear') return -1; return pf.lo[L.tab === 'arms' && i >= 0 ? i : 0]; };
function lobbyHello() { Net.lobby?.presence({ srv: G.mode === 'play' ? G.srv : -1, n: cfg.nick, l: pf.look, w: pf.lo[0], k: pf.sk[pf.lo[0]] || 0, ...socPresence() }).catch(() => { }); }
// podstavec a za postavou velký zaměřovač z loga: vnější kruh se otáčí proti vnitřnímu
function lobbyRing(t) {
  if (!R.__kruh) {
    R.__kruh = 1; const at = P => [P.map(([x, y]) => [x * 100 + 435, 100 - (y - Intro.Y) * 100])], ar = (r0, r1, a0, a1, n = 28) => at([...Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n).map(a => [Math.cos(a) * r1, Math.sin(a) * r1]), ...Array.from({ length: n + 1 }, (_, i) => a1 + (a0 - a1) * i / n).map(a => [Math.cos(a) * r0, Math.sin(a) * r0])]);
    const glow = (c, d) => ({ s: 6, d, b: .004, c: (y, k) => hex(k === 2 ? 0x24124f : c) }); R.addMesh('lkA', Intro.solid(ar(1.17, 1.24, .06, 1.51), glow(0x3a26d6, .03))); R.addMesh('lkB', Intro.solid(ar(1.40, 1.41, .02, 2.05), glow(0x7a70a8, .008)));
    const disc = Array.from({ length: 64 }, (_, i) => [Math.cos(i * Math.PI / 32) * 1.15, Math.sin(i * Math.PI / 32) * 1.15]); R.addMesh('lkP', Intro.solid(at(disc), { s: 0, d: .15, b: .012, c: () => hex(0x17161e) })); R.addMesh('lkQ', Intro.solid(ar(1.155, 1.175, 0, 6.2831, 72), glow(0x7d55f5, .012)));
  }
  const q = HOLO[myHolo()]?.tall && !isShop() ? 1.22 : 1, y = PED + .95 * q; R.drawMesh('lkP', M4.trs(0, .15, 0, 1, 1, 1, -Math.PI / 2, 0, 0), WHITE3, 0); R.drawMesh('lkQ', M4.trs(0, .05, 0, 1, 1, 1, -Math.PI / 2, 0, 0), WHITE3, .7);
  for (let i = 0; i < 4; i++) R.drawMesh('lkA', M4.trs(0, y, -1.7, q, q, 1, 0, 0, t * .05 + i * Math.PI / 2), WHITE3, .55); for (let i = 0; i < 3; i++) R.drawMesh('lkB', M4.trs(0, y, -1.75, q, q, 1, 0, 0, -t * .03 + i * Math.PI * 2 / 3), WHITE3, .12);
}
function lobbyDraw(dt) {
  Mod.tick(); const f = !isShop() && HOLO[myHolo()]?.tall ? [1.0, 4.1, 0] : FOC[isShop() ? L.slot : 'all'], c = L.cam ||= f.slice(), k = 1 - Math.exp(-dt * 7); for (let i = 0; i < 3; i++) c[i] = lerp(c[i], f[i], k);
  if (!L.drag) { L.rot += L.vr * dt; L.vr *= Math.exp(-dt * 3); } const m = L.me ||= mkEnt('lob', { ground: true, alive: true, own: true }); Object.assign(m, { look: curLook(), w: curW(), x: 0, y: PED, z: 0, yaw: Math.PI - .22 + L.rot - c[2], pitch: Math.sin(G.t * 1.3) * .025, walk: 0 });
  const W = $('gl').clientWidth, pw = $('panel').offsetWidth; L.off = lerp(L.off, W > 640 && pw ? -Math.min(.64, (pw + 24) / W) : 0, 1 - Math.exp(-dt * 5)); const off = L.off;
  G.cam = { m: M4.trs(0, PED + c[0] + .08, c[1], 1, 1, 1, -.045, 0, 0), fov: .72, off };
  const seen = [], P = secOf(L.tab) === 'play' && Net.lobby && !Net.dead ? Net.lobby.peers() : []; for (const p of P) if (!p.sameTab && p.kind === 'viewer' && p.presence.srv === -1 && Array.isArray(p.presence.l) && seen.length < POS.length) seen.push(p);
  L.others = seen.map((p, i) => mkEnt(p.peer, { ground: true, pid: pidOf(p), look: cleanLook(p.presence.l), name: str(p.presence.n, 16) || tr('noname'), w: clamp(num(p.presence.w, 1) | 0, 0, WPN.length - 1), sk: num(p.presence.k, 0, 0, SKINS.length - 1) | 0, x: POS[i][0], y: 0, z: POS[i][1], yaw: Math.PI + POS[i][0] * -.14, pitch: Math.sin(G.t * 1.2 + i) * .03 }));
  R.lights = [{ x: -2.1, y: 2.1, z: -1.1, r: 5, c: [.55, .30, 1], k: 2.2 }, { x: 2.1, y: 2.1, z: -1.1, r: 5, c: [.55, .30, 1], k: 2.2 }, { x: 1.4, y: 2.3, z: 2.6, r: 6, c: [1, .97, 1], k: 1.1 }];
  R.frame(G.cam, G.t, () => { lobbyRing(G.t); drawChar(m, G.t); for (const o of L.others) drawChar(o, G.t); }, null);
}

// ---------- náhledy ----------
const TH = { helm: [1.61, .82], glass: [1.625, .5], armor: [1.13, 1.2], pants: [.48, 1.45], boots: [.06, .75] };
let thT = 0; Mod.fresh = () => { if (G.mode !== 'menu' || !isShop()) return; clearTimeout(thT); thT = setTimeout(() => { if (G.mode !== 'menu' || !isShop()) return; rethumb(); }, 260); };
function thumb(cv, s, i, v) {
  const bg = hex(0x2b2b37), px = 176; Mod.tmp = []; cv.width = cv.height = px;
  if (GEAR[s]) { const e = mkEnt('th', { ground: true, look: pf.look.slice(), w: -1, yaw: Math.PI - .45, prot: 0, th: s !== 'glass' }), q = GS.indexOf(s); if (s === 'glass') e.look[0] = 0; e.look[q * 2] = i; e.look[q * 2 + 1] = v; R.thumb(px, { m: M4.trs(0, TH[s][0] + .1, TH[s][1], 1, 1, 1, -.07, 0, 0), fov: .72 }, bg, () => drawChar(e, 0)); }
  else R.thumb(px, { m: M4.trs(1.72, .32, -.22, 1, 1, 1, -.17, HP, 0), fov: .72 }, bg, () => { const w = ARMS[s][i].w, z = RELIC[w]?.melee ? RELIC[w].th || .5 : 1; drawWeapon(w, z < 1 ? M4.trs(0, 0, -.2, z, z, z, -.95, .25, 0) : M4.trs(0, 0, 0, 1, 1, 1, 0, .25, 0), undefined, null, 0, v); });
  cv.getContext('2d').drawImage(R.cv, 0, 0); for (const k of Mod.tmp) R.dropMesh(k); Mod.tmp = null; // obarvené kopie pro stovky náhledů by jinak zaplnily paměť grafiky
}
const PIC = {}; // obrázky map vzniknou až po prvním vykreslení lobby
function arenaPics() {
  const go = i => { const id = ARENAS[i]; if (Intro.on) return void setTimeout(go, 500, i); if (!id) return; if (G.mode !== 'menu') return void setTimeout(go, 1500, i); loadMap(id); G.cam = { m: orbit(id, [.75, .9, .5, .62, .3][i]), fov: id === 'portal' || id === 'divadlo' ? 1.05 : .8 }; R.lights = []; mapLights(); R.frame(G.cam, 3, () => drawWorldDyn(0), null);
    const c = PIC[id] = el('canvas'), w = R.cv.width, h = R.cv.height, k = Math.max(208 / w, 120 / h); c.width = 208; c.height = 120; c.getContext('2d').drawImage(R.cv, (208 - w * k) / 2, (120 - h * k) / 2, w * k, h * k); document.querySelectorAll('.srv').forEach(srvPic); loadMap('satna'); R.lights = []; lobbyDraw(0); setTimeout(go, 60, i + 1); }; setTimeout(go, 250, 0);
}
const srvPic = b => { const p = PIC[srvOf(+b.dataset.id).map]; if (p) b.firstChild.getContext('2d').drawImage(p, 0, 0); };

// ---------- seznam serverů ----------
// nahoře ty, kde někdo hraje; servery založené hráči zmizí, když z nich odejde poslední
function srvRows() { const P = srvPeople(), ids = [...new Set([...P.keys(), ...SRVTXT.keys()])], n = i => P.get(i)?.length || 0; const ar = i => srvOf(i).arms ? 0 : 1; return ids.filter(i => L.gm === 'all' || srvOf(i).mode === L.gm).sort((a, b) => n(b) - n(a) || ar(a) - ar(b) || a - b).map(id => ({ id, who: P.get(id) || [] })); }
const srvBest = () => { const r = srvRows().find(r => r.who.length && r.who.length < MAXP); if (r) return r.id; const g = L.gm, ok = i => i < PERM && (g === 'all' || srvOf(i).mode === g); return ok(pf.srv) ? pf.srv : PERM_KIND.findIndex((_, i) => ok(i)); };
function srvList() {
  const rows = srvRows(), sig = JSON.stringify([LANG, L.gm, rows]), B = $('srvs'); $('goto').textContent = tr('quick', srvOf(srvBest()).name); if (B._s === sig) return; B._s = sig; const old = new Map([...B.children].map(b => [+b.dataset.id, b]));
  rows.forEach((r, i) => {
    const s = srvOf(r.id), n = r.who.length; let b = old.get(r.id); old.delete(r.id);
    if (!b) { b = el('button', 'srv'); b.type = 'button'; b.dataset.id = r.id; const c = el('canvas'), t = el('span', 'tx'); c.width = 208; c.height = 120; t.append(el('b'), el('span'), el('em')); b.append(c, t, el('i')); srvPic(b); b.onclick = () => start(r.id); }
    const [nm, md, who] = b.children[1].children; nm.textContent = s.name; md.textContent = tr(GOK[s.mode], s.mapName); who.textContent = r.who.slice(0, 4).join(', ') + (n > 4 ? '…' : ''); who.hidden = !n;
    b.lastChild.textContent = n >= MAXP ? tr('full') : n ? n + '/' + MAXP : tr('bots'); b.classList.toggle('live', !!n); b.disabled = n >= MAXP; if (B.children[i] !== b) B.insertBefore(b, B.children[i] || null);
  }); for (const b of old.values()) b.remove();
  document.querySelectorAll('#mkkind button').forEach((b, i) => { b.textContent = tr(GOK[i % 3], tr('map.' + ARENAS[i / 3 | 0])); b.hidden = L.gm !== 'all' && i % 3 !== L.gm; });
  document.querySelectorAll('#modes button').forEach(b => { b.ariaPressed = b.dataset.m === String(L.gm); b.lastChild.textContent = tr('gm.' + b.dataset.m); }); $('gmi').textContent = tr('gmi.' + L.gm); $('gmi').hidden = L.gm === 'all';
}

// ---------- panel ----------
function wallet() { document.querySelectorAll('.wallet').forEach(e => e.textContent = rich ? '∞' : pf.coins.toLocaleString(loc())); $('lvl').textContent = tr('level', level()); $('who').textContent = cfg.nick; }
const wStat = w => { const W = WPN[w], d = W.dmg * (W.n || 1) * (W.burst || 1); return [[tr('st.dmg'), d / 95], [tr('st.rate'), Math.min(1, .11 / W.rate + .08)], [tr('st.range'), W.range ? W.range / 40 : W.reach ? W.reach / 60 : W.proj && !W.zoom ? (W.proj.r ? .45 : .6) : W.fall ? .3 : W.zoom ? 1 : W.spr > .015 ? .55 : .7]]; };
const typeOf = (s, i) => (GEAR[s] ? GEAR[s][i] : WPN[ARMS[s][i].w]).type;
const nameOf = (s, i) => GEAR[s] ? GEAR[s][i].n : WPN[ARMS[s][i].w].name;
const worn = s => { const n = GS.indexOf(s) * 2, w = pf.lo[WS.indexOf(s)]; return GEAR[s] ? { s, i: pf.look[n], v: isSet(s, pf.look[n]) ? pf.look[n + 1] % 5 : vars(s, pf.look[n]) > 1 ? pf.look[n + 1] : 0 } : { s, i: ARMS[s].findIndex(a => a.w === w), v: pf.sk[w] || 0 }; };
function wear({ s, i, v }) { const n = GS.indexOf(s) * 2; if (GEAR[s]) { pf.look[n] = i; if (vars(s, i) > 1) pf.look[n + 1] = v; } else { const w = ARMS[s][i].w; pf.lo[WS.indexOf(s)] = w; pf.sk[w] = v; } savePf(); lobbyHello(); }
const same = (a, b) => a.s === b.s && a.i === b.i && a.v === b.v, selOf = s => L.prev || worn(s);
function pick(c) { if (hasV(c.s, c.i, c.v)) { L.prev = null; if (!same(worn(c.s), c)) wear(c); } else L.prev = c; Snd.start(); Snd.play('sw', .6); marks(); }
const varName = (s, i, v) => ARMS[s] ? v ? SKINTXT[v][LANG] : '' : isSet(s, i) ? PALTXT[v][LANG] : vars(s, i) > 1 ? COLTXT[v][LANG] : '', fullName = c => { const v = varName(c.s, c.i, c.v); return nameOf(c.s, c.i) + (v ? ' – ' + v : ''); };
// obrázek karty se kreslí, až když je vidět; seznam jich má stovky
const seeing = new Set(); let seeT = 0;
const paintCards = all => { let n = 0; for (const c of seeing) if ((all || !c._ok) && c.isConnected && n < 60) { const q = c._c; thumb(c, q.s, q.i, q.v); c._ok = 1; n++; } if (n) lobbyDraw(0); }, rethumb = () => { document.querySelectorAll('#grid canvas').forEach(c => c._ok = 0); paintCards(); };
const seer = new IntersectionObserver(L => { for (const e of L) e.isIntersecting ? seeing.add(e.target) : seeing.delete(e.target); clearTimeout(seeT); seeT = setTimeout(() => { if (G.mode === 'menu' && isShop()) paintCards(); }, 30); }, { rootMargin: '160px' });
function marks() {
  const s = L.slot, sel = selOf(s), wn = worn(s), p = L.prev, B = $('buy'); document.querySelectorAll('#grid button').forEach((b, n) => { const c = L.cards[n], o = b.querySelector('i'), h = hasV(c.s, c.i, c.v); b.ariaPressed = same(c, sel); o.className = h ? '' : 'coin'; o.textContent = h ? tr(same(c, wn) ? 'on' : 'have') : priceV(c.s, c.i, c.v).toLocaleString(loc()); });
  B.hidden = !p; if (p) { const c = priceV(p.s, p.i, p.v), miss = rich ? 0 : c - pf.coins; B.disabled = miss > 0; B.textContent = miss > 0 ? tr('missing', fullName(p), miss.toLocaleString(loc())) : tr('buy', fullName(p), c.toLocaleString(loc())); }
  const S = $('stats'); S.textContent = ''; S.hidden = !ARMS[s]; if (ARMS[s]) for (const [n, v] of wStat(ARMS[s][sel.i].w)) { const r = el('div'), q = el('span', 'bar'), f = el('i'); f.style.width = clamp(v, .04, 1) * 100 + '%'; q.append(f); r.append(el('span', '', n), q); S.append(r); }
}
function setTab(t) {
  L.tab = t; L.prev = null; L.flt = -1; if (t === 'gear' && !GEAR[L.slot]) L.slot = 'helm'; if (t === 'arms' && !ARMS[L.slot]) L.slot = 'prim'; L.rot = L.vr = 0; document.querySelectorAll('#tabs button').forEach(b => b.ariaPressed = b.dataset.t === t); for (const [k, id] of [['play', 'tplay'], ['people', 'tpeople'], ['stats', 'tstat'], ['chat', 'tchat'], ['holo', 'tholo'], ['top', 'ttop'], ['mis', 'tmis'], ['set', 'tset']]) $(id).hidden = t !== k; $('tshop').hidden = !isShop(); $('hwarn').hidden = !(t === 'gear' && myHolo()); if (t === 'holo') $('tholo')._s = 0; $('chatf').hidden = t !== 'chat';
  const sec = secOf(t); $('panel').hidden = !sec; $('menu').classList.toggle('sec', !!sec); document.querySelectorAll('#nav [data-s]').forEach(b => b.ariaPressed = b.dataset.s === sec); if (sec) $('ptit').textContent = tr('nav.' + sec); $('go').hidden = !!sec && sec !== 'play';
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('off', !sec || !SEC[sec].includes(b.dataset.t))); $('tabs').hidden = !sec || SEC[sec].length < 2; $('ptit').hidden = !$('tabs').hidden;
  if (isShop()) shop(); else $('buy').hidden = true; if (t === 'chat') Soc.unread = 0; if (t === 'stats') statUi(); misRoll(); misUi(); $('panel').classList.toggle('wide', t === 'top'); if (t === 'top') { topAsk(); topUi(); } if (t === 'people') { $('tpeople')._s = 0; peopleUi(); } chatUi(); holoUi(); if (t === 'chat') $('clog').scrollTop = 1e6; }
const seq_ = n => Array.from({ length: n }, (_, i) => i);
// Výstroj a Zbraně ukazují, co jde koupit; vlastněné věci jsou v Inventáři
function shop() {
  const T = $('slots'); T.textContent = ''; for (const s of L.tab === 'gear' ? GS : L.tab === 'arms' ? WS : [...WS, ...GS]) { const b = el('button', '', tr('slot.' + s)); b.type = 'button'; b.ariaPressed = s === L.slot; b.onclick = () => { L.slot = s; L.prev = null; L.flt = -1; L.rot = L.vr = 0; shop(); }; T.append(b); }
  const inv = L.tab === 'inv', s = L.slot, F = $('flt'), D = $('grid'); F.textContent = ''; const styl = GEAR[s] ? TEMA.map((t, k) => [-10 - k, t[LANG]]).filter(([v]) => GEAR[s].some((_, i) => temaOf(s, i) === -10 - v && hasV(s, i, 0) === inv)) : [], bere = i => L.flt === -1 || L.flt === i || L.flt <= -10 && temaOf(s, i) === -10 - L.flt; for (const [v, n] of [[-1, tr('flt.all')], ...styl, ...items(s).map((_, i) => [i, nameOf(s, i)]).filter(([i]) => seq_(vars(s, i)).some(v => hasV(s, i, v) === inv))]) { const o = el('option', '', n); o.value = v; F.append(o); } F.value = L.flt; F.ariaLabel = tr('flt.all'); F.onchange = () => { L.flt = +F.value; L.prev = null; shop(); };
  D.textContent = ''; seeing.clear(); seer.disconnect(); L.cards = []; seq_(items(s).length).sort((a, b) => isKol(s, b) - isKol(s, a) || a - b).forEach(i => { if (bere(i)) for (let v = 0; v < vars(s, i); v++) if (hasV(s, i, v) === inv) L.cards.push({ s, i, v }); }); $('none').hidden = L.cards.length > 0; $('fl').hidden = F.options.length < 3;
  for (const q of L.cards) { const b = el('button'), c = el('canvas'), n = varName(s, q.i, q.v); b.type = 'button'; c._c = q; b.append(c, el('b', '', nameOf(s, q.i)), el('span', 'vn', n || (isKol(s, q.i) ? TEMA[temaOf(s, q.i)][LANG] : tr('orig'))), el('span', 'ty', typeOf(s, q.i)), el('i')); if (itemFx(s, q.i) || ARMS[s] && SKINS[q.v][8]) b.append(el('span', 'lit', tr('lit'))); b.onclick = () => pick(q); D.append(b); seer.observe(c); } lobbyDraw(0); marks();
}
function menu() {
  $('nick').value = cfg.nick; wallet(); netLabel(); showPay($('lastpay'));
  setTab(L.tab);
}
function lobby() { G.mode = 'menu'; reset(); G.me = null; loadMap('satna'); L.cam = null; }
// číslo u Hrát: mise k vyzvednutí a nepřečtené zprávy
function navBadge() { const n = misReady() + Soc.unread, b = $('navn'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
function wireLobby() {
  document.querySelectorAll('#nav [data-s]').forEach(b => b.onclick = () => { const s = b.dataset.s; Snd.start(); Snd.play('sw', .5); if (secOf(L.tab) === s) return setTab('home'); setTab(SEC[s].find(t => !document.querySelector(`#tabs [data-t=${t}]`)?.hidden)); });
  $('back').onclick = () => setTab('home'); addEventListener('keydown', e => { if (e.code === 'Escape' && G.mode === 'menu' && $('intro').hidden && !document.querySelector('dialog[open]')) setTab('home'); });
  document.querySelectorAll('#modes button').forEach(b => b.onclick = () => { const m = b.dataset.m; L.gm = m === 'all' ? m : +m; srvList(); });
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setTab(b.dataset.t)); $('mksrv').onclick = () => { const k = $('mkkind'); k.hidden = !k.hidden; $('mksrv').ariaExpanded = !k.hidden; }; document.querySelectorAll('#mkkind button').forEach((b, i) => b.onclick = () => { $('mkkind').hidden = true; start(newSrv(i)); });
  $('hoff').onclick = () => holoAsk('equip', '');
  $('buy').onclick = () => { const p = L.prev; if (!p || hasV(p.s, p.i, p.v)) return; const c = priceV(p.s, p.i, p.v); if (!pays(c)) return; take(c); if (ARMS[p.s]) { pf.own[ownKey(p.s, p.i)] = 1; if (p.v) pf.own[skKey(ARMS[p.s][p.i].w, p.v)] = 1; } else pf.own[isSet(p.s, p.i) ? setKey(p.s, p.i, p.v) : ownKey(p.s, p.i)] = 1; L.prev = null; wear(p); Snd.start(); Snd.play('kill', .8); note(tr('inv.got', fullName(p))); const y = $('tshop').parentNode.scrollTop; if (!L.cards.some(q => !hasV(q.s, q.i, q.v))) L.flt = -1; shop(); $('tshop').parentNode.scrollTop = y; };
  const c = $('gl'); c.addEventListener('pointerdown', e => { if (G.mode === 'menu') { L.drag = 1; L.px = e.clientX; L.vr = 0; try { c.setPointerCapture(e.pointerId); } catch { } } }); c.addEventListener('pointermove', e => { if (L.drag) { const d = (e.clientX - L.px) * .011; L.px = e.clientX; L.rot += d; L.vr = d * 40; } }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => L.drag = 0);
  const p = store.get('pend', null); if (p) { G.st = Object.assign(newSt(), Object.fromEntries(Object.keys(newSt()).map(k => [k, int(p[k])]))); if (!p.ar) G.playT = int(p.tm); /* odehraný čas ze zápasu, který skončil zavřením okna */ settle(false); }
}
boot();
