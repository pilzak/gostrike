// Holo skiny na celé tělo jen pro adminy. Kdo má co na sobě říká výhradně server (viz holo.go),
// hra tady jen kreslí. Uložená výstroj hráče se nemění, po sundání skinu se zase ukáže.
'use strict';
// sl: kosti ruky [rameno, předloktí, dlaň] pro levou (-1) a pravou (1) stranu
const HOLO = {
  fox: { k: 'fox', c: 0x6b4630, sl: { '-1': ['foxUp', 'foxFore', 'foxHand'], 1: ['foxUp', 'foxFore', 'foxHand'] }, sh: .18, leg: .086, bits: [0xc9a97c, 0xb9561c, 0x6b4630] },
  zombie: { k: 'zom', c: 0x3d4741, sl: { '-1': ['zomUpC', 'zomForeC', 'zomHandC'], 1: ['zomUp', 'zomFore', 'zomHand'] }, sh: .212, leg: .108, bits: [0x5c6852, 0x3d4741, 0x68747a] }
};
const HoloNet = window.HoloNet ||= { on: {}, own: null, cb: null, send: null };
const holoOwn = (pid, k) => !!HoloNet.own?.[pid]?.includes(k), myHolo = () => HOLO[HoloNet.on[myPid()]] ? HoloNet.on[myPid()] : null;
const holoOf = e => e.bot || e.th ? null : HOLO[e.own || e.id === 'me' ? myHolo() : verified(e.pid || 'g:') ? HoloNet.on[e.pid] : null] || null;

// ---------- ocas a uši: jemná pružina, která reaguje na otáčení, běh a skok ----------
const holoDyn = new WeakMap();
function holoSway(e, t) {
  let q = holoDyn.get(e); if (!q) { q = { t, yaw: e.yaw, a: 0, av: 0, b: 0, bv: 0, ph: Math.random() * 6 }; holoDyn.set(e, q); } const dt = clamp(t - q.t, 0, .05), sp = Math.min(1, Math.hypot(e.vx, e.vz) / 6); q.t = t;
  if (dt > 0) { let d = (e.yaw - q.yaw) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; q.yaw = e.yaw; const ta = clamp(-d / dt * .09, -.9, .9), tb = e.ground ? -sp * .2 : clamp(e.vy * .09, -.55, .55); q.av += ((ta - q.a) * 90 - q.av * 11) * dt; q.a = clamp(q.a + q.av * dt, -1, 1); q.bv += ((tb - q.b) * 80 - q.bv * 10) * dt; q.b = clamp(q.b + q.bv * dt, -.7, .7); }
  q.sp = sp; return q;
}
function foxTail(U, e, t, D) {
  const q = holoSway(e, t), w = 2 + q.sp * 5, amp = .05 + q.sp * .035; let X = M4.mul(U, M4.trs(0, .96, .115, 1, 1, 1, .55 + q.b * .6, q.a * .25, 0));
  for (let i = 0; i < 7; i++) { D('foxTail' + i, X); const u = i / 6; X = M4.mul(X, M4.trs(0, 0, .08, 1, 1, 1, (i < 1 ? -.1 : i < 4 ? -.42 : i < 5 ? -.1 : .2) + q.b * .22 + Math.sin(t * w * .7 + q.ph - i * .6) * .03, q.a * .22 + Math.sin(t * w + q.ph - i * .75) * amp * (1 + u), 0)); }
}
function foxEars(H, e, t, D) {
  const q = holoSway(e, t); for (const s of [-1, 1]) { const f = Math.max(0, Math.sin(t * .83 + s * 1.7 + q.ph)) ** 40 * Math.sin(t * 34) * .22, back = q.sp * .22 + Math.abs(q.b) * .25 + Math.sin(t * 1.7 + s) * .025; D('foxEar', M4.mul(H, M4.mul(M4.trs(s * .068, .298, .026, 1, 1, 1, back, 0, -s * (.2 + f + q.a * .12 * s)), M4.trs(0, 0, 0, s, 1, .72)))); }
}
function holoExtra(ho, U, H, e, t, D, em, far) {
  if (ho.k === 'fox') { foxEars(H, e, t, D); foxTail(U, e, t, D); return; }
  const p = .72 + .28 * Math.sin(t * 2.6) * Math.sin(t * 1.1 + 1) + (e.flash > 0 ? .2 : 0); Mod.draw('zomCore', U, [1 * p, .2 * p, .11 * p], em, far);
  for (const z of [-.2, .25]) { const g = M4.point(U, 0, 1.325, z); R.particle(g[0], g[1], g[2], .1 * p + .03, .5 * p, .07 * p, .03 * p, 0); }
}


