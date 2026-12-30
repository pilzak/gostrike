// Výstroj, arzenál a kreslení postavy. Nový kus = řádek v GEAR + stejně číslovaná funkce v modelech.
'use strict';

const PAL = [0xf08a24, 0xd8412f, 0xe05a8a, 0x7d4fc0, 0x2c6fd1, 0x35b8d8, 0x2a9d8f, 0x4fae3f, 0xb9d23c, 0xf6c52b, 0xf1ebdf, 0x9aa3a8, 0x50575f, 0x24272c, 0x7a4a2c, 0xd8b071];
const g = p => ({ p }); // jména jsou v i18n.js ve stejném pořadí
const GEAR = {
  helm: [g(0), g(0), g(0), g(80), g(120), g(150), g(220), g(260), g(320), g(380), g(420), g(480), g(550), g(700), g(1500)],
  armor: [g(0), g(0), g(100), g(220), g(260), g(340), g(400), g(480), g(560), g(750), g(1200)],
  pants: [g(0), g(0), g(60), g(90), g(140), g(180), g(260), g(340), g(480)],
  boots: [g(0), g(0), g(70), g(160), g(220), g(280), g(320), g(600)],
  glass: [g(0), g(60), g(80), g(110), g(150), g(190), g(240), g(300), g(380), g(460), g(600)]
};
// 20 sad z balíčku výstroje; koupený kus má všech 5 barevných palet (hlavní, kov, lem, krystal, tmavá, kůže – hodnoty ze souborů)
const PALS = [[/* Smaragd */ 0, 0x2d5c44, 0x85693f, 0xbc944d, 0x23dc96, 0x1c2120, 0x39271e], [/* Krev */ 0, 0x682327, 0x675348, 0xb74139, 0xf03734, 0x1e191b, 0x301d1c], [/* Led */ 0, 0x406785, 0x8e9ea8, 0xc3d7e2, 0x41beff, 0x19222b, 0x2d3844], [/* Zlato */ 0, 0x82602b, 0x9d7531, 0xe2be64, 0xffc646, 0x231d18, 0x402a1a], [/* Stín */ 0, 0x302f3b, 0x4c4c58, 0x877b96, 0xa05cdc, 0x121319, 0x221e27]];
const S0 = { helm: GEAR.helm.length, armor: GEAR.armor.length, pants: GEAR.pants.length, boots: GEAR.boots.length };
for (const s in S0) SETTXT.forEach((_, i) => GEAR[s].push(g({ helm: 300, armor: 400, pants: 280, boots: 240 }[s] + (i * 7 % 10) * 40)));
for (const s in GEAR) GEAR[s].forEach((o, i) => { const k = i - (S0[s] ?? 1e9), t = k >= 0 ? [SETTXT[k][0], s === 'helm' ? SETTXT[k][1] : SETPIECE[s]] : GTXT[s][i]; live(o, 'n', () => t[0][LANG]); live(o, 'type', () => t[1][LANG]); });
// světelné kusy výstroje: sady (pořadí v SETTXT) a dva původní kusy, druh světla jako u zbraní
// nová kolekce výstroje: ceny podle pásma (1 běžný, 2 lepší, 3 prémiový), pořadí jako v kolekce.js; druhé číslo je barva doplňků
const temaOf = (s, i) => { if (!isKol(s, i)) return -1; let n = i - KL[s], t = 0; while (n >= TEMN[s][t]) n -= TEMN[s][t++]; return t; };
const KOLP = [, 9000, 16000, 30000], KOL = {
  helm: [[2, 0xb7422e], [1, 0x8a2f24], [1, 0x8a7440], [2, 0x2f63c8], [2, 0xff6fa8], [1, 0xd8412f], [2, 0xd8412f], [3, 0x7a2030], [3, 0xb02a2a], [2, 0xb3262a], [3, 0xff5a2a], [2, 0xff3a1a], [2, 0x6fa8a0], [2, 0x9a5a2a], [3, 0xc08a2a], [2, 0x7d4fc0], [3, 0xff3d9a], [2, 0xb7422e], [1, 0xd8a12c], [3, 0xc42a4a], [2, 0xd8412f], [3, 0xc42a7a], [2, 0xd8412f], [2, 0xe0402a], [2, 0xd8412f]],
  armor: [[2, 0xb7422e], [2, 0xd8a12c], [1, 0xa8322a], [2, 0xb7302a], [2, 0xd8412f], [1, 0xe05a8a], [2, 0xd8412f], [3, 0xd02a2a], [2, 0x9c2428], [3, 0xc23a3a], [3, 0xa8322a], [2, 0x8a2f2a], [3, 0xff5a2a], [2, 0x28e0ff], [3, 0xff8a2e], [2, 0xb7422e], [3, 0x8a1a3a], [3, 0xb3202c], [2, 0xff5a8a], [1, 0xd8412f]],
  pants: [[2, 0xb7422e], [2, 0xd8a12c], [1, 0xa8322a], [2, 0xff6fa8], [1, 0xd8412f], [1, 0xd8412f], [2, 0x9c2428], [3, 0xc42a2a], [2, 0x9c2428], [1, 0x8a2f2a], [2, 0xa8322a], [2, 0xc8b02a], [2, 0x7d4fc0], [3, 0xff8a2e], [2, 0xb7422e], [2, 0xb3202c], [3, 0xc42a4a], [2, 0xffb13d], [1, 0xe02a3a], [2, 0xd8a12c]],
  boots: [[1, 0xb7422e], [2, 0xd8a12c], [1, 0xc0392b], [2, 0xfff3dc], [1, 0xd8412f], [1, 0xff6fa8], [3, 0xc42a2a], [1, 0xd8a12c], [2, 0xa8322a], [2, 0x8a2f2a], [1, 0xd8c8a0], [3, 0xff5a2a], [2, 0xff3d9a], [3, 0x28e0ff], [2, 0xb7422e], [2, 0xb3202c], [3, 0xc42a4a], [1, 0xfff3dc], [2, 0x3a8adf], [1, 0xff8a2e]] };
