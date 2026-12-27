// Smrt: tělo se svalí ve směru zásahu, zbraň vypadne z ruky, krev stříkne na zem a na zeď a pod tělem se rozlije kaluž.
'use strict';
const Smrt = { tela: [], krev: [], n: 0 };
const BLOOD = [.36, .008, .014], TELO = 4.2, PAD = .6, floorAt = (x, y, z, m = 30) => { const t = World.ray([x, y, z], [0, -1, 0], m); return t < m ? y - t : null; };

// skvrny: 0–2 kaluže, 3–5 stříkance s kapkami okolo; okraj je sražený, aby se na něm lesklo světlo
function bloodMesh(k) {
  const v = [], ix = [], spr = k > 2, vert = (x, y, z, nx, ny, nz) => { v.push(x, y, z, nx, ny, nz, ...BLOOD, 0, 0, 14, 1); return v.length / 13 - 1; };
  const blob = (cx, cz, R, n, wob) => {
    const ph = [rnd(6), rnd(6), rnd(6)], c = vert(cx, .010, cz, 0, 1, 0), A = [], B = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, q = R * (1 + wob * (Math.sin(a * 3 + ph[0]) * .5 + Math.sin(a * 5 + ph[1]) * .35 + Math.sin(a * 8 + ph[2]) * .25)), x = Math.cos(a), z = Math.sin(a), m = Math.max(.5, 1 - .07 / Math.max(.1, R)); A.push(vert(cx + x * q * m, .010, cz + z * q * m, x * .12, 1, z * .12)); B.push(vert(cx + x * q, 0, cz + z * q, x * .8, .6, z * .8)); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(c, A[j], A[i], A[i], A[j], B[j], A[i], B[j], B[i]); }
  };
  blob(0, 0, spr ? .5 : .82, 40, spr ? .5 : .26); for (let i = 0; i < (spr ? 16 : 7); i++) { const a = rnd(6.28), d = spr ? rnd(.55, 1.25) : rnd(.95, 1.2); blob(Math.cos(a) * d, Math.sin(a) * d, spr ? rnd(.03, .13) : rnd(.03, .09), 12, .2); }
  return { v: new Float32Array(v), i: new Uint32Array(ix) };
}
function stain(o) { for (let k = 0; k < 6; k++) if (!R.mesh.has('krev' + k)) R.addMesh('krev' + k, bloodMesh(k)); Smrt.krev.push(Object.assign({ t: 0, life: rnd(11, 14), n: [0, 1, 0], r: rnd(6.28), sx: 1, up: .004 + Smrt.n++ % 12 * .0007 }, o)); if (Smrt.krev.length > 70) Smrt.krev.shift(); }
// skvrna na zemi se zmenší, kdyby přesahovala přes okraj
function groundStain(x, y, z, s, o) { const f = floorAt(x, y + .4, z, 12); if (f === null) return; const fits = q => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const h = floorAt(x + a * q, f + .3, z + b * q, 1); return h !== null && Math.abs(h - f) < .03; }); while (s > .06 && !fits(s)) s *= .7; if (s > .06) stain({ x, y: f, z, s, ...o }); }