// ---------- záložka Holo: vidí ji jen majitel a admini, o každém kliknutí rozhodne server ----------
const holoAsk = (a, k, id) => HoloNet.send?.({ a, k, id });

function holoPic(cv, k) {
  const px = 240; cv.width = cv.height = px; const e = mkEnt('hp', { ground: true, own: true, w: -1, yaw: Math.PI - .5, prot: 0, holo: HOLO[k] });
  R.thumb(px, { m: M4.trs(0, 1.0, 2.75, 1, 1, 1, -.02, 0, 0), fov: .72 }, hex(0x222a36), () => drawChar(e, 1.2)); cv.getContext('2d').drawImage(R.cv, 0, 0);
}
function holoUi() {
  const role = Soc.staff.size ? myRole() : null, T = document.querySelector('#tabs [data-t=holo]'); T.hidden = !role || !HoloNet.own; if (T.hidden && L.tab === 'holo') return setTab('play'); if (G.mode !== 'menu' || L.tab !== 'holo') return;
  const B = $('tholo'), me = myPid(), on = HoloNet.on[me], sig = JSON.stringify([LANG, role, on, HoloNet.own[me], !!Mod.wk]); if (B._s === sig) return; B._s = sig; B.textContent = ''; const h = el('div', 'shead'); h.append(el('h2', '', 'Holo'), badge(role)); B.append(h, el('p', 'mute', tr('h.info')));
  for (const k in HOLO) {
    const own = holoOwn(me, k), C = el('div', 'hcard' + (on === k ? ' on' : '')), c = el('canvas'), t = el('div'); c.dataset.k = k; t.append(el('h3', '', tr('h.' + k)), el('p', 'mute', tr('h.' + k + '.d')));
    const btn = (key, f, cl) => { const b = el('button', 'act ' + (cl || ''), tr(key)); b.type = 'button'; b.onclick = () => { Snd.start(); Snd.play('sw', .6); f(); }; t.append(b); };
    if (own) { if (on === k) btn('h.off', () => holoAsk('equip', '')); else btn('h.on', () => holoAsk('equip', k), 'gold'); } else if (role === 'owner' && k !== 'fox') btn('h.take', () => holoAsk('grant', k, me), 'gold'); else t.append(el('p', 'hno', tr(k === 'fox' ? 'h.only' : 'h.none')));
    C.append(c, t); B.append(C); holoPic(c, k);
  } lobbyDraw(0);
}
let holoPt = 0; function holoFresh(k) { if (!/^(fox|zom)/.test(k) || L.tab !== 'holo' || G.mode !== 'menu') return; clearTimeout(holoPt); holoPt = setTimeout(() => { if (L.tab !== 'holo' || G.mode !== 'menu') return; document.querySelectorAll('#tholo canvas').forEach(c => holoPic(c, c.dataset.k)); lobbyDraw(0); }, 300); } // jemná síť je hotová, překresli náhled
// tlačítko v detailu hráče
function holoGrantBtn(p, btn) {
  const r = myRole(), t = roleOf(p.pid); if (!r || !t || t === 'owner' || !HoloNet.own || p.pid === myPid()) return null; const has = holoOwn(p.pid, 'zombie'); return btn(has ? 'h.rem' : 'h.give', () => holoAsk(has ? 'revoke' : 'grant', 'zombie', p.pid), has ? 'red' : '');
}
// hrubé sítě nasazených skinů se připraví po jedné předem, ať hra při prvním setkání neškubne
let holoWT = 0; function holoWarm() { clearTimeout(holoWT); const ks = new Set(Object.values(HoloNet.on).map(k => HOLO[k]?.k)), k = Models.PARTS.find(k => ks.has(k.slice(0, 3)) && !R.mesh.has(k + '~')); if (!k) return; R.addMesh(k + '~', Models.buildPart(k, 1)); holoWT = setTimeout(holoWarm, 60); }
const holoMsg = no => { if (no) { note(tr('h.no.' + no)); return; } clearTimeout(holoWT); holoWT = setTimeout(holoWarm, 400); holoUi(); peopleUi(); if (G.mode === 'menu' && isShop()) $('hwarn').hidden = !myHolo(); };