for (const s in KOL) KOL[s].forEach(([t]) => GEAR[s].push(g(KOLP[t] * { helm: 1, armor: 1.3, pants: .9, boots: .8 }[s]))), KOL[s].forEach((_, n) => { const o = GEAR[s][GEAR[s].length - KOL[s].length + n], t = KOLTXT[s][n]; live(o, 'n', () => t[0][LANG]); live(o, 'type', () => t[1][LANG]); });
const SETFX = { 2: 1, 10: 2, 11: 5, 12: 1, 13: 7, 19: 3 }, gearFx = (s, i) => S0[s] !== undefined && i >= S0[s] ? (i < S0[s] + 20 && SETFX[i - S0[s]]) || 0 : s === 'helm' && i === 14 ? 1 : s === 'armor' && i === 10 ? 4 : 0;
for (const s in S0) for (const n in SETFX) GEAR[s][S0[s] + +n].p = Math.round(GEAR[s][S0[s] + +n].p * 2.4 / 50) * 50;
for (const s in GEAR) GEAR[s].forEach((o, i) => { if (!(s in S0) || i < S0[s] + 20) o.p *= 30; else o.p = Math.round(o.p / 500) * 500; }); // výstroj zdražená stejně jako zbraně
const HOLO_PRICE = 140000, HOLO_SALE = { zombie: 'holo.1', puppet: 'holo.2', crawler: 'holo.3', crawlerf: 'holo.4' }; // co je v záložce Holo na prodej a pod čím je v profilu zaplacené
const itemFx = (s, i) => ARMS[s] ? WPN[ARMS[s][i].w].fx || 0 : gearFx(s, i);
const isSet = (s, i) => S0[s] !== undefined && i >= S0[s] && i < S0[s] + 20;
const KL = { helm: S0.helm + 20, armor: S0.armor + 20, pants: S0.pants + 20, boots: S0.boots + 20 }, isKol = (s, i) => KL[s] !== undefined && i >= KL[s]; // nová kolekce: každý kus má jediný, vlastní vzhled
const palV = (i, team) => ({ id: 'p' + i % 5 + (team ? 't' + team : ''), f: (r, g, b, s) => { if (r > -10) return null; const k = -Math.round(r) - 9; return k === 1 && team ? hex(team) : hex(PALS[i % 5][k]); } });
// barevné varianty zbraní: [název, cena, tělo, kov, doplněk, dřevo, záře, povrch těla]
const SKINS = [[/* Původní */ 0, 0], [/* Poušť */ 0, 5000, 0xb09468, 0x5d5a52, 0x8a6a3c, 0x6e4f2e, 0xffb347, 2], [/* Džungle */ 0, 5000, 0x55693a, 0x3c423a, 0x8d8a4a, 0x4a3a20, 0x9be04a, 2], [/* Arktida */ 0, 6000, 0xdfe6ea, 0x8fa3b2, 0x3c8fd0, 0xaab6bf, 0x6fd4ff], [/* Krvavá */ 0, 7000, 0x7a1a20, 0x2c2426, 0xd23a34, 0x3a1414, 0xff3b30], [/* Smaragd */ 0, 8000, 0x1f5a45, 0x6d5a3a, 0xc79a4a, 0x33241a, 0x2cffa8], [/* Bonbon */ 0, 8000, 0xf08ab8, 0xf6e6ee, 0x6fd8e0, 0xd86a9c, 0xff7ad0], [/* Neon */ 0, 10000, 0x17181d, 0x2b2d36, 0x18e6d8, 0x20222a, 0xff3fd0], [/* Královská */ 0, 11000, 0x4b2a78, 0x5c4a7c, 0xe2b84a, 0x2c1a48, 0xc88bff], [/* Stín */ 0, 12000, 0x141518, 0x24262b, 0x55585f, 0x17181b, 0x9a4bff], [/* Zlatá */ 0, 18000, 0x2a2218, 0xd8a332, 0xf3d27a, 0x5a2f16, 0xfff0b0],
  // animované vzhledy: poslední číslo je druh světla
  [/* Plameny */ 0, 30000, 0x241512, 0x3c2018, 0xe0561c, 0x2a120c, 0xffa23a, 0, 2], [/* Blesky */ 0, 32000, 0x151d2a, 0x2a3a52, 0x4aa8e8, 0x182234, 0x8fd8ff, 0, 3], [/* Galaxie */ 0, 34000, 0x16122a, 0x2a2148, 0x6a3cc0, 0x1a1432, 0xd08aff, 0, 6], [/* Duha */ 0, 36000, 0xd8d8e2, 0xb8bccc, 0xf4f4fa, 0xc8c8d6, 0xffffff, 0, 4],
  [/* Fialový dým */ 0, 35000, 0x1c1426, 0x2c2040, 0x6a35b8, 0x1e142c, 0xb566ff, 0, 7]];
