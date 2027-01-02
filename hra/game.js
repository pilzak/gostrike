// GOSTRIKE – pravidla hry, zbraně, boti, síť a ovládání.
'use strict';
const $ = id => document.getElementById(id), now = () => performance.now();
// čas podle serveru: kolo tak všem končí stejně, i když má někdo v počítači špatně nastavené hodiny
const tnow = () => Date.now() + (window.SrvOff || 0);

// ---------- data ----------
// dmg zásah, rate prodleva s, n počet střel, spr rozptyl, amm zásobník, pick kolik dá munice
const WPN = [
  /* 0 Mechatron */ { dmg: 50, rate: .5, range: 2.9, amm: Infinity, knock: 5 },
  /* 1 Pulsar-9 */ { dmg: 9, rate: .095, n: 1, spr: .016, amm: 120, pick: 60, auto: 1, kick: .006, col: 0xf6b81f },
  /* 2 Kerberos */ { dmg: 8, rate: .85, n: 11, spr: .062, amm: 20, pick: 10, kick: .035, fall: 1, knock: .5, col: 0xffb45e },
  /* 3 Kvantum-X */ { dmg: 78, rate: 1.25, n: 1, spr: 0, amm: 12, pick: 6, kick: .045, zoom: 1, col: 0x59e0d0 },
  /* 4 Graviton */ { dmg: 72, rate: .62, amm: 14, pick: 7, kick: .025, proj: { v: 24, g: 17, r: 4.2, life: 1.9, bounce: 1, up: 3 } },
  /* 5 Supernova */ { dmg: 88, rate: .95, amm: 12, pick: 6, kick: .04, proj: { v: 34, g: 0, r: 4.6, life: 4 } },
  /* 6 Tachyon-7 */ { dmg: 14, rate: .15, n: 1, spr: .024, amm: 90, pick: 45, auto: 1, kick: .009, col: 0xff9a3d },
  /* 7 Neutrino */ { dmg: 17, rate: .2, n: 1, spr: .009, amm: 60, pick: 30, kick: .012, col: 0xffe08a },
  /* 8 Antihmota */ { dmg: 44, rate: .6, n: 1, spr: .004, amm: 24, pick: 12, kick: .035, col: 0xffc06a },
  /* 9 Orbital-X */ { dmg: 46, rate: .5, n: 1, spr: .004, amm: 20, pick: 10, kick: .028, zoom: 1, col: 0xffa14d },
  // relikvie z dodaných GLB: mag zásobník, rel nabíjení s; na blízko arc šířka švihu, sd/hd kdy čepel dopadne, hr prodleva těžkého úderu, hx jeho násobek
  /* 10 Fenrir */ { dmg: 8, rate: .38, n: 10, spr: .066, amm: 24, pick: 12, kick: .04, fall: 1, knock: .6, col: 0x3dffb0, mag: 2, rel: 1.5 },
  /* 11 Anubis */ { dmg: 41, rate: .42, n: 1, spr: .005, amm: 36, pick: 18, kick: .03, col: 0x7ad0ff, mag: 6, rel: 1.7 },
  /* 12 Plazmatron */ { dmg: 82, rate: .85, amm: 15, pick: 6, kick: .03, col: 0x4fb4ff, mag: 3, rel: 2, proj: { v: 27, g: 0, r: 4.1, life: 4 } },
  /* 13 Lešij */ { dmg: 19, rate: .13, amm: 120, pick: 60, auto: 1, kick: .007, col: 0x3dffa0, mag: 24, rel: 1.9, proj: { v: 72, g: 4, r: 0, life: 2 } },
  /* 14 Banshee */ { dmg: 66, rate: .8, n: 1, spr: .004, amm: 20, pick: 10, kick: .06, knock: 3, col: 0x59d0ff, thick: 1, mag: 4, rel: 1.9 },
  /* 15 Thanatos */ { dmg: 58, rate: .56, range: 3.7, arc: .5, sd: .2, hd: .46, hr: 1.05, hx: 1.7, amm: Infinity, knock: 5, col: 0xff5560 },
  /* 16 Valkýra */ { dmg: 14, rate: .4, n: 1, spr: .008, amm: 96, pick: 48, kick: .012, col: 0x52ffb8, burst: 3, mag: 24, rel: 1.8 },
  /* 17 Morana */ { fx: 7, dmg: 52, rate: .7, range: 3.3, arc: 1.15, sd: .28, hd: .55, hr: 1.2, hx: 1.85, amm: Infinity, knock: 6, col: 0xb070ff },
  // druhá várka: snd zvuk jiné zbraně, reach kam boti střílejí, far dostřel, flame oheň, zap blesk
  /* 18 Gorynyč */ { fx: 2, dmg: 7, rate: .062, amm: 240, pick: 120, auto: 1, kick: .002, col: 0xff8a2e, mag: 80, rel: 2, flame: 1, reach: 9, snd: 'flame', proj: { v: 21, g: -1.5, r: 0, life: .5 } },
  /* 19 Raidžin */ { fx: 3, dmg: 11, rate: .1, n: 1, spr: .006, amm: 150, pick: 75, auto: 1, kick: .003, col: 0x6fd0ff, mag: 40, rel: 1.8, zap: 1, far: 30, reach: 27, snd: 'zap' },
  /* 20 Koščej */ { dmg: 15, rate: .125, n: 1, spr: .021, amm: 150, pick: 75, auto: 1, kick: .008, col: 0x7dffb0, mag: 50, rel: 2.4, snd: 's20' },
  /* 21 Ymir */ { fx: 5, dmg: 11, rate: .72, n: 7, spr: .04, amm: 30, pick: 15, kick: .034, fall: 1, knock: .5, col: 0x9fe4ff, mag: 5, rel: 1.8, snd: 'ice' },
  /* 22 Amaterasu */ { fx: 1, dmg: 27, rate: .23, n: 1, spr: .004, amm: 75, pick: 30, kick: .014, col: 0xffc24a, mag: 15, rel: 1.7, snd: 'w11' },
  /* 23 Medúza */ { dmg: 16, rate: .36, n: 1, spr: .01, amm: 60, pick: 24, kick: .012, col: 0x6cff5a, burst: 2, mag: 12, rel: 1.4, snd: 'w16' },
  /* 24 Žar-ptica */ { fx: 2, dmg: 48, rate: .5, amm: 16, pick: 8, kick: .03, col: 0xff8a3a, mag: 2, rel: 1.5, snd: 'w4', proj: { v: 34, g: 8, r: 2.7, life: 3 } },
  /* 25 Kryo-7 */ { dmg: 27, rate: .27, amm: 54, pick: 27, kick: .014, col: 0x9fe4ff, mag: 9, rel: 1.4, snd: 'ice', proj: { v: 88, g: 2, r: 0, life: 2 } },
  /* 26 Lamia */ { dmg: 14, rate: .5, n: 6, spr: .045, amm: 18, pick: 9, kick: .045, fall: 1, knock: .6, col: 0xff4a4a, mag: 1, rel: 1.15, snd: 'w2' },
  /* 27 Huginn */ { dmg: 10, rate: .085, n: 1, spr: .024, amm: 120, pick: 60, auto: 1, kick: .008, col: 0xb07aff, mag: 22, rel: 1.5, snd: 's27' },
  /* 28 Hor */ { dmg: 84, rate: 1.15, n: 1, spr: 0, amm: 20, pick: 10, kick: .045, zoom: 1, col: 0xffc24a, mag: 5, rel: 2, snd: 'w3' },
  /* 29 Perun */ { fx: 3, dmg: 98, rate: 1.55, n: 1, spr: 0, amm: 12, pick: 6, kick: .055, zoom: 1, col: 0x6fd0ff, mag: 3, rel: 2.3, zap: 1, thick: 1, knock: 4, snd: 'w14' },
  /* 30 Fáfnir */ { dmg: 62, rate: .78, n: 1, spr: .002, amm: 24, pick: 12, kick: .034, zoom: 1, col: 0xff8a3a, mag: 6, rel: 1.9, snd: 'w9' },
  /* 31 Temná hmota */ { fx: 7, dmg: 39, rate: .34, n: 1, spr: .003, amm: 48, pick: 24, kick: .02, zoom: 1, col: 0xb07aff, mag: 12, rel: 1.9, snd: 'w9' },
  /* 32 Artemis */ { fx: 5, dmg: 90, rate: .9, amm: 18, pick: 9, kick: .02, zoom: 1, col: 0xcfe4ff, mag: 1, rel: 1.05, snd: 'bow', proj: { v: 135, g: 3, r: 0, life: 2 } },
  /* 33 Excalibur */ { dmg: 48, rate: .48, range: 3, arc: .85, sd: .19, hd: .44, hr: 1, hx: 1.8, amm: Infinity, knock: 4, col: 0x5ab8ff, snd: 'w15' },
  /* 34 Mjölnir */ { fx: 3, dmg: 74, rate: .92, range: 2.9, arc: .75, sd: .36, hd: .66, hr: 1.45, hx: 1.75, amm: Infinity, knock: 12, col: 0x6fd0ff, snd: 'heavy' },
  /* 35 Carnwennan */ { dmg: 31, rate: .27, range: 2.4, arc: .5, sd: .11, hd: .3, hr: .75, hx: 2.2, amm: Infinity, knock: 2, col: 0xb07aff, snd: 'w15' },
  /* 36 Tiamat */ { fx: 2, dmg: 64, rate: .74, range: 3, arc: .8, sd: .29, hd: .56, hr: 1.25, hx: 1.75, amm: Infinity, knock: 8, col: 0xff7a3a, snd: 'w17' },
  /* 37 Gáe Bulg */ { dmg: 45, rate: .5, range: 4.2, arc: .32, sd: .18, hd: .42, hr: .95, hx: 1.8, amm: Infinity, knock: 5, col: 0xffc24a, snd: 'w15' },
  /* 38 Seléné */ { dmg: 94, rate: 1.4, n: 1, spr: 0, amm: 14, pick: 7, kick: .05, zoom: 1, col: 0xa64dff, mag: 4, rel: 2.1, knock: 2, beam: 1, snd: 'beam' },
  /* 39 Abaddon: čísla stejná jako Seléné, liší se vzhled, zvuk a paprsek */ { dmg: 94, rate: 1.4, n: 1, spr: 0, amm: 14, pick: 7, kick: .05, zoom: 1, col: 0xff1c24, mag: 4, rel: 2.1, knock: 2, beam: 2, snd: 'awp' },
  /* 40 Kroisos: čísla i zvuk stejné jako Antihmota, liší se jen vzhled */ { dmg: 44, rate: .6, n: 1, spr: .004, amm: 24, pick: 12, kick: .035, col: 0xffd070, snd: 'w8' },
  /* 41 Bruncvík */ { dmg: 15, rate: .115, n: 1, spr: .011, amm: 120, pick: 60, auto: 1, kick: .006, col: 0xe8f0ff, mag: 30, rel: 2, snd: 'bren' },
  /* 42 Krakatit */ { dmg: 27, rate: .36, amm: 60, pick: 24, auto: 1, kick: .014, col: 0xff6a1a, mag: 12, rel: 1.9, snd: 'w12', proj: { v: 52, g: 3, r: 1.7, life: 2.5 } },
  /* 43 Golem */ { dmg: 6, rate: .42, n: 8, spr: .058, amm: 40, pick: 16, auto: 1, kick: .026, fall: 1, knock: .4, col: 0xffa040, mag: 8, rel: 2.3, snd: 'w2' },
  /* 44 Azure Vanguard: čísla zatím převzatá z Koščeje */ { dmg: 15, rate: .125, n: 1, spr: .021, amm: 150, pick: 75, auto: 1, kick: .008, col: 0x3fd0ff, mag: 50, rel: 2.4, snd: 's20' },
  /* 45 Nova Pulse: čísla zatím převzatá z Huginna */ { dmg: 10, rate: .085, n: 1, spr: .024, amm: 120, pick: 60, auto: 1, kick: .008, col: 0x3fd0ff, mag: 22, rel: 1.5, snd: 's27' }
];
WPN.forEach((w, i) => { live(w, 'name', () => WTXT[i][0][LANG]); live(w, 'type', () => WTXT[i][1][LANG]); });
const TEAM = [{ c: 0xdc4a33, css: '#e4573d' }, { c: 0x2b78d6, css: '#3f8fe8' }];
TEAM.forEach((t, i) => live(t, 'n', () => tr('team.' + i)));
// Server je jen číslo: 0–7 jsou stálé, od 1000 je zakládají hráči. Mapa, režim i jméno se z čísla spočítají, takže seznam nejde rozbít cizími daty.
const ARENAS = ['strechy', 'chram', 'portal', 'zona', 'divadlo'], KINDS = ARENAS.length * 3, PERM_KIND = [6, 7, 9, 10, 0, 1, 3, 4, 0, 9, 2, 8, 5, 11, 12, 13, 14]; // druh = mapa × 3 + režim (0 každý sám, 1 týmy, 2 Arms Race)
const PERM = SRVTXT.length, MAXP = 8, SRVC = {}, SRVMAX = 1000 + NEWTXT.length * 90 * KINDS;
const srvOk = id => Number.isInteger(id) && (id >= 0 && id < PERM || id >= 1000 && id < SRVMAX);
function srvOf(id) {
  if (SRVC[id]) return SRVC[id]; const own = id >= 1000, kind = own ? (id - 1000) % KINDS : PERM_KIND[id], k = own ? Math.floor((id - 1000) / KINDS) : 0, s = SRVC[id] = { id, map: ARENAS[kind / 3 | 0], team: kind % 3 === 1 ? 1 : 0, arms: kind % 3 === 2, mode: kind % 3 };
  live(s, 'mapName', () => tr('map.' + s.map)); return live(s, 'name', () => own ? NEWTXT[k % NEWTXT.length][LANG] + '-' + (10 + Math.floor(k / NEWTXT.length)) : SRVTXT[id][LANG]);
}
const newSrv = kind => { let id; do id = 1000 + (Math.random() * NEWTXT.length * 90 | 0) * KINDS + kind; while (srvPeople().has(id)); return id; };
const DIFF = [{ react: .75, err: .11, turn: 4, dmg: .4 }, { react: .42, err: .06, turn: 7, dmg: .6 }, { react: .2, err: .03, turn: 12, dmg: .9 }];
const ITEM = { hp: { t: 15, col: 0x3fbf6b }, ar: { t: 20, col: 0x2c8fe0 }, ammo: { t: 12, col: 0xf6b81f }, mega: { t: 40, col: 0xd9345b } };
const PLAY_MS = 600000, PAUSE_MS = 18000, PERIOD = PLAY_MS + PAUSE_MS, SLOTS = 6, EYE = 1.62, FALL = 99;

