// Vítěz v Holo skinu: přes celou obrazovku předvede na mapě vlastní animaci, vedle něj se pak ukáže tabulka, a zazní jeho hláška. Stejná hláška zazní i v lobby po nasazení skinu.
// Póza je funkce času t (s) a vrací: y výška boků, yaw otočení, root salto, lean/roll/twist trup, head [x, y, z], hip/knee/out nohy, hand/pole ruce v soustavě trupu.
'use strict';
const HLAS = { fox: 3, knight: 2, zombie: 1, puppet: 5 }; // kolik má skin nahrávek: hlas-<skin>-<číslo>.mp3
const Hlaska = {
  b: {}, cur: null, on: false, last: {}, ask: null,
  load(k, i) { const id = k + '-' + i; return this.b[id] ||= fetch('hlas-' + id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => Snd.ctx.decodeAudioData(b)).catch(() => { delete this.b[id]; return null; }); },
  async play(k, i, wait = 0) {
    const n = HLAS[k]; this.stop(); if (!n) return; Snd.start(); if (!Snd.ctx) return; i = (i % n + n) % n; const id = this.id = {}, t0 = Snd.ctx.currentTime, b = await this.load(k, i); if (!b || this.id !== id) return;
    const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 1.15; s.connect(g); g.connect(Snd.out); const an = this.an = c.createAnalyser(); an.fftSize = 512; s.connect(an); s.start(Math.max(c.currentTime, t0 + wait)); this.cur = s; this.on = true; Music.tick(); s.onended = () => { if (this.cur === s) { this.cur = null; this.on = false; Music.tick(); } };
  },
  stop() { this.id = null; const s = this.cur; this.cur = null; this.on = false; try { s?.stop(); } catch { } Music.tick(); },
  // jak hlasitě se zrovna mluví, 0–1: podle toho loutka otevírá čelist
  lvl() { if (!this.on || !this.an) return 0; const d = this.buf ||= new Float32Array(512); this.an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.min(1, Math.sqrt(s / 512) * 5); },
  // v lobby se nahrávky střídají, ať nezní pořád stejná
  lobby(k) { this.play(k, this.last[k] = (this.last[k] ?? (Math.random() * 9 | 0)) + 1); }
};