const skinV = i => i > 0 && SKINS[i] ? { id: 's' + i, f: (r, g, b, s) => { const K = SKINS[i], mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > .02 ? (mx - mn) / mx : 0; if (s === 5) return null; if (s === 6 || s === 8) return hex(K[6]); const wood = s === 3 && r > g && g > b && sat > .4 && mx < .75, c = hex(wood ? K[5] : sat > .38 ? K[4] : s === 4 || s === 9 || s === 12 ? K[3] : K[2]), k = wood || sat > .38 ? 1 : clamp(mx / (s === 12 ? .8 : s === 4 || s === 9 ? .3 : .14), .75, 1.5); return [c[0] * k, c[1] * k, c[2] * k, !wood && K[7] && s === 3 && sat <= .38 ? K[7] : s]; } } : null;
const GS = ['helm', 'armor', 'pants', 'boots', 'glass'], WS = ['prim', 'sec', 'snip', 'melee'];
const ARMS = { // w = číslo zbraně ve WPN, p = cena
  // ceny ve třech pásmech: základní kolem 12 000, lepší kolem 28 000, prémiové 60 000
  prim: [[1, 0], [2, 11000], [6, 12000], [20, 12500], [16, 13000], [13, 13500], [10, 14000], [5, 26000], [12, 27000], [43, 27000], [45, 28000], [22, 28000], [44, 29000], [21, 30000], [42, 30000], [19, 60000], [18, 60000], [41, 60000]],
  sec: [[7, 0], [8, 11000], [27, 11500], [11, 12000], [23, 12500], [25, 13000], [4, 13000], [26, 13500], [14, 14000], [24, 28000], [40, 60000]],
  snip: [[3, 0], [9, 12000], [30, 13000], [28, 14000], [31, 28000], [32, 30000], [29, 60000], [38, 60000], [39, 60000]],
  melee: [[0, 0], [35, 11000], [33, 12000], [15, 13000], [37, 13500], [36, 28000], [17, 30000], [34, 60000]]
};
for (const s in ARMS) ARMS[s] = ARMS[s].map(([w, p]) => ({ w, p }));
// dřív se koupené zbraně ukládaly pořadím v nabídce; takhle se najde, co to bylo
const OLD_ARMS = { prim: [1, 2, 6, 16, 13, 10, 5, 12], sec: [7, 0, 8, 11, 15, 4, 14, 17], snip: [3, 9] };
const DEF_LOOK = [2, 12, 1, 13, 1, 12, 1, 13, 0, 13], DEF_LO = [1, 7, 3, 0];
const cleanLook = a => DEF_LOOK.map((d, i) => { const v = Array.isArray(a) ? a[i] : d, max = i % 2 ? PAL.length : GEAR[GS[i >> 1]].length; return Number.isInteger(v) && v >= 0 && v < max ? v : d; });
const botLook = i => { if (i % 3 === 1) { const k = n => (i * 11 + n * 7) % 20; return [KL.helm + (i * 7 + 3) % 25, 0, KL.armor + k(1), 0, KL.pants + k(2), 0, KL.boots + k(3), 0, 0, 13]; } if (i % 3) { const n = (i * 7 + 2) % 20, p = i * 3 % 5; return [S0.helm + n, p, S0.armor + n, p, S0.pants + n, p, S0.boots + n, p, 0, 13]; } let r = i * 7919 + 13; const R = n => (r = (r * 16807) % 2147483647) % n; for (let k = 0; k < 5; k++) R(9); return DEF_LOOK.map((_, k) => k % 2 ? R(PAL.length) : R(GEAR[GS[k >> 1]].length)); };
const botLo = i => [[16, 22, 12, 20, 19, 21][i % 6], [11, 23, 14, 27, 25, 24][i % 6], [28, 31, 30, 9, 32, 29][i % 6], [33, 15, 36, 17, 37, 35][i % 6]];