// klíče začínají původním názvem hry (odpal), aby hráčům zůstaly coiny a výbava
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('odpal.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('odpal.' + k, JSON.stringify(v)); } catch { } } };
const cfg = Object.assign({ nick: tr('player') + (100 + Math.random() * 900 | 0), suit: 0, sens: 1, fov: 76, vol: .6, mus: .35, musg: .05, q: 2, diff: 1 }, store.get('cfg', {})); if (cfg.qa === undefined) { cfg.qa = true; if (cfg.q === 1) cfg.q = 2; } // qa: kvalitu smí měnit hra sama
const level = () => Math.floor(Math.sqrt(pf.xp / 120)) + 1;
const saveCfg = () => store.set('cfg', cfg);

// ---------- stav ----------
const G = { mode: 'menu', srv: 0, ents: new Map(), me: null, shots: [], proj: [], fx: [], tracers: [], nums: [], ro: tnow(), joinedAt: 0, ready: false, shake: 0, hurt: [], feed: [], streak: 0, t: 0 };
// výkon v zápase: a asistence, g poškození, h zásahy do hlavy, b nejdelší série, s série teď, m zabití nablízko
const newDs = () => ({ a: 0, g: 0, h: 0, b: 0, s: 0, m: 0 });
let R; const mkEnt = (id, o) => Object.assign({ id, name: '?', look: DEF_LOOK, lo: DEF_LO, team: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, w: 1, hp: 100, ar: 0, alive: false, k: 0, d: 0, ground: false, walk: 0, buf: [], prot: 0, respAt: 0, cool: 0, ammo: WPN.map(w => w.amm), mag: WPN.map(w => w.mag || 0), rel: 0, spin: 0, flash: 0, lean: 0, ds: newDs() }, o);
const GOK = ['go.ffa', 'go.team', 'go.arms'], teamGame = () => srvOf(G.srv).team;
const foes = (a, b) => a !== b && (!teamGame() || a.team !== b.team);
const sndOf = w => WPN[w].snd || 'w' + w;
const fwd = (yaw, pitch) => { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };
const meshCache = {};
function loadMap(id) {
  if (World.id === id) return; const m = World.load(id);
  R.setWorld(meshCache[id] ||= buildWorldMesh(m.boxes, m.tris, m.bake), m.env, m.bound);
}

// ---------- pohyb ----------
function moveBody(e, dt, wx, wz, jump) {
  const sp = e.sprint ? 10 : 8.4;
  if (e.ground) {
    const s = Math.hypot(e.vx, e.vz); if (s > 0 && !jump) { const k = Math.max(0, s - Math.max(s, 3) * 8 * dt) / s; e.vx *= k; e.vz *= k; }
    if (jump) { e.vy = 8.1; e.ground = false; e.jumped = 1; }
  }
  const add = sp - (e.vx * wx + e.vz * wz); if (add > 0 && (wx || wz)) { const a = Math.min(add, (e.ground ? 11 : 2.6) * sp * dt); e.vx += wx * a; e.vz += wz * a; }
  const hs = Math.hypot(e.vx, e.vz); if (hs > 26) { e.vx *= 26 / hs; e.vz *= 26 / hs; }
  const was = e.ground; e.vy -= GRAV * dt;
  // vodorovně, s výstupem na schod
  for (const a of ['x', 'z']) {
    const v = 'v' + a, d = e[v] * dt; if (!d) continue; e[a] += d;
    if (World.hit(e.x, e.y, e.z, 1.8)) {
      const b = World.hit(e.x, e.y, e.z, 1.8), up = b.max[1] - e.y;
      if ((was || e.vy < 1) && up > 0 && up <= STEP && !World.hit(e.x, b.max[1] + .001, e.z, 1.8)) { e.stepY = (e.stepY || 0) - up; e.y = b.max[1] + .001; if (e.vy < 0) e.vy = 0; }
      else { e[a] -= d; e[v] = 0; }
    }
  }
  const dy = e.vy * dt; e.y += dy; e.ground = false; let b = World.hit(e.x, e.y, e.z, 1.8);
  if (b) { if (dy <= 0) { e.land = Math.max(e.land || 0, -e.vy); e.y = b.max[1] + .001; e.ground = true; for (let i = 0; i < 4 && (b = World.hit(e.x, e.y, e.z, 1.8)) && b.max[1] - e.y < STEP; i++) e.y = b.max[1] + .001; } else e.y = b.min[1] - 1.801; e.vy = 0; }
  else if (was && e.vy <= 0 && !e.jumped && (b = World.hit(e.x, e.y - STEP, e.z, 1))) { const g = b.max[1] + .001; if (g <= e.y && !World.hit(e.x, g, e.z, 1.8)) { e.stepY = (e.stepY || 0) + (e.y - g); e.y = g; e.ground = true; e.vy = 0; } }
  if (e.ground) { e.jumped = 0; e.fly = false; }
  for (const p of World.map.pads) if (Math.abs(e.x - p.x) < 1 && Math.abs(e.z - p.z) < 1 && e.y - p.y < .35 && e.y >= p.y - .1) {
    e.x = p.x; e.z = p.z; [e.vx, e.vy, e.vz] = p.v; e.ground = false; e.jumped = 1; e.y += .05; e.fly = true; sound('pad', p.x, p.y, p.z, e === G.me); }
  gates(e);
}
// kdo vejde do portálu, vyjde z náhodného jiného
function gates(e) {
  const L = World.map.gates; if (!L || now() < (e.gateT || 0)) return; const g = L.find(g => Math.abs(e.y - g.y) < 1.4 && Math.hypot(e.x - g.x, e.z - g.z) < .8); if (!g) return;
  const o = L.filter(q => q !== g), t = o[Math.random() * o.length | 0], fx = -Math.sin(t.yaw), fz = -Math.cos(t.yaw), sp = Math.max(6, Math.hypot(e.vx, e.vz)); warpFx(e.x, e.y, e.z);
  Object.assign(e, { x: t.x + fx * 1.35, y: t.y + .02, z: t.z + fz * 1.35, vx: fx * sp, vz: fz * sp, vy: 0, yaw: t.yaw, stepY: 0, gateT: now() + 900 }); if (e.ai) { e.ai.path = null; e.ai.think = 0; } if (e === G.me) G.warp = now(); warpFx(e.x, e.y, e.z, e === G.me);
}
function warpFx(x, y, z, own) { sound('gate', x, y + 1, z, own); for (let i = 0; i < 26; i++) { const a = rnd(6.283), q = rnd(1, 3.4); G.fx.push({ x: x + Math.cos(a) * .3, y: y + rnd(.2, 1.8), z: z + Math.sin(a) * .3, vx: Math.cos(a) * q, vy: rnd(-.4, 1.6), vz: Math.sin(a) * q, drag: 3, s: rnd(.07, .2), gs: -.1, life: rnd(.35, .8), t: 0, c: i % 3 ? [.6, .22, 1] : [1, .5, 1], add: 1, a: .9 }); } }
// Abaddon: zblízka celý výstřel, z dálky jen hluboká ozvěna, za zdí tlumeně; po výstřelu cvakne závěr
function awpSound(x, y, z, own, v) {
  if (own) { Snd.play('awp', v); awpBolt(1, 0); return; } const m = G.cam?.m; if (!m) return; const dx = x - m[12], dz = z - m[14], d = Math.hypot(dx, y - m[13], dz), pan = (dx * m[0] + dz * m[2]) / (d + 4) * .8, k = clamp((d - 14) / 26, 0, 1), muf = World.los([m[12], m[13], m[14]], [x, y, z]) ? 0 : 1, q = v * (muf ? .75 : 1);
  Snd.play('awp', q * .8 * (1 - k) / (1 + (d / 11) ** 1.5), pan, muf); Snd.play('awpfar', q * .8 * k / (1 + (d / 45) ** 1.4), pan * .7, muf); if (d < 14) awpBolt(.6 / (1 + (d / 4) ** 1.6), pan);
}
const awpBolt = (v, pan) => { const b = Snd.shot.awpbolt; if (Snd.ctx && b && v > .02) Snd.sample(b, v * .8, pan, .3); };
function sound(n, x, y, z, own, v = 1) {
  if (n === 'awp') return awpSound(x, y, z, own, v); if (own) return Snd.play(n, v); const c = G.cam; if (!c) return; const dx = x - c.m[12], dy = y - c.m[13], dz = z - c.m[14], d = Math.hypot(dx, dy, dz);
  Snd.play(n, v * .75 / (1 + (d / 9) ** 1.6), (dx * c.m[0] + dz * c.m[2]) / (d + 4) * .8);
}

// ---------- souboj ----------
let seq = 1; const ring = { q: [], x: [], f: [], pk: [], m: [] };
const put = (k, max, ...v) => { const a = [seq++, ...v]; a.t = now(); ring[k].push(a); if (ring[k].length > max) ring[k].shift(); };
function rayEnts(o, d, max, self) {
  let best = max, who = null, head = false;
  for (const e of G.ents.values()) {
    if (!e.alive || e === self) continue;
    const hx = e.x - o[0], hy = e.y + 1.67 - o[1], hz = e.z - o[2], b = hx * d[0] + hy * d[1] + hz * d[2], q = hx * hx + hy * hy + hz * hz - b * b;
    if (b > 0 && q < .04) { const t = b - Math.sqrt(.04 - q); if (t < best) { best = Math.max(0, t); who = e; head = true; } }
    const t = rayBox(o, d, { min: [e.x - .33, e.y, e.z - .33], max: [e.x + .33, e.y + 1.5, e.z + .33] }, best); if (t >= 0 && t < best) { best = t; who = e; head = false; }
  } return { t: best, who, head };
}
// úder na blízko začne švihem, zásah přijde až s dopadem čepele
function swing(e, w, heavy) {
  const W = WPN[w]; e.cool = heavy ? W.hr : W.rate; e.shotAt = now(); e.prot = 0; e.swN = (e.swN || 0) + 1; e.swK = heavy ? 2 : e.swN & 1; e.pend = { t: heavy ? W.hd : W.sd, heavy, w };
  sound(heavy ? 'heavy' : sndOf(w), e.x, e.y + 1.4, e.z, e === G.me); put('q', 14, wire(e.id), w, +e.x.toFixed(1), +(e.y + EYE).toFixed(1), +e.z.toFixed(1), +e.yaw.toFixed(3), +e.pitch.toFixed(3), e.swK);
}
function strike(e, w, heavy) {
  const W = WPN[w], o = [e.x, e.y + EYE, e.z], d = fwd(e.yaw, e.pitch); let any = false;
  for (const v of [...G.ents.values()]) { if (!v.alive || !foes(e, v)) continue; const x = v.x - o[0], y = clamp(o[1] + d[1] * 2, v.y + .3, v.y + 1.6) - o[1], z = v.z - o[2], l = Math.hypot(x, y, z) || .01, hor = Math.hypot(x, z); if (l > W.range + .35 || (hor > .7 && Math.abs(angDiff(Math.atan2(-x, -z), e.yaw)) > W.arc + .25 / hor) || !World.los(o, [v.x, v.y + 1.2, v.z])) continue;
    any = true; const p = [x / l, y / l, z / l], k = W.knock * (heavy ? 1.6 : 1); impact(o, p, Math.max(.4, l - .3), v, w); damage(e, v, W.dmg * (heavy ? W.hx : 1), w, false, p[0] * k, heavy ? 4 : 1.5, p[2] * k); }
  const wt = any ? 0 : World.ray(o, d, W.range); if (!any && wt < W.range) impact(o, d, wt, null, w); if (any || wt < W.range) { sound(any ? 'chop' : 'clang', ...o, e === G.me); if (e === G.me) { V.imp = now(); G.shake = Math.min(1, G.shake + (heavy ? .5 : .28)); } }
}
function reload(e) { const W = WPN[e.w]; if (!W.mag || e.rel > 0 || e.mag[e.w] >= W.mag || (!e.bot && e.ammo[e.w] <= e.mag[e.w])) return; e.rel = W.rel; e.burst = null; if (e === G.me) V.rs = V.insp = 0; }
// dobíhající dávka, švih a nabíjení
function stepWeapon(e, dt) {
  const W = WPN[e.w]; if (e.pend && (e.pend.t -= dt) <= 0) { const p = e.pend; e.pend = null; if (p.w === e.w && G.phase !== 'end') strike(e, p.w, p.heavy); }
  if (e.burst && (e.burst.t -= dt) <= 0) { if (e.mag[e.w] > 0 && G.phase !== 'end') { shoot(e, e.w); e.burst.t = .068; if (--e.burst.n <= 0) e.burst = null; } else e.burst = null; }
  if (e.rel > 0) { e.rel -= dt; const u = 1 - e.rel / W.rel; if (e === G.me) { const k = u > .82 ? 3 : u > .5 ? 2 : u > .12 ? 1 : 0; if (k > (V.rs || 0)) { V.rs = k; if (W.snd === 'awp' && Snd.shot.awprl) { if (k === 1) Snd.play('awprl', .9); } else Snd.play(['', 'rl0', 'rl1', 'rl2'][k], .8); } } if (e.rel <= 0) { e.rel = 0; e.mag[e.w] = e.bot ? W.mag : Math.min(W.mag, e.ammo[e.w]); } }
  else if (W.mag && e.mag[e.w] <= 0 && !e.burst && e.cool < W.rate * .35) reload(e);
}
function fire(e, w, heavy) {
  const W = WPN[w]; if (W.arc) return swing(e, w, heavy); if (W.mag && (e.rel > 0 || e.mag[w] <= 0)) return; if (W.burst) e.burst = { n: W.burst - 1, t: .068 }; shoot(e, w); e.cool = W.rate; }
function shoot(e, w) {
  if (WPN[w].mag) e.mag[w]--; e.spin++; if (e === G.me && WPN[w].burst) e.pitch = Math.min(1.54, e.pitch + .006);
  const W = WPN[w], o = [e.x, e.y + EYE, e.z], d = fwd(e.yaw, e.pitch); e.cool = W.rate; e.flash = 1; e.shotAt = now(); if (e === G.me && w) e.ammo[w]--; e.prot = 0;
  if (e === G.me) V.insp = 0;
  let dist = 90;
  if (W.proj) spawnProj(e, w, o, d);
  else {
    const sum = new Map();
    for (let i = 0; i < (W.n || 1); i++) {
      const s = (W.spr || 0) * (e.zoom ? .3 : 1), a = rnd(6.283), r = Math.sqrt(Math.random()) * s, up = [0, 1, 0], rx = [Math.cos(e.yaw), 0, -Math.sin(e.yaw)];
      const dd = [d[0] + rx[0] * Math.cos(a) * r, d[1] + up[1] * Math.sin(a) * r, d[2] + rx[2] * Math.cos(a) * r], l = Math.hypot(...dd); dd[0] /= l; dd[1] /= l; dd[2] /= l;
      const max = W.range || W.far || 160, wt = World.ray(o, dd, max), h = rayEnts(o, dd, wt, e); if (!i) dist = h.t;
      if (w) tracer(e, w, o, dd, h.t, !!h.who, h.t < max);
      else if (h.t < max) impact(o, dd, h.t, h.who, 0);
      if (h.who && (foes(e, h.who))) { const q = sum.get(h.who) || { d: 0, h: false }; let g = W.dmg * (h.head && w ? (W.zoom ? 2 : 1.6) : 1); if (W.fall) g *= clamp(1.25 - h.t / 28, .25, 1); if (!w) { const bk = Math.abs(angDiff(h.who.yaw, e.yaw)) < .8; if (bk) g *= 2; } q.d += g; q.h ||= h.head; sum.set(h.who, q); }
    }
    for (const [v, q] of sum) { const k = (W.knock || 0) * (W.n > 1 ? q.d / 12 : 1); damage(e, v, q.d, w, q.h, d[0] * k, k ? 1.5 : 0, d[2] * k); }
  }
  sound(sndOf(w), ...o, e === G.me, e === G.me ? .8 : 1);
  put('q', 14, wire(e.id), w, +o[0].toFixed(1), +o[1].toFixed(1), +o[2].toFixed(1), +e.yaw.toFixed(3), +e.pitch.toFixed(3), +dist.toFixed(1));
}
const PCOL = { 4: [.4, 1, .7], 5: [1, .55, .2], 12: [.25, .6, 1], 13: [.2, 1, .6], 18: [1, .5, .14], 24: [1, .5, .16], 25: [.45, .85, 1], 32: [.75, .87, 1], 42: [1, .42, .1] };
function spawnProj(e, w, o, d) {
  const P = WPN[w].proj, sx = Math.cos(e.yaw) * .22, sz = -Math.sin(e.yaw) * .22;
  G.proj.push({ w, e, local: e.local, x: o[0] + sx + d[0] * .5, y: o[1] - .16 + d[1] * .5, z: o[2] + sz + d[2] * .5, vx: d[0] * P.v, vy: d[1] * P.v + (P.up || 0), vz: d[2] * P.v, life: P.life, rot: 0 });
}
function stepProj(p, dt) {
  const P = WPN[p.w].proj; p.life -= dt; p.vy -= P.g * dt; p.rot += dt * 9;
  const l = Math.hypot(p.vx, p.vy, p.vz), d = [p.vx / l, p.vy / l, p.vz / l], o = [p.x, p.y, p.z], mv = l * dt, wt = World.ray(o, d, mv + .12), h = rayEnts(o, d, wt, p.e);
  if (h.who && h.t < wt && (foes(p.e, h.who))) { p.head = h.head; explode(p, p.x + d[0] * h.t, p.y + d[1] * h.t, p.z + d[2] * h.t, h.who); return false; }
  if (wt < mv + .12) {
    const c = [p.x + d[0] * wt, p.y + d[1] * wt, p.z + d[2] * wt], n = World.normalAt(c);
    if (!P.bounce) { explode(p, c[0] + n[0] * .15, c[1] + n[1] * .15, c[2] + n[2] * .15); return false; }
    const k = p.vx * n[0] + p.vy * n[1] + p.vz * n[2]; p.vx = (p.vx - 2 * k * n[0]) * .72; p.vy = (p.vy - 2 * k * n[1]) * .6; p.vz = (p.vz - 2 * k * n[2]) * .72;
    p.x = c[0] + n[0] * .13; p.y = c[1] + n[1] * .13; p.z = c[2] + n[2] * .13; if (Math.abs(k) > 2) sound('dry', ...c, false, .7);
  } else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  if (p.life <= 0 || p.y < World.map.kill) { if (p.y > World.map.kill) explode(p, p.x, p.y, p.z); return false; }
  p.tr = (p.tr || 0) + dt; if (p.tr > .018) { p.tr = 0; const s = p.w === 5, pc = PCOL[p.w]; if (WPN[p.w].flame) G.fx.push({ x: p.x, y: p.y, z: p.z, vx: p.vx * .25 + rnd(-.8, .8), vy: rnd(.2, 1.6), vz: p.vz * .25 + rnd(-.8, .8), s: .09 + (P.life - p.life) * .5, gs: 1, life: rnd(.16, .32), t: 0, c: Math.random() < .35 ? [1, .85, .4] : pc, add: .9, a: .6 }); else if (p.w > 9) G.fx.push({ x: p.x, y: p.y, z: p.z, vx: rnd(-.4, .4), vy: rnd(-.2, .5), vz: rnd(-.4, .4), s: P.r ? .16 : .06, gs: P.r ? .15 : 0, life: P.r ? .45 : .22, t: 0, c: pc, add: 1, a: .7 }); else G.fx.push({ x: p.x, y: p.y, z: p.z, vx: rnd(-.3, .3), vy: rnd(.2, .7), vz: rnd(-.3, .3), s: s ? .2 : .1, gs: s ? .7 : .2, life: s ? .5 : .3, t: 0, c: s ? [1, .62, .25] : [.35, 1, .75], add: s ? .75 : .9, a: .55 }); }
  return true;
}
function explode(p, x, y, z, direct) {
  const W = WPN[p.w], P = W.proj; if (!P.r) { impact([x, y, z], [p.vx / P.v, p.vy / P.v, p.vz / P.v], .05, direct, p.w); if (p.local && direct) damage(p.e, direct, W.dmg * (p.head ? 1.6 : 1), p.w, !!p.head); return; }
  boomFx(x, y, z, p.w); if (!p.local) return;
  for (const e of [...G.ents.values()]) {
    if (!e.alive || (e !== p.e && !foes(p.e, e))) continue; const dx = e.x - x, dy = e.y + .9 - y, dz = e.z - z, d = Math.hypot(dx, dy, dz) || .1, near = Math.max(0, d - .5); if (near > P.r) continue;
    if (e !== direct && !World.los([x, y, z], [e.x, e.y + 1, e.z]) && !World.los([x, y, z], [e.x, e.y + 1.7, e.z])) continue;
    const f = e === direct ? 1 : 1 - .75 * near / P.r, k = 13.5 * (1 - .6 * near / P.r); damage(p.e, e, W.dmg * f * (e === p.e ? .38 : 1), p.w, false, dx / d * k, Math.max(dy / d * k, 4.5), dz / d * k);
  }
}
function damage(src, tgt, dmg, w, head, kx = 0, ky = 0, kz = 0) {
  if (G.phase === 'end') return; if (src.bot && src !== tgt) dmg *= DIFF[cfg.diff].dmg; dmg = Math.round(dmg);
  if (src === G.me && tgt !== src) { Snd.play(head ? 'head' : 'hit', .8); G.mark = { t: now(), head }; const o = G.nums.find(n => n.e === tgt && now() - n.t < 350); if (o) { o.v += dmg; o.t = now(); o.head ||= head; } else G.nums.push({ e: tgt, v: dmg, t: now(), head, x: tgt.x, y: tgt.y + 2.1, z: tgt.z }); }
  if (src !== tgt && src.local && tgt.alive && now() >= tgt.prot) { const q = Math.min(dmg, Math.max(0, tgt.hp + tgt.ar)); src.ds.g += q; if (src === G.me) G.st.dm += q; }
  if (tgt.local) apply(tgt, src.id, dmg, w, head, kx, ky, kz);
  else put('x', 20, wire(src.id), wire(tgt.id), dmg, w, head ? 1 : 0, +kx.toFixed(1), +ky.toFixed(1), +kz.toFixed(1));
}
function apply(e, src, dmg, w, head, kx, ky, kz) {
  if (!e.alive || now() < e.prot || G.phase === 'end') return;
  e.vx += kx; e.vy += ky; e.vz += kz; if (ky > 2) { e.ground = false; e.jumped = 1; }
  const ab = Math.min(e.ar, Math.round(dmg * .6)); e.ar -= ab; e.hp -= dmg - ab; const s = G.ents.get(src);
  if (src !== e.id) { const q = (e.by ||= new Map()).get(src); e.by.set(src, { d: (q && now() - q.t < 10000 ? q.d : 0) + dmg, t: now() }); }
  if (e.bot && s && s !== e && foes(e, s)) { e.ai.tgt = s; e.ai.seen = now(); e.ai.last = [s.x, s.y, s.z]; }
  if (e === G.me) { Snd.play('hurt', clamp(dmg / 40, .3, 1)); G.shake = Math.min(1, G.shake + dmg / 70); if (s && s !== e) G.hurt.push({ x: s.x, z: s.z, t: now() }); G.red = now(); }
  if (e.hp <= 0) kill(e, src, w, head);
}
function kill(e, src, w, head) {
  e.alive = false; e.hp = 0; e.d++; e.respAt = now() + (e === G.me ? 2600 : 3000); e.zoom = false;
  const as = [...(e.by || [])].filter(([id, q]) => id !== src && id !== e.id && q.d >= 15 && now() - q.t < 10000).map(q => q[0]).slice(0, 4); e.by = null; // asistence: aspoň 15 poškození v posledních 10 s
  put('f', 8, wire(e.id), wire(src), w, head ? 1 : 0, as.map(wire)); onDeath(e, G.ents.get(src), w, head, as);
}
const self_ = (k, v) => !k || k === v;
function onDeath(v, k, w, head, as = []) {
  deathFx(v, self_(k, v) ? null : k, head); sound('die', v.x, v.y, v.z, v === G.me, .8); const self = !k || k === v; if (!self && armsOn()) Zavod.hit(k, w); if (!self && k.local) { if (!armsOn()) k.k++; const q = k.ds; q.s++; q.b = Math.max(q.b, q.s); if (head) q.h++; if (WPN[w]?.range) q.m++; } v.ds.s = 0;
  for (const id of as) { const q = G.ents.get(id); if (!q?.local || q === k || q === v) continue; q.ds.a++; if (q === G.me) { G.st.as++; notePend(); misAdd({ as: 1 }); gainXp(8); toast(tr('assist', v.name)); Snd.play('hit', .6); } }
  addFeed(k, v, w, head, self);
  if (v === G.me) { G.st.d++; notePend(); G.streak = 0; G.multi = 0; G.killer = self ? null : k; }
  if (k === G.me && !self) {
    G.streak++; G.st.k++; if (head) G.st.hs++; G.multi = now() - (G.lastKill || -1e9) < 3500 ? (G.multi || 1) + 1 : 1; G.lastKill = now(); Snd.play('kill', .9); gainXp(25 + (head ? 10 : 0)); if (G.multi === 2) G.st.d2++; if (G.multi === 3) { G.st.d2--; G.st.d3++; } if (G.multi === 4) { G.st.d3--; G.st.d4++; } if (G.multi === 5) { G.st.d4--; G.st.d5++; } notePend(); toast(tr('coins', 10 + (head ? 5 : 0)));
    const go = G.multi === 5 || G.streak % 5 === 0; if (go && G.multi !== 5) { G.st.d5++; notePend(); } // GOKILL!: pět rychle po sobě, nebo každých pět bez smrti
    if (!armsOn()) statKill(w); misKill(w, head, go); if (go) killFx(5); else if (G.multi >= 2 && G.multi <= 4) killFx(G.multi); else if (head) Snd.say('hs', 1.3); banner(go || G.multi > 1 ? '' : head ? tr('headshot') : w === 0 ? tr('wrench') : '', go || G.multi > 1 ? '' : tr('killed', v.name));
  }
}
// odměna za úroveň: 2 → 200, 3 → 400, 4 → 700, 5 → 1000, 6 → 1700, 7 → 2500 …
const LVLC = [0, 0, 200, 400, 700, 1000, 1700, 2500, 3400, 4400, 5500], lvlCoins = l => LVLC[l] ?? Math.min(10000, 5500 + (l - 10) * 900);
function gainXp(n) { pf.xp += n; let c = 0; while (pf.lv < level()) c += lvlCoins(++pf.lv); store.set('pf', pf); if (c) { pf.coins += c; savePf(); banner(tr('level', pf.lv), tr('lvlup', c.toLocaleString(loc()))); Snd.play('lvl', .9); } }
function spawn(e) {
  e.rel = 0; e.by = null; e.burst = e.pend = null; e.mag = WPN.map(w => w.mag || 0);
  const S = World.map.spawns; let best = S[0], bs = -1; for (const s of S) { let d = 60; for (const o of G.ents.values()) if (o.alive && o !== e) d = Math.min(d, Math.hypot(o.x - s.x, o.z - s.z) * (foes(e, o) ? 1 : 1.6)); d += rnd(9); if (d > bs) { bs = d; best = s; } }
  Object.assign(e, { x: best.x, y: best.y + .02, z: best.z, vx: 0, vy: 0, vz: 0, hp: 100, ar: 0, alive: true, prot: now() + 1800, yaw: Math.atan2(best.x, best.z), pitch: 0, cool: 0, stepY: 0, ammo: WPN.map(w => w.amm) }); if (e.bot) e.ai = newAi(); if (e === G.me) { keys.fire = keys.click = keys.heavy = e.zoom = false; G.killer = null; } // klik, kterým se hráč vrací, nesmí vystřelit: přišel by o ochranu
}
function touchItems(e) {
  for (const it of World.map.items) {
    if (now() < it.off || Math.abs(e.x - it.x) > 1 || Math.abs(e.z - it.z) > 1 || Math.abs(e.y - it.y) > 1.5) continue; const T = it.type;
    if (T === 'hp') { if (e.hp >= 100) continue; e.hp = Math.min(100, e.hp + 40); } else if (T === 'ar') { if (e.ar >= 100) continue; e.ar = Math.min(100, e.ar + 50); }
    else if (T === 'mega') { if (e.hp >= 200) continue; e.hp = Math.min(200, e.hp + 100); } else { if (e.ammo.every((a, i) => a >= WPN[i].amm)) continue; e.ammo = e.ammo.map((a, i) => i ? Math.min(WPN[i].amm, a + (WPN[i].pick || 0)) : a); }
    it.off = now() + ITEM[T].t * 1000; put('pk', 6, it.i); sound('pick', it.x, it.y, it.z, e === G.me); if (e === G.me) toast(tr('i.' + T));
  }
}

// ---------- boti ----------
const newAi = () => ({ path: null, pi: 0, think: rnd(.3), tgt: null, seen: 0, vis: false, visT: 0, ex: 0, ey: 0, stuck: 0, sw: 0 });
function botStep(e, dt) {
  const A = e.ai, D = DIFF[cfg.diff], N = World.nav; A.think -= dt; A.sw -= dt;
  if (A.think <= 0) {
    A.think = .22; let best = null, bd = 60; const o = [e.x, e.y + EYE, e.z];
    for (const q of G.ents.values()) { if (!q.alive || !foes(e, q) || now() < q.prot) continue; const d = Math.hypot(q.x - e.x, q.y - e.y, q.z - e.z) - (q === A.tgt ? 6 : 0); if (d < bd && World.see(o, [q.x, q.y + 1.2, q.z], q === A.tgt && A.vis ? 0 : now() - (q.shotAt || -1e9) < 1500 ? 0 : d)) { bd = d; best = q; } }
    if (best) { if (!A.vis || A.tgt !== best) A.visT = now(); A.tgt = best; A.vis = true; A.seen = now(); A.last = [best.x, best.y, best.z]; } else { A.vis = false; if (now() - A.seen > 5000 || !A.tgt?.alive) A.tgt = null; }
    if (best && armsOn() && (WPN[e.w].range || WPN[e.w].reach < 12) && now() - (A.ch || 0) > 700) { A.ch = now(); A.path = null; }
    A.ex = rnd(-1, 1) * D.err; A.ey = rnd(-1, 1) * D.err * .7;
    if (best && A.sw <= 0) { A.sw = rnd(1.5, 4); const d = bd; const [p1, p2, p3, p4] = e.lo, W1 = WPN[p1], mel = WPN[p4].range, near = W1.fall || W1.reach < 12, boom = W1.proj?.r > 3; e.w = d < mel + 1.2 && Math.random() < .4 ? p4 : d < 3.5 ? (boom ? p2 : p1) : d < 9 ? (Math.random() < .3 ? p2 : p1) : d < 24 ? (near ? p2 : Math.random() < .25 ? p2 : p1) : Math.random() < .75 || near ? p3 : p1; e.rel = 0; e.burst = e.pend = null; }
  }
  if (!A.path || A.pi >= A.path.length || A.stuck > .9) {
    A.ban = A.stuck > .9 && A.path && A.pi < A.path.length ? (A.pi ? A.path[A.pi - 1] : A.from) * 65536 + A.path[A.pi] : -1; A.stuck = 0; let to = null; const from = N.near(e.x, e.y, e.z), want = World.map.items.filter(i => now() > i.off && (i.type === 'mega' ? e.hp < 150 : i.type === 'hp' ? e.hp < 65 : i.type === 'ar' ? e.ar < 50 : false));
    if (A.vis && armsOn() && (WPN[e.w].range || WPN[e.w].reach < 12)) to = N.N[N.near(A.tgt.x, A.tgt.y, A.tgt.z)]; // se zbraní nablízko bot soupeře dohání
    else if (A.vis) { const F = N.N[from]; for (let i = 0; i < 12; i++) { const q = N.N[N.go[rnd(N.go.length) | 0]]; if (Math.hypot(q.x - F.x, q.z - F.z) < 9 && Math.abs(q.y - F.y) < 2.5) { to = q; break; } } }
    else if (A.tgt && A.last) { to = N.N[N.near(...A.last)]; A.last = null; }
    if (!to && want.length && Math.random() < .6) { want.sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z)); to = N.N[N.near(want[0].x, want[0].y, want[0].z)]; }
    to ||= N.N[N.go[rnd(N.go.length) | 0]]; if (e.ground || !A.path) { A.path = N.path(from, N.N.indexOf(to), A.ban); A.from = from; const F = N.N[from]; if (A.path && !F.pad && A.ban < 0 && Math.abs(F.y - e.y) < STEP && Math.hypot(F.x - e.x, F.z - e.z) > .5) A.path.unshift(from); } /* nejdřív na nejbližší pevný bod, ať si roh nezkrátí přes propast */ A.pi = 0; if (A.path && A.path.length > 45) A.path.length = 45;
  }
  let wx = 0, wz = 0, jump = false; let nd = A.path && N.N[A.path[A.pi]];
  if (nd?.pad) { if (e.fly) { while (N.N[A.path[A.pi]]?.pad) A.pi++; nd = N.N[A.path[A.pi]]; } else { const p = World.map.pads.find(p => Math.hypot(p.x - nd.x, p.z - nd.z) < 1.3); if (p) nd = { x: p.x, y: p.y, z: p.z, pad: 1 }; } }
  if (nd) {
    const dx = nd.x - e.x, dz = nd.z - e.z, d = Math.hypot(dx, dz); if (!nd.pad && d < .55 && Math.abs(nd.y - e.y) < 1.2) { A.pi++; A.stuck = 0; } else { A.stuck += dt * (e.ground ? 1 : .25); wx = dx / d; wz = dz / d; }
    if (!e.ground && d < 1.2) { wx *= d / 1.2; wz *= d / 1.2; }
    // cíl je pod římsou, na které bot stojí krajem těla: musí z ní krok ven, jinak by nad ním jen stál
    if (e.ground && nd.y < e.y - .6 && d < .45) { const b = World.hit(e.x, e.y - .12, e.z, .06), px = b ? e.x - clamp(e.x, b.min[0], b.max[0]) : 0, pz = b ? e.z - clamp(e.z, b.min[2], b.max[2]) : 0, q = Math.hypot(px, pz); if (q > .01) { wx = px / q; wz = pz / q; } }
    if (e.ground && nd.y - e.y > STEP && d < 1.6) jump = true;
    if (e.ground && A.vis && Math.random() < dt * .5 && !jump) { const n2 = N.N[A.path[A.pi + 3]]; if (n2 && Math.abs(n2.y - e.y) < .3 && e.hp > 0) jump = Math.random() < .5; }
  }
  // brzda před okrajem střechy
  if (!e.fly) { const pit = k => { const x = e.x + e.vx * k, z = e.z + e.vz * k; return World.ray([x, e.y + .5, z], [0, -1, 0], 9) >= 9; }; if (pit(.2) || pit(.38)) { const l = Math.hypot(e.vx, e.vz); if (l > (A.stuck > .5 && !A.vis ? 3 : 1.5)) { wx = -e.vx / l; wz = -e.vz / l; } else if (l > 1.5) wx = wz = 0; jump = false; } } // u okraje jde pomalu dál, dřív se na místě zmítal sem a tam
  // míření
  let ty, tp = 0;
  if (A.tgt && A.vis) {
    const q = A.tgt, W = WPN[e.w], dist = Math.hypot(q.x - e.x, q.z - e.z), lead = W.proj ? dist / W.proj.v : 0, sp = 1 + dist / 60, ax = q.x + (q.vx || 0) * lead * .8, az = q.z + (q.vz || 0) * lead * .8; let ay = q.y + (W.proj && e.w === 5 ? .25 : 1.15) - e.y - EYE; if (W.arc && dist > W.range - .4 && W.range) A.think = Math.min(A.think, .1); if (e.w === 4) ay += dist * dist * .012 - .8;
    ty = Math.atan2(-(ax - e.x), -(az - e.z)) + A.ex * sp; tp = Math.atan2(ay, dist) + A.ey;
    const off = Math.abs(angDiff(ty, e.yaw)); if (G.phase !== 'end' && now() - A.visT > D.react * 1000 && off < .12 + 1.2 / (dist + 2) && e.cool <= 0 && (!W.range || dist < W.range - .2) && !(dist > W.reach) && !(W.proj?.r > 4.05 && dist < 3.5) && !(e.rel > 0)) { fire(e, e.w, W.arc && Math.random() < .25); e.cool *= [1.7, 1.25, 1.05][cfg.diff]; }
  } else ty = wx || wz ? Math.atan2(-wx, -wz) : e.yaw;
  const k = Math.min(1, dt * D.turn); e.yaw += angDiff(ty, e.yaw) * k; e.pitch += (tp - e.pitch) * k; e.pitch = clamp(e.pitch, -1.4, 1.4);
  e.cool -= dt; stepWeapon(e, dt); if (G.phase === 'end') { wx = wz = 0; jump = false; } for (let i = 0; i < 2; i++) moveBody(e, dt / 2, wx, wz, jump && !i);
  touchItems(e); if (e.y < World.map.kill) kill(e, e.id, FALL, false);
}
function manageBots() {
  if (G.mode !== 'play' || !G.ready || !G.host) return; const hum = [...G.ents.values()].filter(e => !e.bot), want = Math.max(0, SLOTS - hum.length);
  for (let i = 0; i < SLOTS; i++) {
    const id = 'b' + i, e = G.ents.get(id);
    if (i >= want) { if (e) G.ents.delete(id); }
    else if (!e) { const n = mkEnt(id, { name: botName(i), look: botLook(i), lo: botLo(i), sk: botSk(i), bot: true, local: true, ai: newAi(), w: botLo(i)[0] }); G.ents.set(id, n); balance(); spawn(n); }
    else if (!e.local) { e.local = true; e.ai = newAi(); if (!e.lo.includes(e.w)) e.w = e.lo[0]; e.mag = WPN.map(w => w.mag || 0); e.buf = []; if (!e.alive) e.respAt = now() + 1000; }
  } balance();
}
function balance() { if (!teamGame()) return; const c = [0, 0]; for (const e of G.ents.values()) if (!e.bot) c[e.team]++; for (let i = 0; i < SLOTS; i++) { const e = G.ents.get('b' + i); if (e && e.local) { e.team = c[0] <= c[1] ? 0 : 1; c[e.team]++; } } }

