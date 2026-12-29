// Mapy: kvádry, skokánky, sebratelné věci, místa zrození a navigace pro boty.
// Materiály: 0 hladký, 1 panely, 2 kameny, 3 plech, 4 prkna, 5 písek/tráva, 6 svítící, 7 okna, 8 výstražné pruhy
'use strict';

function mapBuilder() {
  const m = { boxes: [], pads: [], items: [], spawns: [] };
  // x,z střed; y spodek; w,h,d rozměry
  m.b = (x, y, z, w, h, d, mat, col, deco) => m.boxes.push({ min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2], mat, c: hex(col), deco });
  // schody od (x,z) směrem dx/dz, z výšky y0 do y1
  m.stairs = (x, z, dx, dz, y0, y1, len, width, mat, col) => {
    const n = Math.ceil((y1 - y0) / .42), s = len / n;
    for (let i = 0; i < n; i++) { const t = (i + .5) * s, top = y0 + (y1 - y0) * (i + 1) / n; m.b(x + dx * t, y0 - .6, z + dz * t, dx ? s : width, top - y0 + .6, dz ? s : width, mat, col); }
  };
  // skokánek, který hráče přesně donese do cíle
  m.pad = (x, y, z, tx, ty, tz, apex) => {
    const top = Math.max(y, ty) + apex, vy = Math.sqrt(2 * GRAV * (top - y)), t = vy / GRAV + Math.sqrt(2 * (top - ty) / GRAV);
    m.pads.push({ x, y, z, v: [(tx - x) / t, vy, (tz - z) / t], to: [tx, ty, tz] });
  };
  m.item = (type, x, y, z) => m.items.push({ type, x, y, z });
  m.sp = (x, y, z) => m.spawns.push({ x, y, z });
  // portál: stojí na místě, yaw je směr, kterým z něj hráč vyjde
  m.gate = (x, y, z, yaw) => (m.gates ||= []).push({ x, y, z, yaw });
  return m;
}
const GRAV = 22;