const C = { metal: hex(0x565d66), dark: hex(0x2a2e34), light: hex(0xd8d3c6), wood: hex(0xa8703d), yel: hex(0xf6b81f), red: hex(0xd8482f), teal: hex(0x2fb8a6), glow: hex(0x7dffe0), org: hex(0xff8a2e), skin: hex(0xe9b48c), grn: hex(0x6fd35f), white: hex(0xf4efe4), blk: hex(0x15171a), steel: hex(0xa9b2b8), pink: hex(0xf29bb0) };
const shadeC = (c, k) => c.map(v => clamp(v * k, 0, 1)), HP = Math.PI / 2;


// ---------- sítě modelů: hrubá verze hned, jemnou dopočítá worker na pozadí ----------
const Mod = {
  fine: new Set(), q: [], busy: null, wk: null,
  init() {
    try { this.wk = new Worker('sdf.js'); this.wk.onmessage = e => { this.done(e.data.key, e.data.m); this.busy = null; this.next(); }; this.wk.onerror = () => { if (this.busy) this.q.unshift(this.busy); this.wk = null; this.busy = null; }; } catch { this.wk = null; }
    this.q = [];
  },
  cpu: new Map(), vr: new Map(),
  done(k, m) { R.addMesh(k, m); this.fine.add(k); this.keep(k, m); this.fresh?.(k); },
  keep(k, m) { if (/^w\d|(helm|armor|boot|pant)(\d+)|S\d/.test(k)) this.cpu.set(k, m); },
  // přebarvená kopie sítě pro paletu nebo vzhled zbraně
  paint(k, v) { const id = k + '@' + v.id; if (R.mesh.has(id)) return id; const m = this.cpu.get(k); if (!m) return k; const a = new Float32Array(m.v); for (let i = 0; i < a.length; i += 13) { const c = v.f(a[i + 6], a[i + 7], a[i + 8], Math.round(a[i + 11])); if (c) { a[i + 6] = c[0]; a[i + 7] = c[1]; a[i + 8] = c[2]; if (c.length > 3) a[i + 11] = c[3]; } } R.addMesh(id, { v: a, i: m.i }); this.tmp?.push(id); return id; },
  next() { if (this.busy || !this.wk || !this.q.length) return; const k = this.busy = this.q.shift(); this.wk.postMessage({ key: k }); },
  want(k) { if (this.busy === k || this.q[0] === k) return; const i = this.q.indexOf(k); if (i > 0) this.q.splice(i, 1); this.q.unshift(k); this.next(); },
  tick() { if (this.wk || !this.q.length || G.mode !== 'menu') return; const k = this.q.shift(); this.done(k, Models.buildPart(k, 0)); }, // bez workeru po jednom v lobby
  draw(k, M, c, em = 0, far, v) {
    if (!far && cfg.q > 0) { if (this.fine.has(k)) return R.drawMesh(v ? this.paint(k, v) : k, M, c, em); if (far !== 0) this.want(k); }
    const l = k + '~'; if (!R.mesh.has(l)) { const m = Models.buildPart(k, 1); R.addMesh(l, m); this.keep(l, m); } R.drawMesh(v ? this.paint(l, v) : l, M, c, em);
  }
};
const WHITE3 = [1, 1, 1];
const botSk = i => [0, 4, 8, 3, 10, 7][i % 6], lookHex = (l, i) => { const s = GS[i >> 1], n = l[i - 1]; return hex(isKol(s, n) ? KOL[s][n - KL[s]][1] : PAL[l[i]]); }, lookCol = (l, n) => isSet(GS[n >> 1], l[n]) ? hex(PALS[l[n + 1] % 5][1]) : lookHex(l, n + 1);
const skOf = (e, w) => e?.own ? (L.prev && G.mode === 'menu' && ARMS[L.prev.s]?.[L.prev.i].w === w ? L.prev.v : pf.sk[w] || 0) : e?.sk || 0;
function drawWeapon(w, M, far, e, em = 0, sk = skOf(e, w)) { const v = skinV(sk); em += 10 * (SKINS[sk]?.[8] || WPN[w].fx || 0); if (RELIC[w]) return Relics.draw(w, M, e, em, far, v); if (em >= 70 && em < 80) smokeW(w, M); Mod.draw('w' + w, M, WHITE3, em, far, v); }