// ---------- síť ----------
// Každý hráč vysílá svůj stav; střely a zásahy jdou v krátkých číslovaných seznamech, takže výpadek zprávy nevadí.
const Net = { lobby: null, chan: null, my: null, seen: new Map(), last: 0, dead: false };
const wire = id => id === 'me' ? Net.my || 'me' : id, unwire = id => id === Net.my ? 'me' : id;
const num = (v, d = 0, a = -1e4, b = 1e4) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, arr = v => Array.isArray(v) ? v.slice(0, 40) : [], str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
async function netInit() {
  let room = null; try { room = await window.claude?.use?.('room'); } catch { }
  if (!room) { Net.dead = true; netLabel(); return; }
  Net.lobby = room; const off = () => { Net.dead = true; Net.chan = null; netLabel(); };
  room.onConnection(netLabel, off); let up = false; room.onConnection(v => { if (v !== up && G.mode === 'play' && G.ready) sysChat(tr(v ? 'net.back' : 'net.lost')); up = v; }); room.onPeers(() => { if (G.mode === 'menu') netLabel(); socTick(); }, off); lobbyHello(); netLabel();
}
const netOn = () => !!(Net.lobby && !Net.dead && Net.lobby.connected());
// kdo je na kterém serveru: číslo serveru → jména hráčů
function srvPeople() { const m = new Map(); if (netOn()) for (const p of Net.lobby.peers()) { const s = p.presence.srv; if (!p.sameTab && p.kind === 'viewer' && srvOk(s)) { if (!m.has(s)) m.set(s, []); m.get(s).push(str(p.presence.n, 16) || tr('noname')); } } return m; }
function netLabel() {
  const on = netOn(); $('net').textContent = on ? tr('net.on') : Net.dead ? tr('net.off') : tr('net.wait'); $('mksrv').hidden = !on; if (!on) $('mkkind').hidden = true;
  $('onl').textContent = on ? tr('online', players(Math.max(1, Net.lobby.peers().filter(p => p.kind === 'viewer').length))) : Net.dead ? tr('offline') : ''; if (G.mode === 'menu') srvList();
}
async function netJoin(srv) {
  Net.seen.clear(); Net.chan = null; Net.my = null; for (const k in ring) ring[k].length = 0; if (!Net.lobby || Net.dead) return;
  Net.lobby.presence({ srv }).catch(() => { });
  let c = null; try { c = await Promise.race([Net.lobby.join('odpal-' + srv), new Promise((_, r) => setTimeout(r, 7000))]); } catch { }
  if (G.mode !== 'play' || G.srv !== srv) { c?.leave?.(); return; } Net.chan = c || (Net.dead ? null : Net.lobby);
}
function netLeave() { const c = Net.chan; Net.chan = null; if (c && c !== Net.lobby) c.leave().catch(() => { }); else if (c) c.presence(Object.fromEntries(['p', 'q', 'x', 'f', 'pk', 'b', 'm'].map(k => [k, null]))).catch(() => { }); G.mode = 'menu'; lobbyHello(); }
const r2 = v => Math.round(v * 100) / 100;
function netSend(force) {
  const c = Net.chan, m = G.me; if (!c || !m || !G.ready || (!force && now() - Net.last < 50)) return; Net.last = now(); const T = now(); ring.x = ring.x.filter(h => T - h.t < 1500); ring.q = ring.q.filter(h => T - h.t < 700);
  const o = { srv: G.srv, hid: document.hidden ? 1 : 0, j: G.joinedAt, ro: G.ro, n: cfg.nick, l: pf.look, t: m.team, p: [r2(m.x), r2(m.y), r2(m.z), r2(m.yaw % 6.2832), r2(m.pitch), m.w, m.hp, m.ar, m.alive ? 1 : 0, m.k, m.d, now() < m.prot ? 1 : 0, m.rel > 0 ? 1 : 0, pf.sk[m.w] || 0, ...dsOut(m)], q: ring.q, x: ring.x, f: ring.f, pk: ring.pk, m: ring.m };
  o.b = G.host ? [...G.ents.values()].filter(e => e.bot).map(e => [+e.id[1], r2(e.x), r2(e.y), r2(e.z), r2(e.yaw % 6.2832), r2(e.pitch), e.w, e.hp, e.ar, e.alive ? 1 : 0, e.k, e.d, e.team, e.rel > 0 ? 1 : 0, ...dsOut(e)]) : null;
  // limit je v bajtech a azbuka nebo háčky mají dva: kdyby se počítaly znaky, stav by se občas neodeslal a hráč by ostatním zamrzl
  while (bytes(o) > 3900 && o.q.length) o.q = o.q.slice(Math.ceil(o.q.length / 2)); while (bytes(o) > 3900 && o.f.length > 1) o.f = o.f.slice(1);
  if (c === Net.lobby) o.c = null; // nouzový provoz bez vlastní místnosti: ať se stav vejde do limitu
  c.presence(o).catch(() => { });
}
const dsOut = e => [Math.round(e.ds.g), e.ds.h, e.ds.a, e.ds.b, e.ds.m];
function snap(e, a, di) {
  const s = { t: now(), x: num(a[0]), y: num(a[1]), z: num(a[2]), yaw: num(a[3]), pitch: num(a[4], 0, -1.6, 1.6) }, l = e.buf[e.buf.length - 1]; if (l && Math.hypot(l.x - s.x, l.y - s.y, l.z - s.z) > 7) { e.buf.length = 0; if (World.map.gates && e.alive && a[8]) { warpFx(l.x, l.y, l.z); warpFx(s.x, s.y, s.z); } } e.buf.push(s); if (e.buf.length > 12) e.buf.shift();
  e.w = num(a[5], 1, 0, WPN.length - 1) | 0; e.hp = num(a[6], 0, 0, 200); e.ar = num(a[7], 0, 0, 100); e.alive = !!a[8]; e.k = num(a[9]) | 0; e.d = num(a[10]) | 0; const n = i => num(a[di + i], 0, 0, 1e6) | 0; e.ds = { g: n(0), h: n(1), a: n(2), b: n(3), m: n(4), s: e.ds.s };
}
// nováček se řadí za všechny, kdo už hrají: s nepřesnými hodinami by jinak převzal kolo a všem ho začal znovu
function zaNimi() { for (const p of Net.chan?.peers() || []) { const d = p.presence, j = num(d.j, 0, 0, 1e15); if (!p.sameTab && p.kind === 'viewer' && d.srv === G.srv && !d.hid && Array.isArray(d.p) && j >= G.joinedAt && j < tnow() + 864e5) G.joinedAt = j + 1; } }
function netRecv() {
  const c = Net.chan; if (!c) { G.host = true; return; } if (!G.ready) zaNimi(); const live = new Set(), T = now(); let host = null, hj = G.joinedAt, hid = '';
  for (const p of c.peers()) {
    if (p.sameTab) { Net.my = hid = p.peer; continue; } if (p.kind !== 'viewer') continue; const d = p.presence; if (d.srv !== G.srv || d.hid || !Array.isArray(d.p) || isMod('kick', pidOf(p))) continue; live.add(p.peer);
  }
  for (const p of c.peers()) if (live.has(p.peer)) { const j = num(p.presence.j, 1e15, 0, 1e15); if (j < hj || (j === hj && p.peer < (host?.peer || hid))) { hj = j; host = p; } }
  const wasHost = G.host; G.host = !host; if (host) { const ro = num(host.presence.ro, 0, 0, 1e15); if (ro && Math.abs(ro - tnow()) < 864e5 * 30) G.ro = ro; if (wasHost !== false) for (const e of G.ents.values()) if (e.bot) e.local = false; }
  for (const p of c.peers()) {
    if (!live.has(p.peer)) continue; const d = p.presence; let S = Net.seen.get(p.peer), e = G.ents.get(p.peer);
    if (!e) { e = mkEnt(p.peer, { remote: true }); G.ents.set(p.peer, e); if (G.ready) sysChat(tr('joined', str(d.n, 16) || tr('noname'))); }
    if (S && S.d === d) continue; const first = !S; if (first) Net.seen.set(p.peer, S = { q: 0, x: 0, f: 0, pk: 0, m: 0 }); S.d = d;
    e.pid = pidOf(p); e.name = str(d.n, 16) || tr('noname'); e.look = cleanLook(d.l); e.team = d.t ? 1 : 0; snap(e, d.p, 14); e.prot = d.p[11] ? T + 200 : 0; remRel(e, d.p[12]); e.sk = num(d.p[13], 0, 0, SKINS.length - 1) | 0;
    if (host === p) { const ids = new Set(); for (const b of arr(d.b)) { if (!Array.isArray(b)) continue; const id = 'b' + (num(b[0], 0, 0, SLOTS - 1) | 0); ids.add(id); let q = G.ents.get(id); if (!q) G.ents.set(id, q = mkEnt(id, { name: botName(+id[1]), look: botLook(+id[1]), lo: botLo(+id[1]), sk: botSk(+id[1]), bot: true, ai: newAi() })); q.local = false; snap(q, b.slice(1), 13); q.team = b[12] ? 1 : 0; remRel(q, b[13]); } for (const q of [...G.ents.values()]) if (q.bot && !ids.has(q.id)) G.ents.delete(q.id); }
    const news = (k, fn) => { let mx = S[k]; for (const a of arr(d[k])) if (Array.isArray(a) && num(a[0]) > S[k]) { if (!first) fn(a); mx = Math.max(mx, num(a[0], 0, 0, 1e12)); } S[k] = mx; };
    // odesílatel smí mluvit jen za sebe, hostitel i za boty
    const owns = id => id === p.peer || (host === p && /^b\d$/.test(id));
    news('q', a => { const s = owns(a[1]) && G.ents.get(a[1]); if (s) remoteShot(s, num(a[2], 1, 0, WPN.length - 1) | 0, [num(a[3]), num(a[4]), num(a[5])], num(a[6]), num(a[7]), num(a[8], 50, 0, 200)); });
    news('x', a => { const t = G.ents.get(unwire(a[2])); if (owns(a[1]) && t?.local) apply(t, a[1], num(a[3], 0, 0, 200), num(a[4], 1, 0, WPN.length - 1) | 0, !!a[5], num(a[6], 0, -20, 20), num(a[7], 0, -20, 20), num(a[8], 0, -20, 20)); });
    news('f', a => { const v = owns(a[1]) && G.ents.get(a[1]); if (v) { v.alive = false; onDeath(v, G.ents.get(unwire(a[2])), num(a[3], 1, 0, 99) | 0, !!a[4], arr(a[5]).slice(0, 4).map(unwire)); } });
    news('pk', a => { const it = World.map.items[num(a[1]) | 0]; if (it) { it.off = T + ITEM[it.type].t * 1000; sound('pick', it.x, it.y, it.z, false); } }); news('m', a => { if (!isMod('mute', e.pid)) chatLine(e, str(a[1], 120)); });
  }
  for (const [id, e] of G.ents) if (e.remote && !live.has(id)) { G.ents.delete(id); Net.seen.delete(id); sysChat(tr('left', e.name)); }
}
function remRel(e, on) { const m = WPN[e.w].rel; if (!on || !m) e.rel = 0; else if (!(e.rel > 0)) e.rel = m; }
function remoteShot(e, w, o, yaw, pitch, dist) { e.shotAt = now(); const W = WPN[w]; if (W.arc) { e.swK = clamp(dist | 0, 0, 2); return sound(e.swK === 2 ? 'heavy' : sndOf(w), ...o, false); } e.flash = 1; e.spin++; const d = fwd(yaw, pitch); if (W.proj) { const q = { ...e, yaw }; spawnProj({ ...q, local: false, id: e.id }, w, o, d); G.proj[G.proj.length - 1].e = e; } else if (w) for (let i = 0; i < Math.min(W.n, 6); i++) { const s = i ? W.spr : 0, dd = [d[0] + rnd(-s, s), d[1] + rnd(-s, s), d[2] + rnd(-s, s)]; tracer(e, w, o, dd, i ? World.ray(o, dd, 80) : dist, false, true); } sound(sndOf(w), ...o, false); }
function interp(e, dt) {
  const B = e.buf, T = now() - 110; if (!B.length) return; let a = B[0], b = B[B.length - 1]; for (let i = B.length - 1; i > 0; i--) if (B[i - 1].t <= T) { a = B[i - 1]; b = B[i]; break; }
  const k = a === b ? 1 : clamp((T - a.t) / (b.t - a.t), 0, 1.25), ox = e.x, oz = e.z; e.x = lerp(a.x, b.x, k); e.y = lerp(a.y, b.y, k); e.z = lerp(a.z, b.z, k); e.yaw = a.yaw + angDiff(b.yaw, a.yaw) * Math.min(1, k); e.pitch = lerp(a.pitch, b.pitch, Math.min(1, k)); e.ground = Math.abs(a.y - b.y) < .06 || Math.abs(a.y - b.y) > 0.3 && Math.abs(a.y - b.y) < .5;
  if (dt > 0 && Math.hypot(e.x - ox, e.z - oz) < 3) { e.vx = lerp(e.vx, (e.x - ox) / dt, .3); e.vz = lerp(e.vz, (e.z - oz) / dt, .3); }
}

