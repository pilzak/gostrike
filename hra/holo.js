// Holo skiny na celé tělo jen pro adminy. Kdo má co na sobě říká výhradně server (viz holo.go),
// hra tady jen kreslí. Uložená výstroj hráče se nemění, po sundání skinu se zase ukáže.
'use strict';
// bits: barvy jisker po smrti; sh, leg stejné jako v tools/<skin>.js
const HOLO = {
  fox: { k: 'fox', sh: .172, leg: .085, bits: [0xd9c3a0, 0xc85a16, 0x5b3622] },
  zombie: { k: 'zombie', sh: .205, leg: .1, bits: [0x5c6852, 0x3d4741, 0xff3a22] }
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
// skin, který hráč má a je už stažený; do té doby se kreslí obyčejná postava bez výstroje
const holoReady = e => { const ho = e.holo || holoOf(e); return ho && Skin.get(ho.k) ? ho : null; };
const rotX = (a, b, r) => M4.mul(a, M4.trs(0, 0, 0, 1, 1, 1, ...r)), restB = (s, i, p) => M4.mul(s.inv[p], s.bind[i]);
function holoExtra(ho, sk, M, U, H, e, t) {
  const s = Skin.get(ho.k), q = holoSway(e, t); if (ho.k === 'fox') {
    const w = 1.7 + q.sp * 5, amp = .045 + q.sp * .03; let X = M4.mul(U, restB(s, 13, 1)); // kosti ocasu: klidový oblouk z modelu + vlnění a pružina
    for (let i = 0; i < 7; i++) { if (i) X = M4.mul(X, restB(s, 13 + i, 12 + i)); const u = i / 6; X = rotX(X, 0, [q.b * (i ? .16 : .5) + q.sp * .06 + Math.sin(t * w * .7 + q.ph - i * .55) * .035, q.a * .2 + Math.sin(t * w + q.ph - i * .7) * amp * (1 + u), 0]); sk[13 + i] = X; }
    for (const d of [-1, 1]) { const f = Math.max(0, Math.sin(t * .83 + d * 1.7 + q.ph)) ** 40 * Math.sin(t * 34) * .2, back = q.sp * .2 + Math.abs(q.b) * .25 + Math.sin(t * 1.7 + d) * .025; sk[d < 0 ? 20 : 21] = rotX(M4.mul(H, restB(s, d < 0 ? 20 : 21, 2)), 0, [back, 0, -d * f - q.a * .1]); }
    for (let i = 0; i < 3; i++) { const a = t * .9 + i * 2.094 + q.ph, r = .47 + .04 * Math.sin(t * 1.3 + i), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.12 + .13 * Math.sin(t * 1.1 + i * 2.1), P = M4.point(M, x, y, z); foxfire(P, t + i * 3.7); } // liščí ohně
  } else for (let i = 0; i < 4; i++) { const L = i & 1, d = i & 1 ? 1 : -1, j = i >> 1, p = j ? 13 + (i - 2) : 1; // šosy kabátu
    const X = M4.mul(sk[p], restB(s, 13 + i, p)), sw = Math.sin(t * (1.5 + q.sp * 7) + q.ph + d + j) * (.03 + q.sp * .05); sk[13 + i] = rotX(X, 0, [q.sp * (j ? .22 : .5) - q.b * (j ? .3 : .55) + sw + (j ? .02 : .04), 0, q.a * .25 + d * sw * .4]); }
}
function foxfire(P, t) { for (let j = 0; j < 7; j++) { const u = (t * .9 + j / 7) % 1, k = 1 - u, w = Math.sin(t * 5 + j * 2) * .018 * u; R.particle(P[0] + w, P[1] + u * .13, P[2] + w, .042 * k + .008, .42 * k, .13 * k * k, .75 * k, 0); } R.particle(...P, .034, .8, .62, 1, 0); R.particle(...P, .13, .13, .04, .26, 0); }
// ---- ruka se dvěma klouby; zkrut zápěstí se rozloží po předloktí, aby se rukáv nezaškrtil ----
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nrm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
function swingTo(P0, a, b, at) { // nejkratší otočení matice tak, aby osa a mířila do b; počátek v at
  const c = v3.dot(a, b), k = 1 / (1 + Math.max(c, -.995)), [x, y, z] = v3.cross(a, b), Rm = [c + k * x * x, k * x * y + z, k * x * z - y, 0, k * x * y - z, c + k * y * y, k * y * z + x, 0, k * x * z + y, k * y * z - x, c + k * z * z, 0, 0, 0, 0, 1], q = new Float32Array(P0); q[12] = q[13] = q[14] = 0; const o = M4.mul(Rm, q); o[12] = at[0]; o[13] = at[1]; o[14] = at[2]; return o;
}
const axY = m => v3.nrm([-m[4], -m[5], -m[6]]);
function twist(A, Bm) { // o kolik je dlaň stočená proti předloktí
  const y = axY(A), za = [A[8], A[9], A[10]], zb = [Bm[8], Bm[9], Bm[10]], p = v => { const d = v3.dot(v, y); return v3.nrm(v.map((q, i) => q - y[i] * d)); }, a = p(za), b = p(zb); return Math.atan2(v3.dot(v3.cross(a, b), y.map(v => -v)), v3.dot(a, b));
}
function holoFore(sk, base, E, W, zh, s) { const i = s < 0 ? 0 : 1, d = v3.nrm(v3.sub(W, E)), F = swingTo(base, axY(base), d, E), Hn = boneM([W[0] + (E[0] - W[0]) * .06, W[1] + (E[1] - W[1]) * .06, W[2] + (E[2] - W[2]) * .06], [W[0] + d[0], W[1] + d[1], W[2] + d[2]], zh, 1); sk[11 + i] = Hn; sk[9 + i] = M4.mul(F, M4.trs(0, 0, 0, 1, 1, 1, 0, twist(F, Hn) * .5, 0)); }
function holoArm(sk, U, S, T, pole, zh, s) {
  let n = v3.sub(T, S), d = Math.hypot(...n) || 1; n = n.map(v => v / d); d = clamp(d, .1, UPL + FOL - .004); const a = (UPL * UPL - FOL * FOL + d * d) / (2 * d), h = Math.sqrt(Math.max(0, UPL * UPL - a * a)), k = v3.dot(pole, n), p = v3.nrm(pole.map((v, i) => v - n[i] * k)), E = S.map((v, i) => v + n[i] * a + p[i] * h), W = S.map((v, i) => v + n[i] * d), i = s < 0 ? 0 : 1, K = sk.ho, B0 = M4.mul(U, restB(K, 7 + i, 1));
  sk[7 + i] = swingTo(B0, axY(B0), v3.nrm(v3.sub(E, S)), S); holoFore(sk, sk[7 + i], E, W, zh, s);
}
function holoDraw(e, sk) {
  const ho = holoReady(e), cm = G.cam?.m, d = G.mode === 'play' && cm ? Math.hypot(e.x - cm[12], e.y + 1 - cm[13], e.z - cm[14]) : 0, t = G.t; Skin.draw(ho.k, sk, { team: teamCol(e), lod: d > 9 || !(cfg.q > 0) ? 1 : 0, em: now() < e.prot ? .22 + .15 * Math.sin(t * 14) : 0, pulse: .75 + .4 * Math.sin(t * 2.6) * Math.sin(t * 1.1 + 1) + (e.flash > 0 ? .3 : 0) });
}
// ruce v pohledu z očí: paže se natáhne za loket mimo obraz
function holoView(e) { const ho = holoReady(e), K = Skin.get(ho.k); return { arm(E, W, zh, s) { const sk = [], i = s < 0 ? 0 : 1, d = v3.nrm(v3.sub(W, E)), z = boneM(E, W, zh, 1), S = E.map((v, j) => v - d[j] * UPL); sk[0] = M4.trs(0, -50, 0); holoFore(sk, z, E, W, zh, s); sk[7 + i] = new Float32Array(sk[9 + i]); sk[7 + i].set(S, 12); Skin.draw(ho.k, sk, { team: teamCol(e), arm: s, pulse: .75 + .35 * Math.sin(G.t * 2.6) }); } }; }

// ---------- záložka Holo: vidí ji jen majitel a admini, o každém kliknutí rozhodne server ----------
const holoAsk = (a, k, id) => HoloNet.send?.({ a, k, id });

function holoPic(cv, k) {
  const px = 240; cv.width = cv.height = px; const e = mkEnt('hp', { ground: true, own: true, w: -1, yaw: Math.PI - .5, prot: 0, holo: HOLO[k] }); if (!Skin.get(HOLO[k].k)) return;
  R.thumb(px, { m: M4.trs(0, 1.0, 2.75, 1, 1, 1, -.02, 0, 0), fov: .72 }, hex(0x222a36), () => drawChar(e, 1.2)); cv.getContext('2d').drawImage(R.cv, 0, 0);
}
function holoUi() {
  const role = Soc.staff.size ? myRole() : null, T = document.querySelector('#tabs [data-t=holo]'); T.hidden = !role || !HoloNet.own; if (T.hidden && L.tab === 'holo') return setTab('play'); if (G.mode !== 'menu' || L.tab !== 'holo') return;
  const B = $('tholo'), me = myPid(), on = HoloNet.on[me], sig = JSON.stringify([LANG, role, on, HoloNet.own[me], 1]); if (B._s === sig) return; B._s = sig; B.textContent = ''; const h = el('div', 'shead'); h.append(el('h2', '', 'Holo'), badge(role)); B.append(h, el('p', 'mute', tr('h.info')));
  for (const k in HOLO) {
    const own = holoOwn(me, k), C = el('div', 'hcard' + (on === k ? ' on' : '')), c = el('canvas'), t = el('div'); c.dataset.k = k; t.append(el('h3', '', tr('h.' + k)), el('p', 'mute', tr('h.' + k + '.d')));
    const btn = (key, f, cl) => { const b = el('button', 'act ' + (cl || ''), tr(key)); b.type = 'button'; b.onclick = () => { Snd.start(); Snd.play('sw', .6); f(); }; t.append(b); };
    if (own) { if (on === k) btn('h.off', () => holoAsk('equip', '')); else btn('h.on', () => holoAsk('equip', k), 'gold'); } else if (role === 'owner' && k !== 'fox') btn('h.take', () => holoAsk('grant', k, me), 'gold'); else t.append(el('p', 'hno', tr(k === 'fox' ? 'h.only' : 'h.none')));
    C.append(c, t); B.append(C); holoPic(c, k);
  } lobbyDraw(0);
}
// tlačítko v detailu hráče
function holoGrantBtn(p, btn) {
  const r = myRole(), t = roleOf(p.pid); if (!r || !t || t === 'owner' || !HoloNet.own || p.pid === myPid()) return null; const has = holoOwn(p.pid, 'zombie'); return btn(has ? 'h.rem' : 'h.give', () => holoAsk(has ? 'revoke' : 'grant', 'zombie', p.pid), has ? 'red' : '');
}
// model se stáhne hned, jak ho má někdo na sobě
function holoWarm() { for (const k of Object.values(HoloNet.on)) if (HOLO[k]) Skin.get(HOLO[k].k); }
Skin.fresh = () => { $('tholo')._s = 0; holoUi(); if (G.mode === 'menu') lobbyDraw(0); };
const holoMsg = no => { if (no) { note(tr('h.no.' + no)); return; } holoWarm(); holoUi(); peopleUi(); if (G.mode === 'menu' && isShop()) $('hwarn').hidden = !myHolo(); };