const kf = (t, ...a) => { if (t <= a[0]) return a[1]; for (let i = 0; i + 3 < a.length; i += 2) if (t < a[i + 2]) { let u = (t - a[i]) / (a[i + 2] - a[i]); u = u * u * (3 - 2 * u); const p = a[i + 1], q = a[i + 3]; return Array.isArray(p) ? p.map((v, j) => lerp(v, q[j], u)) : lerp(p, q, u); } return a[a.length - 1]; };
// výška, při které se níž položená noha dotkne země
const naZem = p => { let y = 0; for (const s of [-1, 1]) y = Math.max(y, (.43 * Math.cos(p.hip(s)) + .49 * Math.cos(p.hip(s) + p.knee(s))) * Math.cos(p.out(s))); return y - .92; };
// ev = zvuky [čas, jméno, hlasitost]
const KOUS = [1.9, 4, 6.2, 8.5, 10.8, 13.1, 15.4]; // kdy zombie kousne
const VITEZ = {
  // stojí na střeše, skočí dolů do záběru, ve vzduchu udělá salto, dopadne do dřepu; pak otočka a tlapka u tváře
  fox: { col: 0xb050ff, ev: [[1.15, 'jump', .8], [2.3, 'step', 1.6], [2.32, 'heavy', .35]], f(t, e) {
    const air = clamp((t - 1.15) / 1.15, 0, 1), fly = t > 1.15 && t < 2.3, cr = kf(t, .6, 0, 1.05, 1, 1.2, .2, 2.2, .3, 2.42, 1, 2.75, .8, 3.35, 0), k = kf(air, .16, 0, .86, 1), tuck = Math.sin(clamp((air - .1) / .8, 0, 1) * Math.PI), id = kf(t, 3.2, 0, 3.8, 1), sp = kf(t, 6.2, 0, 7.3, 1), bow = kf(t, 7.8, 0, 8.5, 1, 9.2, 1, 10, 0);
    e.ground = !fly; e.vy = fly ? 4 - 12 * air : 0;
    const p = { hip: s => cr * 1.0 + tuck * 1.25 + id * (s > 0 ? .16 : -.04) + bow * .1, knee: s => -cr * 1.75 - tuck * 1.6 - id * (s > 0 ? .34 : .02) - bow * .1, out: s => s * (.09 + cr * .16) };
    const w = Math.sin(t * 5) * .035, up = clamp(id - bow, 0, 1) * (1 - Math.sin(clamp(sp, 0, 1) * Math.PI)), jump = Math.max(fly ? .8 : 0, cr);
    return { ...p, y: naZem(p), trav: t < 1.15 ? 0 : air, yaw: sp * Math.PI * 2 + id * -.12, root: fly ? [-k * Math.PI * 2, .95] : null, lean: -cr * .5 - bow * .8, roll: id * .05 * Math.sin(t * 1.6) - id * .05, twist: id * .18, head: [cr * .3 + bow * .25 - (1 - bow) * id * .05 - kf(t, .5, .35, 1.1, 0), id * -.12, id * (.16 + .05 * Math.sin(t * 1.6)) * (1 - bow)],
      hand: s => { const b = [s * mixA(.27, .44, jump), mixA(.93, 1.12, jump), mixA(-.02, .2, jump)], q = s > 0 ? [.235, 1.6 + w, -.2 - w * .5] : [-.235, .985, -.03], n = s > 0 ? [.1, 1.16, -.24] : [-.4, 1.05, .22]; return b.map((v, i) => lerp(lerp(v, q[i], up), n[i], bow)); }, pole: s => [s * .9, -.35, .45] };
  } },
  // drží v rukou mozek, kouše do něj a trhá; krev kape na zem
  zombie: { col: 0xff3a1c, ev: KOUS.flatMap(b => [[b - .05, 'mlask', .9], [b + .22, 'mlask', .6], [b + .8, 'mlask', .3]]), f(t, e) {
    let n = 0; for (let i = 0; i < KOUS.length; i++) if (t > KOUS[i] - 1) n = i; const x = t - KOUS[n], d = n & 1 ? -1 : 1, near = kf(x, -.75, 0, -.12, 1, .2, 1, .7, 0), tear = kf(x, .1, 0, .28, 1, .42, .85, .9, 0), chew = x > .5 && x < 1.55 ? Math.sin((x - .5) * 13) * .06 * Math.sin((x - .5) / 1.05 * Math.PI) : 0, br = Math.sin(t * 2.1), look = (1 - near) * kf(Math.sin(t * .55), -.2, 0, .5, 1);
    const p = { hip: s => s > 0 ? .34 : -.1, knee: s => -(s > 0 ? .48 : .16), out: s => s * .17 };
    return { ...p, y: naZem(p), lean: -.2 - near * .13 + tear * .16 + br * .012, roll: tear * d * -.06, twist: tear * d * .1, head: [-.24 * (1 - look) - near * .1 + tear * .42 + chew, look * .16 * Math.sin(t * .9) - tear * d * .22, tear * d * .24 + look * .1], pulse: .7 + near * .7 + br * .2,
      hand: s => [s * .098, 1.33, -.33].map((v, i) => lerp(v, [s * .098, 1.535 - tear * .1, -.27 - tear * .06][i], near) + (i === 1 ? br * .006 : 0)), pole: s => [s, -.75, .2], brain: Math.min(3, KOUS.filter(b => t > b + .15).length), bite: x > -.02 && x < .5 };
  } },
  // bodne do lebky na zemi, zapře se a protlačí ji mečem až do půlky čepele a do země, pak ji zvedne nad hlavu
  knight: { col: 0x8a3cff, stab: 1.6, att: 2.6, ev: [[1.42, 'heavy', .7], [1.6, 'krup', 1.1], [1.9, 'krup', .8], [2.12, 'clack2', 1.1], [3.1, 'heavy', .4]], f(t, e) {
    const pre = kf(t, .7, 0, 1.3, 1, 1.4, 1, 1.6, 0), hit = kf(t, 1.4, 0, 1.6, 1, 2.7, 1, 3.7, 0), push = kf(t, 1.68, 0, 2.15, 1, 2.75, 1, 3.6, 0), up = kf(t, 2.85, 0, 4.15, 1), br = Math.sin(t * 1.5) * .012, tw = t > 2.15 && t < 2.6 ? Math.sin((t - 2.15) * 21) * .02 : 0;
    const p = { hip: s => .08 + hit * (s < 0 ? .35 : .1) + push * (s < 0 ? .95 : -.2), knee: s => -.1 - hit * .5 - push * (s < 0 ? .85 : .82), out: s => s * (.12 + hit * .05) };
    const h0 = [tw, 1.34 + pre * .22 - hit * .105 + push * .005, -.37 + hit * .1 - push * .085], top = [.3, 1.74, -.24 + br], h = h0.map((v, i) => lerp(v, top[i], up));
    return { ...p, y: naZem(p), lean: -.05 - hit * .25 - push * .25 + pre * .08 + up * .1 + br, roll: -up * .05 + tw, twist: up * .16, head: [-.22 * (1 - up) - hit * .1 + push * .12 + up * .34 + br, 0, -up * .06], hand: s => s > 0 ? h : h0.map((v, i) => lerp(v + (i === 1 ? -.08 : i === 0 ? -.01 : 0), [-.31, .97, -.06][i], kf(t, 2.8, 0, 3.6, 1))), pole: s => [s * .9, -.4 + up * (s > 0 ? .6 : 0) + push * .3, .3], gun: 33, tip: up, aim: kf(t, 1.2, 0, 1.5, 1, 2.6, 1, 3.1, 0), pulse: 1 + up * 1.2, slip: kf(t, 2.9, 0, 4.1, 1), push };
  } },
  // nitky ji zvednou ze země, odšroubuje si hlavu a roztočí ji na prstu jako basketbalový míč
  puppet: { col: 0xffa040, ev: [[2.1, 'clack2', 1], [3.05, 'clack', .8], [3.4, 'clack', .8], [3.75, 'clack2', .8], [4, 'krup', .5], [5.15, 'jump', .5], [8.65, 'jump', .4], [12.15, 'jump', .4], [15.65, 'jump', .4]], f(t, e) {
    const sit = kf(t, .55, 1, 1.25, 0), hoist = kf(t, .55, 0, 1.25, 1, 1.75, 1, 2.05, 0), g = kf(t, 2.25, 0, 2.85, 1), tw = kf(t, 3, 0, 3.2, .75, 3.35, .75, 3.55, 1.6, 3.7, 1.6, 3.9, 2.5), pull = kf(t, 3.95, 0, 4.3, 1), go = kf(t, 4.3, 0, 5, 1), J = Math.sin(clamp((t - 3) / .9, 0, 1) * Math.PI * 3) * (t < 3.9 ? 1 : 0), sw = Math.sin(t * 1.7) * go, z = (t - 5.05) % 3.5, slap = t > 4.8 ? kf(z, 0, 0, .12, 1, .3, 1, .75, 0) : 0;
    const p = { hip: s => sit * (s < 0 ? 1.85 : 1.5) + hoist * (s * .22 + .1) + go * (s < 0 ? .2 + sw * .05 : 0), knee: s => -sit * (s > 0 ? .12 : .5) - hoist * .4 - go * (s < 0 ? .3 : 0), out: s => s * (.085 + sit * .28) }, y0 = naZem(p);
    return { ...p, y: Math.max(y0, lerp(y0 + hoist * .3, -.775, sit)), lean: -sit * .5 + hoist * .12 + pull * (1 - go) * .1 + go * .04, roll: sit * .12 + sw * .035 + J * .05, twist: go * -.12 + J * .08, head: [-sit * .6 + hoist * .3, Math.min(tw, .4) * (1 - pull), sit * .3 - hoist * .2],
      hand: s => { const lim = [s * .33, .86, -.3], up = [s * .3, 1.78, -.1], hang = [s * .27, .92, -.03], a = kf(t, .3, 0, .75, 1, 1.75, 1, 2.2, 0); let q = lim.map((v, i) => lerp(lerp(v, hang[i], kf(t, 1.2, 0, 1.7, 1)), up[i], a)); q = q.map((v, i) => lerp(v, [s * .15, 1.6 + pull * .17, -.035 + J * s * .05][i], g)); const n = s > 0 ? [.36, 1.37 + sw * .012, -.27] : [-.31, 1, -.01]; q = q.map((v, i) => lerp(v, n[i], go)); return s < 0 && slap ? q.map((v, i) => lerp(v, [.16, 1.72, -.34][i], slap)) : q; },
      pole: s => s > 0 ? [.9, -.9, .1] : [-1, -.15, .35], strings: 1 - go, off: { tw, pull, go, spin: t > 5 ? 11.5 * (t - 5) ** 2 / (t - 5 + .35) : 0 } };
  } }
};
// kde na mapě se vítěz předvede: [x, y, z, odkud se kamera dívá]; liška navíc střecha, ze které skočí; vybráno tak, aby seděl k animaci a nic nestálo v záběru
const MISTA = {
  strechy: { fox: [26.5, 0, 7.5, 6.2832, [26.5, 4.8, 3.55]], zombie: [-3.5, 0, 7.5, .79], knight: [6.5, 2, 23.5, .39], puppet: [3.5, 0, -5.5, .39] },
  chram: { fox: [-4.5, 0, 8.5, 5.58, [-3.45, 7.1, 3.45]], zombie: [-10.5, 0, 16.5, 5.11], knight: [-21.5, 4, 6.5, 5.89], puppet: [4.5, 0, 16.5, 5.5] },
  portal: { fox: [-13.5, 0, -5.5, 1.5708, [-17.25, 4.2, -5.5]], zombie: [.5, 0, 13.5, .39], knight: [3.5, 2, -3.5, 1.96], puppet: [2.5, 0, -10.5, 1.18] },
  zona: { fox: [-2.5, 0, 12.5, 5.78, [-2.5, 7, 8.05]], zombie: [-24.5, 0, -10.5, 4.71], knight: [25.5, 3.2, -1.5, .79], puppet: [-4.5, 0, 16.5, 5.11] }
};
// obrácená matice i s rovnoměrným zvětšením; samotné otočení bez posunu a měřítka
const invM = m => { const l = 1 / (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]), o = M4.rigidInv(m); for (let i = 0; i < 12; i++) if (i % 4 < 3) o[i] *= l; for (let j = 12; j < 15; j++) o[j] *= l; return o; };
const rot3 = m => { const l = 1 / Math.hypot(m[0], m[1], m[2]), o = new Float32Array(m); for (let i = 0; i < 12; i++) o[i] *= l; o[12] = o[13] = o[14] = 0; return o; };
const mixA = (a, b, t) => a + (b - a) * t;