// ---------- efekty ----------
function muzzle(e, w) {
  if (e === G.me && G.cam && G.mode === 'play') return WPN[w ?? e.w].beam === 2 && !e.zoom ? M4.point(G.cam.m, .16, -.13, -1.55) : M4.point(G.cam.m, e.zoom ? 0 : .2, -.17, -.9);
  const d = fwd(e.yaw, e.pitch); return [e.x + Math.cos(e.yaw) * .1 + d[0] * .95, e.y + 1.4 + d[1] * .9, e.z - Math.sin(e.yaw) * .1 + d[2] * .95];
}
function tracer(e, w, o, d, t, body, hit) {
  if (WPN[w].beam) { const a = muzzle(e, w), b = [0, 1, 2].map(i => o[i] + d[i] * t); G.tracers.push({ a, b, t: 0, life: WPN[w].beam === 2 ? .42 : .95, beam: WPN[w].beam }); beamHit(b, d, hit, WPN[w].beam); if (hit) impact(o, d, t, body, w); return; }
  if (WPN[w].zap) { const m = muzzle(e, w), q = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n = clamp(Math.ceil(t / 2.2), 3, 12), j = WPN[w].thick ? .1 : .2; let a = m; for (let i = 1; i <= n; i++) { const k = i / n, f = i < n ? j : 0, b = m.map((v, x) => lerp(v, q[x], k) + rnd(-f, f)); G.tracers.push({ a, b, t: 0, life: WPN[w].thick ? .4 : .09, c: hex(WPN[w].col), w: WPN[w].thick ? .05 : .025, w3: true }); a = b; } if (hit) impact(o, d, t, body, w); return; }
  const m = muzzle(e, w), p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; G.tracers.push({ a: m, b: p, t: 0, life: w === 3 ? .5 : w === 9 ? .3 : w === 14 ? .35 : .075, c: hex(WPN[w].col), w: w === 3 ? .045 : w === 9 ? .03 : w === 14 ? .05 : .02, w3: !!WPN[w].zoom || !!WPN[w].thick }); if (hit) impact(o, d, t, body, w);
}
// fialový paprsek: jasné jádro, záře kolem a světelná šroubovice, která se pomalu rozplyne
function drawBeam(l) {
  const u = l.t / l.life, d = l.b.map((v, i) => v - l.a[i]), L = Math.hypot(...d); if (L < .3) return; const f = d.map(v => v / L), y = Math.atan2(-f[0], -f[2]), x = Math.atan2(f[1], Math.hypot(f[0], f[2])), c = l.a.map((v, i) => v + d[i] / 2), M = M4.trs(c[0], c[1], c[2], 1, 1, 1, x, y, 0), e = (1 - u) ** 2, k = Math.max(0, 1 - u / .55) ** 1.5;
  if (l.beam === 2) { // rudý: tenčí a kratší, ať nezakrývá cíl
    if (k > .02) { R.part('box', M, 0, 0, 0, .024 * k, .024 * k, L, [1, .86, .8], 1, 0, 0, .785); R.part('box', M, 0, 0, 0, .058 * k, .012 * k, L, [1, .08, .07], 1, 0, 0, u * 4); R.part('box', M, 0, 0, 0, .012 * k, .058 * k, L, [1, .08, .07], 1, 0, 0, u * 4); }
    const n = Math.min(90, Math.ceil(L / .4)); for (let i = 0; i <= n; i++) { const s = i / n, j = Math.sin(i * 12.9) * .03 * u; R.particle(l.a[0] + d[0] * s + j, l.a[1] + d[1] * s + u * u * .06, l.a[2] + d[2] * s - j, .12 + .1 * u, .34 * e, .018 * e, .02 * e, 0); if (i % 3 === 0) R.particle(l.a[0] + d[0] * s + j * 3, l.a[1] + d[1] * s + j * 2, l.a[2] + d[2] * s, .02 * (1 - u), e, .25 * e, .12 * e, 0); } return;
  }
  if (k > .02) { R.part('box', M, 0, 0, 0, .034 * k, .034 * k, L, [.97, .86, 1], 1, 0, 0, .785); R.part('box', M, 0, 0, 0, .075 * k, .017 * k, L, [.68, .3, 1], 1, 0, 0, u * 6); R.part('box', M, 0, 0, 0, .017 * k, .075 * k, L, [.68, .3, 1], 1, 0, 0, u * 6); }
  const n = Math.min(110, Math.ceil(L / .32)); for (let i = 0; i <= n; i++) { const s = i / n; R.particle(l.a[0] + d[0] * s, l.a[1] + d[1] * s, l.a[2] + d[2] * s, .2 + .22 * u, .2 * e, .055 * e, .42 * e, 0); }
  const m = Math.min(150, Math.ceil(L / .17)), r = .05 + .2 * (1 - (1 - u) ** 3); for (let i = 0; i < m; i++) { const s = i / m, q = s * L * 5.2 - u * 3.5, p = M4.point(M, Math.cos(q) * r, Math.sin(q) * r + u * u * .1, (.5 - s) * L), g = e * (.7 + .3 * Math.sin(i * 2.4)); R.particle(p[0], p[1], p[2], .042 * (1 - u * .5), .62 * g, .26 * g, 1 * g, 0); }
}
function beamHit(b, d, hit, kind) {
  const c1 = kind === 2 ? [1, .1, .07] : [.55, .2, 1], c2 = kind === 2 ? [1, .3, .2] : [.72, .4, 1];
  const p = b.map((v, i) => v - d[i] * .08); G.fx.push({ x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, t: 0, life: .55, s: .25, gs: 1.5, c: c1, a: .8, add: 1, light: kind === 2 ? 4 : 5.5 }); if (!hit) return;
  for (let i = 0; i < 16; i++) G.fx.push({ x: p[0], y: p[1], z: p[2], vx: rnd(-3, 3) - d[0] * 2, vy: rnd(-1, 3.5), vz: rnd(-3, 3) - d[2] * 2, t: 0, life: rnd(.35, .8), s: rnd(.03, .07), gs: -.04, g: 5, drag: 2.5, c: c2, a: 1, add: 1 });
}
function impact(o, d, t, body, w) {
  const p = [o[0] + d[0] * (t - .05), o[1] + d[1] * (t - .05), o[2] + d[2] * (t - .05)], c = w > 9 ? hex(WPN[w].col) : body ? [1, .85, .5] : [.92, .82, .68], mt = w > 9;
  if (body) for (let i = 0; i < 6; i++) G.fx.push({ x: p[0], y: p[1], z: p[2], vx: d[0] * rnd(-1.5, 2) + rnd(-1, 1), vy: rnd(-.3, 2), vz: d[2] * rnd(-1.5, 2) + rnd(-1, 1), g: 11, s: rnd(.018, .04), gs: 0, life: rnd(.25, .5), t: 0, c: [.44, .012, .02], add: 0, a: 1.5, drop: 1 });
  for (let i = 0; i < (WPN[w].arc ? 12 : body ? 5 : 3); i++) G.fx.push({ x: p[0], y: p[1], z: p[2], vx: -d[0] * 2 + rnd(-2, 2), vy: rnd(0, 3), vz: -d[2] * 2 + rnd(-2, 2), g: 9, s: body ? .07 : .06, gs: body ? 0 : .35, life: rnd(.2, .4), t: 0, c, add: body || mt ? 1 : .15, a: .7 });
}
function boomFx(x, y, z, w) {
  const sm = w === 42 ? .45 : 1; /* malý výbuch Krakatitu */ sound('boom', x, y, z, false, 1.5 * sm); const c = G.cam; if (c) G.shake = Math.min(1.2, G.shake + .7 * sm * sm / (1 + Math.hypot(x - c.m[12], y - c.m[13], z - c.m[14]) / 5)); const g = w === 4, bl = w === 12;
  G.fx.push({ x, y, z, vx: 0, vy: 0, vz: 0, s: 1.2 * sm, gs: 14 * sm, life: .16, t: 0, c: bl ? [.6, .85, 1] : g ? [.7, 1, .85] : [1, .9, .65], add: 1, a: 1, light: 9 });
  for (let i = 0; i < 26; i += sm < 1 ? 2 : 1) { const a = rnd(6.28), u = rnd(-.3, 1), s = rnd(3, 11) * sm, r = Math.sqrt(1 - u * u * .9); G.fx.push({ x, y, z, vx: Math.cos(a) * r * s, vy: u * s, vz: Math.sin(a) * r * s, g: i < 14 ? 12 : -1, drag: i < 14 ? 1 : 5, s: i < 14 ? .11 : .5, gs: i < 14 ? -.1 : 2.2, life: i < 14 ? rnd(.35, .8) : rnd(.4, .9), t: 0, c: i < 14 ? (bl ? [.3, .7, 1] : g ? [.4, 1, .7] : [1, .6, .2]) : i < 20 ? (bl ? [.15, .4, 1] : g ? [.3, .8, .6] : [1, .45, .12]) : [.32, .28, .26], add: i < 20 ? 1 : 0, a: i < 14 ? 1 : .6 }); }
}
function stepFx(dt) {
  stepSmrt(dt); R.lights = []; G.fx = G.fx.filter(f => (f.t += dt) < f.life); if (G.fx.length > 900) G.fx.splice(0, G.fx.length - 900);
  for (const f of G.fx) { f.vy -= (f.g || 0) * dt; if (f.drag) { const k = Math.exp(-f.drag * dt); f.vx *= k; f.vy *= k; f.vz *= k; } f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.s = Math.max(.01, f.s + f.gs * dt); if (f.drop && f.vy < 0 && World.hit(f.x, f.y - .02, f.z, .04, .01)) f.t = f.life; if (f.floor && f.vy < 0 && World.hit(f.x, f.y - .06, f.z, .1, .02)) { f.vy *= -.35; f.vx *= .6; f.vz *= .6; f.y += .04; } if (f.light) R.lights.push({ x: f.x, y: f.y + .3, z: f.z, r: f.light, c: f.c, k: 3 * (1 - f.t / f.life) }); }
  G.tracers = G.tracers.filter(t => (t.t += dt) < t.life); G.proj = G.proj.filter(p => { for (let i = 0; i < 2; i++) if (!stepProj(p, dt / 2)) return false; return true; });
  for (const p of G.proj) R.lights.push({ x: p.x, y: p.y, z: p.z, r: 4, c: PCOL[p.w], k: 1.4 });
  for (const e of G.ents.values()) { e.flash = Math.max(0, e.flash - dt * 14); if (e.flash > 0 && e.w && e.alive) { const m = muzzle(e); R.lights.unshift({ x: m[0], y: m[1], z: m[2], r: 6, c: [1, .75, .4], k: 1.2 * e.flash }); } }
  mapLights();
}