function deathFx(e, k, head) {
  if (!World.map || e.y < World.map.kill + 1) return; let dx = k && k !== e ? e.x - k.x : -(e.vx || rnd(-1, 1)), dz = k && k !== e ? e.z - k.z : -(e.vz || rnd(-1, 1)); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const sx = -dz, sz = dx, cy = e.y + (head ? 1.6 : 1.15);
  // tělo: padá po směru rány, dozadu nebo dopředu podle toho, co je blíž; když tam není místo, na druhou stranu
  let back = Math.atan2(dx, dz), front = Math.atan2(-dx, -dz), sg = Math.abs(angDiff(back, e.yaw)) < Math.abs(angDiff(front, e.yaw)) + (head ? .8 : .2) ? 1 : -1, yaw = e.yaw + angDiff(sg > 0 ? back : front, e.yaw) * .8;
  const dir = s => [Math.sin(yaw) * s, 0, Math.cos(yaw) * s], room = s => World.ray([e.x, e.y + .45, e.z], dir(s), 2); let r = room(sg); if (r < 1.7 && room(-sg) > r) { sg = -sg; r = room(sg); } const u = dir(sg), sh = Math.max(0, 1.75 - r), bk = Math.min(sh, Math.max(0, World.ray([e.x, e.y + .45, e.z], dir(-sg), 2) - .3)), sp = clamp(2.4 - sh * 2, 0, 2.4);
  const w = e.w, C = { ...e, look: e.look.slice(), lo: e.lo, w: -1, prot: 0, rel: 0, flash: 0, ground: true, alive: true, shotAt: 0, vx: 0, vz: 0, walk: 0, pitch: clamp(e.pitch, -.4, .4), bx: e.x, by: e.y, bz: e.z, mvx: u[0] * sp - u[0] * bk * 2.2, mvz: u[2] * sp - u[2] * bk * 2.2, bvy: Math.min(e.vy || 0, 0) + .8, yaw0: e.yaw, yaw1: yaw, sg, u, t: 0, seed: rnd(1), pool: false };
  C.gun = w > 0 && WPN[w] ? { w, x: e.x + u[0] * .1 + sx * .35, y: e.y + 1.15, z: e.z + u[2] * .1 + sz * .35, vx: dx * .9 + sx * rnd(.4, 1.3), vy: rnd(1.6, 2.6), vz: dz * .9 + sz * rnd(.4, 1.3), ry: e.yaw, ex: { ...e, rel: 0, w, shotAt: 0, spinV: 0 }, rz: 0, tilt: rnd() < .5 ? -1 : 1, on: false } : null;
  Smrt.tela.push(C); if (Smrt.tela.length > 8) Smrt.tela.shift();
  // krev ve vzduchu: kapky po směru rány a rudá mlha
  for (let i = 0; i < 46; i++) { const f = i < 32 ? rnd(1, 6.5) : -rnd(.5, 2.5), s = rnd(-1.7, 1.7), q = rnd(.62, 1.15); G.fx.push({ x: e.x + rnd(-.1, .1), y: cy + rnd(-.15, .15), z: e.z + rnd(-.1, .1), vx: dx * f + sx * s, vy: rnd(.2, head ? 5 : 3.8), vz: dz * f + sz * s, g: 13, drag: .5, s: rnd(.018, .06), gs: 0, life: rnd(.5, 1.1), t: 0, c: [.46 * q, .012, .02], add: 0, a: 1.6, drop: 1 }); }
  for (let i = 0; i < 9; i++) G.fx.push({ x: e.x + dx * .1, y: cy + rnd(-.12, .12), z: e.z + dz * .1, vx: dx * rnd(.3, 2.6) + rnd(-.6, .6), vy: rnd(-.2, 1), vz: dz * rnd(.3, 2.6) + rnd(-.6, .6), drag: 3.2, s: rnd(.12, .24), gs: .75, life: rnd(.35, .75), t: 0, c: [.40, .015, .025], add: 0, a: .6 });
  // stříkance na zemi a na zdi za postavou
  for (let i = 0; i < 9; i++) { const d = rnd(.4, 2.9), s = rnd(-.75, .75) * (.4 + d * .4), x = e.x + dx * d + sx * s, z = e.z + dz * d + sz * s; if (World.ray([e.x, cy, e.z], [dx, 0, dz], d + .2) < d + .2) continue; groundStain(x, e.y + .3, z, rnd(.09, .30) * (1.2 - d * .15), { k: 3 + i % 3, sx: rnd(1.1, 1.9), r: Math.atan2(-dz, dx) + rnd(-.3, .3), t: -.12 - d * .13, gr: .1 }); }
  const wt = World.ray([e.x, cy, e.z], [dx, 0, dz], 2.8); if (wt < 2.8) for (let i = 0; i < 5; i++) { const s = i ? rnd(-.55, .55) : 0, y = cy + (i ? rnd(-.6, .45) : 0), o = [e.x + sx * s, y, e.z + sz * s], t = World.ray(o, [dx, 0, dz], 3.2); if (t > 3.1) continue; const c = [o[0] + dx * t, y, o[2] + dz * t], n = World.normalAt(c); if (Math.abs(n[1]) > .5) continue; let s1 = i ? rnd(.10, .22) : rnd(.28, .38); const okW = q => [[1.2, 0], [-1.2, 0], [0, 1.5], [0, -1.6]].every(([a, b]) => { const p = [c[0] + n[2] * a * q + n[0] * .3, y + b * q, c[2] - n[0] * a * q + n[2] * .3]; return Math.abs(World.ray(p, [-n[0], 0, -n[2]], 1) - .3) < .04; }); while (s1 > .05 && !okW(s1)) s1 *= .7; if (s1 <= .05) continue; stain({ x: c[0], y, z: c[2], n, k: 3 + i % 3, s: s1, sx: 1.1, r: 0, t: -.05 - wt * .05, gr: .08, drip: rnd(.1, .3) }); }
}
function stepSmrt(dt) {
  for (const c of Smrt.tela) {
    c.t += dt; const k = Math.exp(-4.5 * dt), f = floorAt(c.bx, c.by + .5, c.bz); c.bx += c.mvx * dt; c.bz += c.mvz * dt; c.mvx *= k; c.mvz *= k; c.bvy -= 18 * dt; c.by += c.bvy * dt; if (f !== null && c.by <= f) { c.by = f; c.bvy = 0; }
    const g = c.gun; if (g && !g.on) { g.vy -= 14 * dt; if (World.ray([g.x, g.y, g.z], [Math.sign(g.vx), 0, 0], .3) < .3) g.vx = 0; if (World.ray([g.x, g.y, g.z], [0, 0, Math.sign(g.vz)], .3) < .3) g.vz = 0; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.ry += dt * 3; g.rz = Math.min(HP, g.rz + dt * 4.2); const q = floorAt(g.x, g.y + .4, g.z); if (q !== null && g.y <= q + .045 && g.vy < 0) { g.y = q + .045; g.on = true; g.rz = HP; sound('dry', g.x, g.y, g.z, false, .5); } }
    if (!c.pool && c.t > PAD) { c.pool = true; sound('padl', c.bx, c.by, c.bz, false, .8); groundStain(c.bx + c.u[0] * 1.15, c.by + .3, c.bz + c.u[2] * 1.15, rnd(.72, .95), { k: Math.floor(rnd(3)), gr: 2.6, t: 0, from: .22 }); }
  }
  Smrt.tela = Smrt.tela.filter(c => c.t < TELO && c.by > World.map.kill); for (const b of Smrt.krev) b.t += dt; Smrt.krev = Smrt.krev.filter(b => b.t < b.life);
}
// póza padajícího těla: kolena povolí, tělo se překlopí přes paty a po dopadu lehce pruží
function pada(c) {
  const p = Math.min(1, c.t / PAD), q = p ** 2.2, a = 1.5 * q - (p < 1 ? 0 : .10 * Math.exp(-(c.t - PAD) * 8) * Math.abs(Math.sin((c.t - PAD) * 13))), b = Math.sin(p * Math.PI), e = c.seed, sink = clamp((c.t - TELO + .8) / .8, 0, 1);
  c.x = c.bx; c.z = c.bz; c.y = c.by + .125 * Math.sin(Math.min(a, HP)) - .10 * b - sink * sink * .42; c.yaw = c.yaw0 + angDiff(c.yaw1, c.yaw0) * Math.min(1, p * 1.4);
  c.fall = { a: a * c.sg, arm: Math.min(1, c.t / (PAD * .8)), hip: s => b * .75 + q * (s > 0 ? .10 + .32 * e : .30 - .25 * e) * (c.sg > 0 ? 1 : -.25), knee: s => -b * 1.15 - q * (s > 0 ? .15 + .6 * e : .65 - .5 * e) * (c.sg > 0 ? 1 : .35), out: s => s * q * (.10 + .10 * e), head: q * (c.sg > 0 ? .25 : -.2), roll: q * (e - .5) * .9 }; return c;
}
function drawSmrt(t) {
  for (const b of Smrt.krev) { if (b.t <= 0) continue; const g = Math.min(1, b.t / b.gr), q = (b.from || .4) + (1 - (b.from || .4)) * (1 - (1 - g) ** 2.4), end = clamp((b.life - b.t) / 1.6, 0, 1), s = b.s * q * (.2 + .8 * end); let M;
    if (b.n[1] > .5) M = M4.trs(b.x, b.y + b.up, b.z, s * b.sx, 1, s, 0, b.r, 0); else { const n = b.n, X = [n[2], 0, -n[0]], len = b.drip ? 1 + b.drip * Math.min(1, b.t / 3) * 1.6 : 1, h = b.up + .002; M = new Float32Array([X[0] * s, 0, X[2] * s, 0, n[0], 0, n[2], 0, 0, -s * b.sx * len, 0, 0, b.x + n[0] * h, b.y - s * b.sx * (len - 1) * .8, b.z + n[2] * h, 1]); }
    R.drawMesh('krev' + b.k, M, WHITE3, 0); }
  for (const c of Smrt.tela) { drawChar(pada(c), t); const g = c.gun; if (g) { const k = clamp((TELO - c.t) / .4, 0, 1); if (k > 0) drawWeapon(g.w, M4.mul(M4.trs(g.x, g.y, g.z, 1, 1, 1, 0, g.ry, 0), M4.trs(0, 0, 0, k, k, k, 0, 0, g.rz * g.tilt)), true, g.ex, 0); } }
}
