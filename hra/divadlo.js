// Mapa Divadlo: foyer, hlediště se sedadly, lóže a balkon, kabina osvětlovačů, orchestřiště, jeviště s oponou a kulisami, zákulisí, lávky a propadlo.
// Jeviště je na -z, foyer na +z. Souřadnice sedí na metrovou síť pro boty: dveře a uličky mají střed uprostřed políčka.
// Další materiály: 9 samet, 10 zlacení, 11 mramor, 12 tapeta, 13 štuk (kreslí je obraz.js). m.bake = lampy zapečené do vrcholů, za běhu nic nestojí.
'use strict';
MAPS.divadlo = () => {
  const m = mapBuilder(), RED = 0x8f1420, DRED = 0x5e0d18, CREAM = 0xd8c39c, GOLD = 0xcf9238, WOOD = 0x7a4a2a, DWOOD = 0x4a2c1a, STG = 0x8a5a34, BLK = 0x1d1a1e, STEEL = 0x3b3d44, WALL = 0x7c2a30, MARB = 0xe6dccb, BULB = 0xffd9a0, GREY = 0x55504e;
  m.name = 'Divadlo'; m.kill = -9; m.bound = 40; m.half = 32;
  m.env = { sun: [.18, 1, .42], sunCol: [.62, .5, .4], skyA: [.60, .50, .45], groundA: [.36, .26, .22], fog: [.055, .03, .032], fogD: .0065, zen: [.01, .006, .008], hor: [.03, .015, .018], sunGlow: [0, 0, 0], refl: [.42, 0, 1.2], grade: [1.15, 1.04, .14, .36], tint: [1.03, .98, .95], lift: 1.22 };
  const T = m.tris = [], L = [], bake = m.bake = { amb: [.42, .36, .36], L: [] }; m.veils = [];
  let seed = 23; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
  const tri = (P, N, c, ao = 1, mat = 0) => { for (let i = 0; i < 3; i++) T.push([...P[i], ...(N[0].length ? N[i] : N), ...c, ao.length ? ao[i] : ao, mat]); };
  const quad = (a, b, c, d, n, col, mat = 0, ao = 1) => { tri([a, b, c], n, col, ao, mat); tri([a, c, d], n, col, ao, mat); };
  const pod = (x, y, z, w, d, col) => quad([x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], [0, -1, 0], hex(col), 13); // podhled
  const hid = (x, y, z, w, h, d) => { m.b(x, y, z, w, h, d, 0, 0); m.boxes[m.boxes.length - 1].hid = 1; }; // neviditelná překážka pod ozdobným tvarem
  // stěna s otvory [střed, šířka, odkud, kam]; ax 0 = vede podél x, 1 = podél z
  const wall = (b, ax, p, a0, a1, y, h, t, mat, col, ops = []) => {
    const put = (u0, u1, y0, y1) => { if (u1 - u0 > .01 && y1 - y0 > .01) ax ? b(p, y + y0, (u0 + u1) / 2, t, y1 - y0, u1 - u0, mat, col) : b((u0 + u1) / 2, y + y0, p, u1 - u0, y1 - y0, t, mat, col); };
    let u = a0; for (const [c, w, lo, hi] of ops.slice().sort((q, r) => q[0] - r[0])) { put(u, c - w / 2, 0, h); put(c - w / 2, c + w / 2, 0, lo); put(c - w / 2, c + w / 2, hi, h); u = c + w / 2; } put(u, a1, 0, h);
  };
  // zlatý rám dveří; ax 0 = stěna podél x
  const frame = (b, ax, p, c, w, y, h, t) => { for (const k of [-1, 1]) ax ? b(p, y, c + k * (w / 2 + .09), t, h + .18, .18, 10, GOLD, 1) : b(c + k * (w / 2 + .09), y, p, .18, h + .18, t, 10, GOLD, 1); ax ? b(p, y + h, c, t, .18, w, 10, GOLD, 1) : b(c, y + h, p, w, .18, t, 10, GOLD, 1); };
  const lamp = (x, y, z, r, c, k = 1, run = 0) => { bake.L.push({ x, y, z, r, c, k }); if (run) L.push({ x, y, z, r: Math.min(r, 11), c, k: run }); };
  const WARM = [1, .72, .42], WHITE = [1, .93, .82], BLUE = [.42, .6, 1], ROSE = [1, .32, .4], AMB = [1, .56, .22];
  // závěs: svislé záhyby; edge(v) posouvá volný okraj podle výšky, veil = schová hráče před boty
  const cloth = (x0, z0, x1, z1, y0, y1, col, o = {}) => {
    const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, f = o.f || 2.6, amp = o.amp ?? .11, n = Math.max(8, Math.round(l * f * 7)), H = o.edge ? 12 : 1, c = hex(col), g = [];
    for (let j = 0; j <= H; j++) { const v = j / H, L1 = o.edge ? l * o.edge(v) : l; for (let i = 0; i <= n; i++) { const u = i / n, ph = u * l * f * 6.283, q = Math.sin(ph) * amp + Math.sin(ph * .37 + 1) * amp * .5, k = Math.cos(ph) * amp * f * 6.283 / (L1 / l) * .55, s = 1 / Math.hypot(k, 1), y = o.hem ? y0 + (y1 - y0) * v + (1 - v) * o.hem(u) : y0 + (y1 - y0) * v; g.push([[x0 + ux * L1 * u - uz * q, y, z0 + uz * L1 * u + ux * q], [(-uz - ux * k) * s, 0, (ux - uz * k) * s], .62 + .38 * (.5 + .5 * Math.sin(ph))]); } }
    for (let j = 0; j < H; j++) for (let i = 0; i < n; i++) { const A = g[j * (n + 1) + i], B = g[j * (n + 1) + i + 1], C = g[(j + 1) * (n + 1) + i + 1], D = g[(j + 1) * (n + 1) + i]; for (const s of o.two === 0 ? [1] : [1, -1]) { const e = .012 * s, P = q => [q[0][0] - uz * e, q[0][1], q[0][2] + ux * e], N = q => q[1].map(w => w * s); tri([P(A), P(B), P(C)], [N(A), N(B), N(C)], c, [A[2], B[2], C[2]], 9); tri([P(A), P(C), P(D)], [N(A), N(C), N(D)], c, [A[2], C[2], D[2]], 9); } }
    if (o.trim) for (let i = 0; i < n; i++) { const A = g[i][0], B = g[i + 1][0]; quad([A[0] - uz * .03, A[1], A[2] + ux * .03], [B[0] - uz * .03, B[1], B[2] + ux * .03], [B[0] - uz * .03, B[1] + .16, B[2] + ux * .03], [A[0] - uz * .03, A[1] + .16, A[2] + ux * .03], g[i][1], hex(GOLD), 10, .9); }
    if (o.veil) m.veils.push({ min: [Math.min(x0, x1) - .12, y0, Math.min(z0, z1) - .12], max: [Math.max(x0, x1) + .12, Math.min(y1, y0 + 3), Math.max(z0, z1) + .12] });
  };
  // válec (sloup, buben, kolo): osa y / x / z
  const cyl = (x, y, z, r, h, col, mat = 0, ax = 1, k = 14, r2 = r, cap = 1) => { const c = hex(col), P = (a, t) => { const q = t ? r2 : r, C = Math.cos(a) * q, S = Math.sin(a) * q; return ax === 1 ? [x + C, y + t * h, z + S] : ax === 0 ? [x + t * h, y + C, z + S] : [x + C, y + S, z + t * h]; }, N = a => { const C = Math.cos(a), S = Math.sin(a); return ax === 1 ? [C, 0, S] : ax === 0 ? [0, C, S] : [C, S, 0]; }, e = ax === 1 ? [0, 1, 0] : ax === 0 ? [1, 0, 0] : [0, 0, 1];
    for (let i = 0; i < k; i++) { const a = i / k * 6.2832, b = (i + 1) / k * 6.2832, n = [N(a), N(b)]; tri([P(a, 0), P(b, 0), P(b, 1)], [n[0], n[1], n[1]], c, .9, mat); tri([P(a, 0), P(b, 1), P(a, 1)], [n[0], n[1], n[0]], c, .9, mat); if (cap) for (const t of [0, 1]) { const o = [x, y, z].map((v, i) => v + e[i] * t * h); tri([o, P(a, t), P(b, t)], e.map(v => t ? v : -v), c, .95, mat); } } };
  // složené sedadlo: opěradlo s obloukem, sklopený sedák, opěrky; dívá se k jevišti (-z)
  const seat = (x, y, z, c = RED) => {
    const W = .27, prof = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; prof.push([-Math.cos(a) * W, .80 + Math.sin(a) * .15]); }
    const F = z + .34, B = z + .50, col = hex(c), w = hex(DWOOD), g = hex(GOLD), O = [0, .62];
    const ring = [[-W, .30], ...prof, [W, .30], [-W, .30]];
    for (let i = 0; i < ring.length - 1; i++) { const a = ring[i], b = ring[i + 1], nx = b[1] - a[1], ny = -(b[0] - a[0]), l = Math.hypot(nx, ny) || 1; tri([[x + O[0], y + O[1], F - .05], [x + a[0], y + a[1], F], [x + b[0], y + b[1], F]], [[0, .1, -1], [-.3 * Math.sign(-a[0]), .2, -.9], [-.3 * Math.sign(-b[0]), .2, -.9]], col, [1, .7, .7], 9); tri([[x + O[0], y + O[1], B], [x + b[0], y + b[1], B], [x + a[0], y + a[1], B]], [0, 0, 1], w, .85, 4); quad([x + a[0], y + a[1], F], [x + a[0], y + a[1], B], [x + b[0], y + b[1], B], [x + b[0], y + b[1], F], [-nx / l, -ny / l, 0], i && i < 7 ? col : w, i && i < 7 ? 9 : 4, .8); }
    m.b(x, y + .30, z + .22, .5, .46, .13, 9, c, 1); m.b(x + .31, y, z + .30, .07, .62, .36, 4, DWOOD, 1);
  };
  const seats = (x0, x1, y, z) => { const n = Math.round((x1 - x0) / .62), a = (x1 + x0) / 2 - (n - 1) * .31; for (let i = 0; i < n; i++) seat(a + i * .62, y, z); m.b(a - .31, y, z + .30, .07, .62, .36, 4, DWOOD, 1); hid((x0 + x1) / 2, y, z + .275, x1 - x0, .92, .55); };
  // zábradlí balkonu: krémové pole, zlatá madla a lampičky; ax jako u stěny, o = kam se dívá ven
  const rail = (b, ax, p, a0, a1, y, o) => { const c = (a0 + a1) / 2, l = a1 - a0; ax ? b(p, y - .55, c, .24, 1.45, l, 13, CREAM) : b(c, y - .55, p, l, 1.45, .24, 13, CREAM); ax ? b(p, y + .9, c, .4, .1, l, 9, RED) : b(c, y + .9, p, l, .1, .4, 9, RED);
    for (const [h, t] of [[-.55, .1], [.74, .08]]) ax ? b(p + o * .14, y + h, c, .06, t, l, 10, GOLD, 1) : b(c, y + h, p + o * .14, l, t, .06, 10, GOLD, 1);
    const n = Math.round(l / 1.8); for (let i = 0; i < n; i++) { const u = a0 + (i + .5) * l / n; for (const [w, h, d] of [[1.1, .62, .03], [.5, .3, .07]]) ax ? b(p + o * .13, y + .15 - h / 2, u, d, h, w, 10, GOLD, 1) : b(u, y + .15 - h / 2, p + o * .13, w, h, d, 10, GOLD, 1); if (i % 2) ax ? b(p + o * .24, y + .38, u + l / n / 2, .1, .16, .1, 6, BULB, 1) : b(u + l / n / 2, y + .38, p + o * .24, .1, .16, .1, 6, BULB, 1); } };
  // kovové zábradlí lávek: dvě tyče, mezi kterými je vidět a dá se střílet
  const bars = (b, x, z, w, d) => { for (const [y, h] of [[5.46, .06], [5.9, .07]]) b(x, y, z, w, h, d, 0, STEEL); const l = Math.max(w, d), n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= n; i++) { const u = -l / 2 + l * i / n; b(x + (w > d ? u : 0), 5, z + (w > d ? 0 : u), .06, .95, .06, 0, STEEL, 1); } };
  const sconce = (b, x, y, z, nx, nz) => { b(x + nx * .06, y, z + nz * .06, .12 + Math.abs(nz) * .1, .34, .12 + Math.abs(nx) * .1, 10, GOLD, 1); for (const k of [-1, 1]) b(x + nx * .16 + nz * k * .13, y + .26, z + nz * .16 + nx * k * .13, .08, .2, .08, 6, BULB, 1); };
  const crate = (b, x, y, z, s = 1.2) => { b(x, y, z, s, s, s, 4, 0x8a6338); for (const k of [-1, 1]) for (const [w, d, ox, oz] of [[s + .05, .1, 0, k * (s / 2 - .04)], [.1, s + .05, k * (s / 2 - .04), 0]]) for (const h of [.02, s - .13]) b(x + ox, y + h, z + oz, w, .12, d, 0, DWOOD, 1); };
  const poster = (b, x, y, z, nx, nz, k) => { const c = [[0xb8322a, 0xf0d9a0], [0x23406e, 0xe8b13c], [0x2d5a46, 0xf3e3c0], [0x4b2563, 0xe06a8a]][k % 4], w = nx ? .04 : 1.1, d = nx ? 1.1 : .04; b(x, y, z, w + (nx ? .02 : .14), 1.64, d + (nx ? .14 : .02), 10, GOLD, 1); b(x + nx * .03, y + .07, z + nz * .03, w, 1.5, d, 9, c[0], 1); b(x + nx * .05, y + 1.18, z + nz * .05, nx ? w : .8, .2, nx ? .8 : d, 0, c[1], 1); b(x + nx * .05, y + .5, z + nz * .05, nx ? w : .5, .5, nx ? .5 : d, 0, c[1], 1); b(x + nx * .05, y + .2, z + nz * .05, nx ? w : .7, .08, nx ? .7 : d, 0, c[1], 1); };

  // ================= podlahy =================
  for (let i = 0; i < 10; i++) m.b(0, -2.4, 2 * i - 1, 34, 2.4 + .24 * i, 2, 4, 0x5c3823);
  m.b(0, -2.4, -3, 34, 2.4, 2, 4, 0x5c3823); m.b(0, -.6, 19, 34, 3, 2, 4, 0x5c3823);
  m.b(0, 1.4, 25.6, 41.6, 1, 11.2, 11, MARB); // foyer
  m.b(0, -2.4, -13.2, 16, .6, 18.4, 2, GREY); // orchestřiště a propadliště
  const F = (x0, x1, z0, z1) => m.b((x0 + x1) / 2, .9, (z0 + z1) / 2, x1 - x0, .3, z1 - z0, 4, STG);
  F(-17, 17, -10, -8); F(-20.6, 20.6, -12.8, -10); F(-20.6, -1.2, -15.2, -12.8); F(1.2, 20.6, -15.2, -12.8); F(-20.6, 20.6, -19, -15.2); F(-8, 8, -21, -19); F(-20.6, -14.2, -21, -19); F(14.2, 20.6, -21, -19); F(-20.6, 20.6, -27.6, -21);
  // čelo jeviště do orchestřiště s dvojími dveřmi
  wall(m.b, 0, -8.2, -8, 8, -1.8, 2.7, .4, 4, DWOOD, [[-4.5, 2, 0, 2.2], [4.5, 2, 0, 2.2]]); m.b(0, -1.8, -22.2, 16.8, 2.7, .4, 2, GREY);
  // koberec
  for (let i = 0; i < 10; i++) m.b(0, .24 * i, 2 * i - 1, 2.1, .012, 2, 9, RED, 1); m.b(0, 0, -3, 34, .012, 1.6, 9, RED, 1); m.b(0, 2.4, 24.4, 3, .014, 11.6, 9, RED, 1); m.b(0, 2.4, 22, 41, .013, 2, 9, RED, 1);
  m.b(0, 5, 18.9, 11.6, .012, 1.8, 9, RED, 1);

  // ================= stěny celého domu =================
  m.b(0, -.6, -27.9, 42.4, 14.4, .6, 2, 0x4b4240); m.b(0, 1.4, 31.4, 42.4, 12, .6, 12, WALL);
  // stěna mezi hledištěm a foyer: dole vchody, nahoře dveře na balkon
  wall(m.b, 0, 20.2, -20.6, 20.6, 2.4, 11, .4, 12, WALL, [[0, 3, 0, 2.2], [-12.5, 2, 0, 2.2], [12.5, 2, 0, 2.2], [-19, 2, 0, 2.2], [19, 2, 0, 2.2], [-15.5, 2, 2.6, 4.9], [15.5, 2, 2.6, 4.9], [-4.5, 2, 2.6, 4.9], [4.5, 2, 2.6, 4.9]]);
  for (const [c, w, y, h] of [[0, 3, 2.4, 2.2], [12.5, 2, 2.4, 2.2], [-12.5, 2, 2.4, 2.2], [19, 2, 2.4, 2.2], [-19, 2, 2.4, 2.2], [15.5, 2, 5, 2.3], [-15.5, 2, 5, 2.3], [4.5, 2, 5, 2.3], [-4.5, 2, 5, 2.3]]) frame(m.b, 0, 20.2, c, w, y, h, .5);
  // portál jeviště
  wall(m.b, 0, -10.4, -20.6, 20.6, 1.2, 12.4, .8, 12, WALL, [[0, 16, 0, 7.8], [-12.5, 2, 0, 2.5], [12.5, 2, 0, 2.5], [-15.5, 2, 3.8, 6.2], [15.5, 2, 3.8, 6.2]]);
  m.b(0, 9, -9.94, 17.6, .5, .3, 10, GOLD, 1); m.b(0, 9.5, -9.96, 18.4, .2, .4, 10, GOLD, 1);
  for (let i = -6; i <= 6; i++) { m.b(i * 1.3, 9.08, -9.76, .5, .34, .08, 10, 0xf0c768, 1); } // římsa
  { const g = hex(GOLD), d = hex(RED); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, P = (q, r, z) => [Math.cos(q) * r * 1.25, 10.7 + Math.sin(q) * r, z]; tri([[0, 10.7, -9.7], P(a, .75, -9.78), P(b, .75, -9.78)], [0, 0, 1], d, 1, 9); quad(P(a, .75, -9.72), P(b, .75, -9.72), P(b, .98, -9.86), P(a, .98, -9.86), [Math.cos((a + b) / 2) * .5, Math.sin((a + b) / 2) * .5, .7], g, 10); } }

  // ================= zrcadlově obě strany =================
  for (const s of [1, -1]) {
    const b = (x, y, z, w, h, d, ...q) => m.b(x * s, y, z, w, h, d, ...q), P = (x, y, z, ...q) => lamp(x * s, y, z, ...q);
    b(12.5, -2.4, -6, 9, 2.4, 4, 4, 0x5c3823); b(12.5, 0, -8.1, 9, .9, .2, 4, DWOOD); // podlaha vedle orchestřiště, čelo jeviště
    b(8.25, -1.8, -14, .5, 2.7, 10, 2, GREY); b(8.25, -1.8, -21.7, .5, 2.7, 1.4, 2, GREY); // propadliště
    m.stairs(7.72 * s, -20, s, 0, -1.8, 1.2, 6.48, 2, 4, WOOD); b(11, -1.8, -18.9, 6.4, 2.7, .2, 2, GREY); b(11, -1.8, -21.1, 6.4, 2.7, .2, 2, GREY); b(11.1, 1.2, -18.9, 6.2, .9, .12, 4, DWOOD); b(11.1, 1.2, -21.1, 6.2, .9, .12, 4, DWOOD); b(8.06, 1.2, -20, .12, .9, 2.1, 4, DWOOD);
    m.stairs(3.4 * s, -4.75, s, 0, -1.8, 0, 4.6, 1.5, 4, WOOD); // schody do orchestřiště
    m.stairs(10.5 * s, -5.6, 0, -1, 0, 1.2, 2.4, 2, 4, STG); // schody na jeviště
    // boční stěny hlediště a chodby kolem
    wall(b, 1, 17.2, -10, 20, 0, 13.6, .4, 12, WALL, [[-9, 1.9, 1.2, 3.5], [9, 1.9, 1.2, 3.5]]); frame(b, 1, 17.2, -9, 1.9, 1.2, 2.3, .5); frame(b, 1, 17.2, 9, 1.9, 1.2, 2.3, .5);
    b(20.9, -.6, 10.5, .6, 14, 41.8, 12, 0x6b2a2e); b(20.9, -.6, -19, .6, 14, 17.2, 2, 0x5a4c46); for (const [x, w] of [[9.9, 3.2], [14, .9], [18.55, 4.1]]) b(x, 1.2, -10.85, w, 11.4, .08, 2, 0x5a4c46, 1); b(19, .9, 2, 3.2, .3, 24, 9, DRED); m.stairs(19 * s, 14, 0, 1, 1.2, 2.4, 3, 3.2, 11, MARB); b(19, 1.4, 18.5, 3.2, 1, 3, 11, MARB); b(19, 4.8, 5, 3.2, .3, 30, 13, CREAM);
    for (const z of [-5, 1, 6, 12]) { sconce(b, 20.6, 3.1, z, -1, 0); P(20.1, 3.4, z, 6, WARM, 1.5); } P(19, 3.6, 4, 7, WARM, 0, .5); P(19, 4, 18, 6, WARM, 1.1);
    for (const [z, k] of [[-2, 0], [3.5, 1], [9, 2]]) poster(b, 20.57, 2, z, -1, 0, k + (s > 0 ? 0 : 1)); b(20, 1.2, -1.9, .8, .5, 2.4, 9, RED); b(20, 1.2, 8.9, .8, .5, 2.2, 9, RED); b(17.9, 1.2, 4, .7, 1.15, .7, 11, MARB); cyl(17.9 * s, 2.35, 4, .1, .5, GOLD, 10, 1, 10, .26);
    // sedadla v přízemí
    for (let i = 1; i < 9; i++) { const y = .24 * i, z = 2 * i - .7; seats(...(s > 0 ? [1.45, 7.05] : [-7.05, -1.45]), y, z); if (i !== 5) seats(...(s > 0 ? [9.3, 14.3] : [-14.3, -9.3]), y, z); }
    // sloupy pod balkonem
    for (const [x, z] of [[8.2, 11.2], [13.7, 11.2], [13.7, 1.5], [13.7, -5.5]]) { const y = z > 10 ? 1.44 : z > 0 ? .24 : 0; hid(x * s, y, z, .56, 4.7 - y, .56); cyl(x * s, y, z, .24, 4.7 - y, MARB, 11); cyl(x * s, y, z, .36, .3, GOLD, 10, 1, 14, .27); cyl(x * s, 4.3, z, .26, .4, GOLD, 10, 1, 14, .42); }
    // ---- boční lóže
    b(15.2, 4.7, .2, 3.6, .3, 20.4, 4, WOOD); pod(15.2 * s, 4.69, .2, 3.6, 20.4, CREAM); b(15.2, 5, .2, 3.4, .012, 20.4, 9, DRED, 1);
    rail(b, 1, 13.45, -10, 10.4, 5, -1);
    for (const z of [-6, -1.5, 3, 7.5]) { b(14.55, 5, z, 1.9, 2.5, .16, 12, WALL); b(14.55, 7.46, z, 2.05, .12, .3, 10, GOLD); b(13.62, 5, z, .12, 2.5, .26, 10, GOLD, 1); }
    for (const z of [-8, -3.7, .8, 5.3]) { // závěsy lóží a křesílka
      cloth(13.7 * s, z - 2 + (z < -7 ? .1 : 0), 13.7 * s, z - 1.25, 5.9, 8.2, RED, { f: 4, amp: .05 }); cloth(13.7 * s, z + 1.25, 13.7 * s, z + 2, 5.9, 8.2, RED, { f: 4, amp: .05 }); cloth(13.62 * s, z - 2.1, 13.62 * s, z + 2.1, 7.7, 8.4, RED, { f: 2, amp: .05, hem: u => .28 * Math.abs(Math.sin(u * 9.42)), trim: 1 });
      if (z > -7) { b(14.6, 5, z + .7, .55, .45, .55, 9, RED); b(14.85, 5.45, z + .7, .1, .55, .55, 9, RED); } sconce(b, 17, 6.9, z, -1, 0); P(16.5, 7.2, z, 5.5, WARM, 1.5); P(15, 4.3, z, 5, WARM, .7);
    }
    b(15.2, 8.4, -.2, 3.8, .3, 20, 12, WALL, 0); b(13.3, 8.35, -.2, .2, .4, 20, 10, GOLD, 1); // strop lóží
    // slepá horní galerie nad lóžemi
    for (let i = 0; i < 6; i++) { const z = -8 + i * 3.5; b(16.7, 8.7, z, .6, 3.9, .5, 11, MARB, 1); b(16.96, 9.2, z + 1.75, .06, 2.6, 1.7, 9, DRED, 1); }
    // ---- balkon vzadu
    seats(...(s > 0 ? [1.45, 7.05] : [-7.05, -1.45]), 5, 13.3); seats(...(s > 0 ? [9.3, 14.3] : [-14.3, -9.3]), 5, 13.3); seats(...(s > 0 ? [9.3, 14.3] : [-14.3, -9.3]), 5, 15.3); seats(...(s > 0 ? [1.45, 5.8] : [-5.8, -1.45]), 5, 15.3);
    m.stairs(12.4 * s, 19.1, -s, 0, 5, 8.2, 6.4, 1.6, 4, WOOD); // schody ke kabině
    wall(b, 1, 5.85, 15, 20, 8.2, 3.2, .3, 4, DWOOD, [[16.4, 1.4, 1, 2.2], [19, 1.95, 0, 2.3]]); b(5.6, 5, 15.3, .5, 2.9, .5, 11, MARB);
    P(10, 7.6, 17, 7, WARM, 1); P(3, 7.4, 17.5, 5.5, WARM, 1.1);
    for (const x of [3.6, 10.8]) { sconce(b, x, x > 5 ? 4.1 : 4.1, 19.98, 0, -1); P(x, 4.2, 19.3, 5.5, WARM, 1.3); } P(5, 4.3, 14, 6, WARM, .8); P(12, 4.3, 15, 6, WARM, .8);
    // ---- foyer
    b(10.3, 4.7, 22.2, 20.6, .3, 3.6, 11, MARB); pod(10.3 * s, 4.69, 22.2, 20.6, 3.6, CREAM);
    m.stairs(9 * s, 29.6, 0, -1, 2.4, 5, 5.6, 3, 11, MARB); for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const y = 2.4 + 2.6 * (i + .5) / 7, z = 29.6 - 5.6 * (i + .5) / 7; b(9 + k * 1.58, 2.4, z, .14, y - 2.4 + 1.05, .81, 13, CREAM); b(9 + k * 1.58, y + 1.05, z, .22, .08, .82, 10, GOLD, 1); }
    rail(b, 0, 23.9, 10.7, 20.6, 5, 1); rail(b, 0, 23.9, 0, 7.3, 5, 1);
    for (const [x, z] of [[5, 23.4], [13.5, 23.4], [5.4, 28.4], [16.4, 27.6]]) { const t = z < 24 ? 2.3 : 7.2; hid(x * s, 2.4, z, .7, t, .7); cyl(x * s, 2.4, z, .29, t, 0x9d3b34, 11, 1, 16); cyl(x * s, 2.4, z, .46, .35, GOLD, 10, 1, 16, .32); cyl(x * s, 2.4 + t - .4, z, .3, .4, GOLD, 10, 1, 16, .5); }
    b(17.6, 2.4, 29.6, 5.6, 1.05, .8, 4, DWOOD); b(17.6, 3.45, 29.6, 5.8, .07, 1, 10, GOLD, 1); // šatna
    for (const z of [30.6]) { b(17.6, 4.3, z, 5.4, .06, .06, 0, STEEL, 1); for (let i = 0; i < 12; i++) { const c = [0x3a4660, 0x6b3a2a, 0x2f3a30, 0x7a1f28, 0x55504a, 0x8b7142][R() * 6 | 0], h = rr(1.1, 1.5); b(15.1 + i * .44, 4.25 - h, z, .3, h, .5, 9, c, 1); } }
    b(12.6, 2.4, 30.9, 1.9, 2.7, .3, 4, DWOOD, 1); frame(b, 0, 30.9, 12.6, 1.9, 2.4, 2.7, .4); poster(b, 20.57, 3.2, 25.6, -1, 0, s > 0 ? 3 : 0); poster(b, 20.57, 3.2, 28, -1, 0, s > 0 ? 1 : 2); b(19.9, 2.4, 25.6, .9, .5, 2.2, 9, RED); poster(b, 8.6, 3, 20.43, 0, 1, s > 0 ? 2 : 3);
    sconce(b, 16, 4.1, 20.42, 0, 1); sconce(b, 6.4, 4.1, 20.42, 0, 1); P(15.6, 4.2, 21.4, 6, WARM, 1.3); P(5.8, 4.2, 21.4, 6, WARM, 1.3); sconce(b, 10, 7, 20.42, 0, 1); P(10, 7.2, 21.4, 7, WARM, 1.4); P(13, 7.4, 26.5, 11, WARM, 1.7, .7);
    // ================= zákulisí =================
    m.stairs(19.2 * s, -11.2, 0, -1, 1.2, 5, 6.6, 2.4, 3, STEEL); // schody na lávky
    b(18.2, 4.8, -19.4, 4.8, .2, 3.2, 3, STEEL); b(15.6, 4.8, -14.3, 1.8, .2, 7, 3, STEEL); // podesta a boční lávka od lóže
    bars(b, 14.64, -15.45, .08, 4.5); bars(b, 14.64, -11.3, .08, 1); bars(b, 16.56, -14.2, .08, 7); bars(b, 20.55, -19.4, .08, 3.2); bars(b, 18.2, -20.96, 4.8, .08); bars(b, 17.96, -14.6, .08, 6.4);
    b(7.9, 4.8, -19.4, 15.8, .2, 1.5, 3, STEEL); bars(b, 7.9, -20.13, 15.8, .07); bars(b, 7.25, -18.67, 14.5, .07); // zadní lávka
    b(7.4, 4.8, -12.5, 14.8, .2, 1.4, 3, STEEL); bars(b, 7.3, -11.82, 14.6, .07); bars(b, 7.3, -13.18, 14.6, .07); // přední lávka
    for (const [z, x0] of [[-19.4, 3], [-12.5, 2.6]]) for (let x = x0; x < 14; x += 3.7) { b(x, 5, z - .74, .05, 6.4, .05, 0, STEEL, 1); b(x, 5, z + .74, .05, 6.4, .05, 0, STEEL, 1); }
    // šály (boční závěsy), dá se v nich schovat
    for (const z of [-13.6, -16.6, -22.8]) cloth(8.3 * s, z, 11 * s, z, 1.2, z === -13.6 ? 10.4 : z === -16.6 ? 10.2 : 10, 0x3a0c14, { f: 2.2, amp: .13, veil: 1 });
    // hlavní opona, shrnutá do strany a převázaná
    cloth(8.5 * s, -10.95, 3.6 * s, -10.95, 1.22, 9.2, RED, { f: 2.1, amp: .15, trim: 1, veil: 0, edge: v => v < .3 ? .56 - .16 * Math.sin(v / .3 * 1.571) : .40 + .60 * ((v - .3) / .7) ** 2.2 }); m.veils.push({ min: [s > 0 ? 6.2 : -8.4, 1.2, -11.2], max: [s > 0 ? 8.4 : -6.2, 4.2, -10.7] });
    b(7.55, 3.5, -10.72, 1.9, .16, .1, 10, GOLD, 1); b(8.05, 2.7, -10.64, .16, .8, .14, 10, GOLD, 1);
    // světelné rampy
    for (const z of [-11.7, -17.4]) for (let x = 1; x < 9; x += 1.6) { b(x, 9.1, z, .34, .42, .5, 0, BLK, 1); b(x, 9.05, z + .12, .26, .06, .3, 6, [0xffe2b0, 0x9fc4ff, 0xffb0a0][(x * 2 | 0) % 3], 1); } b(4.6, 9.5, -11.7, 9.4, .08, .08, 0, STEEL, 1); b(4.6, 9.5, -17.4, 9.4, .08, .08, 0, STEEL, 1);
    P(4.5, 8.2, -13.4, 11, WHITE, 1.35); P(5, 7.6, -20.5, 9, BLUE, 1.1); P(6, 4, -14.6, 10, WHITE, 0, .55); P(15.5, 4.4, -14.5, 7, AMB, 1.1); P(17, 8, -17, 9, WARM, .8); P(12, 4.2, -25, 8, BLUE, .8); P(17, 4, -24, 7, WARM, 1.2, .5); P(5, 3.4, -8.8, 5, AMB, .8); P(5, 3.2, -26, 6, BLUE, .8);
    for (let x = .9; x < 8; x += 1) { b(x, 1.2, -8.2, .5, .16, .18, 0, BLK, 1); b(x, 1.24, -8.32, .4, .1, .06, 6, BULB, 1); } // rampa u kraje jeviště
    // provazy s pytli s pískem
    for (let i = 0; i < 7; i++) { const z = -21.9 - i * .5; b(20.5, 2.2, z, .05, 10, .05, 0, 0xa48a5c, 1); b(20.42, 2 + (i % 3) * .5, z, .26, .5, .3, 9, 0x9a8458, 1); }
    // ---- propadliště
    for (const [x, z] of [[3.6, -11], [3.6, -17], [6.2, -14]]) b(x, -1.8, z, .3, 2.7, .3, 4, DWOOD); b(4, .62, -11, 8, .28, .3, 4, DWOOD, 1); b(4, .62, -17, 8, .28, .3, 4, DWOOD, 1);
    crate(b, 6.9, -1.8, -10.2, 1.2); crate(b, 6.8, -1.8, -17.6, 1); b(1.7, -1.8, -20.9, 1.6, 1.4, 1, 3, STEEL); P(5, .3, -10.4, 7, AMB, 1); P(4.6, .3, -19, 8, ROSE, 1.2, .6); b(4.8, .5, -13.2, .16, .2, .16, 6, 0xff7a50, 1);
    // ozubená kola jevištního stroje
    cyl(1.9 * s, -.5, -21.3, .9, .22, 0x6b4a2c, 4, 2, 20); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; m.b((1.9 + Math.cos(a) * .95) * s, -.58 + Math.sin(a) * .95, -21.19, .16, .16, .2, 4, 0x5c3f26, 1); }
    m.pad(10.5 * s, 0, -2.8, 15.2 * s, 5, -3.2, 2.3); // z přízemí do lóže
    m.item('hp', 15.7 * s, 0, -6.5); m.item('ammo', 8.2 * s, .24 * 7, 13.5); m.item('ar', 15.4 * s, 5, 1); m.item('ammo', 19.4 * s, 1.2, 5.5); m.item('hp', 12 * s, 5, 11.6); m.item('hp', 17.6 * s, 1.2, -25.6); m.item('ammo', 12 * s, 1.2, -16.5); m.item('hp', 14.6 * s, 2.4, 25); m.item('ammo', 4.8 * s, -1.8, -15.4);
    for (const p of [[15.8, 0, -3], [8.2, .24 * 6, 10.5], [15.6, 1.92, 15.4], [15.5, 5, 9], [11.5, 5, 17], [19, 1.2, 2.5], [18.5, 2.4, 24.5], [12, 2.4, 28.5], [12.5, 1.2, -13.5], [17, 1.2, -26], [5.5, -1.8, -20], [18.5, 5, -19.2]]) m.sp(p[0] * s, p[1], p[2]);
  }
  // ---- balkon a kabina osvětlovačů
  m.b(0, 4.7, 15.2, 34, .3, 9.6, 4, WOOD); pod(0, 4.69, 15.2, 34, 9.6, CREAM); rail(m.b, 0, 10.55, -13.3, 13.3, 5, -1);
  m.b(0, 7.9, 17.5, 12, .3, 5, 4, DWOOD); wall(m.b, 0, 15.1, -6, 6, 8.2, 3.2, .3, 4, DWOOD, [[-3.6, 2.4, 1, 2.9], [0, 2.4, 1, 2.9], [3.6, 2.4, 1, 2.9]]); m.b(0, 11.4, 17.5, 12.4, .2, 5.2, 4, DWOOD);
  for (const x of [-1.8, 1.8]) { m.b(x, 8.2, 15.5, .4, 1.1, .4, 0, STEEL); cyl(x, 9.5, 14.9, .24, .9, BLK, 0, 2, 12, .3); m.b(x, 9.36, 14.87, .3, .3, .04, 6, 0xfff0cc, 1); } m.b(0, 8.2, 18.6, 3, .95, .7, 3, STEEL); for (let i = 0; i < 9; i++) m.b(-1.2 + i * .3, 9.15, 18.5, .12, .05, .3, 6, [0x7dff9a, 0xffc04a, 0xff5a4a][i % 3], 1); lamp(0, 10.8, 17.5, 6, WARM, 1.1);
  // stropy a lustr
  const c0 = m.boxes.length; m.b(0, 13.4, 5, 34.8, .4, 31, 13, 0xcdb48a); m.b(0, 12.6, -19, 42, .4, 17.6, 0, 0x171417); m.b(0, 9.6, 25.9, 42, .4, 11.4, 13, 0xc9ad82); for (const q of m.boxes.slice(c0)) q.ns = 1;
  { const Y = 13.36, C = [0, 5], cols = [0x8fb4d6, 0xe8cf9a, 0x9a2f34, 0xe8cf9a], rad = [0, 3.2, 3.9, 7.2, 7.9], n = 32; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, P = (q, R1) => [C[0] + Math.cos(q) * R1, Y - r * .004, C[1] + Math.sin(q) * R1], c = hex(r === 2 && i % 4 === 0 ? 0xcf9238 : cols[r]), mat = r % 2 || (r === 2 && i % 4 === 0) ? 10 : 0; r ? quad(P(a, rad[r]), P(b, rad[r]), P(b, rad[r + 1]), P(a, rad[r + 1]), [0, -1, 0], c, mat) : tri([[C[0], Y, C[1]], P(a, rad[1]), P(b, rad[1])], [0, -1, 0], c, 1, 0); } }
  const lustr = (x, y, z, k, top) => { m.b(x, y + .5 * k, z, .06, top - y - .5 * k, .06, 10, GOLD, 1); for (const [r, h, n] of [[1.7, 0, 16], [1.15, .55, 12], [.55, 1, 8]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283, X = x + Math.cos(a) * r * k, Z = z + Math.sin(a) * r * k, Y = y + h * k; m.b(X, Y, Z, .1 * k, .2 * k, .1 * k, 6, 0xffe6bd, 1); m.b(X, Y - .1 * k, Z, .16 * k, .1 * k, .16 * k, 10, GOLD, 1); const c = hex(0xf4ead6), q = .07 * k; for (const [dx, dz] of [[q, 0], [0, q]]) tri([[X - dx, Y - .14 * k, Z - dz], [X + dx, Y - .14 * k, Z + dz], [X, Y - .5 * k, Z]], [dz ? 1 : 0, .3, dx ? 1 : 0], c, 1.5, 10); const b = (i + 1) / n * 6.283; quad([X, Y - .08 * k, Z], [x + Math.cos(b) * r * k, Y - .08 * k, z + Math.sin(b) * r * k], [x + Math.cos(b) * r * k, Y, z + Math.sin(b) * r * k], [X, Y, Z], [Math.cos(a), 0, Math.sin(a)], hex(GOLD), 10); } };
  lustr(0, 9.6, 5, 1.35, 13.4); lamp(0, 9.4, 5, 21, WARM, 2.5, .8); lamp(0, 5.4, 3, 13, WARM, 0, .55); lustr(0, 7.5, 27, .7, 9.6); lamp(0, 7.4, 26.6, 12, WARM, 2, .8);
  lamp(0, 6, -9, 12, WHITE, 1.2, .7); lamp(0, .4, -14, 6, WHITE, 1.2, .5); lamp(0, -.2, -6, 6, AMB, 1.3, .5); lamp(0, 5, -17, 10, WHITE, 1.1, .5);

  // ================= jeviště: opona nahoře, prospekt a kulisy =================
  cloth(-8.4, -10.8, 8.4, -10.8, 7.5, 9.6, RED, { f: 1.5, amp: .12, hem: u => .75 * Math.abs(Math.sin(u * 3.1416 * 5)) - .1, trim: 1 }); cloth(-9.4, -13.2, 9.4, -13.2, 8.6, 11.8, 0x3a0c14, { f: 1.6 }); cloth(-9.4, -18.2, 9.4, -18.2, 8.4, 11.6, 0x3a0c14, { f: 1.6 });
  // malovaný prospekt: noc, měsíc, kopce a hrad
  m.b(0, 1.2, -24.2, 18, 9.4, .2, 4, DWOOD); { const Z = -24.08, n = [0, 0, 1], pc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), top = hex(0x101a45), mid = hex(0x3c4f94), lo = hex(0xd98a6a);
    for (let i = 0; i < 9; i++) { const y = 1.25 + i * 1.02, t = i / 8, c = t < .35 ? pc(lo, mid, t / .35) : pc(mid, top, (t - .35) / .65); quad([-8.95, y, Z], [8.95, y, Z], [8.95, y + 1.03, Z], [-8.95, y + 1.03, Z], n, c, 9); }
    const poly = (pts, c, z) => { for (let i = 1; i < pts.length - 1; i++) tri([[...pts[0], z], [...pts[i], z], [...pts[i + 1], z]], n, hex(c), 1, 9); }, rect = (x, y, w, h, c, z) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], c, z);
    const circ = (x, y, r, c, z) => poly(Array.from({ length: 24 }, (_, i) => [x + Math.cos(i / 24 * 6.283) * r, y + Math.sin(i / 24 * 6.283) * r]), c, z); circ(4.6, 7.9, 1.35, 0x6f7fb8, Z + .01); circ(4.6, 7.9, 1.05, 0xf6ecc4, Z + .02); circ(4.3, 8.15, .2, 0xe2d3a0, Z + .03); circ(4.9, 7.6, .28, 0xe2d3a0, Z + .03);
    for (let i = 0; i < 46; i++) { const x = rr(-8.6, 8.6), y = rr(6.2, 10.2), q = rr(.03, .07); if (Math.hypot(x - 4.6, y - 7.9) > 1.6) poly([[x - q, y], [x, y - q], [x + q, y], [x, y + q]], 0xfff3c8, Z + .02); }
    for (const [c, y, a, f, z] of [[0x4a4a86, 4.4, .9, .55, .03], [0x2f3a66, 3.4, .7, .8, .04], [0x1f3a3a, 2.4, .5, 1.1, .06]]) for (let i = 0; i < 36; i++) { const x = -8.95 + i * .4972, h = q => y + Math.sin(q * f + c) * a + Math.sin(q * f * 2.3) * a * .35; quad([x, 1.25, Z + z], [x + .4972, 1.25, Z + z], [x + .4972, h(x + .4972), Z + z], [x, h(x), Z + z], n, hex(c), 9); }
    const K = 0x23213f, z = Z + .05; rect(-6.6, 3.4, 5, 2.2, K, z); for (const [x, w, h] of [[-7, 1, 3.8], [-4.7, 1.3, 4.9], [-2, .9, 3.4]]) { rect(x, 3, w, h, K, z); poly([[x - .15, 3 + h], [x + w + .15, 3 + h], [x + w / 2, 3 + h + 1.3]], 0x5a2440, z); for (let k = 0; k < 3; k++) rect(x + w / 2 - .1, 4.6 + k * .8, .2, .34, 0xffcf6a, z + .01); } for (let i = 0; i < 7; i++) rect(-6.5 + i * .72, 5.6, .4, .3, K, z); }
  // hradní zeď s cimbuřím a schody
  { const S = 0x8d8a92, S2 = 0x6f6c78; m.b(-5, 1.2, -17.4, 4, 2.4, 2, 2, S); for (let i = 0; i < 4; i++) m.b(-6.7 + i * 1.12, 3.6, -16.52, .62, .8, .24, 2, S2); m.b(-6.9, 3.6, -17.4, .24, .95, 2, 2, S2); m.stairs(0, -17.5, -1, 0, 1.2, 3.6, 3, 1.6, 4, WOOD); m.b(-5, 1.2, -16.36, 1.1, 1.7, .06, 4, DWOOD, 1); m.b(-5, 1.2, -16.38, 1.4, 1.95, .04, 2, S2, 1); for (const x of [-6.4, -3.6]) { m.b(x, 2.1, -16.36, .7, 1.1, .04, 9, x < -5 ? 0xb52a2a : 0x2a4aa5, 1); } }
  // Juliin balkon
  { const PL = 0xc98d5e, TR = 0xe9d9b8; const b = m.b; wall(b, 0, -16.5, 3, 8, 1.2, 4.6, .2, 0, PL, [[6.4, 1.6, 2.2, 4.1]]); b(6.5, 1.2, -17.6, 3, 2.2, 2, 4, WOOD); b(6.4, 3.2, -15.8, 2.4, .2, 1.3, 11, TR); b(6.4, 3.4, -15.2, 2.4, .9, .12, 0, TR); for (const x of [5.26, 7.54]) b(x, 3.4, -15.8, .12, .9, 1.2, 0, TR); for (const x of [5.5, 7.3]) b(x, 1.2, -15.4, .22, 2, .22, 0, TR); m.stairs(2, -17.6, 1, 0, 1.2, 3.4, 3, 1.6, 4, WOOD); b(6.4, 5.8, -16.5, 5.4, .16, .5, 0, 0x8a3a2a, 1); b(4.1, 1.2, -16.38, 1.1, 2.1, .05, 4, 0x5a3420, 1); frame(b, 0, -16.36, 6.4, 1.6, 3.4, 1.9, .1); b(4.1, 4.1, -16.38, .9, 1.1, .04, 6, 0xe8a850, 1);
    for (let i = 0; i < 150; i++) { const x = rr(2.9, 5.2), y = rr(1.3, 5.4) - Math.abs(x - 3.1) * .9, q = rr(.09, .17), a = R() * 6.28; if (y > 1.25) tri([[x + Math.cos(a) * q, y + Math.sin(a) * q, -16.33], [x + Math.cos(a + 2.1) * q, y + Math.sin(a + 2.1) * q, -16.3], [x + Math.cos(a + 4.2) * q, y + Math.sin(a + 4.2) * q, -16.33]], [0, .2, .95], [.16 * rr(.8, 1.3), .33 * rr(.8, 1.3), .14], 1, 9); } }
  // papírové stromy, keře a vlny; zezadu je vidět dřevěná výztuž
  const cut = (x, z, W, H, kind) => { const c = [0x2f6b3c, 0x3f8a48, 0x24532f], pts = []; const poly = (pts, col, dz) => { for (const f of [1, -1]) for (let i = 1; i < pts.length - 1; i++) { const P = q => [x + q[0], 1.2 + q[1], z + (.03 + dz) * f]; tri([P(pts[0]), P(pts[i]), P(pts[i + 1])], [0, 0, f], f > 0 ? hex(col) : hex(0xa88a5e), 1, 9); } };
    if (kind === 'strom') { poly([[-.16, 0], [.16, 0], [.12, H * .6], [-.12, H * .6]], 0x6b4426, 0); for (const [ox, oy, r, k] of [[0, H * .72, W * .5, 0], [-W * .28, H * .58, W * .34, 1], [W * .3, H * .6, W * .33, 2], [.1, H * .85, W * .32, 1]]) { const p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, q = r * (i % 2 ? 1 : .86); p.push([ox + Math.cos(a) * q, oy + Math.sin(a) * q]); } poly([[ox, oy], ...p, p[0]], c[k], .004 + k * .004); } } else { const p = [[-W / 2, 0]]; for (let i = 0; i <= 12; i++) p.push([-W / 2 + W * i / 12, H * (.6 + .4 * Math.abs(Math.sin(i * 1.3 + x)))]); p.push([W / 2, 0]); for (let i = 1; i < p.length - 2; i++) poly([[p[i][0], 0], [p[i + 1][0], 0], p[i + 1], p[i]], kind === 'vlna' ? 0x2b6fa8 : c[i % 3], .004); }
    hid(x, 1.2, z, kind === 'strom' ? Math.min(W, 1) : W, kind === 'strom' ? Math.min(H, 2) : H * .8, .14); m.b(x, 1.2, z - .3, .08, 1, .5, 4, WOOD, 1); };
  cut(-5.8, -12.4, 2.2, 3.4, 'strom'); cut(6.4, -13, 2.4, 3.6, 'strom'); cut(-1.6, -21.4, 2.6, 3.8, 'strom'); cut(2.8, -21.8, 2.2, 3.2, 'strom'); cut(-3.6, -14.6, 2, 1.25, 'ker'); cut(4.6, -12.2, 2, 1.2, 'ker'); cut(5.6, -21, 3, 1.3, 'vlna'); cut(-6, -20.6, 2.6, 1.3, 'ker');
  m.b(0, 1.2, -9.1, 1.5, .6, .8, 4, DWOOD); cyl(-.75, 1.78, -9.1, .42, 1.5, WOOD, 4, 0, 14); // budka nápovědy
  // ---- orchestřiště
  m.b(-6.85, -1.8, -6.9, 1.6, .95, 1.6, 0, BLK); m.b(-6.85, -.85, -6.9, 1.7, .1, 1.7, 0, 0x2a2528, 1); m.b(-5.87, -1.1, -6.9, .36, .1, 1.4, 0, 0xf2ead8, 1); quad([-7.6, -.7, -6.1], [-6.1, -.7, -6.1], [-6.1, .2, -7.5], [-7.6, .2, -7.5], [0, .7, .7], hex(BLK), 10);
  for (const [x, z] of [[6.35, -7.2], [7.3, -6.7]]) { hid(x, -1.8, z, .8, .85, .8); cyl(x, -1.8, z, .3, .85, 0xb5642a, 10, 1, 16, .48); m.b(x, -.96, z, .7, .02, .7, 0, 0xeee3cc, 1); }
  for (const [x, z] of [[-2.6, -6.4], [-1.2, -7], [1.2, -7], [2.6, -6.4], [-2.2, -7.6], [2.2, -7.6]]) { m.b(x, -1.8, z, .04, 1.05, .04, 0, STEEL, 1); quad([x - .26, -.8, z + .1], [x + .26, -.8, z + .1], [x + .26, -.45, z - .08], [x - .26, -.45, z - .08], [0, .5, .85], hex(0xf3ecd6), 0); } m.b(0, -1.8, -5.9, 1.2, .3, 1, 9, RED); 
  m.b(0, 0, -4.1, 6.8, .85, .2, 4, DWOOD); m.b(0, .85, -4.1, 6.9, .08, .3, 10, GOLD, 1);
  for (const s of [1, -1]) { m.b(8.1 * s, 0, -6.8, .2, .85, 2.4, 4, DWOOD); m.b(8.1 * s, .85, -6.8, .3, .08, 2.4, 10, GOLD, 1); }
  // ---- zákulisí vlevo: sklad rekvizit a kostýmy
  { const b = m.b, rack = (x, z) => { for (const k of [-1, 1]) b(x, 1.2, z + k * 1.3, .5, .05, .05, 0, STEEL, 1), b(x, 1.2, z + k * 1.3, .05, 1.85, .05, 0, STEEL, 1); b(x, 3.02, z, .05, .05, 2.6, 0, STEEL, 1); for (let i = 0; i < 11; i++) b(x, 1.55 + R() * .3, z - 1.15 + i * .23, .5, 1.2, .15, 9, [0x7a1f2c, 0x274a7e, 0xa8842c, 0x2c5838, 0x573070, 0xb5aa92, 0x9c4a24][R() * 7 | 0], 1); hid(x, 1.5, z, .3, 1.4, 2.4); };
    rack(-12.6, -24.6); rack(-14.6, -24.6); crate(b, -18.6, 1.2, -23.2, 1.3); crate(b, -19.4, 1.2, -24.6, 1.2); crate(b, -18.9, 2.5, -23.3, .9); b(-17, 1.2, -22.2, 1.7, .9, 1, 4, 0x6b3f22); b(-17, 2.05, -22.2, 1.74, .15, 1.04, 10, GOLD, 1); b(-13.6, 1.2, -17.8, 2.6, 1.2, 1, 4, DWOOD); 
    for (let i = 0; i < 4; i++) b(-9.9 - i * .22, 1.2, -26.4, .08, 3.4, 2, 9, [0x5a7fae, 0xb9834f, 0x4c7a4a, 0x9a4a4a][i], i ? 1 : 0);
    // šatna herců vpravo: zrcadla se žárovkami
    wall(b, 0, -22, 13.6, 20.6, 1.2, 3, .2, 4, 0x5a4a3a, [[15, 1.95, 0, 2.3]]); wall(b, 1, 13.6, -27.6, -22, 1.2, 3, .2, 4, 0x5a4a3a, [[-25.5, 1.75, 0, 2.3]]); b(17.1, 4.2, -24.8, 7.2, .15, 5.7, 4, 0x4a3c30);
    b(18.6, 1.2, -27.2, 3.4, .85, .7, 4, WOOD); for (const x of [17.6, 19.4]) { b(x, 2.2, -27.56, 1.3, 1.2, .05, 10, 0xbfd0dc, 1); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) b(x + k * .72, 2.22 + i * .27, -27.5, .1, .1, .1, 6, 0xfff0cc, 1); } b(19.9, 1.2, -23.2, 1.1, 2.1, 1.6, 4, DWOOD); b(16.2, 1.2, -27, 1, 1.9, .9, 4, WOOD); lamp(18.4, 3.4, -26, 6, WHITE, 1.6);
    crate(b, 11.9, 1.2, -24, 1.2); b(12.6, 1.2, -17.8, 2, 1.25, .9, 4, 0x6b3f22); b(17, 1.2, -13, 1, 1.2, 1.6, 3, STEEL); b(-17, 1.2, -13, 1, 1.2, 1.6, 4, WOOD); }
  // ---- foyer: pokladna, vchod, busta
  m.b(0, 2.4, 29.4, 4.4, 1.05, 1, 4, DWOOD); m.b(0, 3.45, 29.4, 4.6, .07, 1.2, 10, GOLD, 1); for (const x of [-2.1, 2.1]) m.b(x, 3.45, 29.4, .14, 1.5, .14, 10, GOLD, 1); m.b(0, 4.95, 29.4, 4.6, .5, .5, 9, RED, 1); for (let i = 0; i < 9; i++) m.b(-1.92 + i * .48, 5.14, 29.12, .1, .1, .06, 6, BULB, 1);
  hid(0, 2.4, 25.6, 1, 2.3, 1); m.b(0, 2.4, 25.6, 1, 1.15, 1, 11, MARB, 1); cyl(0, 3.55, 25.6, .3, .35, GOLD, 10, 1, 14, .16); cyl(0, 3.9, 25.6, .17, .22, GOLD, 10, 1, 14, .24); cyl(0, 4.12, 25.6, .24, .3, GOLD, 10, 1, 14, .12);
  m.pad(0, -1.8, -14, 0, 1.2, -11.2, 3.2); // propadlo vystřelí na jeviště
  m.item('mega', 0, -1.8, -10.4); m.item('ar', 0, 1.2, -19.6); m.item('ar', 0, 8.2, 16.8); m.item('ammo', 0, 5, 12); m.item('ar', 0, 2.4, 23); m.item('ammo', -5, 3.6, -17.4);
  m.lights = L; return m;
};