// ---------- svět a zbraň v ruce ----------
// zářivky haly: svítí nejbližší, vzdálenější plynule slábnou, aby nic neproblikávalo
function mapLights() { const L = World.map?.lights, c = G.cam?.m; if (!L || !c) return; const n = 4 - Math.min(2, R.lights.length); R.lights.length = Math.min(2, R.lights.length); const S = L.map(l => ({ l, d: Math.hypot(l.x - c[12], (l.y - c[13]) * 1.5, l.z - c[14]) })).sort((a, b) => a.d - b.d), far = S[n]?.d ?? 99; for (const q of S.slice(0, n)) R.lights.push({ ...q.l, k: q.l.k * clamp((far - q.d) / 5, 0, 1) }); }
function gateDraw(p, t, n) {
  const M = M4.trs(p.x, p.y + 1.32, p.z, 1, 1, 1, 0, p.yaw, 0), N = 14; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, x = Math.cos(a) * 1.12, y = Math.sin(a) * 1.28; R.part('box', M, x, y, 0, .2, .64, .34, [.035, .025, .06], 0, 0, 0, Math.atan2(y / 1.28 * 1.12, x) ); R.part('box', M, x * .9, y * .9, 0, .05, .5, .38, [.62, .2, 1], .75 + .25 * Math.sin(t * 3 - i * .9), 0, 0, Math.atan2(y, x)); }
  R.part('cyl', M, 0, 0, 0, 1.96, .03, 2.26, [.05, .012, .11], .9, HP);
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw); for (let i = 0; i < 64; i++) { const k = (t * .34 + i * .137 + n * .3) % 1, a = (i % 4) * 1.5708 + (i >> 2) * .1 + k * 5.2 + t * 1.1, q = (1 - k) * .98, x = Math.cos(a) * q, y = Math.sin(a) * q * 1.15, f = Math.sin(k * Math.PI), o = i & 1 ? .07 : -.07; R.particle(p.x + c * x - s * o, p.y + 1.32 + y, p.z - s * x - c * o, .16 + .2 * (1 - k), (i % 4 ? .42 : .95) * f, (i % 4 ? .1 : .42) * f, f, 0); }
  R.particle(p.x, p.y + 1.32, p.z, .95 + .08 * Math.sin(t * 2.2 + n), .2, .05, .42, 0);
}
function drawWorldDyn(t) {
  const I = M4.id(), m = World.map;
  for (const p of m.pads) { const y = p.y; R.part('box', I, p.x, y + .05, p.z, 2.1, .12, 2.1, C.dark); R.part('box', I, p.x, y + .1, p.z, 1.75, .08, 1.75, C.yel, .35); const a = Math.atan2(-p.v[0], -p.v[2]), M = M4.trs(p.x, y, p.z, 1, 1, 1, 0, a, 0); for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1; for (const s of [-1, 1]) R.part('box', M, s * .23, .16 + k * 1.1, .15 - k * .3, .56 * (1 - k * .5), .05, .13, C.org, .9, 0, s * -.7); } }
  for (const [i, p] of (m.gates || []).entries()) gateDraw(p, t, i);
  for (const it of m.items) {
    R.part('cyl', I, it.x, it.y + .04, it.z, 1.1, .07, 1.1, C.dark); const c = hex(ITEM[it.type].col); R.part('cyl', I, it.x, it.y + .06, it.z, .85, .06, .85, c, .5); if (now() < it.off) continue;
    const M = M4.trs(it.x, it.y + .72 + Math.sin(t * 2.4 + it.i) * .09, it.z, 1, 1, 1, 0, t * 1.5 + it.i, 0), big = it.type === 'mega' ? 1.5 : 1;
    if (it.type === 'hp' || it.type === 'mega') { R.part('box', M, 0, 0, 0, .5 * big, .5 * big, .34 * big, C.light); for (const s of [1, -1]) { R.part('box', M, 0, 0, s * .17 * big, .34 * big, .11 * big, .05, c, .5); R.part('box', M, 0, 0, s * .17 * big, .11 * big, .34 * big, .05, c, .5); } }
    else if (it.type === 'ar') { R.part('box', M, 0, .08, 0, .5, .36, .14, c); R.part('box', M, 0, -.12, 0, .35, .35, .13, c, 0, 0, 0, .785); R.part('box', M, 0, .04, 0, .12, .34, .2, C.light); }
    else { R.part('box', M, 0, -.08, 0, .52, .3, .34, C.dark); R.part('box', M, 0, -.08, 0, .54, .1, .36, c, .3); for (const s of [-1, 0, 1]) R.part('cyl', M, s * .15, .14, 0, .1, .26, .1, c); }
  }
  for (const p of G.proj) { const y = Math.atan2(-p.vx, -p.vz), x = Math.atan2(p.vy, Math.hypot(p.vx, p.vz)), c = PCOL[p.w]; if (WPN[p.w].flame) continue; if (p.w === 42) { R.particle(p.x, p.y, p.z, .42, c[0] * .8, c[1] * .8, c[2] * .8, 0); R.particle(p.x, p.y, p.z, .2, 1, .8, .45, 0); continue; } if (p.w === 12) { const M = M4.trs(p.x, p.y, p.z, 1, 1, 1, p.rot, p.rot * .6, 0); R.part('box', M, 0, 0, 0, .2, .2, .2, c, 1, .785, 0, .785); R.part('box', M, 0, 0, 0, .16, .3, .16, [.7, .9, 1], .9); R.particle(p.x, p.y, p.z, .55, c[0], c[1], c[2], 0); } else if (!WPN[p.w].proj.r) { const M = M4.trs(p.x, p.y, p.z, 1, 1, 1, x, y, 0); R.part('box', M, 0, 0, 0, .035, .035, .5, c, 1); R.part('box', M, 0, 0, -.27, .07, .07, .1, c, 1, 0, 0, .785); } else if (p.w === 5) { const M = M4.trs(p.x, p.y, p.z, 1, 1, 1, x, y, 0); R.part('cyl', M, 0, 0, 0, .15, .42, .15, C.light, 0, Math.PI / 2); R.part('ball', M, 0, 0, -.2, .17, .17, .22, C.red); R.particle(p.x, p.y, p.z, .6, 1, .55, .2, 0); } else { const M = M4.trs(p.x, p.y, p.z, 1, 1, 1, p.rot, p.rot * .7, 0); R.part('ball', M, 0, 0, 0, .26, .26, .26, C.grn, .4); R.part('box', M, 0, 0, 0, .28, .06, .28, C.dark); R.particle(p.x, p.y, p.z, .4, .3, .9, .6, 0); } }
  if (!Vitez.on) { for (const e of G.ents.values()) if (e.alive && e !== G.me) drawChar(e, t); drawSmrt(t); }
  for (const l of G.tracers) { if (l.beam) { drawBeam(l); continue; } const d = [l.b[0] - l.a[0], l.b[1] - l.a[1], l.b[2] - l.a[2]], L = Math.hypot(...d); if (L < .5) continue; const k = 1 - l.t / l.life, s = l.w3 ? 0 : clamp(l.t / l.life, 0, .7), len = L * (l.w3 ? 1 : .3), c = s * L + len / 2, y = Math.atan2(-d[0], -d[2]), x = Math.atan2(d[1], Math.hypot(d[0], d[2])); R.part('box', M4.trs(l.a[0] + d[0] / L * c, l.a[1] + d[1] / L * c, l.a[2] + d[2] / L * c, 1, 1, 1, x, y, 0), 0, 0, 0, l.w * (l.w3 ? k : 1), l.w * (l.w3 ? k : 1), len, l.c, 1); }
  for (const f of G.fx) { const k = 1 - f.t / f.life; if (f.box) { const s = f.s * Math.min(1, k * 3); R.part('box', M4.trs(f.x, f.y, f.z, 1, 1, 1, f.r + f.t * 5, f.t * 7), 0, 0, 0, s, s, s, f.c); } else { const a = f.a * k; R.particle(f.x, f.y, f.z, f.s, f.c[0] * a, f.c[1] * a, f.c[2] * a, a * (1 - f.add)); } }
}
const V = { bob: 0, sx: 0, sy: 0, sw: 1, lastW: 1 };
function drawView(t) {
  const e = G.me, rec = clamp(1 - (now() - (e.shotAt || -1e9)) / (WPN[e.w].auto ? 120 : 330), 0, 1) ** 2, low = (1 - V.sw * V.sw * (3 - 2 * V.sw)) * .5, bx = Math.sin(V.bob) * .012, by = Math.abs(Math.cos(V.bob)) * .012;
  const M = M4.mul(G.cam.m, e.w === 0 ? M4.trs(.26 + bx - rec * .2, -.22 - low + by, -.6 - rec * .16, .9, .9, .9, .75 - rec * 1.8 + V.sy, V.sx + rec * .4, 0) : M4.trs(.25 + bx, (e.w === 5 ? -.29 : -.24) - low + by - (G.landDip || 0) * .1, -.62 + rec * (WPN[e.w].auto ? .025 : .09), .84, .84, .84, rec * (WPN[e.w].auto ? .02 : .16) + V.sy - low, V.sx, 0)), W0 = 0;
  const old = V.hw != null && V.hw !== e.w && now() - V.ht < HOLSTER && RELIC[V.hw] ? V.hw : 0, rw = old || (RELIC[e.w] ? e.w : 0); let M1 = M;
  if (rw) { M1 = relicView(e, rw); const st = old ? null : e; Relics.draw(rw, M1, st, 10 * (SKINS[pf.sk[rw] || 0][8] || WPN[rw].fx || 0), false, skinV(pf.sk[rw] || 0)); relicArms(old ? { ...e, rel: 0 } : e, rw, M1); if (!old && e.flash > .2 && RELIC[rw].rk) { const q = M4.point(M1, ...RELIC[rw].H.m), c = hex(WPN[rw].col); R.particle(q[0], q[1], q[2], .15 * e.flash + .03, c[0], c[1], c[2], 0); R.particle(q[0], q[1], q[2], .06, 1, 1, 1, 0); } return; }
  drawWeapon(e.w, M, false, e); drawViewArms(e.w, M, e);
  if (e.flash > .2 && e.w) { const q = M4.point(M, 0, .06, [0, -.72, -.76, -1.06, -.6, -.74, -.82, -.34, -.54, -.9][e.w]); R.particle(q[0], q[1], q[2], .16 * e.flash + .03, 1, .8, .4, 0); R.particle(q[0], q[1], q[2], .07, 1, 1, .8, 0); }
}

