// Relikvie: úchopy, pohyblivé díly a animace v ruce.
'use strict';

// ---------- nastavení ----------
// souřadnice zbraně: hlaveň do -z, nahoru +y. g dlaň, l druhá ruka, m ústí hlavně, rp kam sahá ruka při nabíjení, tw pootočení čepele k hráči
// v základní poloha v pohledu, eq/rl klíčové snímky [čas, x, y, z, rx, ry, rz], rk zpětný ráz [délka s, z, rx, rz]
const KUP = [[0, 0, -.5, .05, -.9, .3, 0], [.7, 0, .015, 0, .06, 0, 0], [1, 0, 0, 0, 0, 0, 0]], KSIDE = [[0, .45, -.2, .15, -.2, -1.5, .5], [.75, -.01, .01, 0, 0, .06, 0], [1, 0, 0, 0, 0, 0, 0]], KDROP = [[0, .1, .5, 0, .9, 0, .4], [.65, 0, -.04, 0, -.08, 0, 0], [1, 0, 0, 0, 0, 0, 0]], KTWIRL = [[0, 0, -.34, .05, 6.6, 0, 0], [.75, 0, .02, 0, .25, 0, 0], [1, 0, 0, 0, 0, 0, 0]];
const RELIC = {
  10: { g: [0, -.055, .09], l: [0, .0, -.34], m: [0, .062, -.7], rp: [0, .07, -.16], v: [.2, -.205, -.52], b: [0, .07, .04], eq: KUP, rk: [.42, .13, .3, .06],
    rl: [[0, 0, 0, 0, 0, 0, 0], [.16, -.05, .02, .04, .32, .25, .25], [.75, -.05, .01, .04, .3, .25, .25], [.86, -.02, -.02, 0, -.12, .05, 0], [1, 0, 0, 0, 0, 0, 0]],
    mv: { brl: { f: s => hinge([0, .024, -.16], 0, -.62 * hold(s.r, .1, .22, .76, .86)) }, lens: { glow: 1 } } },
  11: { g: [0, -.05, .1], l: [-.02, -.075, .085], m: [0, .075, -.4], rp: [-.1, .04, -.05], v: [.17, -.17, -.52], b: [0, .06, .04], eq: KTWIRL, rk: [.3, .07, .5, .05], small: 1,
    rl: [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .05, .05, .35, -.35, -.5], [.78, -.05, .05, .05, .3, -.35, -.45], [.88, 0, 0, 0, -.1, 0, .2], [1, 0, 0, 0, 0, 0, 0]],
    mv: { cyl: { f: s => { const o = hold(s.r, .16, .26, .74, .84); return M4.mul(M4.trs(-.07 * o, -.012 * o, 0), hinge([0, .056, -.055], 2, s.n * 1.0472 + o * s.r * 14)); } }, sight: { glow: 1 } } },
  12: { g: [0, -.055, .09], l: [0, -.015, -.2], m: [0, .062, -.64], rp: [-.05, .15, -.2], v: [.21, -.215, -.52], b: [0, .07, .04], eq: KDROP, rk: [.55, .15, .24, -.05],
    rl: [[0, 0, 0, 0, 0, 0, 0], [.18, -.06, -.02, .03, .16, .2, .42], [.8, -.06, -.02, .03, .12, .2, .4], [.9, 0, -.02, 0, -.08, 0, 0], [1, 0, 0, 0, 0, 0, 0]],
    mv: { core: { glow: 1.2, f: s => { const u = s.r, k = u ? (u < .5 ? 1 - ramp(u, .22, .42) : ramp(u, .52, .74)) : 1, y = u ? .16 * (1 - k) : Math.sin(s.t * 2.2) * .005, z = Math.max(.05, k) * (1 + .15 * s.k); return M4.mul(M4.trs(0, .062 + y, -.207, z, z, z, 0, 0, s.t * .7), M4.trs(0, -.062, .207)); } }, side: { glow: 1 } } },
  13: { g: [0, -.055, .09], l: [0, .0, -.31], m: [0, .078, -.5], rp: [-.05, .17, -.075], v: [.2, -.205, -.56], b: [.02, .07, .05], eq: KSIDE, rk: [.14, .035, .05, .02],
    rl: [[0, 0, 0, 0, 0, 0, 0], [.18, -.03, .0, .06, .1, .3, .3], [.8, -.03, 0, .06, .06, .3, .28], [.9, 0, .0, .02, -.05, .05, .05], [1, 0, 0, 0, 0, 0, 0]],
    mv: { ring: { f: s => hinge([0, .112, -.075], 0, -(s.n * .7854 + hold(s.r, .2, .3, .7, .8) * s.r * 18)) }, core: { glow: 1.2 } } },
  14: { g: [0, -.045, .1], l: [-.02, -.075, .085], m: [0, .07, -.47], rp: [-.05, .17, -.075], v: [.18, -.19, -.52], b: [0, .06, .04], eq: KDROP, rk: [.6, .13, .75, .1], small: 1,
    rl: [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .04, .06, .55, .15, .2], [.8, -.05, .04, .06, .5, .15, .2], [.9, 0, -.02, 0, -.15, 0, 0], [1, 0, 0, 0, 0, 0, 0]],
    mv: { drum: { glow: 1, f: s => hinge([0, .07, -.075], 2, s.n * 1.0472 + hold(s.r, .3, .4, .75, .85) * s.r * 20) }, gem: { glow: 1.3, f: s => { const o = hold(s.r, .2, .34, .66, .8), z = 1 - .5 * o + .12 * s.k; return M4.mul(M4.trs(0, .14 + .06 * o, -.075, z, z, z, 0, 9 * o * s.t, 0), M4.trs(0, -.14, .075)); } } } },
  15: { g: [0, -.29, 0], l: [0, .24, 0], m: [0, 1, 0], tw: .75, v: [.34, -.42, -.74], b: [-.36, .1, .16], eq: KSIDE, melee: 1, mv: { gem: { glow: 1.2 } } },
  16: { g: [0, -.055, .09], l: [0, -.005, -.31], m: [0, .054, -.61], rp: [-.09, .06, -.11], v: [.2, -.2, -.52], b: [0, .07, .04], eq: KUP, rk: [.13, .04, .07, .03],
    rl: [[0, 0, 0, 0, 0, 0, 0], [.16, -.05, .02, .04, .14, .25, .4], [.45, -.05, .02, .04, .12, .2, .4], [.55, -.02, .02, .04, .12, -.25, -.35], [.82, -.02, .01, .03, .1, -.25, -.3], [.92, 0, 0, 0, -.06, 0, 0], [1, 0, 0, 0, 0, 0, 0]],
    mv: { celL: { glow: 1, f: s => cell(s, -1, .14) }, celR: { glow: 1, f: s => cell(s, 1, .5) }, core: { glow: 1.2 } } },
  17: { g: [0, -.33, 0], l: [0, .18, 0], m: [0, .9, -.4], tw: .8, v: [.38, -.4, -.8], b: [-.36, .15, .14], eq: KDROP, melee: 1, mv: { gem: { glow: 1.5 } } }
};
const ramp = (u, a, b) => { const x = clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, hold = (u, a, b, c, d) => u ? ramp(u, a, b) - ramp(u, c, d) : 0;
const hinge = (c, ax, a) => { const r = [0, 0, 0]; r[ax] = a; return M4.mul(M4.trs(c[0], c[1], c[2], 1, 1, 1, ...r), M4.trs(-c[0], -c[1], -c[2])); };
const cell = (s, side, a) => { const o = hold(s.r, a, a + .1, a + .24, a + .34); return M4.trs(side * .13 * o, -.05 * o, .05 * o, 1, 1, 1, 0, side * -.3 * o, side * -.4 * o); };
// klíčové snímky jako jedna plynulá křivka: rychlost navazuje, v krajních polohách se zjemní a nic nepřestřelí
const KF = (T, u) => {
  u = clamp(u, 0, 1); const n = T.length; let i = 1; while (i < n - 1 && T[i][0] < u) i++; const a = T[i - 1], b = T[i], p = T[i - 2], q = T[i + 1], h = b[0] - a[0], x = clamp((u - a[0]) / h, 0, 1), x2 = x * x, x3 = x2 * x;
  const tan = (l, m, r, j) => { if (!l || !r) return 0; const s = (m[j] - l[j]) / (m[0] - l[0]), t = (r[j] - m[j]) / (r[0] - m[0]); return s * t <= 0 ? 0 : 2 * s * t / (s + t); };
  return [1, 2, 3, 4, 5, 6].map(j => (2 * x3 - 3 * x2 + 1) * a[j] + (x3 - 2 * x2 + x) * h * tan(p, a, b, j) + (3 * x2 - 2 * x3) * b[j] + (x3 - x2) * h * tan(a, b, q, j));
};

// ---------- druhá várka ----------
const RL_A = [[0, 0, 0, 0, 0, 0, 0], [.16, -.05, .02, .04, .14, .25, .4], [.45, -.05, .02, .04, .12, .2, .4], [.55, -.02, .02, .04, .12, -.2, -.3], [.82, -.02, .01, .03, .1, -.2, -.28], [.92, 0, 0, 0, -.06, 0, 0], [1, 0, 0, 0, 0, 0, 0]], RL_B = [[0, 0, 0, 0, 0, 0, 0], [.18, -.06, -.02, .03, .2, .22, .4], [.8, -.06, -.02, .03, .14, .2, .36], [.9, 0, -.02, 0, -.09, 0, 0], [1, 0, 0, 0, 0, 0, 0]], RL_P = [[0, 0, 0, 0, 0, 0, 0], [.15, -.05, .05, .05, .42, -.2, -.4], [.8, -.05, .05, .05, .36, -.2, -.36], [.9, 0, 0, 0, -.12, 0, .1], [1, 0, 0, 0, 0, 0, 0]];
// krystal při nabíjení zhasne, zmenší se a vrátí
const regrow = (c, y = .12) => s => { const u = s.r, k = u ? (u < .5 ? 1 - ramp(u, .18, .4) : ramp(u, .5, .76)) : 1, z = Math.max(.05, k) * (1 + .1 * s.k); return M4.mul(M4.trs(c[0], c[1] + y * (1 - k), c[2], z, z, z), M4.trs(-c[0], -c[1], -c[2])); };
const long = (m, rk, o = {}) => ({ g: [0, -.055, .09], l: [0, -.002, -.32], m, rp: [-.05, .02, -.16], v: [.2, -.2, -.52], b: [0, .07, .04], eq: KUP, rl: RL_A, rk, mv: { core: { glow: 1.1 } }, ...o });
const hand1 = (m, rk, o = {}) => ({ g: [0, -.045, .1], l: [-.02, -.075, .085], m, rp: [-.05, .02, -.06], v: [.17, -.175, -.52], b: [0, .06, .04], eq: KTWIRL, rl: RL_P, rk, small: 1, mv: { core: { glow: 1.1 } }, ...o });
const blade = (g, l, m, v, b, o = {}) => ({ g: [0, g, 0], l: [0, l, 0], m: [0, m, 0], v, b, eq: KSIDE, melee: 1, mv: { gem: { glow: 1.3 } }, ...o });
Object.assign(RELIC, {
  18: long([0, .056, -.62], [.1, .012, .015, .01], { rp: [-.05, -.06, -.16], rl: RL_B, mv: { core: { glow: 1.4, f: regrow([0, -.03, -.16], -.14) } } }),
  19: long([0, .05, -.56], [.1, .014, .02, .02], { rp: [-.05, .15, -.08], eq: KDROP, rl: RL_B }),
  20: long([0, .048, -.66], [.15, .05, .06, .03], { rp: [-.06, -.03, -.1], eq: KSIDE, mv: { drum: { f: s => { const o = hold(s.r, .16, .3, .55, .72); return M4.mul(M4.trs(-.06 * o, -.22 * o, 0), hinge([0, -.02, -.1], 2, s.n * .785)); } } } }),
  21: long([0, .058, -.66], [.42, .12, .28, .05], { rp: [-.03, .13, -.2], eq: KDROP, rl: RL_B, mv: { core: { glow: .9, f: regrow([0, .06, -.3], .02) } } }),
  22: long([0, .055, -.66], [.2, .05, .1, .02], { rp: [-.04, -.05, -.14] }),
  23: hand1([0, .07, -.39], [.2, .045, .22, .04], { mv: {} }),
  24: hand1([0, .07, -.31], [.38, .09, .45, .06], { eq: KDROP }),
  25: hand1([0, .07, -.38], [.24, .05, .26, .03], { rp: [-.03, .08, -.2], mv: { core: { glow: 1, f: regrow([0, .07, -.12], .0) } } }),
  26: hand1([0, .078, -.4], [.5, .12, .7, .08], { g: [0, -.03, .125], rp: [0, .1, -.38] }),
  27: hand1([0, .066, -.3], [.1, .025, .08, .03], { eq: KSIDE, rp: [-.03, -.06, -.08] }),
  28: long([0, .052, -.99], [.5, .11, .22, .03], { rp: [.03, .06, 0], v: [.2, -.2, -.5] }), 29: long([0, .05, -1.03], [.65, .16, .26, .04], { rp: [-.04, .01, -.17], eq: KDROP, rl: RL_B, v: [.2, -.2, -.5] }),
  30: long([0, .052, -1.05], [.36, .08, .17, .04], { eq: KSIDE, mv: {}, v: [.2, -.2, -.5] }), 31: long([0, .05, -.88], [.24, .05, .1, .02], { eq: KDROP, v: [.2, -.2, -.5] }),
  32: long([0, .085, -.6], [.34, .07, .1, .02], { rp: [-.02, .1, -.3], rl: RL_B, mv: { core: { glow: 1, f: s => { const k = s.r ? ramp(s.r, .45, .8) : s.k > .97 ? 0 : 1; return M4.trs(0, 0, .16 * (1 - k), Math.max(.01, k), Math.max(.01, k), Math.max(.01, k)); } } } }),
  // Kroisos: závěr při výstřelu odskočí a kohoutek se natáhne; nenabíjí se, stejně jako základní Antihmota
  40: hand1([0, .079, -.335], [.45, .085, .5, .05], { eq: KTWIRL, mv: { slide: { f: s => M4.trs(0, 0, .062 * s.k * s.k) }, ham: { f: s => hinge([0, .044, .135], 0, .75 * s.k) } } }),
  41: long([0, .054, -.64], [.1, .016, .018, .012], { rp: [-.03, -.09, -.12], l: [0, .004, -.31], b: [0, .06, .04], mv: {
    mag: { f: s => { const k = hold(s.r, .14, .28, .48, .66); return M4.trs(-.03 * k, -.24 * k, .03 * k, 1, 1, 1, .5 * k); } }, bolt: { f: s => M4.trs(0, 0, .055 * Math.max(s.k * s.k, hold(s.r, .74, .82, .84, .9))) } } }),
  42: long([0, .052, -.51], [.28, .06, .1, .03], { rp: [-.03, -.05, .08], l: [0, .012, -.22], g: [0, -.055, .02], eq: KSIDE, mv: { core: { glow: 1.25, f: s => { const z = 1 + .06 * s.k + .015 * Math.sin(s.t * 5); return M4.mul(M4.trs(0, .055, -.115, z, z, 1), M4.trs(0, -.055, .115)); } }, mag: { f: s => { const k = hold(s.r, .16, .3, .5, .68); return M4.trs(-.04 * k, -.22 * k, 0); } } } }),
  43: long([0, .062, -.62], [.3, .1, .16, .04], { rp: [-.05, -.06, -.1], l: [0, .008, -.3], eq: KDROP, mv: { core: { glow: 1.1 }, drum: { f: s => { const o = hold(s.r, .16, .3, .55, .72); return M4.mul(M4.trs(-.05 * o, -.2 * o, 0), hinge([0, -.052, -.1], 0, s.n * .7854)); } } } }),
  44: long([0, .067, -.63], [.02, .1, .12, .1], { rp: [-.03, -.09, -.12], l: [0, .004, -.33], b: [0, .06, .04], mv: { core: { glow: 1 },
    mag: { f: s => { const k = hold(s.r, .14, .28, .48, .66); return M4.trs(-.03 * k, -.24 * k, .03 * k, 1, 1, 1, .5 * k); } }, bolt: { f: s => M4.trs(0, 0, .05 * Math.max(s.k * s.k, hold(s.r, .74, .82, .84, .9))) } } }),
  45: long([0, .058, -.4], [.02, .1, .12, .06], { rp: [-.03, -.05, .1], l: [0, -.01, -.235], g: [0, -.055, .035], eq: KSIDE, mv: { core: { glow: 1 },
    mag: { f: s => { const k = hold(s.r, .16, .3, .5, .68); return M4.trs(-.04 * k, -.22 * k, .02 * k); } }, bolt: { f: s => M4.trs(0, 0, .045 * Math.max(s.k * s.k, hold(s.r, .74, .82, .84, .9))) } } }),
  // zásobník jde při nabíjení ven a zpátky, závěr se po výstřelu natáhne rukou
  39: long([0, .053, -1.07], [.6, .13, .2, .03], { l: [0, -.012, -.33], rp: [-.03, -.09, -.1], rl: RL_B, v: [.2, -.2, -.5], mv: {
    core: { glow: 1.15 }, mag: { f: s => { const k = hold(s.r, .16, .3, .5, .7); return M4.trs(0, -.2 * k, .02 * k, 1, 1, 1, .35 * k); } },
    bolt: { f: s => { const u = s.sh / 1000, a = hold(u, .3, .42, .9, 1.02), b = hold(u, .42, .58, .7, .88); return M4.mul(M4.trs(0, .058, .085 * b, 1, 1, 1, 0, 0, 1.0 * a), M4.trs(0, -.058, 0)); } } } }),
  38: long([0, .054, -1.11], [.62, .13, .2, .03], { l: [0, -.008, -.36], rp: [-.03, .0, -.2], rl: RL_B, v: [.2, -.2, -.5], mv: { core: { glow: 1.6, f: s => { const k = s.r ? ramp(s.r, .35, .8) : 1; return M4.mul(M4.trs(0, .054, -.28, Math.max(.05, k), Math.max(.05, k), Math.max(.02, k)), M4.trs(0, -.054, .28)); } } } }),
  33: blade(-.0, -.14, 1, [.3, -.36, -.66], [-.42, .1, .22], { tw: 1.05, th: .62 }),
  34: blade(-.25, .1, .7, [.34, -.38, -.74], [-.34, .1, .16], { tw: .9, eq: KDROP, th: .62 }),
  35: blade(-.03, -.08, .4, [.24, -.21, -.52], [-.5, .15, .25], { tw: .8, one: 1, eq: KTWIRL, th: 1.5 }),
  36: blade(-.31, .1, .6, [.34, -.36, -.76], [-.36, .1, .16], { tw: 1.1, eq: KDROP }),
  37: blade(-.27, .23, 1.2, [.34, -.42, -.74], [-.45, .1, .14], { tw: 1.1, th: .45 })
});
for (const D of Object.values(RELIC)) D.H = D;
// fialový dým: chomáče plynule stoupají, vlní se a rozplývají; počítají se jen z času, takže nikde neposkočí
function puffs(n, t, at, size, rise, al) {
  for (let i = 0; i < n; i++) { const h = i * .61803 % 1, sp = .16 + .07 * (i * .37 % 1), p = (t * sp + h) % 1, c = Math.floor(t * sp + h), k = (i * .7548 + c * .5698) % 1, b = at(k, i), w = i * 2.4 + c, o = Math.sin(p * Math.PI) ** 1.5 * al, d = (.35 + .65 * p) * size;
    const x = b[0] + Math.sin(t * .8 + w) * rise * .22 * p, y = b[1] + rise * p, z = b[2] + Math.cos(t * .7 + w * 1.3) * rise * .22 * p, g = i % 3 ? 1 : .55; R.particle(x, y, z, d, .5 * o * g, .17 * o * g, .92 * o * g, o * .62); }
}
function smokeW(w, M) { const D = RELIC[w], m = D ? D.m : [0, .05, -.62], mel = D?.melee; puffs(18, G.t, k => mel ? M4.point(M, 0, m[1] * (.42 + .58 * k), (k * 7 % 1 - .5) * .1) : M4.point(M, (k * 5 % 1 - .5) * .03, .07, .02 + (m[2] - .02) * k), .085, .19, .3); }
const Relics = {
  draw(w, M, e, em, far, vr) {
    const D = RELIC[w], W = WPN[w], sh = e ? now() - (e.shotAt || -1e9) : 1e9, s = { t: G.t, sh, r: e && e.rel > 0 ? 1 - e.rel / W.rel : 0, k: clamp(1 - sh / 700, 0, 1) ** 2, n: e ? (e.spinV ?? e.spin ?? 0) : 0 }; if (em >= 70 && em < 80) smokeW(w, D.tw ? M4.mul(M, M4.trs(0, 0, 0, 1, 1, 1, 0, D.tw, 0)) : M); if (D.tw) M = M4.mul(M, M4.trs(0, 0, 0, 1, 1, 1, 0, D.tw, 0));
    Mod.draw('w' + w, M, WHITE3, em, far, vr); for (const k in D.mv) { const g = D.mv[k]; Mod.draw('w' + w + k, g.f ? M4.mul(M, g.f(s)) : M, WHITE3, em + (g.glow || 0) * (.1 + .08 * Math.sin(s.t * 1.6) + .8 * s.k + (s.r ? .4 * Math.sin(s.r * 3.14) : 0)), far, vr); }
  }
};

// ---------- švihy na blízko: [čas, x, y, z, rx, ry, rz] ----------
const SW = {
  15: [[.5, [[0, 0, 0, 0, 0, 0, 0], [.22, .02, .14, .16, -.55, 0, -.1], [.42, -.16, .22, -.5, -.72, .06, -.15], [.6, -.14, .2, -.42, -.7, .06, -.12], [1, 0, 0, 0, 0, 0, 0]]], [.55, [[0, 0, 0, 0, 0, 0, 0], [.22, .16, .12, .05, .35, -.5, -.95], [.48, -.42, .05, -.22, -.6, .85, 1.1], [.62, -.46, -.02, -.18, -.65, .95, 1.2], [1, 0, 0, 0, 0, 0, 0]]], [.95, [[0, 0, 0, 0, 0, 0, 0], [.38, -.1, .34, .16, 1.05, 0, -.25], [.52, -.16, .02, -.38, -1.0, 0, -.1], [.68, -.16, -.06, -.36, -1.12, 0, -.1], [1, 0, 0, 0, 0, 0, 0]]]],
  17: [[.62, [[0, 0, 0, 0, 0, 0, 0], [.24, .2, .16, .06, -.1, -.95, -.9], [.5, -.5, .1, -.2, -.45, 1.15, .75], [.64, -.55, .04, -.16, -.45, 1.3, .8], [1, 0, 0, 0, 0, 0, 0]]], [.62, [[0, 0, 0, 0, 0, 0, 0], [.24, -.5, .12, 0, -.4, 1.2, 1.0], [.5, .22, .12, -.22, -.45, -.9, -.75], [.64, .28, .06, -.18, -.45, -1.05, -.8], [1, 0, 0, 0, 0, 0, 0]]], [1.05, [[0, 0, 0, 0, 0, 0, 0], [.4, .12, .4, .15, 1.0, -.3, -.55], [.55, -.28, .0, -.36, -.95, .35, .3], [.7, -.3, -.08, -.32, -1.1, .4, .35], [1, 0, 0, 0, 0, 0, 0]]]]
};
const stab = SW[15][0][1], cutL = SW[15][1][1], cutR = SW[17][1][1], chop = SW[15][2][1];
SW[33] = [[.42, cutR], [.42, cutL], [.9, chop]]; SW[34] = [[.8, SW[17][0][1]], [.8, cutR], [1.3, chop]]; SW[35] = [[.24, stab], [.24, cutL], [.62, chop]]; SW[36] = [[.64, cutL], [.64, cutR], [1.1, chop]]; SW[37] = [[.42, stab], [.42, stab], [.86, chop]];
const swingPose = e => { const k = SW[e.w]?.[e.swK || 0]; if (!k) return null; const u = (now() - (e.shotAt || -1e9)) / 1000 / k[0]; return u < 1 ? KF(k[1], u) : null; };

// ---------- poloha a animace v pohledu z očí ----------
const HOLS = [[0, 0, 0, 0, 0, 0, 0], [1, .04, -.55, .1, -.7, .25, .1]], INSP = [[0, 0, 0, 0, 0, 0, 0], [.18, -.16, .07, .02, .12, .95, .35], [.42, -.17, .08, .02, .16, 1.1, .5], [.6, -.06, .06, .02, .25, -.75, -.7], [.82, -.06, .06, .02, .22, -.85, -.8], [1, 0, 0, 0, 0, 0, 0]], INSM = [[0, 0, 0, 0, 0, 0, 0], [.25, -.12, .1, -.12, .35, .5, .1], [.6, -.12, .1, -.12, .35, 3.6, .1], [.82, -.1, .06, -.08, .2, 6.28, 0], [1, 0, 0, 0, 6.2832, 0]].map(a => a.length < 7 ? [...a, 0] : a);
const INSPECT = 3700, HOLSTER = 210;
function relicView(e, w) {
  const D = RELIC[w], W = WPN[w], t = G.t, sum = [...D.v, ...(D.b || [0, 0, 0])], add = (a, k = 1) => { for (let i = 0; i < 6; i++) sum[i] += a[i] * k; }, hol = V.hw === w && w !== e.w ? (now() - V.ht) / HOLSTER : -1;
  const sp = Math.min(1, Math.hypot(e.vx, e.vz) / 8), side = (e.vx * Math.cos(e.yaw) - e.vz * Math.sin(e.yaw)) / 9, hv = D.melee ? 1.5 : D.small ? .7 : 1, run = V.run || 0, bob = (e.ground ? sp : 0) * hv * (1 + run);
  add([Math.sin(V.bob) * .011 * bob, Math.abs(Math.cos(V.bob)) * .012 * bob + Math.sin(t * 1.6) * .0045 * hv - (G.landDip || 0) * .1, 0, Math.sin(t * 1.6 + 1) * .008 * hv + V.sy, V.sx, Math.sin(t * .9) * .01 * hv - side * .07]);
  if (hol >= 0) add(KF(HOLS, hol)); else {
    add(KF(D.eq, V.sw)); add(D.melee ? [-.05, .06, .06, .28, .25, .35] : D.small ? [-.02, -.05, .06, .5, .15, .1] : [-.1, -.045, .06, -.18, .75, .28], run);
    const sh = now() - (e.shotAt || -1e9); if (D.rk && sh < D.rk[0] * 1300) { const u = sh / 1300 / D.rk[0], k = u < .14 ? Math.sin(u / .14 * HP) : (.5 + .5 * Math.cos((u - .14) / .86 * Math.PI)) ** 1.4, sg = (e.spin || 0) & 1 ? 1 : -1; add([0, k * .012, D.rk[1] * k, D.rk[2] * k, 0, D.rk[3] * k * sg]); }
    if (e.rel > 0 && D.rl) add(KF(D.rl, 1 - e.rel / W.rel)); const q = swingPose(e); if (q) add(q);
    const im = (now() - (V.imp || -1e9)) / 380; if (D.melee && im < 1) add([0, .02, .1, .16, 0, .06], Math.sin(im * 8) * (1 - im) ** 2); // náraz čepele
    const iu = (now() - (V.insp || -1e9)) / INSPECT; if (iu < 1) add(KF(D.melee ? INSM : INSP, iu));
  } return M4.mul(G.cam.m, M4.trs(sum[0], sum[1], sum[2], ...(D.melee ? [.84, .84, .84] : [.84, .84, .84]), sum[3], sum[4], sum[5]));
}
// kde je levá ruka: při nabíjení sáhne pro střelu a k zásobníku
function relicLeft(w, e) { const H = RELIC[w].H, u = e.rel > 0 ? 1 - e.rel / WPN[w].rel : 0; if (!u) return H.l; const a = ramp(u, .1, .24) - ramp(u, .8, .93), f = hold(u, .3, .4, .46, .56), p = H.l.map((x, i) => lerp(x, H.rp[i], a)); return [p[0] - .05 * f, p[1] - .42 * f, p[2] + .12 * f]; }
function relicArms(e, w, M) {
  const D = RELIC[w], H = D.H, P = p => M4.point(M, ...p), hv = holoReady(e) ? holoView(e) : null, sl = SLV[pf.look[2]], fxa = 10 * gearFx('armor', pf.look[2]), ac = teamCol(e) || hex(PAL[pf.look[3]]), c = sl[3] == null ? ac : hex(sl[3]), c0 = sl[2] == null ? ac : hex(sl[2]), m = G.cam.m, cam = (x, y, z) => M4.point(m, x, y, z);
  const arm = (h, el, s, zh) => { const l = Math.hypot(el[0] - h[0], el[1] - h[1], el[2] - h[2]), k = FOL / l, h2 = [h[0] + (el[0] - h[0]) / l * .07, h[1] + (el[1] - h[1]) / l * .07, h[2] + (el[2] - h[2]) / l * .07]; const vr = isSet('armor', pf.look[2]) ? palV(pf.look[3], teamCol(e) && TEAM[e.team].c) : null, E = [h2[0] + (el[0] - h[0]) * k, h2[1] + (el[1] - h[1]) * k, h2[2] + (el[2] - h[2]) * k]; if (hv) return hv.arm(E, h2, zh, s); drawFore(E, h2, zh, s, sl[1], c, fxa, false, vr); const q = cam(s * .3, -.6, .3), n = Math.hypot(q[0] - E[0], q[1] - E[1], q[2] - E[2]) || 1; Mod.draw(sl[0], boneM(E.map((x, i) => x + (q[i] - x) / n * UPL), E, zh, s), c0, fxa, false, vr); };
  const down = [-M[4], -M[5], -M[6]];
  if (D.melee) { const ax = [M[4], M[5], M[6]]; arm(P(H.g), cam(.42, -.62, .12), 1, ax.map(x => -x)); if (!D.one) arm(P(H.l), cam(-.42, -.6, .05), -1, ax.map(x => -x)); return; }
  arm(P([H.g[0], H.g[1] - .012, H.g[2] - .055]), P([.12, -.25, .55]), 1, down); const l = relicLeft(w, e); arm(P([l[0] - (D.small ? .03 : 0), l[1] - (D.small ? .02 : .03), l[2]]), cam(-.34, -.5, .05), -1, down);
}