const Vitez = {
  on: null, t: 0,
  begin() {
    this.end(); const w = ranks()[0], ho = w && w.k > 0 && !w.bot && holoOf(w); if (!ho || !VITEZ[ho.k]) return;
    this.on = { k: ho.k, team: w.team, e: mkEnt('vit', { ground: true, alive: true, own: true, w: -1, prot: 0, holo: ho, team: w.team }) }; this.t = 0; $('vnick').textContent = w.name; $('vholo').textContent = tr('h.' + ho.k).split(',')[0];
    const n = Math.floor((Date.now() - G.ro) / PERIOD) + [...String(w.name)].reduce((a, c) => a + c.charCodeAt(0), 0); Hlaska.play(ho.k, n, 1.1); $('hud').classList.add('vit'); $('vitez').hidden = false;
    if (cfg.q > 0) for (const m of { zombie: ['mozek3', 'mozek2', 'mozek1', 'mozek0'], knight: ['lebka'], puppet: ['prst'] }[ho.k] || []) if (!Mod.fine.has(m)) Mod.want(m); // ať jsou rekvizity hotové včas
  },
  end() { if (!this.on) return; this.on = null; Hlaska.stop(); $('hud').classList.remove('vit'); $('vitez').hidden = true; },
  // celá obrazovka: nejdřív je vítěz uprostřed, pak se posune vlevo a vpravo se objeví tabulka
  frame(dt) {
    const q = this.on, k = q?.k; if (!q || !Skin.get(k)) return false; const t = this.t += dt, V = VITEZ[k], e = q.e, [x, y, z, A, roof] = MISTA[srvOf(G.srv).map]?.[k] || Object.values(MISTA)[0].fox, p = e.poz = V.f(t, e), u = roof ? p.trav : 1, D = roof ? roof[1] - y : 0; q.dt = dt; for (const [w, n, v] of V.ev || []) if (t - dt < w && t >= w) Snd.play(n, v);
    Object.assign(e, { x: roof ? lerp(roof[0], x, u) : x, y: y + .02 + (roof ? D + 5 * u - (D + 5) * u * u : 0), z: roof ? lerp(roof[2], z, u) : z, yaw: A + Math.PI + .22 + (p.yaw || 0), pitch: 0 });
    const d = k === 'puppet' ? kf(t, 0, 3.1, 1.4, 3.8, 4, 3.4) : k === 'fox' ? kf(t, 1.2, 4.7, 2.4, 4, 4.2, 3.25) : k === 'knight' ? kf(t, 1.6, 3.2, 2.8, 3.2, 4.2, 4.7) : kf(t, 0, 2.9, 5, 3.2), a = A + Math.sin(t * .22) * .1 - kf(t, 0, .22, 4, 0), H = d * .754, cy = H / 2 - H * .135 + (k === 'puppet' ? kf(t, 0, -.1, 1.4, .1, 3, 0) : 0), C = [x + Math.sin(a) * d, y + cy, z + Math.cos(a) * d];
    // u lišky kamera nejdřív hledí nahoru na střechu a skok sleduje
    let yw = a, pt = 0, fov = .72; if (roof) { const f = kf(t, 2, 1, 3, 0), T = [e.x - C[0], e.y + 1 - C[1], e.z - C[2]], l = Math.hypot(T[0], T[2]); yw = a + angDiff(Math.atan2(-T[0], -T[2]), a) * f; pt = Math.atan2(T[1], l) * f; fov = kf(t, .2, .42, 1.1, .5, 2.2, .72); }
    G.cam = { m: M4.trs(...C, 1, 1, 1, pt, yw, 0), fov, off: kf(t, 3.1, 0, 4.6, -.5) }; R.frame(G.cam, G.t, () => { drawWorldDyn(G.t); this.world(q, p, t, A); }, null); e.poz = null; return true;
  },
  world(q, p, t, A) {
    const e = q.e, c = hex(VITEZ[q.k].col), at = (s, y, f) => ({ x: e.x + Math.sin(A) * f + Math.cos(A) * s, y: e.y + y, z: e.z + Math.cos(A) * f - Math.sin(A) * s }), g = World.map.env.sunCol[0], k = g > 2 ? .5 : g > 1.5 ? .7 : .9;
    // bodové světlo zepředu a barevné zezadu, ať vítěz vynikne i na tmavé mapě
    R.lights = [{ ...at(1.4, 2.5, 2), r: 5.5, c: [1, .93, .84], k: 1.5 * k }, { ...at(-1.1, 2, -1.3), r: 4.5, c, k: 1.7 * k }, ...R.lights.slice(0, 2)];
    for (let i = 0; i < 18; i++) { const u = (t * (.1 + i % 5 * .025) + i * .37) % 1, n = i * 2.4, w = Math.sin(u * Math.PI) * .8, o = at(Math.sin(n) * (.6 + i % 4 * .2), u * 2.6, Math.cos(n) * .8 - .25); R.particle(o.x, o.y, o.z, .012 + i % 3 * .006, c[0] * w, c[1] * w, c[2] * w, 0); }
    if (p.fx > .3) for (let i = 0; i < 10; i++) { const u = (t * 1.6 + i / 10) % 1, o = at(Math.sin(i * 2.4 + t) * .1 * (1 + u), 1.38 + u * .5, .18 + u * .2); R.particle(o.x, o.y, o.z, .09 * (1 - u) + .02, .9 * (1 - u), .12 * (1 - u), .04, 0); }
    if (p.gun && !q.lezi) { // kde bude lebka ležet, plyne z pózy, ve které je meč zaražený nejhloub: střed lebky v půlce čepele
      const P = e.poz, V = VITEZ[q.k]; e.poz = V.f(V.att, e); const s = drawBody(e, G.t), M = this.blade({ tip: 0 }, s, e), T = M4.point(M, 0, .55, 0); q.P = [T[0], e.y + .1, T[2]]; const N = this.blade(e.poz, s, e, q.P); q.len = M4.point(invM(N), ...q.P); q.lezi = M4.mul(N, this.na(q.len, 0)); e.poz = P; }
    const sk = drawBody(e, G.t); if (!sk) return; if (p.off) this.head(p.off, sk, e); holoDraw(e, sk); if (p.gun) { const M = this.blade(p, sk, e, q.P); drawWeapon(p.gun, M, false, null, 0, 0); this.skull(q, p, M, t); } if (p.strings > .02) this.strings(sk, e, p.strings); if (p.brain !== undefined) this.brain(q, p, sk, e, t);
  },
  // při bodnutí čepel míří přesně do středu lebky (P), jinak ji vede sklon p.tip
  blade(p, sk, e, P) {
    const h = sk[12], k = P ? p.aim || 0 : 0; let rx = mixA(-Math.PI + .3, .04, p.tip), rz = 0; if (k > 0) { const d = v3.nrm(v3.sub(P, [h[12], h[13], h[14]])), c = Math.cos(e.yaw), s = Math.sin(e.yaw), x = d[0] * c - d[2] * s, z = d[0] * s + d[2] * c; rx += (Math.atan2(z, d[1]) - rx) * k; rz = -Math.asin(clamp(x, -1, 1)) * k; }
    return M4.mul(M4.trs(h[12], h[13], h[14], 1, 1, 1, 0, e.yaw, 0), M4.mul(M4.trs(0, 0, 0, 1, 1, 1, rx, 0, rz), M4.trs(...RELIC[p.gun || 33].H.g.map(v => -v))));
  },
  na: (o, k) => M4.mul(M4.trs(...o, 1.55, 1.55, 1.55, 0, (1 - k) * (Math.PI + .3), 0), M4.trs(0, 0, 0, 1, 1, 1, lerp(-.25, .12, k), 0, .14)),
  // lebka leží na zemi vzhůru nohama; po bodnutí drží na čepeli a cestou nahoru se na ní srovná obličejem ke kameře
  skull(q, p, M, t) {
    let S; if (t >= VITEZ.knight.att) S = M4.mul(M, this.na(q.len, p.slip)); else { S = new Float32Array(q.lezi); S[13] += .075 * (1 - p.push); } Mod.draw('lebka', S, WHITE3, 0, false);
    if (p.slip > .2) for (const s of [-1, 1]) { const o = M4.point(S, s * .03, 0, -.082), k = p.slip * (.7 + .3 * Math.sin(t * 5)); R.particle(...o, .022, 1 * k, .12 * k, .06 * k, 0); R.particle(...o, .07, .4 * k, .02 * k, .03 * k, 0); }
    for (const u of [t - VITEZ.knight.stab, t - 2.08]) if (u > 0 && u < .7) for (let i = 0; i < 16; i++) { const a = i * 2.4, o = M4.point(q.lezi, 0, 0, 0), v = .5 + i % 4 * .25; R.particle(o[0] + Math.cos(a) * v * u, o[1] + (1 + i % 3 * .6) * u - 4 * u * u, o[2] + Math.sin(a) * v * u, .012 + i % 3 * .007, .78, .7, .52, .95 * (1 - u / .7)); }
  },
  // mozek mezi dlaněmi, kapky krve a louže pod nohama
  brain(q, p, sk, e, t) {
    const a = M4.point(sk[11], 0, -.06, 0), b = M4.point(sk[12], 0, -.06, 0), c = [0, 1, 2].map(i => (a[i] + b[i]) / 2), M = M4.trs(c[0], c[1] + .03, c[2], 1.5, 1.5, 1.5, -.95, e.yaw, 0), F = q.kap ||= [], S = q.skv ||= [], fl = e.y - .02; Mod.draw('mozek' + p.brain, M, WHITE3, 0, false); for (let k = 0; k < 6; k++) if (!R.mesh.has('krev' + k)) R.addMesh('krev' + k, bloodMesh(k));
    q.em = Math.min(6, (q.em || 0) + q.dt * (p.bite ? 70 : p.brain ? 11 : 4)); const mouth = M4.point(sk[2], 0, .085, -.105); while (q.em >= 1) { q.em--; const o = p.bite && Math.random() < .5 || Math.random() < .25 && p.brain ? mouth : M4.point(M, rnd(-.04, .04), -.05, rnd(-.05, .05)), v = p.bite ? .7 : .06; F.push({ p: o.slice(), v: [rnd(-v, v), p.bite ? rnd(-.2, .9) : 0, rnd(-v, v)], s: rnd(.007, .014) }); if (F.length > 160) F.shift(); }
    for (let i = F.length - 1; i >= 0; i--) { const o = F[i]; o.v[1] -= 9.5 * q.dt; for (let j = 0; j < 3; j++) o.p[j] += o.v[j] * q.dt; if (o.p[1] < fl + .01) { F.splice(i, 1); if (S.length < 46) S.push([o.p[0], o.p[2], rnd(.025, .07), rnd(6.28), S.length % 6]); continue; } for (let j = 0; j < 3; j++) R.particle(o.p[0], o.p[1] - j * o.v[1] * .006, o.p[2], o.s * (1 - j * .22), .34, .006, .01, .97); }
    S.forEach(([x, z, r, a_, k], i) => R.drawMesh('krev' + k, M4.trs(x, fl + .006 + i * .0004, z, r, 1, r, 0, a_, 0), WHITE3, 0)); const g = kf(t, 2, 0, 15, .36); if (g > .02) { const o = M4.point(M4.trs(e.x, 0, e.z, 1, 1, 1, 0, e.yaw, 0), 0, 0, -.42); R.drawMesh('krev1', M4.trs(o[0], fl + .005, o[2], g, 1, g * .8, 0, 1, 0), WHITE3, 0); }
  },
  // hlava mimo tělo: nejdřív se vyšroubuje, pak letí v ruce a nakonec se točí na prstu
  head(o, sk, e) {
    if (o.go > .2) Mod.draw('prst', M4.mul(sk[12], M4.trs(0, 0, 0, 1.1, 1.1, 1.1)), WHITE3, 0, false); if (o.tw <= 0 && !o.pull) return; const H = sk[2], U = sk[1], F = M4.point(sk[12], 0, -.208, -.036), P = [0, 1, 2].map(i => lerp(H[12 + i] + U[4 + i] * o.pull * .17, F[i], o.go) + (i === 1 ? Math.sin(o.go * Math.PI) * .12 : 0)), wob = o.go * .07;
    const base = o.pull > 0 ? M4.trs(...P, 1, 1, 1, Math.sin(o.spin * .31) * wob, e.yaw + (o.tw - .4 * (1 - o.pull)) * 1 + o.spin, Math.cos(o.spin * .27) * wob) : M4.mul(M4.trs(...P), M4.mul(rot3(H), M4.trs(0, 0, 0, 1, 1, 1, 0, Math.max(0, o.tw - .4), 0))), N = M4.mul(base, M4.trs(0, -.075 * o.go, 0, 1.07, 1.07, 1.07)), k = M4.mul(N, invM(H)); for (const i of [17, 18, 19]) sk[i] = M4.mul(k, sk[i]); sk[2] = N;
  },
  strings(sk, e, f) { // nitky od zápěstí, hlavy a kolen nahoru mimo obraz
    const c = hex(0xcfc6b0); for (const [i, y] of [[11, 0], [12, 0], [5, 0], [6, 0]]) { const m = sk[i], a = [m[12], m[13], m[14]], b = [e.x + (a[0] - e.x) * .6, e.y + 6, e.z + (a[2] - e.z) * .5], d = v3.sub(b, a), l = Math.hypot(...d), M = boneM(b, a, [0, 0, 1], 1); R.part('box', M, 0, -l / 2, 0, .0045 * f, l, .0045 * f, c, .25); }
  }
};
