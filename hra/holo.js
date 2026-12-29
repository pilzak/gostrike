// Holo skiny na celé tělo: liška majitele, zombie za coiny, temný rytíř pro Top 5 žebříčku. Kdo má co na sobě říká výhradně server (viz holo.go),
// hra tady jen kreslí. Uložená výstroj hráče se nemění, po sundání skinu se zase ukáže.
'use strict';
// bits: barvy jisker po smrti; sh, leg stejné jako v tools/<skin>.js
const HOLO = {
  fox: { k: 'fox', sh: .172, leg: .085, bits: [0xd9c3a0, 0xc85a16, 0x5b3622] },
  zombie: { k: 'zombie', sh: .205, leg: .1, bits: [0x5c6852, 0x3d4741, 0xff3a22] },
  knight: { k: 'knight', sh: .21, leg: .102, bits: [0x1b1d27, 0x5a1cc0, 0xff2414], tall: 1 },
  puppet: { k: 'puppet', sh: .178, leg: .1, bits: [0xd8c8a8, 0x8a5f42, 0x7a2230], tall: 1, gait: (...a) => puppetGait(...a) },
  crawler: { k: 'crawler', sh: .2, leg: .1, bits: [0x15161c, 0x2c2f3a, 0xb9c4b2], tall: 1, crawl: 1, gait: (...a) => crawlGait(...a) },
  crawlerf: { k: 'crawlerf', sh: .166, leg: .098, bits: [0x15161c, 0x2c2f3a, 0xe08a1c], tall: 1, crawl: 1, gait: (...a) => crawlGait(...a) }
};
const HoloNet = window.HoloNet ||= { on: {}, own: null, cb: null, send: null };
const holoOwn = (pid, k) => !!HoloNet.own?.[pid]?.includes(k), myHolo = () => HOLO[HoloNet.on[myPid()]] ? HoloNet.on[myPid()] : null;
const holoOf = e => e.bot || e.th ? null : HOLO[e.own || e.id === 'me' ? myHolo() : verified(e.pid || 'g:') ? HoloNet.on[e.pid] : null] || null;