function cityBelow(m) {
    // město pod střechami
    let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, pal = [0xe9dfcf, 0xd98a5e, 0xc9d6d3, 0xe6b873, 0xbccfd6, 0xd9b9a0];
    for (let i = 0; i < 130; i++) { const a = R() * 6.283, d = 50 + R() * R() * 190, h = 20 + R() * 34, w = 9 + R() * 15; m.b(Math.cos(a) * d, -48, Math.sin(a) * d, w, h + (d > 110 ? R() * 34 : 0), 9 + R() * 15, 7, pal[R() * 6 | 0], 1); }
}
const MAPS = {
  strechy() {
    const m = mapBuilder(), CON = 0xc4b8a6, RED = 0xd9573a, TEAL = 0x2f8f8a, WHITE = 0xe0d8c8, YEL = 0xf6b81f, DARK = 0x4a4f57, WOOD = 0xb98352;
    m.name = 'Střechy'; m.kill = -16; m.bound = 46; m.half = 34;
    m.env = { sun: [.55, .8, .38], sunCol: [2.15, 1.88, 1.48], skyA: [.42, .58, .74], groundA: [.36, .3, .25], fog: [.50, .74, .84], fogD: .0055, zen: [.07, .42, .72], hor: [.72, .89, .93], sunGlow: [1, .9, .65], refl: [0, .75, 0], grade: [.8, .86, .30, .30], tint: [.94, .98, 1.06] };
    m.b(0, -4, 0, 26, 4, 26, 1, CON);                                   // střed
    m.b(0, 0, 0, 7, 4.5, 7, 1, RED); m.b(0, 4.5, 0, 7.6, .001, 7.6, 1, WHITE, 1);
    m.b(0, 3.6, 0, 7.5, .35, 7.5, 0, WHITE);
    for (const s of [1, -1]) {
      const b = (x, y, z, w, h, d, ...r) => m.b(x * s, y, z * s, w, h, d, ...r);
      // severní / jižní střecha
      b(0, -4, -25, 32, 6, 14, 1, CON);
      m.stairs(-7 * s, -13 * s, 0, -s, 0, 2, 5, 5, 1, TEAL); m.stairs(8 * s, -13 * s, 0, -s, 0, 2, 5, 3.4, 1, TEAL);
      b(0, 2, -28.4, 12, 3.5, 6, 7, WHITE); b(0, 5.45, -28.4, 12.6, .001, 6.6, 0, RED, 1);
      b(-6, 5.5, -31.2, .3, .9, .6, 0, DARK);
      b(0, 4.18, -14.5, 2.6, .32, 22, 4, WOOD); b(0, 4.5, -24.6, 2.6, .5, 1.6, 4, WOOD); // lávka z věže
      b(-12.5, 2, -27, 3, 1.3, 3, 3, TEAL); b(-12.5, 3.3, -27.6, 1.8, .9, 1.6, 3, YEL);
      b(11.5, 2, -22.2, 2.4, 1.25, 2.4, 4, WOOD); b(12.6, 2, -29, 3.4, 2.4, 2, 3, DARK);
      b(-4.5, 2, -20.6, 3.6, 1.1, .7, 1, WHITE);
      b(15.7, 2, -25, .6, .55, 14, 1, WHITE); b(-15.7, 2, -28, .6, .55, 8, 1, WHITE); b(0, 2, -31.7, 32, .55, .6, 1, WHITE);
      // východní / západní střecha
      b(25.5, -4, 0, 15, 4, 26, 1, 0xb9ab98);
      b(15.5, -.4, 7.5, 5.1, .4, 4, 4, WOOD); b(15.5, -.4, -8, 5.1, .4, 3, 4, WOOD);
      b(27.5, 0, 0, 7, 4.8, 8, 7, 0xe7a04b); b(27.5, 4.8, 0, 7.6, .001, 8.6, 0, TEAL, 1);
      b(30.4, 4.8, 2.8, 1.2, 1.1, 2, 3, DARK); b(24.6, 4.8, -2.6, .9, .7, 2.4, 1, WHITE);
      b(20.6, 0, 4, 1.6, 1.25, 1.6, 4, WOOD); b(20.4, 0, -3.6, .7, 1.2, 4, 1, WHITE);
      b(30.5, 0, 9, 3, 1.3, 3, 3, RED); b(23.5, 0, -10.6, 3.4, 1.15, 1, 1, WHITE);
      b(32.7, 0, 0, .6, .55, 26, 1, WHITE);
      // kryty uprostřed
      b(8.6, 0, 3.6, 2.2, 1.25, 2.2, 4, WOOD); b(8.6, 1.25, 3.4, 1.3, 1.1, 1.3, 4, 0xa06f42);
      b(-9, 0, 6.8, 4, 1.1, .8, 1, WHITE); b(4.4, 0, 9.2, .8, 1.1, 3.6, 1, WHITE); b(11, 0, -10.6, 2.6, 2.2, 2.6, 3, DARK);
      b(-12.7, 0, 1, .6, .5, 7, 1, WHITE);
      // výstražný lem
      b(13.02, -.35, 0, .05, .34, 26, 8, YEL, 1); b(0, 1.6, -17.97, 32, .36, .05, 8, YEL, 1);
      // skokánky
      m.pad(9.6 * s, 0, -4.4 * s, 2.2 * s, 4.5, -.6 * s, 1.6);
      m.pad(30.5 * s, 0, -10.8 * s, 9.5 * s, 2, -25 * s, 3);
      m.pad(-13.4 * s, 2, -20 * s, -26 * s, 0, -8.5 * s, 2.5);
      m.pad(21 * s, 0, 11 * s, 25.6 * s, 4.8, 1.4 * s, 1.4);
      // věci
      m.item('hp', 11.4 * s, 0, 8.6 * s); m.item('hp', 9.5 * s, 2, -29 * s); m.item('ammo', 0, 2, -21.5 * s); m.item('ammo', 24 * s, 0, 8 * s);
      m.item('ar', -11 * s, 2, -22.5 * s); m.item('hp', 26 * s, 0, -8 * s); m.item('ammo', 27.5 * s, 4.8, -1 * s); m.item('ar', 4 * s, 5.5, -28.4 * s);
      for (const p of [[-13, 2, -30], [13.8, 2, -26], [3, 2, -23], [22, 0, 0], [30, 0, 6], [28, 0, -11.5], [-6, 0, 10.5], [10.5, 0, 0], [-3, 5.5, -28]]) m.sp(p[0] * s, p[1], p[2] * s);
    }
    m.item('mega', 0, 4.5, 0);
    cityBelow(m);
    for (const [x, z, w, d] of [[0, 0, 24, 24], [0, -25, 30, 12], [0, 25, 30, 12], [25.5, 0, 13, 24], [-25.5, 0, 13, 24]]) m.b(x, -48, z, w, 44.02, d, 7, 0xd8c4a8, 1);
    m.b(0, -49, 0, 700, 1, 700, 5, 0x8fa39a, 1);
    return m;
  },
  portal() { // uzavřená hala s pěti portály
    const m = mapBuilder(), FL = 0x211a2e, WALL = 0x2c1c47, BLK = 0x16121f, PUR = 0x46286f, MET = 0x34304a, NEO = 0xa24bff, PINK = 0xe04bd0;
    m.name = 'Portály'; m.kill = -12; m.bound = 32; m.half = 23;
    m.env = { sun: [.28, 1, .2], sunCol: [.95, .82, 1.25], skyA: [.62, .5, .92], groundA: [.4, .28, .58], fog: [.075, .04, .13], fogD: .012, zen: [.02, .01, .04], hor: [.05, .03, .09], sunGlow: [0, 0, 0], refl: [.7, 0, 0], grade: [1.25, 1.02, .10, .34], tint: [.98, .96, 1.08], lift: 1.32 };
    m.b(0, -1, 0, 46, 1, 46, 1, FL);
    for (const s of [1, -1]) {
      const b = (x, y, z, w, h, d, ...q) => m.b(x * s, y, z * s, w, h, d, ...q);
      // vnější zdi s výklenky a svítícími pruhy
      b(0, 0, 22.5, 46, 9, 1, 1, WALL); b(22.5, 0, 0, 1, 9, 44, 1, WALL);
      b(0, .9, 21.97, 44, .1, .08, 6, NEO, 1); b(0, 7.6, 21.97, 44, .16, .08, 6, NEO, 1); b(21.97, 7.6, 0, .08, .16, 44, 6, NEO, 1); b(21.97, .9, 0, .08, .1, 44, 6, NEO, 1);
      for (let x = -18; x <= 18; x += 6) if (Math.abs(x) > 3) { b(x, 0, 21.7, .9, 9, .7, 0, BLK); }
      // ochoz podél východní a západní zdi
      b(19.4, 3.8, 0, 5.2, .4, 44, 1, PUR); b(16.78, 3.9, 0, .06, .16, 44, 6, PINK, 1);
      b(16.95, 4.2, -9, .3, .8, 26, 3, MET); b(16.95, 4.2, 15, .3, .8, 14, 3, MET);
      for (const z of [-16, -8, 0, 16]) b(17.4, 0, z, .9, 3.8, .9, 0, BLK);
      m.stairs(15.6 * s, 13.2 * s, 0, -s, 0, 4.2, 7.2, 2.4, 1, MET);
      // vnitřní zdi
      b(-11.2, 0, 9, .8, 3.4, 8.4, 1, WALL); b(-7.4, 0, 13.6, 8.4, 3.4, .8, 1, WALL); b(-7.4, 3.4, 13.6, 8.4, .08, .5, 6, NEO, 1); b(-11.2, 3.4, 9, .5, .08, 8.4, 6, NEO, 1);
      b(9.2, 0, -2.6, 1.3, 9, 1.3, 0, BLK); b(9.2, 0, 2.6, 1.3, 9, 1.3, 0, BLK); b(9.2, 2.2, -2.6, 1.36, .12, 1.36, 6, NEO, 1); b(9.2, 2.2, 2.6, 1.36, .12, 1.36, 6, NEO, 1);
      // kryty
      b(8.4, 0, 10.4, 2.2, 1.3, 2.2, 3, PUR); b(8.4, 1.3, 10.4, 1.2, 1, 1.2, 3, MET); b(4.8, 0, 15.6, .8, 1.2, 3.6, 1, PUR); b(12.4, 0, -6.4, 2, 1.25, 2, 3, MET); b(-13.8, 0, 1.8, 1.8, 1.25, 3.2, 3, PUR); b(20.6, 4.2, -11, 1.8, 1.2, 1.8, 3, MET); b(20.4, 4.2, 12, 1.8, 1.2, 1.8, 3, PUR);
      // střední plošina
      m.stairs(0, 9.4 * s, 0, -s, 0, 2, 4.7, 4, 1, MET); b(4.4, 2, 2.9, .4, .8, 3.6, 3, MET); b(4.72, 1.5, 0, .06, .14, 9.4, 6, PINK, 1); b(3.4, 1.5, 4.72, 2.6, .14, .06, 6, PINK, 1); b(-3.4, 1.5, 4.72, 2.6, .14, .06, 6, PINK, 1);
      // svítící pruhy na podlaze vedou k portálům
      b(1.9, 0, 14.6, .12, .012, 9, 6, NEO, 1); b(-1.9, 0, 14.6, .12, .012, 9, 6, NEO, 1);
      m.pad(12 * s, 0, -15.5 * s, 19.2 * s, 4.2, -17 * s, 1.5);
      m.gate(0, 0, 20.2 * s, s > 0 ? 0 : Math.PI); m.gate(20.6 * s, 4.2, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2);
      m.item('hp', 7 * s, 0, 18.5 * s); m.item('ammo', -14.5 * s, 0, 12 * s); m.item('ar', 19.4 * s, 4.2, -7 * s); m.item('ammo', 19.4 * s, 4.2, 8 * s); m.item('hp', 13 * s, 0, 1.4 * s); m.item('ar', -7.5 * s, 0, 10.4 * s); m.item('hp', -19 * s, 0, 18 * s);
      for (const p of [[-19, 0, 19], [12, 0, 19], [-7, 0, 17.6], [19.5, 0, -8], [19.5, 4.2, 17], [19.5, 4.2, -15], [-14, 0, 6], [6.6, 0, 6.6]]) m.sp(p[0] * s, p[1], p[2] * s);
    }
    m.b(0, 0, 0, 9.4, 2, 9.4, 1, PUR); m.gate(0, 2, 0, Math.PI / 2); m.item('mega', -3, 2, 0);
    m.lights = [[0, 5.5, 0, 13], [0, 4, 16.5, 12], [0, 4, -16.5, 12], [16, 6.6, 0, 12], [-16, 6.6, 0, 12], [14, 5, 16, 11], [-14, 5, -16, 11], [-14, 5, 16, 11], [14, 5, -16, 11]].map(([x, y, z, q], i) => ({ x, y, z, r: q, c: i % 2 ? [.62, .26, 1] : [.85, .3, .95], k: 1.15 }));
    // strop se světly; do stínů se nepočítá
    const c0 = m.boxes.length; m.b(0, 9, 0, 46, .6, 46, 1, BLK); for (const x of [-15, -5, 5, 15]) m.b(x, 8.88, 0, .45, .13, 40, 6, 0xc79bff); for (const q of m.boxes.slice(c0)) q.ns = 1;
    return m;
  },
  zona() { // opuštěná osada v lese: domy, sklad, bunkr, tunel, kontejnery, křoví; každý úkryt má aspoň dva přístupy
    const m = mapBuilder(), CONC = 0x6f747a, DCON = 0x4b5057, BRICK = 0x7a4a3c, PLAS = 0x8d8672, WOOD = 0x6b4f37, WOOD2 = 0x8a6845, STEEL = 0x3a4048, RUST = 0x86492c, BLUE = 0x2c4f78, GREEN = 0x3e5b46, GRASS = 0x38482f, WARM = 0xffc27a, COLD = 0x9fd0ff;
    m.name = 'Zóna'; m.kill = -14; m.bound = 40; m.half = 31;
    m.env = { sun: [-.5, .62, .46], sunCol: [1.2, 1.25, 1.42], skyA: [.44, .54, .68], groundA: [.27, .29, .28], fog: [.13, .19, .25], fogD: .0085, zen: [.02, .045, .10], hor: [.20, .29, .36], sunGlow: [.55, .65, .8], refl: [0, 1, 0], grade: [1.1, .95, .10, .32], tint: [.95, 1.0, 1.06], lift: 1.42 };
    // stěna s otvory [střed, šířka, odkud, kam]; ax 0 = vede podél x, 1 = podél z
    const wall = (b, ax, p, a0, a1, y, h, t, mat, col, ops = []) => {
      const put = (u0, u1, y0, y1) => { if (u1 - u0 > .01 && y1 - y0 > .01) ax ? b(p, y + y0, (u0 + u1) / 2, t, y1 - y0, u1 - u0, mat, col) : b((u0 + u1) / 2, y + y0, p, u1 - u0, y1 - y0, t, mat, col); };
      let u = a0; for (const [c, w, lo, hi] of ops.slice().sort((q, r) => q[0] - r[0])) { put(u, c - w / 2, 0, h); put(c - w / 2, c + w / 2, 0, lo); put(c - w / 2, c + w / 2, hi, h); u = c + w / 2; } put(u, a1, 0, h);
    };
    const D = c => [c, 2, 0, 2.4], O = (c, w = 1.5) => [c, w, 1, 2.1], T = m.tris = []; m.veils = [];
    let seed = 41; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
    const tri = (P, N, c, ao) => { for (let i = 0; i < 3; i++) T.push([...P[i], ...(N[0].length ? N[i] : N), ...c, ao.length ? ao[i] : ao, 0]); };
    // list: kosočtverec natočený ven z koule křoví
    const leaf = (x, y, z, nx, ny, nz, s, c, ao) => {
      let ax = nz, az = -nx, l = Math.hypot(ax, az) || 1; ax /= l; az /= l; const a = R() * 6.28, ux = -ny * az, uy = nz * ax * -1 + nx * az, uz = ny * ax, C = Math.cos(a) * s, S = Math.sin(a) * s;
      const p = [ax * C + ux * S, uy * S, az * C + uz * S], q = [(-ax * S + ux * C) * .55, uy * C * .55, (-az * S + uz * C) * .55], A = [x - p[0], y - p[1], z - p[2]], B = [x + q[0], y + q[1], z + q[2]], E = [x + p[0], y + p[1], z + p[2]], F = [x - q[0], y - q[1], z - q[2]], n = [nx, ny * .6 + .4, nz]; tri([A, B, E], n, c, ao); tri([A, E, F], n, c, ao);
    };
    const bush = (x, z, w, d, h = 1.95) => {
      m.veils.push({ min: [x - w / 2, 0, z - d / 2], max: [x + w / 2, h, z + d / 2] });
      const k = Math.round((w * d * .9 + (w + d) * h * 1.5) * 9);
      for (let i = 0; i < k; i++) { const a = R() * 6.28, v = R(), r = Math.sqrt(1 - v * v), q = i % 4 ? rr(.86, 1.04) : rr(.4, .8), sg = Math.sign, e = .7, px = sg(Math.cos(a)) * Math.abs(r * Math.cos(a)) ** e, pz = sg(Math.sin(a)) * Math.abs(r * Math.sin(a)) ** e, py = v ** .8, t = rr(.75, 1.25); leaf(x + px * w / 2 * q, .08 + py * h * q, z + pz * d / 2 * q, r * Math.cos(a), v, r * Math.sin(a), rr(.17, .3), [.17 * t, .27 * t, .13 * t], .35 + .6 * py * q); }
    };
    const grass = (x, z, r, n) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * r, gx = x + Math.cos(a) * q, gz = z + Math.sin(a) * q, b = R() * 6.28, h = rr(.18, .5), t = rr(.7, 1.2), lx = rr(-.12, .12), lz = rr(-.12, .12); tri([[gx - Math.cos(b) * .035, 0, gz - Math.sin(b) * .035], [gx + Math.cos(b) * .035, 0, gz + Math.sin(b) * .035], [gx + lx, h, gz + lz]], [0, 1, 0], [.24 * t, .3 * t, .15 * t], [.5, .5, 1]); } };
    // smrk: kmen a patra větví se zubatým okrajem
    const pine = (x, z, H, solid = 1) => {
      m.b(x, -.1, z, .42, H * .8, .42, 4, 0x4a3626, solid ? 0 : 1); const n = 6, k = 11, lo = solid ? 2.3 : .7;
      for (let f = 0; f < n; f++) { const y0 = lo + (H - lo) * f / n, y1 = y0 + (H - lo) / n * 1.9, rad = (H * .23) * (1 - f / n) + .35, o = R() * 6, t = rr(.8, 1.1), c = [.11 * t, .2 * t, .13 * t]; for (let i = 0; i < k; i++) { const a = o + i / k * 6.283, b = o + (i + 1) / k * 6.283, g = (a + b) / 2, r1 = rad * rr(.88, 1.12), n1 = q => [Math.cos(q) * .8, .6, Math.sin(q) * .8], top = [x, Math.min(H, y1), z]; const M = [x + Math.cos(g) * r1, y0 - .25, z + Math.sin(g) * r1], P = q => [x + Math.cos(q) * rad * .72, y0 + .12, z + Math.sin(q) * rad * .72]; tri([P(a), top, M], [n1(a), n1(g), n1(g)], c, [.45, .9, .75]); tri([M, top, P(b)], [n1(g), n1(g), n1(b)], c, [.75, .9, .45]); } }
    };
    // kulatina ležící podél x
    const log = (x, y, z, L, r, ax) => { const k = 10, P = (a, u) => { const c = Math.cos(a) * r, s = Math.sin(a) * r; return ax ? [x + c, y + s, z + u] : [x + u, y + s, z + c]; }, N = a => ax ? [Math.cos(a), Math.sin(a), 0] : [0, Math.sin(a), Math.cos(a)], c = hex(WOOD), e = hex(0xb08a5c); for (let i = 0; i < k; i++) { const a = i / k * 6.283, b = (i + 1) / k * 6.283, h = L / 2; tri([P(a, -h), P(b, -h), P(b, h)], [N(a), N(b), N(b)], c, .8); tri([P(a, -h), P(b, h), P(a, h)], [N(a), N(b), N(a)], c, .8); for (const u of [-h, h]) { const q = ax ? [0, 0, Math.sign(u)] : [Math.sign(u), 0, 0]; tri([ax ? [x, y, z + u] : [x + u, y, z], P(a, u), P(b, u)], q, e, .85); } } };
    // sedlová střecha nad pevným stropem
    const gable = (x, y, z, w, d, h, col) => { const c = hex(col), X = w / 2, Z = d / 2, A = [x - X, y, z - Z], B = [x + X, y, z - Z], C = [x + X, y, z + Z], E = [x - X, y, z + Z], F = [x - X, y + h, z], G = [x + X, y + h, z], l = Math.hypot(h, Z), s0 = T.length; for (const [p, q, r, u, n] of [[A, B, G, F, [0, Z / l, -h / l]], [E, C, G, F, [0, Z / l, h / l]]]) { tri([p, q, r], n, c, .95); tri([p, r, u], n, c, .95); } for (let i = s0; i < T.length; i++) T[i][10] = 3; const g = hex(PLAS); tri([A, E, F], [-1, 0, 0], g, .9); tri([B, C, G], [1, 0, 0], g, .9); };
    const crate = (b, x, y, z, s = 1.2, c = WOOD2) => { b(x, y, z, s, s, s, 4, c); for (const k of [-1, 1]) for (const [w, d, ox, oz] of [[s + .05, .1, 0, k * (s / 2 - .04)], [.1, s + .05, k * (s / 2 - .04), 0]]) for (const h of [.02, s - .13]) b(x + ox, y + h, z + oz, w, .12, d, 0, WOOD, 1); };
    // kontejner, do kterého se dá vlézt: ends = [začátek, konec]: 0 zavřeno, 1 otevřeno, 2 napůl
    const cont = (b, x, y, z, ax, L, col, ends, door = 1) => {
      const W = 2.8, H = 2.55, t = .12, q = (u, v, yy, lu, lv, h, mat = 3, c = col, deco) => ax ? b(x + v, yy, z + u, lv, h, lu, mat, c, deco) : b(x + u, yy, z + v, lu, h, lv, mat, c, deco);
      for (const k of [-1, 1]) { q(0, k * (W / 2 - t / 2), y, L, t, H); for (const e of [-1, 1]) q(e * (L / 2 - .06), k * (W / 2 - .06), y, .2, .2, H + .02, 0, STEEL, 1); }
      q(0, 0, y + H - t, L, W, t); q(0, 0, y, L - .1, W - .2, .015, 4, 0x4a3a2c, 1);
      ends.forEach((e, i) => { const u = (i ? 1 : -1) * (L / 2 - t / 2); if (e === 0) q(u, 0, y, t, W, H); if (e === 2) q(u, -W / 4, y, t, W / 2, H); if (e && door) q(u + (i ? 1 : -1) * W * .25, W / 2 + .02, y + .05, W * .5, .07, H - .15); });
    };
    const lamp = (b, x, y, z, w, d, c = WARM) => b(x, y, z, w, .07, d, 6, c, 1), L = [], lt = (s, x, y, z, r, c, k = 1.1) => L.push({ x: x * s, y, z: z * s, r, c, k }), CW = [1, .66, .34], CC = [.45, .7, 1], CR = [1, .25, .16];
    // zem má díry: dva vstupy do tunelu a dvě šachty ve skladu
    const gnd = (x0, x1, z0, z1) => m.b((x0 + x1) / 2, -.6, (z0 + z1) / 2, x1 - x0, .6, z1 - z0, 5, GRASS);
    gnd(-13, 13, -1.5, 1.5);
    for (const s of [1, -1]) {
      const b = (x, y, z, w, h, d, ...q) => m.b(x * s, y, z * s, w, h, d, ...q), g = (x0, x1, z0, z1) => s > 0 ? gnd(x0, x1, z0, z1) : gnd(-x1, -x0, -z1, -z0);
      g(21, 31, -1.5, 1.5); g(-31, 31, 1.5, 3.6); g(-31, -1.2, 3.6, 6); g(1.2, 31, 3.6, 6); g(-31, 31, 6, 31);
      // ---- tunel
      b(8, -3.6, 0, 26, .4, 3, 2, DCON); b(0, -3.6, 3.75, 7, .4, 4.5, 2, DCON);
      m.stairs(13 * s, 0, s, 0, -3.2, 0, 8, 3, 1, CONC);
      b(12.25, -3.2, 1.75, 17.5, 3.2, .5, 1, CONC); b(12.25, -3.2, -1.75, 17.5, 3.2, .5, 1, CONC);
      b(3.75, -3.2, 3.75, .5, 2.6, 4.5, 1, CONC); b(-3.75, -3.2, 3.75, .5, 2.6, 4.5, 1, CONC); b(0, -3.2, 6.25, 8, 2.6, .5, 1, CONC);
      b(8.2, -3.2, 1.1, .8, 1.15, .8, 3, RUST); b(8.2, -3.2, 1.1, .84, .08, .84, 0, STEEL, 1); b(-2.7, -3.2, 5.3, 1.4, 1.2, 1.2, 4, WOOD2);
      b(6, -.95, -1.35, 14, .16, .16, 0, RUST, 1); b(6, -1.2, -1.4, 14, .1, .1, 0, STEEL, 1);
      lamp(b, 6, -.68, 0, 1.2, .2, 0xff6a48); lamp(b, -2.4, -.68, 4.4, .2, 1.2, COLD); lt(s, 6.5, -1.4, 0, 8, CR, 1.2); lt(s, 0, -1.4, 3.6, 8, CC, .9);
      for (const k of [-1, 1]) b(17, 0, 1.75 * k, 8, .9, .3, 1, CONC); b(17, .9, 1.75, 8, .06, .34, 8, 0xd9a92a, 1); b(17, .9, -1.75, 8, .06, .34, 8, 0xd9a92a, 1);
      // ---- sklad uprostřed, dvě patra
      b(4.95, 0, 5.75, 7.5, .012, 4.5, 1, DCON, 1); b(-4.95, 0, 5.75, 7.5, .012, 4.5, 1, DCON, 1); b(0, 0, 1.8, 17.4, .012, 3.6, 1, DCON, 1); b(0, 0, 7, 2.4, .012, 2, 1, DCON, 1); b(7.4, -.64, 0, 11.2, .05, 3, 1, DCON); b(0, -.64, 1.8, 7, .05, 3.6, 1, DCON);
      wall(b, 0, 8, -9.25, 9.25, 0, 3.1, .5, 1, BRICK, [D(6), O(-7.6, 1.2), O(1.4)]); wall(b, 0, 8, -9.25, 9.25, 3.4, 3.2, .5, 1, BRICK, [O(-6), O(-1.5, 2), O(2), O(6.5)]);
      wall(b, 1, 9, -7.75, 7.75, 0, 3.1, .5, 1, BRICK, [D(1), O(5.5), O(-3.6)]); wall(b, 1, 9, -7.75, 7.75, 3.4, 3.2, .5, 1, BRICK, [O(-5.5), O(-1.5, 2), O(5.5)]);
      b(0, 3.08, 8, 18.6, .34, .6, 1, DCON); b(9, 3.08, 0, .6, .34, 15.4, 1, DCON);
      const fl = (x0, x1, z0, z1) => b((x0 + x1) / 2, 3.1, (z0 + z1) / 2, x1 - x0, .3, z1 - z0, 4, WOOD);
      fl(-9.25, -3, 0, 2.5); fl(3, 9.25, 0, 2.5); fl(-9.25, 9.25, 2.5, 5.3); fl(-9.25, -6.4, 5.3, 8.25); fl(-1.4, 9.25, 5.3, 8.25); // nad schody musí zbýt místo na hlavu i cestou dolů
      m.stairs(-1 * s, 6.5 * s, -s, 0, 0, 3.4, 5.4, 2, 4, WOOD2); b(-4.15, 3.4, 5.4, 4.3, .95, .12, 4, WOOD2);
      b(0, 3.4, 2.6, 4, .9, .14, 3, STEEL); b(3.1, 3.4, -1, .14, .9, 2.4, 3, STEEL);
      wall(b, 1, 4, 3, 7.75, 0, 3.1, .3, 1, PLAS, [D(5)]); wall(b, 0, 3, 3.85, 8.75, 0, 3.1, .3, 1, PLAS, [D(7)]);
      wall(b, 1, 4, 3, 7.75, 3.4, 3.2, .25, 4, WOOD2, [D(5)]); wall(b, 0, 3, 3.9, 8.75, 3.4, 3.2, .25, 4, WOOD2, [D(7)]);
      crate(b, 8, 0, -1.8); crate(b, 7.9, 1.2, -1.7, .9); crate(b, 6.6, 0, -1.9, 1); crate(b, 8.3, 0, 4, .9); b(4.8, 0, 7.2, 1, 2.1, .9, 3, GREEN); b(-8, 0, 2.7, 1.2, 2.2, 2.4, 3, BLUE); crate(b, -5.4, 0, 4.6); crate(b, 5.2, 0, -4, 1.1);
      crate(b, 8, 3.4, 4.2); crate(b, 5, 3.4, 7.2, 1); crate(b, -8.1, 3.4, 1.6); b(-5.5, 3.4, 3.2, 2.6, 1.1, .7, 3, GREEN); crate(b, 1.6, 3.4, 7); b(5, 3.4, 1, .8, 1.9, 2, 3, STEEL);
      m.pad(0, -3.2, 4.8 * s, -2.4 * s, 0, 3.2 * s, 1);
      lamp(b, 6.5, 3.02, 5.4, 1.4, .2); lt(s, 6.5, 2.4, 5.4, 7, CW); lamp(b, 0, 3.02, 4.2, 1.6, .2); lt(s, 0, 2.3, 4.2, 9, CW, .9); lamp(b, 6.5, 6.52, 5.5, 1.4, .2); lt(s, 6.5, 5.8, 5.4, 7, CW); lamp(b, -5, 6.52, 2.8, 1.6, .2, COLD); lt(s, -5, 5.6, 2.8, 9, CC, .9);
      // ---- dům se dvěma patry
      const wd = (lvl, ops) => [[0, 15, 15, 25], [0, 23, 15, 25], [1, 15, 15.2, 22.8], [1, 25, 15.2, 22.8]].forEach(([ax, p, a, c], i) => wall(b, ax, p, a - (ax ? 0 : .2), c + (ax ? 0 : .2), lvl, lvl ? 2.9 : 2.95, .4, lvl ? 4 : 2, lvl ? WOOD2 : PLAS, ops[i]));
      wd(0, [[D(18), O(23)], [O(16.8, 1.4)], [O(17), O(20.8)], [D(17), O(20)]]); wd(3.2, [[O(17), O(22.8)], [O(17), O(21)], [O(17.4), O(21)], [O(17.2), O(21)]]);
      b(20, 0, 19, 9.6, .02, 7.6, 4, WOOD, 1);
      const h2 = (x0, x1, z0, z1) => b((x0 + x1) / 2, 2.95, (z0 + z1) / 2, x1 - x0, .25, z1 - z0, 4, WOOD); h2(15, 25, 15, 21.1); h2(15, 18, 21.1, 23); h2(23, 25, 21.1, 23);
      m.stairs(23.2 * s, 22 * s, -s, 0, 0, 3.2, 5.2, 1.6, 4, WOOD); b(20.4, 3.2, 21.05, 4.8, .9, .1, 4, WOOD);
      wall(b, 1, 20, 15.2, 21, 0, 2.95, .25, 1, PLAS, [D(19)]); wall(b, 1, 21, 15.2, 21, 3.2, 2.9, .25, 4, WOOD, [D(19)]);
      b(20, 6.1, 19, 11, .25, 9, 4, WOOD); gable(20 * s, 6.35, 19 * s, 11.4, 9.6, 2.7, 0x51332c);
      b(16, 0, 18.9, .9, 2.1, 1.7, 4, WOOD); b(23.9, 0, 15.9, 1.8, .85, .9, 4, WOOD2); b(22, 0, 20.4, 1.6, .8, .9, 4, WOOD2); b(24.2, 3.2, 15.9, 1, 2, .9, 4, WOOD); b(22.3, 3.2, 20.1, 2, .55, 1.1, 0, 0x5c6675); b(16.1, 3.2, 19.2, 1, 1, 1.4, 4, WOOD); b(19.2, 3.2, 15.8, 1.6, 1.9, .8, 4, WOOD);
      b(23.6, 6.3, 21.4, .8, 2.6, .8, 2, BRICK, 1); lamp(b, 17.6, 2.87, 18.4, .5, .5); lt(s, 17.6, 2.2, 18.4, 7, CW, 1.2); lamp(b, 23, 6.02, 18, .5, .5); lt(s, 23, 5.4, 18, 7, CW);
      // ---- kontejnery
      cont(b, 14, 0, -18, 1, 7, RUST, [1, 2]); cont(b, 21, 0, -23, 0, 9, BLUE, [2, 1]); cont(b, 19.6, 2.56, -23, 0, 6.2, GREEN, [2, 1], 0); cont(b, 20.5, 0, -13.5, 0, 5.6, GREEN, [1, 1]); cont(b, 27, 0, -17.5, 1, 7, RUST, [2, 1]);
      crate(b, 18.6, 0, -18.4, 1.25); crate(b, 19.9, 0, -18.1, 1.25); crate(b, 19.3, 1.25, -18.2, 1); crate(b, 21.6, 0, -20.6, 1.1); b(22, 0, -17.6, 2.4, 1.15, .5, 1, CONC);
      m.pad(23.6 * s, 0, -19 * s, 24.1 * s, 2.57, -22.9 * s, 1.2);
      // ---- bunkr u ústí tunelu
      wall(b, 1, 24.2, -5, 5, 0, 2.7, .6, 1, CONC, [[-3, 2.4, 1.05, 1.75], [0, 2.4, 1.05, 1.75], [3, 2.4, 1.05, 1.75]]); wall(b, 1, 30, -5, 5, 0, 2.7, .6, 1, CONC);
      for (const k of [-1, 1]) wall(b, 0, 4.7 * k, 24.5, 29.7, 0, 2.7, .6, 1, CONC, [D(28), [25.8, 1, 1.05, 1.75]]);
      b(27.1, 2.7, 0, 7, .5, 10.8, 1, DCON); b(27, 0, 0, 5, .012, 8.8, 1, DCON, 1); b(27, 0, 0, .5, 2.7, 3, 1, CONC); crate(b, 25.3, 0, -3.6, .95); b(29.1, 0, 2.6, .9, 1.9, 1.6, 3, GREEN);
      b(23.75, 2.35, 0, .3, .5, 10.8, 5, 0x3c4a31, 1); lamp(b, 28.4, 2.62, 0, .2, 1.2, 0xff6a48); lt(s, 28.3, 2, 0, 8, CR);
      // ---- posed v lese
      for (const x of [-2.3, 2.3]) for (const z of [21.2, 24.8]) b(x, 0, z, .3, 6.2, .3, 4, WOOD); b(0, 3.3, 24, 5.2, .25, 6.2, 4, WOOD); for (const x of [-2.3, 2.3]) b(x, 0, 26.8, .3, 4.4, .3, 4, WOOD); b(1.1, 3.55, 27, 2.7, .8, .12, 4, WOOD2);
      wall(b, 0, 21, -2.6, 2.6, 3.55, 2.3, .16, 4, WOOD2, [[0, 3.6, .95, 1.75]]); for (const k of [-1, 1]) wall(b, 1, 2.5 * k, 21.1, 25.1, 3.55, 2.3, .16, 4, WOOD2, [k > 0 ? [23, 1.8, 0, 2.1] : [23, 2, .95, 1.75]]); wall(b, 0, 25, -2.6, 2.6, 3.55, 2.3, .16, 4, WOOD2, [[-1.4, 1.6, 0, 2.1]]);
      b(0, 5.85, 23, 5.8, .2, 5, 3, STEEL); m.stairs(9.6 * s, 23 * s, -s, 0, 0, 3.55, 7, 1.5, 4, WOOD2); m.pad(-1.4 * s, 0, 29.4 * s, -1.4 * s, 3.55, 26.2 * s, 1.1);
      // ---- kryty venku
      for (const [x, z, w, d] of [[11.5, 10.5, 3, 2.4], [-13, 6.5, 2.6, 3], [4.5, 13.5, 3.6, 2.2], [-6, 12.5, 2.6, 2.6], [12.6, 19, 2.6, 4], [28.2, 13, 3, 3], [28.4, 27.5, 3.6, 3], [19, 27.5, 4.6, 2.4], [-9, 19.5, 3.2, 2.8], [0, 18, 3, 2], [-5.4, 28.6, 3, 2], [8, 28, 3.6, 2.6], [19.5, 7.2, 3, 2.4], [-12, 28.6, 3.4, 2.4], [-28.6, 10.6, 2.4, 3.4], [-28.6, 28.6, 3, 3], [-17, 10, 3, 2]]) bush(x * s, z * s, w, d, rr(1.85, 2.15));
      for (const [x, z, h] of [[7, 17.5, 10], [-5, 22, 11], [12, 26, 9], [-13.6, 23.5, 10], [28.5, 9, 9.5], [-20.8, 8.6, 9], [5.5, 28.8, 12], [28, 22, 10], [14, 6, 8.5], [-11, 11.5, 9.5]]) pine(x * s, z * s, h);
      for (const [x, z, r, n] of [[10, 13, 6, 130], [0, 15, 7, 150], [-10, 24, 7, 150], [24, 11, 6, 120], [22, 27, 7, 120], [-22, 12, 7, 100]]) grass(x * s, z * s, r, n);
      b(-9.5, 0, 15.2, 4, 1, 1.5, 4, WOOD, 0); for (const [y, z] of [[.28, -.5], [.28, .5], [.28, 0], [.75, -.25], [.75, .25]]) log(-9.5 * s, y + .02, (15.2 + z) * s, 4.4, .3, 0);
      b(12.4, 0, 14, 4, 1.15, .4, 2, CONC); b(-12.6, 0, 3.2, .4, 1.15, 3, 2, CONC); b(16.4, 0, 10.6, .4, 1.15, 3.6, 2, CONC); b(8.6, 0, 21.2, 2.4, 1.15, .4, 2, CONC);
      // sloup s lampou
      b(12.4, 0, -4, .2, 4.6, .2, 0, STEEL); b(12, 4.5, -4, 1, .12, .2, 0, STEEL, 1); lamp(b, 11.7, 4.42, -4, .5, .24); lt(s, 11.7, 3.9, -4, 11, CW, 1);
      // obvodová zeď
      b(0, -.2, 30.7, 62, 4.2, .6, 1, DCON); b(30.7, -.2, 0, .6, 4.2, 61, 1, DCON); b(0, 4, 30.7, 62, .16, .8, 0, STEEL, 1); b(30.7, 4, 0, .8, .16, 61, 0, STEEL, 1);
      m.item('hp', 23 * s, 0, 18 * s); m.item('ar', 23 * s, 3.2, 17 * s); m.item('ammo', 17 * s, 3.2, 17 * s); m.item('ammo', 14 * s, 0, -18 * s); m.item('ar', 20 * s, 2.57, -23 * s); m.item('hp', 27 * s, 0, -18 * s); m.item('hp', 28.4 * s, 0, 1 * s); m.item('ammo', 1 * s, 3.55, 22.4 * s); m.item('hp', 8.2 * s, 0, 6 * s); m.item('ammo', 6.5 * s, 3.4, 5.4 * s); m.item('hp', -12 * s, 0, 25.5 * s);
      for (const p of [[17.5, 0, 17], [23, 3.2, 17], [25, 0, 26.5], [14, 0, 23], [20.5, 0, -13.5], [28.5, 0, -27.5], [28.5, 0, 0], [-6, 0, 16.5], [15.5, 0, -27.5], [-19, 0, 6], [6.5, 0, 5.5], [24.5, 0, -9]]) m.sp(p[0] * s, p[1], p[2] * s);
    }
    m.item('mega', 0, -3.2, 0); m.lights = L;
    // krajina za zdí
    for (const k of [1, -1]) { m.b(0, -1.2, 190.5 * k, 700, .55, 319, 5, 0x2a3626, 1); m.b(190.5 * k, -1.2, 0, 319, .55, 62, 5, 0x2a3626, 1); } // jen kolem, pod osadou je tunel
    for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283 + rr(-.04, .04), d = rr(46, 78); pine(Math.cos(a) * d, Math.sin(a) * d, rr(11, 19), 0); }
    // strop skladu se do stínů nepočítá, aby horní patro nebylo černé
    const c0 = m.boxes.length; m.b(0, 6.6, 0, 19, .4, 17, 1, DCON); for (const q of m.boxes.slice(c0)) q.ns = 1;
    return m;
  },
  satna() { // lobby: šatna na střeše
    const m = mapBuilder(), CON = 0x444a54, TEAL = 0x1c3f78, RED = 0x2b313b, YEL = 0x2f6fd6, DARK = 0x23272e, WOOD = 0x3b424d, WHITE = 0x59636f;
    m.name = 'Lobby'; m.kill = -16; m.bound = 14; m.half = 1;
    m.env = { sun: [-.5, .8, .85], sunCol: [1.75, 1.85, 2.1], skyA: [.34, .4, .52], groundA: [.2, .22, .27], fog: [.05, .075, .13], fogD: .009, zen: [.008, .014, .035], hor: [.07, .12, .22], sunGlow: [.25, .32, .5], refl: [.34, .7, 0], lift: 1.12, grade: [1., .95, .2, .36], tint: [.95, .99, 1.07] };
    m.b(0, -1, 0, 18, 1, 15, 1, CON); m.b(0, 0, 0, 2.5, .15, 2.5, 8, YEL); m.b(0, .15, 0, 2.1, .15, 2.1, 0, DARK);
    m.b(0, 0, -5.6, 18, 1, .5, 1, RED); m.b(0, 1, -5.6, 18, .14, .7, 0, WHITE); m.b(0, 4.3, -5.4, 18, .5, 1.4, 1, RED);
    for (const x of [-8.6, -4.3, 4.3, 8.6]) m.b(x, 1, -5.6, .5, 3.4, .5, 1, WHITE);
    for (const s of [-1, 1]) { m.b(s * 8.8, 0, -2, .5, 4.6, 7.6, 1, s > 0 ? TEAL : RED); m.b(s * 6.2, 4.15, -4.8, 2.4, .1, .2, 6, 0xa8ccff); }
    for (let i = 0; i < 5; i++) { m.b(3.3 + i * 1.02, 0, -4.8, .96, 2.3, .8, 3, [TEAL, YEL, TEAL, RED, TEAL][i]); m.b(3.6 + i * 1.02, 1.1, -4.38, .07, .24, .05, 0, DARK); }
    m.b(-6, 0, -4.4, 1.6, 1.2, 1.5, 4, WOOD); m.b(-6.2, 1.2, -4.5, 1, .9, 1, 4, 0x333943); m.b(-4.3, 0, -4.7, 1.2, .8, 1, 3, TEAL); m.b(-7.6, 0, -2.6, 1.5, 1.5, 2, 3, YEL);
    m.b(6.6, .5, -2.2, 2.8, .14, .8, 4, WOOD); m.b(5.6, 0, -2.2, .16, .5, .7, 0, DARK); m.b(7.6, 0, -2.2, .16, .5, .7, 0, DARK);
    m.b(0, 0, 0, .01, .01, .01, 0, DARK, 1); m.sp(0, .3, 0); const n0 = m.boxes.length; cityBelow(m); for (const b of m.boxes.slice(n0)) { const l = (b.c[0] + b.c[1] + b.c[2]) / 3; b.c = [l * .16, l * .2, l * .28]; } m.b(0, -48, 0, 16, 47, 13, 7, 0x2a2f38, 1); m.b(0, -49, 0, 700, 1, 700, 5, 0x12161d, 1);
    return m;
  },
  chram() {
    const m = mapBuilder(), SAND = 0xe3b678, STONE = 0xcf9a63, DARK = 0x9b6544, BLUE = 0x2a93a6, ROSE = 0xb9523f, FL = 0xd9a970;
    m.name = 'Chrám'; m.kill = -20; m.bound = 44; m.half = 27;
    m.env = { sun: [-.62, .62, .34], sunCol: [2.45, 1.7, 1.05], skyA: [.42, .42, .62], groundA: [.46, .3, .2], fog: [.86, .58, .40], fogD: .0045, zen: [.24, .38, .66], hor: [.98, .74, .52], sunGlow: [1, .75, .4], grade: [.8, .84, .32, .34], tint: [1.0, .97, .98] };
    m.b(0, -2, 0, 54, 2, 54, 2, FL);
    for (const s of [1, -1]) {
      m.b(0, 0, s * 26.2, 54, 9, 1.6, 2, SAND); m.b(s * 26.2, 0, 0, 1.6, 9, 54, 2, SAND);
      m.b(0, 9, s * 26.2, 54.4, .7, 2.2, 0, BLUE); m.b(s * 26.2, 9, 0, 2.2, .7, 54.4, 0, BLUE);
      // ochoz
      m.b(0, 3.6, s * 22.6, 50.8, .45, 5.6, 2, STONE); m.b(s * 22.6, 3.6, 0, 5.6, .45, 39.6, 2, STONE);
      for (let i = -18; i <= 18; i += 6) if (i) {
        m.b(i, 0, s * 20.4, 1, 3.6, 1, 2, SAND); m.b(i, 0, s * 20.4, 1.4, .5, 1.4, 0, DARK); m.b(i, 3.2, s * 20.4, 1.4, .4, 1.4, 0, BLUE);
        if (Math.abs(i) < 18) { m.b(s * 20.4, 0, i, 1, 3.6, 1, 2, SAND); m.b(s * 20.4, 0, i, 1.4, .5, 1.4, 0, DARK); m.b(s * 20.4, 3.2, i, 1.4, .4, 1.4, 0, BLUE); }
      }
      for (const k of [-1, 1]) { m.b(k * 13, 4.05, s * 20.1, 8, .85, .5, 2, SAND); m.b(s * 20.1, 4.05, k * 12, .5, .85, 7, 2, SAND); }
      const b = (x, y, z, w, h, d, ...r) => m.b(x * s, y, z * s, w, h, d, ...r);
      m.stairs(9.2 * s, 17.6 * s, s, 0, 0, 4.05, 8, 3.6, 2, STONE); b(18.4, 0, 17.6, 2.4, 4.05, 3.6, 2, STONE);
      // zikkurat – schody
      m.stairs(0, 9.6 * s, 0, -s, 0, 3.2, 6, 4, 2, ROSE); m.stairs(9.6 * s, 0, -s, 0, 0, 3.2, 6, 4, 2, ROSE);
      // zídky a kryty
      b(12.5, 0, 9.5, 1, 1.25, 5, 2, STONE); b(-13, 0, 6, 5, 1.25, 1, 2, STONE); b(13.5, 0, -11.5, 2.4, 3, 2.4, 2, SAND); b(13.5, 3, -11.5, 2.8, .4, 2.8, 0, BLUE);
      b(-14.4, 0, 14, 2, 1.3, 2, 4, 0xa06a3e); b(-12.6, 0, 14.6, 1.4, 1, 1.4, 4, 0xb98352); b(4.8, 0, 13.6, 3.4, 1.2, 1, 2, STONE);
      b(23, 0, 11, 4.6, 1.2, 1, 2, SAND); b(8, 0, 23.5, 1, 1.2, 4, 2, SAND); b(22.5, 4.05, 2.5, 1.6, 1.2, 1.6, 4, 0xa06a3e);
      // věžičky v rozích
      for (const k of [-1, 1]) { b(26, 9, 26 * k, 5, 4, 5, 2, SAND, 1); b(26, 13, 26 * k, 5.6, .7, 5.6, 0, BLUE, 1); b(26, 13.7, 26 * k, 3, 1.6, 3, 2, ROSE, 1); }
      // prapory
      b(6, 5.2, 25.36, 2, 3.2, .06, 0, ROSE, 1); b(-6, 5.2, 25.36, 2, 3.2, .06, 0, BLUE, 1); b(25.36, 5.2, 6, .06, 3.2, 2, 0, ROSE, 1); b(25.36, 5.2, -6, .06, 3.2, 2, 0, BLUE, 1);
      m.pad(-17.4 * s, 0, 17.4 * s, -22.6 * s, 4.05, 10 * s, 2.4); m.pad(17 * s, 0, -4 * s, 1.5 * s, 3.2, -.8 * s, .9);
      m.item('hp', 23 * s, 0, 5 * s); m.item('hp', -10 * s, 0, 10 * s); m.item('ammo', 23 * s, 0, 17 * s); m.item('ammo', 16 * s, 0, -8 * s); m.item('ar', 0, 4.05, 22.6 * s); m.item('ammo', 22.6 * s, 4.05, -2 * s);
      m.item('hp', -22.6 * s, 4.05, 21 * s); m.item('ar', 0, 0, 23 * s);
      for (const p of [[23, 0, 14], [23, 0, -14], [-4, 0, 23], [15, 0, 23], [15, 0, 3], [11, 0, -16], [22.6, 4.05, 18], [-12, 4.05, 22.6], [-16, 0, 10]]) m.sp(p[0] * s, p[1], p[2] * s);
    }
    m.b(0, 0, 0, 13, 1.1, 13, 2, STONE); m.b(0, 1.1, 0, 9.6, 1.1, 9.6, 2, SAND); m.b(0, 2.2, 0, 7.2, 1, 7.2, 2, ROSE);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { m.b(x * 3, 3.2, z * 3, .8, 3.4, .8, 2, SAND); }
    m.b(0, 6.6, 0, 7.8, .5, 7.8, 0, BLUE); m.b(0, 7.1, 0, 5, .8, 5, 2, SAND); m.b(0, 7.9, 0, 2.4, .8, 2.4, 2, ROSE);
    m.item('mega', 0, 3.2, 0);
    m.b(0, -3, 0, 700, 2.4, 700, 5, 0xd99f63, 1);
    let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = 70 + R() * 170, w = 14 + R() * 34, h = 5 + R() * 26; for (let k = 0; k < 4; k++) m.b(Math.cos(a) * d, -1 + h * k / 4, Math.sin(a) * d, w * (1 - k * .2), h / 4 + .1, w * (1 - k * .2), 5, k % 2 ? 0xc77a4a : 0xb7643f, 1); }
    return m;
  }
};