// ---------- vstup ----------
const keys = { fire: false, zoom: false }; let locked = false, freeLook = false;
const inGame = () => G.mode === 'play' && !G.paused;
function lock() { if (Dotyk.on) return Dotyk.lock(); const c = $('gl'); try { const p = c.requestPointerLock?.(); p?.catch?.(() => { freeLook = true; }); if (!c.requestPointerLock) freeLook = true; } catch { freeLook = true; } }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === $('gl'); if (locked) freeLook = false; else if (inGame() && !freeLook && !G.chatting) pause(true); });
document.addEventListener('pointerlockerror', () => { freeLook = true; });
document.addEventListener('mousemove', ev => { G.act = now(); if (Dotyk.on || !inGame() || !(locked || freeLook) || !G.me?.alive) return; const mx = clamp(ev.movementX, -300, 300), my = clamp(ev.movementY, -300, 300), s = .0021 * cfg.sens * (G.me.zoom ? .3 : 1); G.me.yaw -= mx * s; G.me.pitch = clamp(G.me.pitch - my * s, -1.54, 1.54); V.sx = clamp(V.sx + mx * .0004, -.08, .08); V.sy = clamp(V.sy + my * .0004, -.08, .08); });
$('gl').addEventListener('mousedown', ev => { if (!inGame() || Dotyk.on) return; G.act = now(); if (!locked) lock(); if (ev.button === 0) keys.fire = keys.click = true; if (ev.button === 2 && WPN[G.me.w].arc) keys.heavy = true; else if (ev.button === 2) G.me.zoom = WPN[G.me.w].zoom ? !G.me.zoom : false; ev.preventDefault(); });
addEventListener('mouseup', ev => { if (ev.button === 0) keys.fire = false; }); addEventListener('contextmenu', ev => { if (G.mode === 'play') ev.preventDefault(); });
addEventListener('wheel', ev => { if (!inGame()) return; const d = ev.deltaY > 0 ? 1 : -1; if (now() - (keys.wh || 0) > 70) { keys.wh = now(); const o = [...new Set(G.me.lo)]; setW(o[(o.indexOf(G.me.w) + d + o.length) % o.length]); } }, { passive: true });
addEventListener('blur', () => { for (const k in keys) if (k !== 'wh') keys[k] = false; G.board = false; });
function setW(w) { const e = G.me; if (!e?.alive || e.w === w) return; V.lastW = e.w; V.hw = e.w; V.ht = now(); e.w = w; e.zoom = false; e.rel = 0; e.burst = e.pend = null; V.insp = 0; V.sw = 0; e.cool = Math.max(Math.min(e.cool, .5), RELIC[w] ? .5 : .24); Snd.play('sw', .6); }
addEventListener('keydown', ev => {
  G.act = now();
  if (G.mode !== 'play') return; if (G.chatting) { if (ev.code === 'Enter' || ev.key === 'Enter') { const i = $('say'), v = i.value.trim().slice(0, 120); if (v && isMod('mute', myPid())) toast(tr('a.muted')); else if (v) { put('m', 3, v); chatLine(G.me, v); } i.value = ''; endChat(); } if (ev.code === 'Escape') endChat(); return; }
  if (G.paused) { if (ev.code === 'Escape' && !ev.repeat) resume(); return; } if (ev.ctrlKey || ev.metaKey) return;
  keys[ev.code] = true; const d = /^Digit([1-4])$/.exec(ev.code); if (d) setW(G.me.lo[d[1] - 1]); if (ev.code === 'KeyQ') setW(V.lastW); if (ev.code === 'KeyR' && G.me?.alive) reload(G.me); if (ev.code === 'KeyF' && !ev.repeat && G.me?.alive) setW(G.me.w === G.me.lo[3] ? (V.lastW === G.me.lo[3] ? G.me.lo[0] : V.lastW) : G.me.lo[3]); if (ev.code === 'KeyV' && G.me?.alive && RELIC[G.me.w] && !(G.me.rel > 0)) V.insp = now(); if (ev.code === 'Tab') G.board = true; if (ev.code === 'Escape' && freeLook) pause(true);
  if (ev.code === 'Enter' || ev.code === 'KeyT') { G.chatting = true; for (const k in keys) if (k !== 'wh') keys[k] = false; $('say').hidden = false; $('say').focus(); }
  if (ev.code !== 'F5' && ev.code !== 'F11' && ev.code !== 'F12') ev.preventDefault();
});
addEventListener('keyup', ev => { keys[ev.code] = false; if (ev.code === 'Tab') G.board = false; });
function endChat() { $('say').hidden = true; $('say').blur(); setTimeout(() => G.chatting = false, 0); if (!locked && !freeLook) pause(true); }
// kdo měl hru na pozadí, má staré údaje o botech i kole: když mezitím hráli jiní, zařadí se za ně a převezme jejich stav
let hidAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) hidAt = now(); else if (G.mode === 'play' && G.ready && hidAt && now() - hidAt > 1500 && Net.chan?.peers().some(p => !p.sameTab && p.kind === 'viewer' && p.presence.srv === G.srv && !p.presence.hid && Array.isArray(p.presence.p))) G.joinedAt = tnow(); netSend(true); });