// ---------- ocas a uši: jemná pružina, která reaguje na otáčení, běh a skok ----------
const holoDyn = new WeakMap();
function holoSway(e, t) {
  let q = holoDyn.get(e); if (!q) { q = { t, yaw: e.yaw, a: 0, av: 0, b: 0, bv: 0, ph: Math.random() * 6 }; holoDyn.set(e, q); } const dt = clamp(t - q.t, 0, .05), sp = Math.min(1, Math.hypot(e.vx, e.vz) / 6); q.t = t;
  if (dt > 0) { let d = (e.yaw - q.yaw) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; q.yaw = e.yaw; const ta = clamp(-d / dt * .09, -.9, .9), tb = e.ground ? -sp * .2 : clamp(e.vy * .09, -.55, .55); q.av += ((ta - q.a) * 90 - q.av * 11) * dt; q.a = clamp(q.a + q.av * dt, -1, 1); q.bv += ((tb - q.b) * 80 - q.bv * 10) * dt; q.b = clamp(q.b + q.bv * dt, -.7, .7); }
  q.sp = sp; q.dt = dt; return q;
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
  } else if (ho.crawl) crawlPose(s, q, sk, H, U, t, e); else if (ho.k === 'knight') { cloakPose(s, q, sk, M, U, t, e); if (!e.th) redSmoke(e, H, q, t); }
  else { if (ho.k === 'puppet') puppetPose(s, q, sk, H, U, t, e); for (let i = 0; i < 4; i++) { const L = i & 1, d = i & 1 ? 1 : -1, j = i >> 1, p = j ? 13 + (i - 2) : 1; // šosy kabátu
    const X = M4.mul(sk[p], restB(s, 13 + i, p)), sw = Math.sin(t * (1.5 + q.sp * 7) + q.ph + d + j) * (.03 + q.sp * .05); sk[13 + i] = rotX(X, 0, [-(q.sp * (j ? .22 : .42) - q.b * (j ? .3 : .55)) + sw, 0, q.a * .25 + d * sw * .4]); } }
}
// ---- loutka na chůdách ----
// Kulhavý krok: jeden krok je delší a váhavý, druhý kratší a dopadne tvrdě. Trup visí nad nohou, která stojí, a výška se
// počítá z obou chůd, takže níž z nich stojí hrotem přesně na zemi a nikdy se do ní nezaboří.
function puppetGait(e, t, ph, run, still) {
  const p0 = (e.id === 'me' || e.own ? 0 : String(e.id).length * 1.7), w = ph + .34 * Math.sin(ph) * run, sn = Math.sin(w), cs = Math.cos(w), up = s => Math.max(0, cs * s) ** .8, idle = Math.sin(t * .8 + p0) * .5 + Math.sin(t * .37 + p0 * 2) * .5;
  if (!e.ground) return { y: 0, hip: s => s * .3 + .16, knee: s => s > 0 ? -.55 : -.22, out: s => s * .09, lean: .05, roll: 0 };
  const hip = s => still ? s * .035 : sn * s * (s > 0 ? .4 : .5) * run + up(s) * .2 * run, knee = s => still ? (s > 0 ? -.05 : 0) : -(.03 + up(s) * .72 * run), out = s => s * (still ? .075 : .03 + up(s) * .15 * run);
  let y = 0; for (const s of [-1, 1]) y = Math.max(y, (.43 * Math.cos(hip(s)) + .49 * Math.cos(hip(s) + knee(s))) * Math.cos(out(s)));
  const u = ((w - HP) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), hit = Math.exp(-u * 3.2) * run; // tvrdý dopad pravé chůdy
  return { y: y - .92, hip, knee, out, lean: -.05 * run - hit * .14 + (still ? .02 * Math.sin(t * .9 + p0) : 0), roll: still ? idle * .035 : cs * .085 * run, hit };
}
// Hlava se zasekne, chvíli zůstane nakřivo a pak se s cuknutím srovná; čelist klape, drát se chvěje, řetízky se houpou.
function puppetPose(s, q, sk, H0, U, t, e) {
  const dt = q.dt || 0, a = t + q.ph * 3, R0 = n => { const x = Math.sin(n * 127.1 + q.ph * 31.7) * 43758.5; return (x - Math.floor(x)) * 2 - 1; }, i = Math.floor(a / 1.7), f = clamp((a / 1.7 - i) * 9, 0, 1), k = f * f * (3 - 2 * f), over = Math.sin(clamp((a / 1.7 - i) * 3.4, 0, 1) * Math.PI * 3) * .035 * (1 - clamp((a / 1.7 - i) * 3.4, 0, 1));
  const m = n => lerp(R0(i * 3 + n), R0(i * 3 + 3 + n), k) * (e.poz ? .35 : 1), aim = e.w >= 0 ? .55 : 1; q.hr = lerp(q.hr ?? 0, -q.a * .35, 1 - Math.exp(-dt * 5)); const H = sk[2] = rotX(H0, 0, [m(0) * .07 * aim + over, m(1) * .16 * aim, m(2) * .17 * aim + over * 2 + q.hr]);
  const mluv = e.poz || e.own && G.mode === 'menu' ? Hlaska.lvl() : 0; q.jaw = lerp(q.jaw || 0, mluv, 1 - Math.exp(-dt * 26)); const talk = Hlaska.on && (e.poz || e.own) ? 0 : Math.max(0, Math.sin(a * .9)) ** 14, rat = (.35 * q.sp + talk + (e.flash > 0 ? e.flash : 0)) * Math.abs(Math.sin(t * 27 + q.ph)), J = clamp(.1 + rat * .26 + q.jaw * .42 + Math.abs(q.b) * .35, .05, .5); sk[17] = rotX(M4.mul(H, restB(s, 17, 2)), 0, [-J, 0, .06 + Math.sin(t * 2.3) * .015]);
  const tr = Math.sin(t * 38 + q.ph) * (.018 + .03 * q.sp) + q.b * .5; sk[18] = rotX(M4.mul(H, restB(s, 18, 2)), 0, [tr + q.sp * .12, 0, -q.a * .4]); sk[19] = rotX(M4.mul(sk[18], restB(s, 19, 18)), 0, [tr * 1.7 + q.sp * .2, 0, -q.a * .7 + Math.sin(t * 31) * .03]);
  for (const d of [-1, 1]) { const n = d < 0 ? 20 : 21, B0 = M4.mul(U, restB(s, n, 1)), g = Math.sin(t * (1.9 + q.sp * 6) + q.ph + d) * (.06 + q.sp * .26); sk[n] = rotX(B0, 0, [-q.sp * .3 + g + q.b, 0, d * (.05 + .1 * q.sp) + q.a * .5]); }
  // cizí loutka jde slyšet, jen když je blízko
  if (G.mode === 'play' && e !== G.me && e.ground && e.alive && q.sp > .3 && dt > 0) { const st = Math.floor(e.walk / Math.PI + .5); if (q.stp !== undefined && st !== q.stp && G.cam?.m && Math.hypot(e.x - G.cam.m[12], e.z - G.cam.m[14]) < 14) sound(st & 1 ? 'clack' : 'clack2', e.x, e.y, e.z, false, .4); q.stp = st; }
}
// ---- Obsidian: pavoučí humanoid ----
// Nohy jsou pokrčené a chodidla (tři drápy) zůstávají na zemi vodorovně; výška se počítá z drápů, takže se nezaboří.
const CR_ZEM = [-.105, .13].map(z => [-.447 * Math.cos(.42) - z * Math.sin(.42), -.447 * Math.sin(.42) + z * Math.cos(.42)]);
const crawlZem = p => { let y = 0; for (const s of [-1, 1]) { const h = p.hip(s), a = h + p.knee(s); for (const [v, z] of CR_ZEM) y = Math.max(y, (.43 * Math.cos(h) - v * Math.cos(a) + z * Math.sin(a)) * Math.cos(p.out(s))); } return y - .92; };
function crawlGait(e, t, ph, run, still) {
  const p0 = e.id === 'me' || e.own ? 0 : String(e.id).length * 1.7; if (!e.ground) return { y: 0, hip: s => 1.05 + s * .22, knee: s => -1.75 - s * .15, out: s => s * .2, lean: -.3, roll: 0 };
  const w = ph + (.3 * Math.sin(ph * 2 + .6) + .16 * Math.sin(ph)) * run, sn = Math.sin(w), cs = Math.cos(w), up = s => Math.max(0, cs * s) ** 1.3 * run, idle = Math.sin(t * .7 + p0), tw = Math.max(0, Math.sin(t * .53 + p0)) ** 30 * Math.sin(t * 31); // trhaný krok: noha chvíli čeká a pak rychle přešlápne
  const hip = s => (still ? .4 + s * .1 + idle * .012 : .42 + sn * s * .46 * run) + up(s) * .3, p = { hip, knee: s => -(.42 + hip(s)) - up(s) * .55, out: s => s * (still ? .13 : .07) };
  return { ...p, y: crawlZem(p) - (still ? .008 * (1 + Math.sin(t * 1.9 + p0)) : Math.abs(sn) * .012 * run), lean: -.27 - .08 * run + (still ? .018 * Math.sin(t * 1.9 + p0) : .035 * Math.sin(w * 2)) * 1 + tw * .02, roll: still ? idle * .025 : cs * .07 * run };
}
const CR_LEG = [[.13, 1.31, .12, .43, 1.5, .25, .6, 1.02, .02], [.12, 1.07, .13, .5, 1.13, .26, .68, .66, .06]].map(q => ({ S: q.slice(0, 3), P: q.slice(6), a: Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]), b: Math.hypot(q[6] - q[3], q[7] - q[4], q[8] - q[5]) }));
function crawlPose(s, q, sk, H0, U, t, e) {
  const dt = q.dt || 0, a = t + q.ph * 3, R0 = n => { const x = Math.sin(n * 127.1 + q.ph * 31.7) * 43758.5; return (x - Math.floor(x)) * 2 - 1; }, Z = e.poz || {}, sp = q.sp, near = !(G.mode === 'play' && G.cam?.m && Math.hypot(e.x - G.cam.m[12], e.z - G.cam.m[14]) > 16);
  // hlava sebou škubne jako hmyz a zase ztuhne
  const i = Math.floor(a / 1.3), f = clamp((a / 1.3 - i) * 11, 0, 1), k = f * f * (3 - 2 * f), m = n => lerp(R0(i * 3 + n), R0(i * 3 + 3 + n), k) * (e.poz ? .5 : 1), aim = e.w >= 0 ? .5 : 1, H = sk[2] = rotX(H0, 0, [m(0) * .05 * aim, m(1) * .13 * aim, m(2) * .15 * aim]);
  // čtyři zadní nohy: každá má svůj rytmus, při běhu se opírají o vzduch za sebou, ve skoku se rozevřou
  const c = Math.cos(e.yaw), n = Math.sin(e.yaw), str = clamp(((e.vx || 0) * c - (e.vz || 0) * n) / 6, -1, 1), air = q.air = lerp(q.air || 0, e.ground ? 0 : 1, 1 - Math.exp(-dt * 9)), fl = e.flash > 0 ? .05 : 0, Ui = M4.rigidInv(U);
  for (let j = 0; j < 2; j++) for (const d of [-1, 1]) {
    const I = j * 2 + (d > 0 ? 1 : 0), L = CR_LEG[j], g = (e.walk || 0) * 2 + j * Math.PI + (d > 0 ? 1.9 : 0), slot = Math.floor(a / 2.1 + I * .37), u = (a / 2.1 + I * .37) % 1, tap = R0(slot * 7 + I) > .1 ? Math.max(0, Math.sin(clamp((u - .1) * 5, 0, 1) * Math.PI)) * (1 - sp) : 0, Q = Z.leg?.(j, d);
    let T = [d * (L.P[0] + .05 * sp + .13 * air + .02 * Math.sin(a * 1.1 + I * 2) + str * d * .06 * Math.sin(g)), L.P[1] - .16 * sp + Math.max(0, Math.cos(g)) * .17 * sp + .34 * air + .025 * Math.sin(a * 1.6 + I * 1.3) + tap * .09 - q.b * .15 + fl, L.P[2] + Math.sin(g) * .17 * sp + .1 * air + .025 * Math.sin(a * .9 + I) - tap * .08 + d * q.a * .16 + fl];
    let z = 1; if (Q) { const o = Q.w ? M4.point(Ui, ...Q.w) : Q.t; T = T.map((v, x) => lerp(v, o[x], Q.k)); z = lerp(1, Q.s || 1, Q.k); }
    const S = [d * L.S[0], L.S[1], L.S[2]], la = L.a * z, lb = L.b * z; let v = v3.sub(T, S), D = Math.hypot(...v) || 1; v = v.map(x => x / D); D = clamp(D, Math.abs(la - lb) + .02, la + lb - .004); const x = (la * la - lb * lb + D * D) / (2 * D), h = Math.sqrt(Math.max(0, la * la - x * x)), P0 = [d * .7, 1, .45], kk = v3.dot(P0, v), p = v3.nrm(P0.map((w, y) => w - v[y] * kk)), J = S.map((w, y) => w + v[y] * x + p[y] * h), W = S.map((w, y) => w + v[y] * D), sc = m => { if (z !== 1) for (let y = 0; y < 12; y++) m[y] *= z; return M4.mul(U, m); };
    sk[13 + I] = sc(boneM(S, J, [0, 0, 1])); sk[17 + I] = sc(boneM(J, W, [0, 0, 1]));
  }
  const pu = 1 + .022 * Math.sin(t * 2.3 + q.ph) + .012 * Math.sin(t * 4.6 + q.ph); sk[21] = M4.mul(M4.mul(U, restB(s, 21, 1)), M4.trs(0, 0, 0, pu, 1 + (pu - 1) * .6, pu, q.b * .5 + sp * .12 + .03 * Math.sin(t * 1.3), q.a * .35 + .07 * sp * Math.sin(e.walk || 0), 0));
  // tlama: půlky se chvějí a občas cvaknou, při střelbě a syčení se rozevřou
  const cv = Math.max(0, Math.sin(a * .77)) ** 24 * Math.abs(Math.sin(t * 21)), mw = q.mw = lerp(q.mw || 0, Math.max(Z.maw || 0, e.flash > 0 ? .5 : 0, air * .35), 1 - Math.exp(-dt * 16)); for (const d of [-1, 1]) sk[d < 0 ? 22 : 23] = rotX(M4.mul(H, restB(s, d < 0 ? 22 : 23, 2)), 0, [mw * .12, -d * (.04 + .035 * Math.sin(t * 1.9 + d) + cv * .22 + mw * .72), d * mw * .16]);
  // oči: každé se dívá jinam a mrká zvlášť
  for (let o = 0; o < 10; o++) {
    const B0 = M4.mul(H, restB(s, 24 + o, 2)); if (!near) { sk[24 + o] = B0; continue; } const ln = .55 + (o * 37 % 10) * .09, b = a / ln + o * .61, n0 = Math.floor(b), r = clamp((b - n0) * ln / .05, 0, 1), se = x => lerp(R0(n0 * 5 + o * 13 + x), R0(n0 * 5 + 5 + o * 13 + x), r), look = Z.look || 0, per = 2.6 + o * .47, y = (a + o * 1.7) % per, bl = Math.max(y < .16 ? Math.sin(y / .16 * Math.PI) : 0, Z.eye?.(o) || 0);
    sk[24 + o] = M4.mul(B0, M4.trs(0, 0, bl * .05, 1, 1 - .9 * bl, 1, se(1) * .26 * (1 - look), se(2) * .34 * (1 - look), 0));
  }
  if (G.mode === 'play' && e !== G.me && e.ground && e.alive && sp > .3 && dt > 0) { const st = Math.floor(e.walk / HP); if (q.stp !== undefined && st !== q.stp && G.cam?.m && Math.hypot(e.x - G.cam.m[12], e.z - G.cam.m[14]) < 14) sound('drap', e.x, e.y, e.z, false, st & 1 ? .35 : .22); q.stp = st; }
}
// plášť rytíře: tři řetězy po čtyřech kostech; spodní řady dobíhají za horními a nohy ho vzadu odhrnou
function cloakPose(s, q, sk, M, U, t, e) {
  const dt = q.dt || 0, C = q.cl ||= Array.from({ length: 12 }, () => [0, 0]), Ui = M4.rigidInv(U), heel = [5, 6].map(i => { const a = M4.point(sk[i], 0, -.12, .05), b = M4.point(sk[i], 0, -.33, .06); return [M4.point(Ui, ...a), M4.point(Ui, ...b)]; });
  for (let c = 0; c < 3; c++) {
    // o kolik se musí list zvednout, aby jím neprošla noha
    let push = 0; for (let l = 0; l < 2; l++) { const k = c === 1 ? .8 : c === l * 2 ? 1 : .35; for (const p of heel[l]) push = Math.max(push, k * (Math.atan2(p[2] + .1 - .19, Math.max(.2, 1.0 - p[1])) - Math.atan2(.03, .5))); }
    let X = U; for (let r = 0; r < 4; r++) {
      const wind = Math.sin(t * (1.1 + q.sp * 4.2) + q.ph - r * .9 + c * .8) * (.012 + .014 * r) * (1 + q.sp * 1.3), up = clamp(-(e.vy || 0) * [.03, .045, .04, .03][r] * (e.ground ? 0 : 1), -.1, .5), tx = q.sp * [.1, .13, .1, .06][r] + up + wind + push * [.12, .5, .36, .1][r], tz = -q.a * [.05, .12, .14, .16][r] + (c - 1) * q.sp * .03, S = C[c * 4 + r], k = 1 - Math.exp(-dt * [16, 12, 9, 7][r]);
      S[0] += (tx - S[0]) * k; S[1] += (tz - S[1]) * k; const i = 13 + r * 3 + c; X = M4.mul(X, restB(s, i, r ? i - 3 : 1)); X = rotX(X, 0, [-CLS_(S[0]), 0, S[1]]); sk[i] = X;
    }
  }
}
const CLS_ = a => clamp(a, -.06, 1.1);
// rudý kouř z masky: opravdové částice ve světě, takže se za běžícím rytířem táhne
function redSmoke(e, H, q, t) {
  const cm = G.cam?.m, d = cm ? Math.hypot(e.x - cm[12], e.y + 1.5 - cm[13], e.z - cm[14]) : 0; if (!e.alive && G.mode === 'play' || d > 45) return; const P = q.smoke ||= [], dt = q.dt || 0, far = d > 12 || !(cfg.q > 0), rate = d > 26 ? 8 : far ? 16 : 34; const x0 = q.ex ?? e.x, z0 = q.ez ?? e.z, mv = Math.hypot(e.x - x0, e.z - z0) < 1; q.ex = e.x; q.ez = e.z;
  q.em = Math.min(2, (q.em || 0) + dt * rate); const v = (x, y, z) => { const a = M4.point(H, x, y, z), o = M4.point(H, 0, 0, 0); return [a[0] - o[0], a[1] - o[1], a[2] - o[2]]; };
  while (q.em >= 1) { q.em--; const s = Math.random() < .5 ? -1 : 1, bk0 = mv ? Math.random() : 0, p = M4.point(H, s * (.04 + Math.random() * .04), .1 + Math.random() * .03, -.12 + Math.random() * .03); p[0] -= (e.x - x0) * bk0; p[2] -= (e.z - z0) * bk0; const n = v(s * (.5 + Math.random() * .3), .12, -.3), ember = Math.random() < (far ? .1 : .2); P.push({ p, v: [n[0] * .55 + (e.vx || 0) * .62, n[1] * .5 + .3, n[2] * .55 + (e.vz || 0) * .62], a: 0, l: ember ? .7 + Math.random() * .5 : 1.1 + Math.random() * .7, s: Math.random() * 9, e: ember }); if (P.length > 60) P.shift(); }
  const bk = v(0, .25, .5); for (let i = P.length - 1; i >= 0; i--) { const o = P[i]; o.a += dt; const u = o.a / o.l; if (u >= 1) { P.splice(i, 1); continue; }
    const w = t * 1.6 + o.s, f = Math.exp(-dt * 2.2); for (let j = 0; j < 3; j++) o.v[j] = o.v[j] * f + (bk[j] * (1 - f)) * .55; o.v[0] += Math.sin(o.p[1] * 9 + w) * .75 * dt; o.v[2] += Math.cos(o.p[1] * 8 + w * 1.2 + o.s) * .75 * dt; o.v[1] += .75 * dt; for (let j = 0; j < 3; j++) o.p[j] += o.v[j] * dt;
    if (o.e) { const k = (1 - u) * (.7 + .3 * Math.sin(t * 23 + o.s)); R.particle(...o.p, .0085 * (1 - u * .5), 1 * k, .32 * k, .1 * k, 0); R.particle(...o.p, .03, .34 * k, .04 * k, .015 * k, 0); }
    else { const k = Math.sin(Math.min(1, u * 5) * HP) * (1 - u) ** 1.3, g = .5 + .5 * Math.sin(o.s * 7); R.particle(...o.p, .022 + .082 * u ** .8, (.46 + .18 * g) * k * (1 - u * .5), .022 * k, .026 * k, .36 * k); } }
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
  const ho = holoReady(e), cm = G.cam?.m, d = G.mode === 'play' && cm ? Math.hypot(e.x - cm[12], e.y + 1 - cm[13], e.z - cm[14]) : 0, t = G.t; Skin.draw(ho.k, sk, { team: teamCol(e), lod: d > 9 || !(cfg.q > 0) ? 1 : 0, em: now() < e.prot ? .22 + .15 * Math.sin(t * 14) : 0, pulse: e.poz?.pulse ?? (.75 + .4 * Math.sin(t * 2.6) * Math.sin(t * 1.1 + 1) + (e.flash > 0 ? .3 : 0)) });
}
// ruce v pohledu z očí: paže se natáhne za loket mimo obraz
function holoView(e) { const ho = holoReady(e), K = Skin.get(ho.k); return { arm(E, W, zh, s) { const sk = [], i = s < 0 ? 0 : 1, d = v3.nrm(v3.sub(W, E)), z = boneM(E, W, zh, 1), S = E.map((v, j) => v - d[j] * UPL); sk[0] = M4.trs(0, -50, 0); holoFore(sk, z, E, W, zh, s); sk[7 + i] = new Float32Array(sk[9 + i]); sk[7 + i].set(S, 12); Skin.draw(ho.k, sk, { team: teamCol(e), arm: s, pulse: .75 + .35 * Math.sin(G.t * 2.6) }); } }; }