// ---------- fyzika kvádrů ----------
const World = {
  load(id) {
    const m = this.map = MAPS[id](); this.id = id; this.solid = m.boxes.filter(b => !b.deco); this.nav = buildNav(this);
    m.items.forEach((it, i) => { it.i = i; it.off = 0; }); return m;
  },
  hit(x, y, z, h, r = .4) { for (const b of this.solid) if (x + r > b.min[0] && x - r < b.max[0] && y + h > b.min[1] && y < b.max[1] && z + r > b.min[2] && z - r < b.max[2]) return b; return null; },
  ray(o, d, max) { let t = max; for (const b of this.solid) { const k = rayBox(o, d, b, t); if (k >= 0 && k < t) t = k; } this.rayT = t; return t; },
  // vidí a do b? křoví schová toho, kdo v něm stojí; když sám vykoukne nebo je blízko, vidět je
  see(a, b, d) { if (!this.los(a, b)) return false; const V = this.map.veils; if (!V || d < 4) return true; const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; for (const q of V) { if (a[0] > q.min[0] && a[0] < q.max[0] && a[2] > q.min[2] && a[2] < q.max[2] && a[1] < q.max[1] + .4) continue; const k = rayBox(a, u, q, l); if (k >= 0 && k < l) return false; } return true; },
  normalAt(p) { let best = 9, n = [0, 1, 0]; for (const b of this.solid) { let ins = true; for (let i = 0; i < 3; i++) if (p[i] < b.min[i] - .03 || p[i] > b.max[i] + .03) ins = false; if (!ins) continue; for (let i = 0; i < 3; i++) { const a = Math.abs(p[i] - b.min[i]), c = Math.abs(p[i] - b.max[i]); if (a < best) { best = a; n = [0, 0, 0]; n[i] = -1; } if (c < best) { best = c; n = [0, 0, 0]; n[i] = 1; } } } return n; },
  los(a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; for (const q of this.solid) { const k = rayBox(a, [d[0] / l, d[1] / l, d[2] / l], q, l); if (k >= 0 && k < l) return false; } return true; }
};

