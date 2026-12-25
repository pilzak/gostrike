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
    m.env = { sun: [.55, .8, .38], sunCol: [2.15, 1.88, 1.48], skyA: [.42, .58, .74], groundA: [.36, .3, .25], fog: [.50, .74, .84], fogD: .0055, zen: [.07, .42, .72], hor: [.72, .89, .93], sunGlow: [1, .9, .65] };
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
    m.env = { sun: [.28, 1, .2], sunCol: [.95, .82, 1.25], skyA: [.62, .5, .92], groundA: [.4, .28, .58], fog: [.075, .04, .13], fogD: .012, zen: [.02, .01, .04], hor: [.05, .03, .09], sunGlow: [0, 0, 0] };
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
  satna() { // lobby: šatna na střeše
    const m = mapBuilder(), CON = 0x444a54, TEAL = 0x1c3f78, RED = 0x2b313b, YEL = 0x2f6fd6, DARK = 0x23272e, WOOD = 0x3b424d, WHITE = 0x59636f;
    m.name = 'Lobby'; m.kill = -16; m.bound = 14; m.half = 1;
    m.env = { sun: [-.5, .8, .85], sunCol: [1.75, 1.85, 2.1], skyA: [.34, .4, .52], groundA: [.2, .22, .27], fog: [.05, .075, .13], fogD: .009, zen: [.008, .014, .035], hor: [.07, .12, .22], sunGlow: [.25, .32, .5] };
    m.b(0, -1, 0, 18, 1, 15, 1, CON); m.b(0, 0, 0, 2.5, .15, 2.5, 8, YEL); m.b(0, .15, 0, 2.1, .15, 2.1, 3, DARK);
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
    m.env = { sun: [-.62, .62, .34], sunCol: [2.45, 1.7, 1.05], skyA: [.42, .42, .62], groundA: [.46, .3, .2], fog: [.86, .58, .40], fogD: .0045, zen: [.24, .38, .66], hor: [.98, .74, .52], sunGlow: [1, .75, .4] };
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
        if (W.hit((A.x + B.x) / 2, Math.max(A.y, B.y) + STEP, (A.z + B.z) / 2, 1.8 - STEP)) continue;
        if (dx && dz && (W.hit(A.x + dx, Math.max(A.y, B.y) + STEP, A.z, 1.2) || W.hit(A.x, Math.max(A.y, B.y) + STEP, A.z + dz, 1.2))) continue;
        A.e.push(c);
      }
    }
  }
  const prev = new Int32Array(N.length), q = new Int32Array(N.length);
  return {
    N, near,
    path(from, to) {
      prev.fill(-1); let h = 0, t = 0; q[t++] = from; prev[from] = from;
      while (h < t) { const a = q[h++]; if (a === to) break; for (const b of N[a].e) if (prev[b] < 0) { prev[b] = a; q[t++] = b; } }
      if (prev[to] < 0) return null; const o = []; for (let a = to; a !== from; a = prev[a]) o.push(a); return o.reverse();
    }
  };
}