// ---------- krok hry ----------
function meStep(dt) {
  const e = G.me; if (!e.alive) { if (now() > e.respAt && G.phase !== 'end' && (keys.fire || keys.Space || now() > e.respAt + 2500)) spawn(e); return; }
  const act = inGame() && !G.chatting && G.phase !== 'end', k = c => act && keys[c] ? 1 : 0, f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + (act && keys.jy || 0), s = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + (act && keys.jx || 0), l = Math.max(1, Math.hypot(f, s)), sn = Math.sin(e.yaw), cs = Math.cos(e.yaw), wx = (-sn * f + cs * s) / l * (e.zoom ? .6 : 1), wz = (-cs * f - sn * s) / l * (e.zoom ? .6 : 1);
  e.sprint = !!(k('ShiftLeft') && f > 0 && !keys.fire && !e.zoom && !(e.rel > 0) && !e.pend); V.run = lerp(V.run || 0, e.sprint && Math.hypot(e.vx, e.vz) > 5 ? 1 : 0, 1 - Math.exp(-dt * 7));
  const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) { const g = e.ground; moveBody(e, dt / n, wx, wz, !!k('Space')); if (g && e.jumped && e.vy > 7 && e.vy < 8.5) Snd.play('jump', .8); if (!g && e.ground && e.land > 7) { G.landDip = Math.min(1, e.land / 18); Snd.play('step', 1.4); } if (e.ground) e.land = 0; }
  const sp = Math.hypot(e.vx, e.vz); if (e.ground) { V.bob += sp * dt * .98; e.st = (e.st || 0) + sp * dt; if (e.st > 2.7) { e.st = 0; if (myHolo() === 'puppet') Snd.play((V.clk = !V.clk) ? 'clack' : 'clack2', .5); else if (HOLO[myHolo()]?.crawl) { Snd.play('drap', .5); setTimeout(() => Snd.play('drap', .28), 70); } else Snd.play('step', .6); } }
  e.stepY = (e.stepY || 0) * Math.exp(-dt * 16); G.landDip = (G.landDip || 0) * Math.exp(-dt * 9); if (now() - (V.ht || -1e9) > (RELIC[V.hw] ? HOLSTER : 0)) V.sw = Math.min(1, V.sw + dt * (RELIC[e.w] ? 2 : 3.8)); stepWeapon(e, dt); V.sx *= Math.exp(-dt * 7.5); V.sy *= Math.exp(-dt * 7.5); e.cool -= dt; touchItems(e);
  const W = WPN[e.w]; if (act && e.cool <= 0 && keys.heavy && W.arc) { V.insp = 0; fire(e, e.w, true); } keys.heavy = false;
  if (act && e.cool <= 0 && (keys.fire || keys.click) && !(e.rel > 0)) { V.insp = 0; if (e.ammo[e.w] > 0) { fire(e, e.w); e.pitch = Math.min(1.54, e.pitch + (W.kick || 0) * (W.auto ? rnd(.4, 1) : 1)); if (W.auto) e.yaw += rnd(-.004, .004); } else { Snd.play(W.snd === 'awp' && Snd.shot.awpdry ? 'awpdry' : 'dry'); e.cool = .3; toast(tr('noammo')); } } keys.click = false;
  if (e.alive && e.y < World.map.kill) kill(e, 'me', FALL, false);
}
// přezdívky botů: každý server má seznam zamíchaný jinak a bere z něj každé kolo dalších šest, takže se opakují až po 25 kolech; vychází z hodin kola, proto je všichni vidí stejně
const botOrd = {};
function botName(i) {
  const o = botOrd[G.srv] ||= (() => { let r = [...String(G.srv)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7919); const a = BOTN.map((_, k) => k); for (let k = a.length - 1; k > 0; k--) { r = r * 16807 % 2147483647; const j = r % (k + 1); [a[k], a[j]] = [a[j], a[k]]; } return a; })();
  const id = Math.max(0, Math.floor((tnow() - G.ro) / PERIOD)); return BOTN[o[(id * SLOTS + i) % o.length]];
}
// stejné kolo končí jen jednou (G.pk), i když se hodiny srovnají o kousek zpět
function roundTick() {
  const T = tnow() - G.ro, id = Math.floor(T / PERIOD), arms = armsOn(); let in_ = T - id * PERIOD, key = G.ro + ':' + id;
  if (arms && G.rk && key !== G.rk) { const [o, n] = G.rk.split(':').map(Number); if (n === id && G.ro < o) G.rk = key; } // hostitel po výhře posunul hodiny na konec kola; pořád je to stejné kolo
  if (key !== G.rk) { const first = !G.rk; G.won = G.hral = false; Vitez.end(); for (const e of G.ents.values()) e.low = false; G.rk = key; if (!first) settle(false); G.st = newSt(); notePend(); for (const e of G.ents.values()) { if (e.bot) e.name = botName(+e.id[1]); if (e.local) { e.k = e.d = 0; e.ds = newDs(); if (!first || !e.alive) spawn(e); } } for (const it of World.map.items) it.off = 0; G.proj = []; if (!first && G.mode === 'play') { banner(tr('round'), srvOf(G.srv).name); Snd.play('horn', .7); } }
  if (arms && in_ < PLAY_MS + 700 && Zavod.won()) G.won = true; if (G.won && in_ < PLAY_MS) { if (G.host) { G.ro -= Math.ceil(PLAY_MS - in_); G.rk = G.ro + ':' + id; } in_ = PLAY_MS; }
  const ph = !(G.phase === 'end' && G.pk === key) && !G.won && in_ < PLAY_MS + (arms ? 700 : 0) ? 'play' : 'end'; G.pk = G.rk; G.left = Math.max(0, PLAY_MS - in_); // v Arms Race chvilka navíc, ať dorazí i poslední vyřazení vítěze
  if (ph !== 'end' && (arms ? ranks()[0]?.k > 12 : PLAY_MS - in_ < 20000) && G.vp !== key) { G.vp = key; Vitez.priprav(); }
  if (ph === 'play' && G.ready) G.hral = true; // kdo přišel až do závěrečné tabulky, kolo nehrál a výhra mu nepatří
  if (ph !== G.phase) { G.phase = ph; if (ph === 'end' && G.mode === 'play' && G.me) { Snd.play('horn', .8); const w = winner(), vyhra = w.me && G.hral; G.pay = null; settle(vyhra); if (vyhra) gainXp(100); Vitez.begin(); banner(w.text, vyhra ? tr('winbonus') : tr('nextsoon')); } } G.next = Math.ceil((PERIOD - in_) / 1000);
}
// úplnou shodu rozhodne číslo spojení, které mají všichni stejné; podle „me“ by každý z dvojice viděl vyhrát toho druhého
const ranks = () => [...G.ents.values()].sort((a, b) => b.k - a.k || a.d - b.d || (wire(a.id) < wire(b.id) ? -1 : 1));
const teamScore = () => { const s = [0, 0]; for (const e of G.ents.values()) s[e.team] += e.k; return s; };
function winner() { if (teamGame()) { const s = teamScore(); if (s[0] === s[1]) return { text: tr('draw'), me: false }; const t = s[0] > s[1] ? 0 : 1; return { text: tr('teamwin', TEAM[t].n), me: G.me.team === t }; } const r = ranks()[0]; return { text: r === G.me ? tr('youwin') : tr('winner', r.name), me: r === G.me }; }
function start(srv) {
  if (kickedOut()) return;
  if (pf.srv !== srv) { pf.srv = srv; savePf(); }
  Snd.start(); Snd.setVol(cfg.vol); G.srv = srv; loadMap(srvOf(srv).map); reset(); G.mode = 'play'; G.paused = false; G.joinedAt = tnow(); G.ro = tnow(); G.ready = false; G.me = mkEnt('me', { name: cfg.nick, look: pf.look, lo: pf.lo.slice(), local: true, own: true, w: pf.lo[0] }); document.body.className = 'play' + (Dotyk.on ? ' dotyk' : ''); $('menu').hidden = true; $('hud').hidden = false; V.lastW = pf.lo[1]; G.pay = null; G.st = newSt(); buildBar(); $('chat').textContent = ''; $('feed').textContent = ''; lock(); banner(tr('connecting'), srvOf(srv).name);
  const t0 = now(), tok = G.tok = {}; const go = () => { if (G.tok !== tok) return; zaNimi(); G.ready = true; G.ents.set('me', G.me); if (teamGame()) { const c = [0, 0]; for (const e of G.ents.values()) if (e !== G.me && e.remote) c[e.team]++; G.me.team = c[0] === c[1] ? rnd(2) | 0 : c[0] < c[1] ? 0 : 1; } manageBots(); spawn(G.me); G.rk = null; banner(teamGame() ? tr('myteam', TEAM[G.me.team].n) : tr(armsOn() ? 'ar' : 'ffa'), armsOn() ? tr('ar.goal', STUP) : tr('goal')); };
  netJoin(srv).then(() => setTimeout(go, Net.chan ? Math.max(1300, 1600 - (now() - t0)) : 150));
}
function reset() { G.board = G.chatting = false; $('say').hidden = true; /* tabulka ani psaní z minulého zápasu nesmí zůstat do dalšího */ Vitez.end(); G.ents.clear(); G.proj = []; G.fx = []; Smrt.tela = []; Smrt.krev = []; G.tracers = []; G.nums = []; G.hurt = []; G.host = true; G.hral = false; G.rk = G.pk = null; G.phase = null; G.killer = null; G.streak = 0; }
function pause(v) { G.paused = v; keys.fire = false; if (v) Dotyk.pust(); $('pause').hidden = !v; if (v && document.pointerLockElement) document.exitPointerLock(); }
function resume() { pause(false); Snd.start(); lock(); }
function leave() { G.tok = null; settle(false); netLeave(); pause(false); Dotyk.konec(); document.exitPointerLock?.(); $('hud').hidden = true; $('menu').hidden = false; document.body.className = Dotyk.on ? 'dotyk' : ''; lobby(); menu(); netLabel(); }

let lastT = 0;
function tick(ts) { requestAnimationFrame(tick); if (Intro.on) { lastT = ts; return Intro.tick(); } const dt = Math.min(.05, (ts - lastT) / 1000 || .016); Plyn.tick(ts - lastT); lastT = ts; step(dt); draw(dt); }
function step(dt) {
  G.t += dt; if (G.mode === 'menu') return stepFx(dt); if (G.mode === 'play') netRecv(); manageBots(); roundTick(); Zavod.tick(); if (G.me && G.ready) { if (!armsOn()) G.playT = (G.playT || 0) + dt; if (G.phase === 'play' && now() - (G.act || 0) < 20000) { G.st.tm += dt; if (now() - (G.pendT || 0) > 10000) { G.pendT = now(); notePend(); } } meStep(dt); }
  for (const e of G.ents.values()) { if (e.bot && e.local) { if (e.alive) botStep(e, dt); else if (now() > e.respAt && G.phase !== 'end') spawn(e); } else if (!e.local) { interp(e, dt); if (e.rel > 0) e.rel = Math.max(.01, e.rel - dt); } e.walk += Math.hypot(e.vx, e.vz) * dt * 1.35; }
  for (const e of G.ents.values()) e.spinV = lerp(e.spinV ?? e.spin, e.spin, 1 - Math.exp(-dt * 13));
  stepFx(dt); if (G.mode === 'play') netSend(); G.shake *= Math.exp(-dt * 6);
}
// pohled na mapu před začátkem zápasu a na obrázcích v seznamu
const ORB = { strechy: [40, 17, -.36], chram: [24, 15, -.5], portal: [15, 7.4, -.38], zona: [44, 25, -.52], divadlo: [11.5, 8, -.42] }, orbit = (id, a) => { const [d, y, p] = ORB[id]; return M4.trs(Math.sin(a) * d, y, Math.cos(a) * d, 1, 1, 1, p, a, 0); };
function draw(dt) {
  const e = G.me; let m, fov = cfg.fov * Math.PI / 180, view = false; const q = G.shake * G.shake, sh = () => rnd(-1, 1) * q * .035;
  if (G.mode === 'menu') { lobbyDraw(dt); hud(); return; }
  if (!e || !G.ready) { m = orbit(srvOf(G.srv).map, G.t * .045 + .6); fov = 1.05; }
  else if (!e.alive) { const k = G.killer; if (k?.alive) { const y = Math.atan2(-(k.x - e.x), -(k.z - e.z)); e.yaw += angDiff(y, e.yaw) * Math.min(1, dt * 5); e.pitch += (Math.atan2(k.y - e.y - 1.5, Math.hypot(k.x - e.x, k.z - e.z)) - e.pitch) * Math.min(1, dt * 5); } const y = Math.max(e.y, World.map.kill), d = [Math.sin(e.yaw), 0, Math.cos(e.yaw)], r = Math.max(0, Math.min(2.7, World.ray([e.x, y + 1.9, e.z], d, 3.1) - .35)); G.dcam = lerp(G.dcam || 0, r, 1 - Math.exp(-dt * 4)); m = M4.trs(e.x + d[0] * Math.min(G.dcam, r), y + 2.3, e.z + d[2] * Math.min(G.dcam, r), 1, 1, 1, Math.min(e.pitch, .3) - .32, e.yaw, 0); }
  else { G.dcam = 0; V.zoom = lerp(V.zoom || 0, e.zoom ? 1 : 0, 1 - Math.exp(-dt * 13)); fov = lerp(fov, .34, V.zoom); m = M4.trs(e.x, e.y + EYE + (e.stepY || 0) - (G.landDip || 0) * .16, e.z, 1, 1, 1, e.pitch + sh(), e.yaw + sh(), sh() - (V.sx || 0) * .15); view = !e.zoom; }
  if (Vitez.on && Vitez.frame(dt)) return hud(dt); G.cam = { m, fov }; R.frame(G.cam, G.t, () => drawWorldDyn(G.t), view ? () => drawView(G.t) : null); hud(dt);
}