// ---------- záložka Holo: o každém kliknutí rozhodne server ----------
const holoAsk = (a, k, id) => HoloNet.send?.({ a, k, id });

function holoPic(cv, k) {
  const px = 240; cv.width = cv.height = px; const e = mkEnt('hp', { ground: true, own: true, w: -1, yaw: Math.PI - .5, prot: 0, holo: HOLO[k] }); if (!Skin.get(HOLO[k].k)) return;
  R.thumb(px, { m: M4.trs(0, HOLO[k].tall ? 1.12 : 1, HOLO[k].tall ? 3.2 : 2.75, 1, 1, 1, -.02, 0, 0), fov: .72 }, hex(0x222a36), () => drawChar(e, 1.2)); cv.getContext('2d').drawImage(R.cv, 0, 0);
}
function holoUi() {
  const role = Soc.staff.size ? myRole() : null, staff = role && HoloNet.own, T = document.querySelector('#tabs [data-t=holo]'); T.hidden = !window.TopNet; if (T.hidden && L.tab === 'holo') return setTab('play'); if (G.mode !== 'menu' || L.tab !== 'holo') return;
  const B = $('tholo'), me = myPid(), on = HoloNet.on[me], n = HoloNet.rank | 0, sig = JSON.stringify([LANG, role, on, staff ? HoloNet.own[me] : 0, n, HoloNet.sold, rich || pf.coins]); if (B._s === sig) return; B._s = sig; B.textContent = ''; const h = el('div', 'shead'); h.append(el('h2', '', 'Holo')); if (staff) h.append(badge(role)); B.append(h);
  const card = (k, fill) => {
    const C = el('div', 'hcard' + (on === k ? ' on' : '')), c = el('canvas'), t = el('div'); c.dataset.k = k; t.append(el('h3', '', tr('h.' + k)), el('p', 'mute', tr('h.' + k + '.d')));
    const btn = (key, f, cl) => { const b = el('button', 'act ' + (cl || ''), tr(key)); b.type = 'button'; b.onclick = () => { Snd.start(); Snd.play('sw', .6); f(); }; t.append(b); }, wear = () => on === k ? btn('h.off', () => holoAsk('equip', '')) : btn('h.on', () => { Hlaska.ask = k; holoAsk('equip', k); }, 'gold');
    fill(t, btn, wear); C.append(c, t); B.append(C); holoPic(c, k);
  };
  card('knight', (t, btn, wear) => { t.append(el('p', 'hno', n ? tr('h.rank', n) : tr('h.norank'))); if (n) wear(); else btn('tab.top', () => setTab('top')); });
  B.append(el('p', 'mute', tr('h.info')));
  if (staff) card('fox', (t, btn, wear) => { if (holoOwn(me, 'fox')) wear(); else t.append(el('p', 'hno', tr('h.only'))); });
  for (const k of ['crawler', 'crawlerf', 'puppet', 'zombie']) card(k, (t, btn, wear) => {
    if (HoloNet.sold?.includes(k) || holoOwn(me, k)) return wear(); if (role === 'owner') return btn('h.take', () => holoAsk('grant', k, me), 'gold');
    const miss = rich ? 0 : HOLO_PRICE - pf.coins, b = el('button', 'act gold', miss > 0 ? tr('missing', tr('h.' + k), miss.toLocaleString(loc())) : tr('buy', tr('h.' + k), HOLO_PRICE.toLocaleString(loc()))); b.type = 'button'; b.dataset.buy = k; b.disabled = miss > 0 || !HoloNet.send;
    b.onclick = () => { b.disabled = true; Snd.start(); holoAsk('buy', k); }; t.append(b);
  });
  lobbyDraw(0);
}
// tlačítko v detailu hráče
function holoGrantBtn(p, btn, k) {
  const r = myRole(), t = roleOf(p.pid); if (!r || !t || t === 'owner' || !HoloNet.own || p.pid === myPid()) return null; const has = holoOwn(p.pid, k); return btn(has ? 'h.rem.' + k : 'h.give.' + k, () => holoAsk(has ? 'revoke' : 'grant', k, p.pid), has ? 'red' : '');
}
// model se stáhne hned, jak ho má někdo na sobě
function holoWarm() { for (const k of Object.values(HoloNet.on)) if (HOLO[k]) Skin.get(HOLO[k].k); }
Skin.fresh = k => { if (G.mode !== 'menu') return; for (const c of document.querySelectorAll('#tholo canvas')) if (c.dataset.k === k) holoPic(c, k); lobbyDraw(0); }; // překreslí se jen obrázek právě staženého modelu
// coiny se strhnou, až když server nákup potvrdí, a jen jednou (holo.1 až holo.4 v profilu = zaplaceno)
function holoPaid() { for (const k of HoloNet.sold || []) if (HOLO_SALE[k]) holoPaid1(k, HOLO_SALE[k]); }
function holoPaid1(k, o) { if (pf.own[o]) return; if (!rich) pf.coins = Math.max(0, pf.coins - HOLO_PRICE); pf.own[o] = 1; savePf(); wallet(); note(tr('h.paid', tr('h.' + k))); Snd.play('kill', .8); }
// zaplacený skin, o kterém server neví (restart přesně při nákupu), se jednou připomene, ať o něj hráč nepřijde
let healT = 0; function holoHeal() { if (healT) return; healT = setTimeout(() => { for (const k in HOLO_SALE) if (pf.own[HOLO_SALE[k]] && !HoloNet.sold?.includes(k) && !holoOwn(myPid(), k)) holoAsk('buy', k); }, 9000); }
const holoMsg = no => { if (no) { note(tr('h.no.' + no)); $('tholo')._s = 0; holoUi(); return; } holoPaid(); holoHeal(); if (Hlaska.ask && myHolo() === Hlaska.ask) { if (G.mode === 'menu') Hlaska.lobby(Hlaska.ask); Hlaska.ask = null; } const r = HoloNet.rank, was = holoMsg.r; if (r !== undefined) { holoMsg.r = r; if (was !== undefined && !was !== !r) note(tr(r ? 'h.gain' : 'h.lost', r)); } holoWarm(); holoUi(); peopleUi(); if (G.mode === 'menu' && isShop()) $('hwarn').hidden = !myHolo(); };