// ---------- postava ----------
// [rameno, předloktí, barva rukávu (null = barva brnění), barva předloktí]
const SLV = [['upShort', 'foreSkin'], ['upCamo', 'foreCamo', 0x6f736d, 0x6f736d], ['upCloth', 'foreCloth'], ['upCloth', 'foreCloth'], ['upCloth', 'foreCloth', 0x1b1c20, 0x1b1c20], ['upCloth', 'foreCloth', 0x26292d, 0x26292d], ['upPlate', 'forePlate'], ['upSpike', 'foreCloth', null, 0x2b2320], ['upRobot', 'foreRobot'], ['upCloth', 'foreCloth', 0x3b4148, 0x3b4148], ['upCloth', 'foreCloth', 0xe8e4da, 0xe8e4da]];
Models.SETS.forEach(s => SLV.push(['upS' + s[5], 'foreS' + s[6]])); // rukávy sad podle tvaru ramen a předloktí
for (let i = 0; i < 20; i++) SLV.push(['upK' + i, 'foreK' + i]);
const SOS = new Set([3, 8, 9].map(n => KL.armor + n)); // kabáty s pohyblivými šosy
const FULLH = [...[7, 8, 11, 12, 13, 14, 16, 17, 23, 24].map(n => Models.KN.helm + n), 6, 10, 11, 12, 13, ...Models.SETS.flatMap((s, i) => ['visor', 'mask', 'hood', 'skull'].includes(s[0]) ? [15 + i] : [])], FORE = [0, -.3, -.34, -.33, -.32, -.3, -.3, .0, .02, -.33];
const teamCol = e => G.mode === 'play' && teamGame() ? hex(TEAM[e.team].c) : null;
// matice kosti z bodu a do b; kost míří dolů (-y), zh naznačuje, kam míří záda (+z)
function boneM(a, b, zh, sx = 1) {
  let yx = a[0] - b[0], yy = a[1] - b[1], yz = a[2] - b[2], l = Math.hypot(yx, yy, yz) || 1; yx /= l; yy /= l; yz /= l; const d = zh[0] * yx + zh[1] * yy + zh[2] * yz; let zx = zh[0] - yx * d, zy = zh[1] - yy * d, zz = zh[2] - yz * d; l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  return new Float32Array([(yy * zz - yz * zy) * sx, (yz * zx - yx * zz) * sx, (yx * zy - yy * zx) * sx, 0, yx, yy, yz, 0, zx, zy, zz, 0, a[0], a[1], a[2], 1]);
}
const UPL = .28, FOL = .245;
function drawArm(S, T, pole, zh, s, sl, ac, em, far, v) { // dvě kosti: rameno S, zápěstí T, loket ve směru pole
  const c1 = sl[2] == null ? ac : hex(sl[2]), c2 = sl[3] == null ? ac : hex(sl[3]); let nx = T[0] - S[0], ny = T[1] - S[1], nz = T[2] - S[2], d = Math.hypot(nx, ny, nz) || 1; nx /= d; ny /= d; nz /= d; d = clamp(d, .1, UPL + FOL - .004);
  const a = (UPL * UPL - FOL * FOL + d * d) / (2 * d), h = Math.sqrt(Math.max(0, UPL * UPL - a * a)), k = pole[0] * nx + pole[1] * ny + pole[2] * nz; let px = pole[0] - nx * k, py = pole[1] - ny * k, pz = pole[2] - nz * k; const l = Math.hypot(px, py, pz) || 1, E = [S[0] + nx * a + px / l * h, S[1] + ny * a + py / l * h, S[2] + nz * a + pz / l * h], W = [S[0] + nx * d, S[1] + ny * d, S[2] + nz * d];
  Mod.draw(sl[0], boneM(S, E, zh, s), c1, em, far, v); drawFore(E, W, zh, s, sl[1], c2, em, far, v);
}
function drawFore(E, W, zh, s, key, c, em, far, v) { const F = boneM(E, W, zh, s); Mod.draw(key, F, c, em, far, v); const H = new Float32Array(F); H[12] = W[0] + (E[0] - W[0]) * .06; H[13] = W[1] + (E[1] - W[1]) * .06; H[14] = W[2] + (E[2] - W[2]) * .06; Mod.draw('hand', H, c, em, far); }
function drawChar(e, t) { const sk = drawBody(e, t); if (sk) holoDraw(e, sk); }
function drawBody(e, t) {
  // Holo skin nahradí celou postavu: kosti zůstanou, ale nekreslí se žádná výstroj, plášť, křídla ani efekty
  const ho = holoReady(e), sk = ho && [], l = ho || holoOf(e) ? DEF_LOOK : e.look, tc = teamCol(e), col = i => lookHex(l, i),
    hc = tc || col(1), ac = tc || col(3), pc = col(5), bc = col(7), gc = col(9), em = now() < e.prot ? .3 + .2 * Math.sin(t * 14) : 0, cm = G.cam?.m, far = e.th ? 0 : G.mode === 'play' && cm ? Math.hypot(e.x - cm[12], e.y + 1 - cm[13], e.z - cm[14]) > 7 : false, D = ho ? () => 0 : (k, M, c, v, f = 0) => Mod.draw(k, M, c, em + 10 * f, far, v), fh = gearFx('helm', l[0]), fa = gearFx('armor', l[2]), fp = gearFx('pants', l[4]), fb = gearFx('boots', l[6]), ea = em + 10 * fa, tm = tc ? TEAM[e.team].c : 0, V_ = (s, n) => isSet(s, l[n]) ? palV(l[n + 1], n < 4 && tm) : null, vh = V_('helm', 0), va = V_('armor', 2), vp = V_('pants', 4), vb = V_('boots', 6);
  const sp = Math.hypot(e.vx, e.vz), f = fwd(e.yaw, 0), al = (e.vx * f[0] + e.vz * f[2]) >= -.5 ? 1 : -1, run = Math.min(1, sp / 6), sw = e.ground ? run * .8 : .35, ph = e.walk * al, still = e.ground && sp < .6;
  const fl = e.fall, gt = e.poz ? e.poz : ho?.gait && !fl ? ho.gait(e, t, ph, run, still) : null, M0 = M4.trs(e.x, e.y + (gt ? gt.y : e.ground ? Math.abs(Math.sin(ph)) * .045 * run - run * .03 : 0), e.z, 1, 1, 1, 0, e.yaw, 0), M = gt?.root ? M4.mul(M0, M4.mul(M4.trs(0, gt.root[1], 0, 1, 1, 1, gt.root[0], 0, 0), M4.trs(0, -gt.root[1], 0))) : fl ? M4.mul(M0, M4.mul(M4.trs(0, 0, 0, 1, 1, 1, fl.a, 0, 0), M4.trs(0, 0, 0, 1, 1, 1, 0, fl.roll, 0))) : M0, aim = e.w >= 0, back = [M[8], M[9], M[10]], pk = 'pant' + l[4], lx = ho ? ho.leg : .092;
  if (ho) { sk[0] = M; sk.ho = Skin.get(ho.k); } D(pk + 'a', M, pc, vp, fp);
  for (const s of [-1, 1]) {
    const L = M4.mul(M, M4.trs(s * lx, .92, 0, 1, 1, 1, gt ? gt.hip(s) : fl ? fl.hip(s) : e.ground ? Math.sin(ph) * s * sw : s * .45 + .2, 0, (gt ? gt.out(s) : still ? s * .075 : s * .02) + (fl ? fl.out(s) : 0))), Kn = M4.mul(L, M4.trs(0, -.43, 0, 1, 1, 1, gt ? gt.knee(s) : fl ? fl.knee(s) : e.ground ? -Math.max(0, -Math.cos(ph) * s) * sw * 1.3 - run * .12 : -.75, 0, still && !gt ? s * -.05 : 0)), F = M4.trs(0, 0, 0, s, 1, 1);
    if (ho) { sk[s < 0 ? 3 : 4] = L; sk[s < 0 ? 5 : 6] = Kn; continue; } D(pk + 'b', M4.mul(L, F), pc, vp, fp); if (SOS.has(l[2])) D('sos' + (l[2] - KL.armor), M4.mul(L, F), ac, null, fa); const q = M4.mul(Kn, F); D(pk + 'c', q, pc, vp, fp); D('boot' + l[6], q, bc, vb, fb);
    if (l[6] === 7 && (!e.ground || G.mode === 'menu')) for (const x of [-1, 1]) { const p = M4.point(q, x * .068, -.45 - Math.random() * .03, .045); R.particle(p[0], p[1], p[2], .032, 1, .55, .2, 0); }
  }
  const hy = ho ? .92 : 0, U = M4.mul(M4.mul(M, M4.trs(0, hy, 0, 1, 1, 1, (aim ? -run * .06 : 0) + (gt ? gt.lean : 0), (aim && e.w ? -.5 : 0) + (gt?.twist || 0), gt ? gt.roll : 0)), M4.trs(0, -hy, 0)); if (ho) sk[1] = U; D('armor' + l[2], U, ac, va, fa);
  if (ho) { } else if (l[2] === 5) { const k = Math.min(.8, sp * .075) + Math.sin(t * 2.6) * .03 + .06; D('cape', M4.mul(U, M4.trs(0, 1.45, .1, 1, 1, 1, -k)), ac); }
  if (!ho && l[2] === 9 && (!e.ground || G.mode === 'menu')) for (const x of [-1, 1]) { const p = M4.point(U, x * .085, .96 - Math.random() * .05, .2); R.particle(p[0], p[1], p[2], .055, 1, .5, .15, 0); }
  if (!ho && l[2] === 10) { const k = Math.sin(t * (e.ground ? 2.1 : 12)) * (e.ground ? .06 : .35); for (const s of [-1, 1]) D('wing', M4.mul(U, M4.mul(M4.trs(s * .05, 1.27, .125, 1, 1, 1, 0, s * (-.45 + k), 0), M4.trs(0, 0, 0, s, 1, 1))), ac, null, fa); }
  const H = M4.mul(e.poz ? U : M, M4.trs(0, 1.497, .008, 1.07, 1.07, 1.07, ...(e.poz ? e.poz.head : [e.pitch * .65 + (fl ? fl.head : 0)]))); if (gt && !e.poz) H.set(M4.point(U, 0, 1.497, .008), 12); if (ho) { sk[2] = H; holoExtra(ho, sk, M, U, H, e, t); } else if (!FULLH.includes(l[0])) { D('head', H, WHITE3); if (l[8]) D('glass' + l[8], H, gc); } else if (l[0] === 11) D('head', H, WHITE3); D('helm' + l[0], H, hc, vh, fh);
  const sl = ho ? null : SLV[l[2]], sh = s => M4.point(U, s * (ho ? ho.sh : .186), 1.418, .01), arm_ = ho ? (S, T, pole, zh, s) => holoArm(sk, U, S, T, pole, zh, s) : drawArm, rec = clamp(1 - (now() - (e.shotAt || -1e9)) / 160, 0, 1), rest = s => { const q = Math.sin(t * 1.3 + s) * .008 - Math.sin(ph) * s * sw * .22, S = sh(s); if (e.poz) { const f = v => [U[0] * v[0] + U[4] * v[1] + U[8] * v[2], U[1] * v[0] + U[5] * v[1] + U[9] * v[2], U[2] * v[0] + U[6] * v[1] + U[10] * v[2]]; return arm_(S, M4.point(U, ...e.poz.hand(s)), f(e.poz.pole(s)), back, s, sl, ac, ea, far, va); } arm_(S, fl ? M4.point(U, s * (.285 + .27 * fl.arm), .925 + (s > 0 ? .50 : .22) * fl.arm, -.035 + .05 * fl.arm) : M4.point(U, s * .285, .925, -.035 + q), [back[0] + M[0] * s * .5, 0, back[2] + M[2] * s * .5], back, s, sl, ac, ea, far, va); };
  if (!e.th && (fa === 7 || fp === 7 || fh === 7 || fb === 7)) { const y0 = fb === 7 || fp === 7 ? .15 : fa === 7 ? .95 : 1.5, y1 = fh === 7 ? 1.65 : fa === 7 ? 1.4 : .8; puffs(far ? 10 : 20, t, (k, i) => [e.x + Math.sin(i * 2.4) * .2, e.y + y0 + (y1 - y0) * k, e.z + Math.cos(i * 2.4) * .2], .24, .5, .22); }
  if (!aim) { rest(1); rest(-1); return sk; }
  const A = M4.mul(M, M4.trs(0, 1.42, 0, 1, 1, 1, e.pitch)), rl = RELIC[e.w], mel = rl?.melee, small = e.w === 7 || e.w === 8 || !!rl?.small, down = [0, -1, 0], pole = s => [M[0] * s * .75 + back[0] * .2, -1, M[2] * s * .75 + back[2] * .2];
  if (mel) { // dvě ruce na násadě, švih podle stejných snímků jako v pohledu z očí
    const q = swingPose(e) || [0, 0, 0, 0, 0, 0], Wm = M4.mul(A, M4.trs(.1 + q[0] * .5, -.16 + q[1] * .6, -.33 + q[2] * .35, 1, 1, 1, -.5 + q[3], .1 + q[4], .25 + q[5])), ax = [-Wm[4], -Wm[5], -Wm[6]]; drawWeapon(e.w, Wm, far, e, em); if (rl.one) rest(-1); for (const s of rl.one ? [1] : [1, -1]) { const S = sh(s), p = M4.point(Wm, ...rl.H[s > 0 ? 'g' : 'l']), d = Math.hypot(p[0] - S[0], p[1] - S[1], p[2] - S[2]) || 1, k = Math.max(0, d - .06) / d; arm_(S, S.map((v, i) => v + (p[i] - v) * k), pole(s), ax, s, sl, ac, ea, far, va); } return sk;
  }
  const rq = e.rel > 0 && rl ? KF(rl.rl, 1 - e.rel / WPN[e.w].rel) : [0, 0, 0, 0, 0, 0], Wm = M4.mul(A, e.w === 0 ? M4.trs(.2, -.08, -.32 - rec * .18, 1, 1, 1, .85 - rec * 1.7) : small ? M4.trs(.055, rq[1], -.42 + rec * .05, 1, 1, 1, rec * .15 + rq[3], rq[4], rq[5]) : M4.trs(.1, e.w === 5 ? -.035 : -.075, -.21 + rec * .06, 1, 1, 1, rec * .08 + rq[3], rq[4], rq[5])); drawWeapon(e.w, Wm, far, e, em);
  const gp = M4.point(Wm, 0, -.05, .085); arm_(sh(1), e.w ? gp : M4.point(Wm, .0, .0, .1), pole(1), down, 1, sl, ac, ea, far, va);
  if (rl) { const p = relicLeft(e.w, e); arm_(sh(-1), M4.point(Wm, p[0] - .035, p[1] - .02, Math.max(p[2], -.33) + .07), pole(-1), down, -1, sl, ac, ea, far, va); } else if (e.w) arm_(sh(-1), small ? M4.point(Wm, -.035, -.075, .075) : M4.point(Wm, -.045, e.w === 5 ? -.075 : -.035, FORE[e.w] + .07), pole(-1), down, -1, sl, ac, ea, far, va); else rest(-1);
  if (e.flash > .3 && e.w) { const m = muzzle(e); R.particle(m[0], m[1], m[2], .26 * e.flash, 1, .75, .35, 0); }
  return sk;
}
// ruce v pohledu z očí: M je soustava zbraně
function drawViewArms(w, M, e) {
  const hv = holoReady(e) ? holoView(e) : null;
  const sl = SLV[pf.look[2]], ac = teamCol(e) || lookHex(pf.look, 3), c = sl[3] == null ? ac : hex(sl[3]), P = (...a) => M4.point(M, ...a), down = [-M[4], -M[5], -M[6]], vr = isSet('armor', pf.look[2]) ? palV(pf.look[3], teamCol(e) && TEAM[e.team].c) : null, arm = (h, el, s) => { const l = Math.hypot(el[0] - h[0], el[1] - h[1], el[2] - h[2]), k = FOL / l, E = [h[0] + (el[0] - h[0]) * k, h[1] + (el[1] - h[1]) * k, h[2] + (el[2] - h[2]) * k]; if (hv) return hv.arm(E, h, down, s); drawFore(E, h, down, s, sl[1], c, 10 * gearFx('armor', pf.look[2]), false, vr); };
  arm(w ? P(.012, -.052, .095) : P(0, 0, .11), P(.12, -.24, .5), 1); if (!w) return; const z = FORE[w]; arm(w === 7 || w === 8 ? P(-.04, -.08, .08) : P(-.05, w === 5 ? -.08 : -.045, z + .075), P(-.3, -.32, z + .42), -1);
}
