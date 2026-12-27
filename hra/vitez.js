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
const LR = (l, r) => s => s < 0 ? l : r, mir = p => s => [p[0] * s, p[1], p[2]];
// výška, při které se níž položená noha dotkne země
const naZem = p => { let y = 0; for (const s of [-1, 1]) y = Math.max(y, (.43 * Math.cos(p.hip(s)) + .49 * Math.cos(p.hip(s) + p.knee(s))) * Math.cos(p.out(s))); return y - .92; };
const VITEZ = {
  // salto dozadu, dopad do dřepu, otočka a tlapka u tváře
  fox: { col: 0xb050ff, len: 9, f(t, e) {
    const cr = kf(t, .1, 0, .55, 1, .75, 0, 1.5, 0, 1.75, 1, 2.05, .85, 2.7, 0), air = clamp((t - .7) / .9, 0, 1), fly = t > .7 && t < 1.6, k = air * air * (3 - 2 * air), tu = Math.sin(air * Math.PI), id = kf(t, 2.6, 0, 3.2, 1), sp = kf(t, 5.6, 0, 6.7, 1, 6.75, 1), bow = kf(t, 7.1, 0, 7.8, 1, 8.5, 1, 9.3, 0);
    e.ground = !fly; e.vy = fly ? (1 - 2 * air) * 5 : 0;
    const p = { hip: s => cr * 1.0 + tu * (fly ? 1.5 : 0) + id * (s > 0 ? .16 : -.04) + bow * .1, knee: s => -cr * 1.75 - tu * (fly ? 2 : 0) - id * (s > 0 ? .34 : .02) - bow * .1, out: s => s * (.09 + cr * .16) };
    const w = Math.sin(t * 5) * .035, up = clamp(id - bow, 0, 1) * (1 - Math.sin(clamp(sp, 0, 1) * Math.PI)), L = [.34, .92, .12], jump = fly ? 1 : cr;
    return { ...p, y: naZem(p) + tu * .95, yaw: sp * Math.PI * 2 + id * -.12, root: fly ? [k * Math.PI * 2, .95] : null, lean: -cr * .5 - bow * .8, roll: id * .05 * Math.sin(t * 1.6) - id * .05, twist: id * .18, head: [cr * .3 + bow * .25 - (1 - bow) * id * .05, id * -.12, id * (.16 + .05 * Math.sin(t * 1.6)) * (1 - bow)],
      hand: s => { const b = [s * mixA(.27, .42, jump), mixA(.93, 1.05, jump), mixA(-.02, .28, jump)], q = s > 0 ? [.235, 1.6 + w, -.2 - w * .5] : [-.235, .985, -.03], n = s > 0 ? [.1, 1.16, -.24] : [-.4, 1.05, .22]; return b.map((v, i) => lerp(lerp(v, q[i], up), n[i], bow)); }, pole: s => [s * .9, -.35, .45] };
  } },
  // vypnutý visí, reaktor ho nahodí, zařve k nebi a pak těžce dýchá
  zombie: { col: 0xff3a1c, len: 10, f(t, e) {
    const off = kf(t, 0, 1, 1.75, 1, 2.15, 0), z = t > 1 && t < 2 ? Math.sin(t * 61) * Math.max(0, Math.sin(t * 9)) * .05 : 0, roar = kf(t, 1.85, 0, 2.3, 1, 4.7, 1, 5.6, 0), br = Math.sin(Math.max(0, t - 5.6) * 2.1) * (1 - off) * (1 - roar), sh = roar * Math.sin(t * 43) * .012, hit = Math.max(kf(t, 7.4, 0, 7.62, 1, 7.95, 0), kf(t, 8.1, 0, 8.32, 1, 8.8, 0)), men = (1 - off) * (1 - roar);
    const p = { hip: s => off * .34 + men * (s > 0 ? .36 : -.1) + roar * .14, knee: s => -off * .55 - men * (s > 0 ? .5 : .16) - roar * .2, out: s => s * (.1 + roar * .13 + men * .08) };
    return { ...p, y: naZem(p), lean: -off * .8 + roar * .3 - men * (.26 - br * .05) + z + sh, roll: off * .1 + z + sh * .7, twist: men * .12, head: [-off * .55 + roar * .42 + men * .16 + sh * 2, men * Math.sin(t * .8) * .22, off * .3 + z * 3 + men * .06], pulse: off > .5 ? .12 + Math.abs(z) * 14 : .8 + roar * 1.6 + br * .4 + hit,
      hand: s => { const a = [s * .22, .93, -.1 + z], b = [s * (.47 + sh), 1.1 + sh * 2, -.26], c = [s * (.37 + br * .015), 1.04 + br * .02, -.3], h = [.05, 1.3, -.2 - (1 - hit) * .06]; let q = a.map((v, i) => v * off + b[i] * roar * (1 - off) + c[i] * men); if (s > 0) q = q.map((v, i) => lerp(v, h[i], Math.max(hit, kf(t, 7, 0, 7.4, .8, 8.8, .8, 9.3, 0)))); return q; }, pole: s => [s, -.2, .3], fx: roar };
  } },
  // klečí opřený o meč, vstane, zvedne ho k nebi a zapíchne zpátky před sebe
  knight: { col: 0x8a3cff, len: 10, f(t, e) {
    const kn = kf(t, 0, 1, 1.5, 1, 3, 0), up = kf(t, 3.2, 0, 4.2, 1, 6.4, 1, 7.6, 0), br = Math.sin(t * 1.5) * .012, st = 1 - kn;
    const p = { hip: s => s < 0 ? kn * 1.5 + st * .1 : -kn * .06 - st * .06, knee: s => s < 0 ? -kn * 1.52 - st * .14 : -kn * 1.52 - st * .02, out: s => s * (.06 + st * .07) }, y = naZem(p) + kn * .02;
    const pl = [0, 1.03 + kn * .36 + br * .5, -.36 - kn * .02], top = [.31, 1.74, -.25], h = pl.map((v, i) => lerp(v, top[i], up));
    return { ...p, y, lean: -kn * .28 + up * .1 + br, roll: -up * .05, twist: up * .16, head: [-kn * .42 + up * .24 + br, 0, 0], hand: s => s > 0 ? h : pl.map((v, i) => lerp(v + (i === 1 ? -.075 : i === 0 ? -.01 : 0), [-.3, .96, -.06][i], up)), pole: s => [s * .9, -.4 + up * (s > 0 ? .6 : 0), .3], gun: 33, tip: up, pulse: 1 + up * 1.2 };
  } },
  // zhroucená na zemi, neviditelné ruce ji vytáhnou za nitky, trhaně zatančí a ukloní se
  puppet: { col: 0xffa040, len: 11.5, f(t, e) {
    const sit = kf(t, 0, 1, 2.1, 1, 2.9, 0), hoist = kf(t, 2.1, 0, 2.9, 1, 3.35, 1, 3.55, 0), hr = kf(t, .9, 0, 1.2, 1), hl = kf(t, 1.45, 0, 1.75, 1), D = kf(t, 3.7, 0, 4.1, 1, 7.6, 1, 8, 0), b = (t - 3.7) / .52, n = Math.floor(b), u = b - n, sn = n & 1 ? 1 : -1, j = Math.sin(clamp(u * 1.5, 0, 1) * Math.PI) * D, bow = kf(t, 8.1, 0, 8.9, 1, 9.7, 1, 9.95, 0), end = kf(t, 10.1, 0, 10.35, 1), tick = Math.sin(t * 2.1) > .965 ? 1 : 0, sw = Math.sin(t * .9) * end;
    const p = { hip: s => sit * (s < 0 ? 1.85 : 1.5) + hoist * (s * .22 + .1) + (s === sn ? j * .95 : 0) + bow * .06, knee: s => -sit * (s > 0 ? .12 : .5) - hoist * .4 - (s === sn ? j * .8 : 0), out: s => s * (.075 + sit * .3 + (s === sn ? j * .3 : 0)) };
    const y0 = naZem(p); return { ...p, y: Math.max(y0, lerp(y0 + hoist * .3 + j * .03, -.775, sit)), yaw: D * Math.sin(b * .8) * .55, lean: -sit * .55 * (1 - hr * .3) + hoist * .12 - bow * 1.05 + (s0 => s0 * .05)(j), roll: sit * .16 * (1 - hl) - sn * j * .2 + sw * .05, twist: sn * j * .3, head: [-sit * (.75 - hl * .25) + hoist * .3 - bow * .35 + j * .12, end * .1, sit * .3 - sn * D * .22 - hoist * .2 + end * .42 * (1 - tick * .6) + tick * end * .1],
      hand: s => { const lim = [s * .33, .86, -.3], up = [s * .3, 1.78, -.1], hang = [s * .27, .92, -.03], d1 = [s * .5, 1.62, -.12], d2 = [s * .42, .98, .1], k = s > 0 ? hr : hl, dn = kf(t, 3.2, 1, 3.7, 0), a = clamp(k * dn, 0, 1); let q = lim.map((v, i) => lerp(lerp(v, hang[i], kf(t, 2.6, 0, 3.4, 1)), up[i], a)); const da = s === sn ? 1 - Math.cos(clamp(u * 1.6, 0, 1) * Math.PI) * 1 : 1 + Math.cos(clamp(u * 1.6, 0, 1) * Math.PI); q = q.map((v, i) => lerp(v, lerp(d2[i], d1[i], da / 2), D)); const bw = s > 0 ? [.08, 1.12, -.22] : [-.5, 1.3, .1]; q = q.map((v, i) => lerp(v, bw[i], bow)); if (s < 0 && tick) q = [q[0] - .04, q[1] + .1 * end, q[2] - .04]; return q; }, pole: s => [s, -.15, .35], strings: 1 };
  } }
};
// kde na mapě se vítěz předvede: [x, y, z, odkud se kamera dívá]; vybráno tak, aby seděl k animaci a nic nestálo v záběru
const MISTA = {
  strechy: { fox: [8.5, 2, 18.5, 5.89], zombie: [-3.5, 0, 7.5, .79], knight: [6.5, 2, 23.5, .39], puppet: [3.5, 0, -5.5, .39] },
  chram: { fox: [-19.5, 4, -17.5, 4.71], zombie: [-10.5, 0, 16.5, 5.11], knight: [-21.5, 4, 6.5, 5.89], puppet: [4.5, 0, 16.5, 5.5] },
  portal: { fox: [11.5, 0, 17.5, 1.18], zombie: [.5, 0, 13.5, .39], knight: [3.5, 2, -3.5, 1.96], puppet: [2.5, 0, -10.5, 1.18] },
  zona: { fox: [-21.5, 2.5, 13.5, 5.11], zombie: [-24.5, 0, -10.5, 4.71], knight: [25.5, 3.2, -1.5, .79], puppet: [-4.5, 0, 16.5, 5.11] }
};
const mixA = (a, b, t) => a + (b - a) * t;