// Navigační síť po metru, spojení chůzí, skokem, pádem i skokánkem.
const STEP = .56;
function buildNav(W) {
  const H = W.map.half, n = H * 2, cols = new Map(), N = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = i - H + .5, z = j - H + .5, ys = new Set();
    for (const b of W.solid) if (x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]) ys.add(+b.max[1].toFixed(3));
    const L = []; for (const y of ys) if (y < 8.5 && !W.hit(x, y + STEP, z, 1.8 - STEP) && !W.hit(x, y + .02, z, 1, .05)) { L.push(N.length); N.push({ x, y, z, e: [] }); }
    if (L.length) cols.set(i * 1000 + j, L);
  }
  const padOf = q => W.map.pads.find(p => Math.abs(p.y - q.y) < .3 && Math.hypot(p.x - q.x, p.z - q.z) < 1.25);
  const near = (x, y, z) => { let b = -1, d = 1e9; for (let i = 0; i < N.length; i++) { const q = N[i], e = (q.x - x) ** 2 + (q.z - z) ** 2 + (q.y - y) ** 2 * 4; if (e < d) { d = e; b = i; } } return b; };
  for (const [k, L] of cols) {
    const i = k / 1000 | 0, j = k % 1000;
    for (const a of L) {
      const A = N[a], pad = padOf(A); if (pad) { A.e.push(near(...pad.to)); A.pad = 1; continue; }
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx || dz) for (const c of cols.get((i + dx) * 1000 + j + dz) || []) {
        const B = N[c], dy = B.y - A.y; if (dy > 1.32 || dy < -7) continue;
        if (dy < -STEP && W.hit(B.x, B.y + STEP, B.z, A.y - B.y + 1, .3)) continue; // seskočit jde jen tam, kde nad cílem není podlaha ani střecha
        if (W.hit((A.x + B.x) / 2, Math.max(A.y, B.y) + STEP, (A.z + B.z) / 2, 1.8 - STEP)) continue;
        if (dx && dz && (W.hit(A.x + dx, Math.max(A.y, B.y) + STEP, A.z, 1.2) || W.hit(A.x, Math.max(A.y, B.y) + STEP, A.z + dz, 1.2))) continue;
        A.e.push(c);
      }
    }
  }
  const prev = new Int32Array(N.length), q = new Int32Array(N.length);
  // kam se dá od prvního místa zrození dojít; boti si cíle vybírají jen odtud
  const S = W.map.spawns[0], seen = new Uint8Array(N.length), Q = S && N.length ? [near(S.x, S.y, S.z)] : []; if (Q.length) seen[Q[0]] = 1; for (let i = 0; i < Q.length; i++) for (const b of N[Q[i]].e) if (!seen[b]) { seen[b] = 1; Q.push(b); }
  return {
    N, near, go: Q.length > 9 ? Q : N.map((_, i) => i),
    path(from, to, ban = -1) { // ban = spojení, na kterém se bot právě zasekl
      prev.fill(-1); let h = 0, t = 0; q[t++] = from; prev[from] = from;
      while (h < t) { const a = q[h++]; if (a === to) break; for (const b of N[a].e) if (prev[b] < 0 && a * 65536 + b !== ban) { prev[b] = a; q[t++] = b; } }
      if (prev[to] < 0) return null; const o = []; for (let a = to; a !== from; a = prev[a]) o.push(a); return o.reverse();
    }
  };
}