// ---------- HUD ----------
const ov = $('ov'), cx = ov.getContext('2d'), txt = (id, v) => { const e = $(id); if (e._v !== v) { e._v = v; e.textContent = v; } };
function hud() {
  const w = ov.clientWidth, h = ov.clientHeight, dp = Math.min(devicePixelRatio || 1, 2); if (ov.width !== Math.round(w * dp) || ov.height !== Math.round(h * dp)) { ov.width = Math.round(w * dp); ov.height = Math.round(h * dp); } cx.setTransform(dp, 0, 0, dp, 0, 0); cx.clearRect(0, 0, w, h);
  if (G.mode === 'menu') { cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.font = '600 16px "Exo 2","Bahnschrift",sans-serif'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(20,28,32,.8)'; cx.fillStyle = '#fff'; for (const o of L.others) { const p = R.project(o.x, 2.05, o.z); if (p) { cx.strokeText(o.name, p[0], p[1]); cx.fillText(o.name, p[0], p[1]); } } return; }
  if (!G.ready) return;
  if (Vitez.on) { $('red').style.opacity = 0; $('dead').hidden = true; $('board').hidden = false; if (now() - (G.bt || 0) > 250) { G.bt = now(); board(); } return; }
  const e = G.me, T = now(), c = G.cam.m, eye = [c[12], c[13], c[14]]; cx.textAlign = 'center'; cx.lineJoin = 'round';
  for (const o of G.ents.values()) { if (o === e || !o.alive) continue; const ally = teamGame() && o.team === e.team; if (!ally && (T > (o.nameT || 0))) { o.nameT = T + 150; o.nameV = Math.hypot(o.x - eye[0], o.z - eye[2]) < 45 && World.see(eye, [o.x, o.y + 1.6, o.z], Math.hypot(o.x - eye[0], o.z - eye[2])); } if (!ally && !o.nameV) continue; const p = R.project(o.x, o.y + 2.02, o.z); if (!p) continue; const s = clamp(22 - p[2] * .25, 13, 18); cx.font = `600 ${s}px "Exo 2","Bahnschrift",sans-serif`; cx.lineWidth = 3; cx.strokeStyle = 'rgba(20,28,32,.75)'; cx.fillStyle = teamGame() ? TEAM[o.team].css : '#fff'; cx.strokeText(o.name, p[0], p[1]); cx.fillText(o.name, p[0], p[1]); if (!o.bot) { cx.fillStyle = '#6ea8ff'; cx.fillRect(p[0] - 10, p[1] + 4, 20, 2); } }
  G.nums = G.nums.filter(n => T - n.t < 800); for (const n of G.nums) { const k = (T - n.t) / 800, p = R.project(n.x, n.y + k * .9, n.z); if (!p) continue; cx.globalAlpha = 1 - k * k; cx.font = `800 ${n.head ? 28 : 22}px "Exo 2","Bahnschrift",sans-serif`; cx.lineWidth = 4; cx.strokeStyle = '#1d2a30'; cx.fillStyle = n.head ? '#ff6a45' : '#fff'; cx.strokeText(n.v, p[0], p[1]); cx.fillText(n.v, p[0], p[1]); cx.globalAlpha = 1; }
  const wk = 1 - (T - (G.warp || -1e9)) / 420; if (wk > 0) { const q = cx.createRadialGradient(w / 2, h / 2, h * .08, w / 2, h / 2, w * .62); q.addColorStop(0, 'rgba(214,150,255,.35)'); q.addColorStop(1, 'rgba(96,22,190,.95)'); cx.globalAlpha = wk * wk; cx.fillStyle = q; cx.fillRect(0, 0, w, h); cx.globalAlpha = 1; }
  const X = w / 2, Y = h / 2; if (e.alive) {
    if (e.zoom) { const r = Math.min(w, h) * .44; cx.fillStyle = 'rgba(10,14,16,.93)'; cx.beginPath(); cx.rect(0, 0, w, h); cx.moveTo(X + r, Y); cx.arc(X, Y, r, 0, Math.PI * 2, true); cx.fill(); cx.strokeStyle = '#101618'; cx.lineWidth = 3; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.stroke(); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(X - r, Y); cx.lineTo(X + r, Y); cx.moveTo(X, Y - r); cx.lineTo(X, Y + r); cx.stroke(); cx.fillStyle = '#ff5b3a'; cx.fillRect(X - 1.5, Y - 1.5, 3, 3); }
    else { const g = WPN[e.w].fall ? 17 : 5 + Math.hypot(e.vx, e.vz) * .5 + clamp(1 - (T - (e.shotAt || 0)) / 200, 0, 1) * 7; for (const [col, lw] of [['rgba(20,28,32,.8)', 4], ['#fff', 2]]) { cx.strokeStyle = col; cx.lineWidth = lw; cx.beginPath(); if (WPN[e.w].fall || WPN[e.w].proj?.r) cx.arc(X, Y, WPN[e.w].proj ? 9 : g, 0, 7); else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.moveTo(X + a * g, Y + b * g); cx.lineTo(X + a * (g + 7), Y + b * (g + 7)); } cx.stroke(); } cx.fillStyle = '#fff'; cx.fillRect(X - 1, Y - 1, 2, 2); }
  }
  if (G.mark && T - G.mark.t < 180) { cx.strokeStyle = G.mark.head ? '#ff6a45' : '#fff'; cx.lineWidth = 3; cx.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { cx.moveTo(X + a * 8, Y + b * 8); cx.lineTo(X + a * 16, Y + b * 16); } cx.stroke(); }
  G.hurt = G.hurt.filter(q => T - q.t < 1100); for (const q of G.hurt) { const a = angDiff(Math.atan2(-(q.x - e.x), -(q.z - e.z)), e.yaw); cx.save(); cx.translate(X, Y); cx.rotate(-a); cx.globalAlpha = 1 - (T - q.t) / 1100; cx.strokeStyle = '#ff4a2c'; cx.lineWidth = 9; cx.beginPath(); cx.arc(0, 0, 92, -Math.PI / 2 - .38, -Math.PI / 2 + .38); cx.stroke(); cx.restore(); }
  $('red').style.opacity = clamp(.85 - (T - (G.red || -1e9)) / 420, 0, .85) + (e.alive && e.hp < 30 ? .25 : 0);
  txt('hp', '' + Math.max(0, Math.round(e.hp))); txt('ar', '' + e.ar); $('hpb').style.width = Math.min(100, e.hp) + '%'; $('arb').style.width = e.ar + '%'; $('hpb').className = e.hp < 30 ? 'low' : ''; const We = WPN[e.w]; txt('ammo', We.amm === Infinity ? '∞' : We.mag ? '' + e.mag[e.w] : '' + e.ammo[e.w]); txt('rest', We.mag ? (e.rel > 0 ? tr('reloading') : '/ ' + (e.ammo[e.w] - e.mag[e.w])) : ''); txt('wn', WPN[e.w].name); document.querySelectorAll('#bar b').forEach((b, i) => { const q = +b.dataset.w, s = (q === e.w ? 'on' : '') + (e.ammo[q] <= 0 ? ' no' : ''); if (b.className !== s) b.className = s; });
  const s = Math.ceil(G.left / 1000); txt('time', (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'));
  if (teamGame()) { const t = teamScore(); txt('sa', '' + t[0]); txt('sb', '' + t[1]); txt('la', TEAM[0].n); txt('lb', TEAM[1].n); } else { const r = ranks(), top = r[0] === e ? r[1] : r[0]; const ar = armsOn(); txt('sa', '' + (ar ? Zavod.lvl(e) + 1 : e.k)); txt('sb', '' + (!top ? 0 : ar ? Zavod.lvl(top) + 1 : top.k)); txt('la', tr('you')); txt('lb', top?.name || '–'); }
  Zavod.hud(); Dotyk.tick(); $('score').className = teamGame() ? 'team' : '';
  const dead = !e.alive && G.phase !== 'end'; $('dead').hidden = !dead; if (dead) { const l = Math.ceil((e.respAt - T) / 1000); txt('dt', G.killer ? tr('killedby', G.killer.name) : tr('selfkill')); txt('ds', l > 0 ? tr('back', l) : tr(Dotyk.on ? 'd.tap' : 'click')); }
  const b = G.board || G.phase === 'end'; $('board').hidden = !b; if (b && T - (G.bt || 0) > 250) { G.bt = T; board(); }
}
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
function buildBar() { const B = $('bar'); B.textContent = ''; const A = armsOn(), lo = A ? [...new Set(G.me.lo)] : pf.lo; lo.forEach((w, i) => { const b = el('b', '', i === 3 || A && w === G.me.lo[3] ? 'F' : i + 1); b.dataset.w = w; b.append(el('span', '', WPN[w].name)); B.append(b); }); }
// odznáčky po zápase: [klíč, hodnota, zobrazení]; nejmíň smrtí platí jen pro toho, kdo opravdu bojoval
const AWARDS = [['k', e => e.k], ['g', e => e.ds.g], ['h', e => e.ds.h], ['b', e => e.ds.b < 2 ? 0 : e.ds.b], ['a', e => e.ds.a], ['m', e => e.ds.m]];
function awards(L) {
  const M = new Map(L.map(e => [e, []])), give = (k, W, v) => { if (W.length <= 2) for (const e of W) M.get(e).push([k, v]); };
  for (const [k, f] of AWARDS) { if (k === 'k' && armsOn()) continue; const v = Math.max(0, ...L.map(f)); if (v > 0) give(k, L.filter(e => f(e) === v), v); }
  const F = L.filter(e => e.k + e.ds.a > 1 || e.ds.g >= 150); if (F.length > 1) { const v = Math.min(...F.map(e => e.d)); give('d', F.filter(e => e.d === v), v); } return M;
}
function board() {
  const end = G.phase === 'end', B = $('rows'), r = ranks(), A = end ? awards(r) : null, X = $('board'); B.textContent = ''; X.classList.toggle('end', end); $('bh').textContent = end ? winner().text : srvOf(G.srv).name; $('bs').textContent = end ? tr('nextin', G.next) : tr(GOK[srvOf(G.srv).mode], srvOf(G.srv).mapName); $('thk').textContent = tr(armsOn() ? 'ar.col' : 'kills');
  const add = L => L.forEach((e, i) => {
    const n = r.indexOf(e), md = end && n < 3 && e.k > 0 ? n + 1 : 0, q = el('tr', (e === G.me ? 'you ' : '') + (md ? 'md' + md : '')), no = el('td'), nm = nmTd(e); no.append(md ? el('span', 'medal', md + '.') : ((end ? n : i) + 1) + '');
    if (md) nm.prepend(el('span', 'mtag', tr('md.' + md))); if (A?.get(e).length) { const w = el('div', 'aws'); for (const [k, v] of A.get(e)) { const c = el('span', 'aw aw-' + k, tr('aw.' + k)); c.append(el('b', '', v.toLocaleString(loc()))); w.append(c); } nm.append(w); }
    q.append(no, nm, el('td', '', armsOn() ? Zavod.lvl(e) + 1 : e.k), el('td', '', e.d), el('td', '', e.ds.a), el('td', '', Math.round(e.ds.g).toLocaleString(loc()))); if (teamGame()) no.style.boxShadow = 'inset 5px 0 ' + TEAM[e.team].css; B.append(q);
  });
  if (teamGame()) { const s = teamScore(), o = s[0] >= s[1] ? [0, 1] : [1, 0]; for (const t of o) { const h = el('tr', 'th'), d = el('td', '', TEAM[t].n); d.colSpan = 2; d.style.color = TEAM[t].css; h.append(d, el('td', '', s[t]), el('td'), el('td'), el('td')); B.append(h); add(r.filter(e => e.team === t)); } } else add(r);
}
function addFeed(k, v, w, head, self) { if (G.mode !== 'play') return; const r = el('p'); const nm = e => { const s = el('b', e === G.me ? 'you' : '', e.name); if (teamGame()) s.style.color = TEAM[e.team].css; return s; }; if (self) r.append(nm(v), el('span', '', w === FALL ? tr('fell') : tr('boom'))); else r.append(nm(k), el('span', head ? 'hd' : '', WPN[w]?.name || tr('fall')), nm(v)); const F = $('feed'); F.append(r); while (F.children.length > 5) F.firstChild.remove(); setTimeout(() => r.remove(), 6000); }
// přepnutí jazyka kdykoliv, i uprostřed zápasu
function setLang(i) {
  if (!LANGS[i]) return; const old = TX.player[LANG]; LANG = i; cfg.lang = LANGS[i][0]; if (cfg.nick.startsWith(old) && /^\d{3}$/.test(cfg.nick.slice(old.length))) cfg.nick = tr('player') + cfg.nick.slice(old.length); saveCfg(); langDom(); Dotyk.popis();
  showPay($('pay')); if (G.mode === 'menu') { menu(); lobbyHello(); } else { buildBar(); wallet(); } netLabel(); chatUi();
}
let bT, tT; function banner(a, b) { if (G.mode !== 'play') return; $('b1').textContent = a; $('b2').textContent = b || ''; const e = $('banner'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); clearTimeout(bT); bT = setTimeout(() => e.classList.remove('go'), 2300); }
function toast(s) { const e = $('toast'); e.textContent = s; e.style.opacity = 1; clearTimeout(tT); tT = setTimeout(() => e.style.opacity = 0, 1100); }
const nmTd = e => { const d = el('td', 'nm', e.name), r = e === G.me ? myRole() : e.pid && roleOf(e.pid); if (r) d.append(badge(r)); return d; };
function chatLine(e, s) { if (!s) return; const p = el('p'), b = el('b', '', e.name + ': '); if (teamGame()) b.style.color = TEAM[e.team].css; p.append(badge(e === G.me ? myRole() : e.pid && roleOf(e.pid)), b, s); pushChat(p); } function sysChat(s) { pushChat(el('p', 'sys', s)); } function pushChat(p) { const c = $('chat'); c.append(p); while (c.children.length > 6) c.firstChild.remove(); setTimeout(() => p.remove(), 14000); }

// ---------- nastavení ----------
function wireUi() {
  $('nick').oninput = ev => { cfg.nick = ev.target.value.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 16) || tr('player'); saveCfg(); lobbyHello(); wallet(); };
  $('go').onclick = () => start(srvBest()); $('nick').onkeydown = ev => { if (ev.key === 'Enter') ev.target.blur(); }; $('res').onclick = resume; $('quit').onclick = leave; $('fs').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()?.catch?.(() => { }); } catch { } };
  document.querySelectorAll('#lang button').forEach((b, i) => b.onclick = () => setLang(i)); $('o_lang').onchange = e => setLang(+e.target.value);
  for (const k of ['sens', 'fov', 'vol', 'mus', 'musg', 'q', 'diff']) { const i = $('o_' + k); i.value = cfg[k]; const show = () => { const o = $('v_' + k); if (o) o.textContent = k === 'vol' || k === 'mus' || k === 'musg' ? Math.round(cfg[k] * 100) + ' %' : k === 'fov' ? cfg.fov + '°' : cfg[k].toFixed(2); }; show(); i.oninput = () => { cfg[k] = +i.value; saveCfg(); show(); if (k === 'vol') Snd.setVol(cfg.vol); if (k === 'mus' || k === 'musg') Music.tick(); if (k === 'q') { cfg.qa = false; saveCfg(); setQ(); } }; } setQ(); Snd.setVol(cfg.vol); // ať i lobby hned po načtení drží nastavenou hlasitost
}
function boot() {
  try { R = new Obraz($('gl')); } catch (e) { $('load').textContent = tr('webgl'); console.error(e); return; }
  cfg.diff = clamp(cfg.diff | 0, 0, 2); Mod.init(); wireUi(); wireLobby(); $('load').hidden = true; $('menu').hidden = false; lobby(); menu(); $('load').hidden = true; $('menu').hidden = false; netInit(); cloudInit(); richInit(); staffInit(); wireSocial(); chatUi(); arenaPics(); Intro.first(); requestAnimationFrame(tick);
}