const Vitez = {
  on: null, t: 0,
  begin() {
    this.end(); const w = ranks()[0], ho = w && w.k > 0 && !w.bot && holoOf(w); if (!ho || !VITEZ[ho.k]) return;
    this.on = { k: ho.k, team: w.team, e: mkEnt('vit', { ground: true, alive: true, own: true, w: -1, prot: 0, holo: ho, team: w.team }) }; this.t = 0; $('vnick').textContent = w.name; $('vholo').textContent = tr('h.' + ho.k).split(',')[0];
    const n = Math.floor((Date.now() - G.ro) / PERIOD) + [...String(w.name)].reduce((a, c) => a + c.charCodeAt(0), 0); Hlaska.play(ho.k, n, 1.1); $('hud').classList.add('vit'); $('vitez').hidden = false;
  },
  end() { if (!this.on) return; this.on = null; Hlaska.stop(); $('hud').classList.remove('vit'); $('vitez').hidden = true; },
  // celá obrazovka: nejdřív je vítěz uprostřed, pak se posune vlevo a vpravo se objeví tabulka
  frame(dt) {
    const q = this.on, k = q?.k; if (!q || !Skin.get(k)) return false; const t = this.t += dt, V = VITEZ[k], e = q.e, [x, y, z, A] = MISTA[srvOf(G.srv).map]?.[k] || Object.values(MISTA)[0].fox, p = e.poz = V.f(t, e); Object.assign(e, { x, y: y + .02, z, yaw: A + Math.PI + .22 + (p.yaw || 0), pitch: 0 });
    const d = k === 'puppet' ? kf(t, 0, 3.1, 2, 3.9, 5, 3.45) : k === 'fox' ? kf(t, .3, 4, 1.8, 4, 3.6, 3.25) : k === 'knight' ? kf(t, 1.5, 3.1, 3.7, 4.55, 6.6, 4.55, 8.4, 3.45) : kf(t, 0, 3.3, 2, 3.5, 5.5, 3.3), a = A + Math.sin(t * .22) * .1 - kf(t, 0, .22, 4, 0), H = d * .754, cy = H / 2 - H * .135 + (k === 'puppet' ? kf(t, 0, -.12, 2, .1, 4, 0) : 0);
    G.cam = { m: M4.trs(x + Math.sin(a) * d, y + cy, z + Math.cos(a) * d, 1, 1, 1, 0, a, 0), fov: .72, off: kf(t, 3.1, 0, 4.6, -.5) }; R.frame(G.cam, G.t, () => { drawWorldDyn(G.t); this.world(q, p, t, A); }, null); e.poz = null; return true;
  },
  world(q, p, t, A) {
    const e = q.e, c = hex(VITEZ[q.k].col), at = (s, y, f) => ({ x: e.x + Math.sin(A) * f + Math.cos(A) * s, y: e.y + y, z: e.z + Math.cos(A) * f - Math.sin(A) * s }), g = World.map.env.sunCol[0], k = g > 2 ? .5 : g > 1.5 ? .7 : .9;
    // bodové světlo zepředu a barevné zezadu, ať vítěz vynikne i na tmavé mapě
    R.lights = [{ ...at(1.4, 2.5, 2), r: 5.5, c: [1, .93, .84], k: 1.5 * k }, { ...at(-1.1, 2, -1.3), r: 4.5, c, k: 1.7 * k }, ...R.lights.slice(0, 2)];
    for (let i = 0; i < 18; i++) { const u = (t * (.1 + i % 5 * .025) + i * .37) % 1, n = i * 2.4, w = Math.sin(u * Math.PI) * .8, o = at(Math.sin(n) * (.6 + i % 4 * .2), u * 2.6, Math.cos(n) * .8 - .25); R.particle(o.x, o.y, o.z, .012 + i % 3 * .006, c[0] * w, c[1] * w, c[2] * w, 0); }
    if (p.fx > .3) for (let i = 0; i < 10; i++) { const u = (t * 1.6 + i / 10) % 1, o = at(Math.sin(i * 2.4 + t) * .1 * (1 + u), 1.38 + u * .5, .18 + u * .2); R.particle(o.x, o.y, o.z, .09 * (1 - u) + .02, .9 * (1 - u), .12 * (1 - u), .04, 0); }
    const sk = drawBody(e, G.t); if (sk) { holoDraw(e, sk); if (p.gun) this.sword(p, sk, e); if (p.strings) this.strings(sk, e); }
  },
  sword(p, sk, e) { const h = sk[12], P = [h[12], h[13], h[14]], y = kf(p.tip, 0, 0, 1, 1), M = M4.mul(M4.trs(...P, 1, 1, 1, 0, e.yaw, 0), M4.mul(M4.trs(0, 0, 0, 1, 1, 1, mixA(-2.72, .3, y), 0, 0), M4.trs(...RELIC[p.gun].H.g.map(v => -v)))); drawWeapon(p.gun, M, false, null, 0, 0); },
  strings(sk, e) { // nitky od zápěstí, hlavy a kolen nahoru mimo obraz
    const c = hex(0xcfc6b0); for (const [i, y] of [[11, 0], [12, 0], [5, 0], [6, 0]]) { const m = sk[i], a = [m[12], m[13], m[14]], b = [e.x + (a[0] - e.x) * .6, e.y + 6, e.z + (a[2] - e.z) * .5], d = v3.sub(b, a), l = Math.hypot(...d), M = boneM(b, a, [0, 0, 1], 1); R.part('box', M, 0, -l / 2, 0, .0045, l, .0045, c, .25); }
  }
};
