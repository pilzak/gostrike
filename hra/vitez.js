// Vítěz v Holo skinu: přes celou obrazovku předvede na mapě vlastní animaci, vedle něj se pak ukáže tabulka, a zazní jeho hláška. Stejná hláška zazní i v lobby po nasazení skinu.
// Póza je funkce času t (s) a vrací: y výška boků, yaw otočení, root salto, lean/roll/twist trup, head [x, y, z], hip/knee/out nohy, hand/pole ruce v soustavě trupu.
'use strict';
const HLAS = { fox: 3, knight: 2, zombie: 1, puppet: 5 }; // kolik má skin nahrávek: hlas-<skin>-<číslo>.mp3
const Hlaska = {
  b: {}, cur: null, on: false, last: {}, ask: null,
  load(k, i) { const id = k + '-' + i; return this.b[id] ||= fetch('hlas-' + id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => Snd.ctx.decodeAudioData(b)).catch(() => { delete this.b[id]; return null; }); },
  async play(k, i, wait = 0) {
    const n = HLAS[k]; this.stop(); if (!n) return; Snd.start(); if (!Snd.ctx) return; i = (i % n + n) % n; const id = this.id = {}, t0 = Snd.ctx.currentTime, b = await this.load(k, i); if (!b || this.id !== id) return;
    const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 1.15; s.connect(g); g.connect(Snd.out); const an = this.an = c.createAnalyser(); an.fftSize = 512; s.connect(an); this.od = Math.max(c.currentTime, t0 + wait); s.start(this.od); this.cur = s; this.on = true; Music.tick(); s.onended = () => { if (this.cur === s) { this.cur = null; this.on = false; Music.tick(); } };
  },
  stop() { this.id = null; const s = this.cur; this.cur = null; this.on = false; try { s?.stop(); } catch { } Music.tick(); },
  // kolik sekund nahrávky už je opravdu slyšet (záporné = ještě nezačala)
  cas() { const c = Snd.ctx; return this.on && c?.state === 'running' ? c.currentTime - (c.outputLatency || 0) - this.od : null; },
  // jak hlasitě se zrovna mluví, 0–1: podle toho loutka otevírá čelist
  lvl() { if (!this.on || !this.an) return 0; const d = this.buf ||= new Float32Array(512); this.an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.min(1, Math.sqrt(s / 512) * 5); },
  // v lobby se nahrávky střídají, ať nezní pořád stejná
  lobby(k) { this.play(k, this.last[k] = (this.last[k] ?? (Math.random() * 9 | 0)) + 1); }
};

// plynulá křivka přes zadané body [čas, hodnota, …]: v bodech na cestě nezastavuje, jen na kraji a ve vrcholu, a nikdy nepřekmitne; e = sklon na konci
const skl = (h0, d0, h1, d1) => d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
const krivka = (t, a, e) => {
  const n = a.length; if (t <= a[0]) return a[1] + (t - a[0]) * e; if (t >= a[n - 2]) return a[n - 1] + (t - a[n - 2]) * e;
  let i = 0; while (t >= a[i + 2]) i += 2;
  const h = a[i + 2] - a[i], d = (a[i + 3] - a[i + 1]) / h, u = (t - a[i]) / h, v = 1 - u;
  const m0 = i ? skl(a[i] - a[i - 2], (a[i + 1] - a[i - 1]) / (a[i] - a[i - 2]), h, d) : e, m1 = i + 4 < n ? skl(h, d, a[i + 4] - a[i + 2], (a[i + 5] - a[i + 3]) / (a[i + 4] - a[i + 2])) : e;
  return a[i + 1] * v * v * (1 + 2 * u) + a[i + 3] * u * u * (3 - 2 * u) + h * u * v * (m0 * v - m1 * u);
};
const kf = (t, ...a) => krivka(t, a, 0);
const uder = (t, a, b) => clamp((t - a) / (b - a), 0, 1) ** 2; // rozjíždí se a zastaví až o cíl
// načasování na nahrávku: w = kdy po konci kola hlas začne, m = [čas ve scéně, čas v animaci, …], d = [čas v nahrávce, síla, …] slova s důrazem
const RYTMUS = { // Obsidian zatím nahrávky nemá, animace běží podle vlastního času
  crawler: [{ w: 0, m: [0, 0, 1, 1], d: [] }], crawlerf: [{ w: 0, m: [0, 0, 1, 1], d: [] }],
  fox: [
    { w: .5, m: [0, 0, 1.52, 1.15, 2.65, 2.3, 3.9, 3.5], d: [.3, .6, 1.27, .8, 2.15, 1, 2.57, .5, 3.04, .8, 3.48, .8] },
    { w: 1, m: [0, 0, 1.15, 1.15, 2.3, 2.3], d: [.3, .8, 1.48, .8, 1.76, 1, 2.12, .9] },
    { w: .9, m: [0, 0, 1.13, 1.15, 2.27, 2.3], d: [.2, .7, 1.37, .7, 1.76, .7, 2.42, .6, 2.81, .5, 3.56, .9, 4.24, 1, 4.81, .9] }],
  knight: [
    { w: 1.05, m: [0, 0, 1.6, 1.6, 1.98, 1.76, 2.44, 2.12, 3.3, 2.85], d: [.55, 1, 1.39, .7] },
    { w: .75, m: [0, 0, 1.62, 1.6, 2.12, 1.74, 2.58, 2.12, 3.1, 2.82], d: [.34, .5, .87, 1, 1.34, .7, 1.83, .9, 2.32, .7, 2.77, .7] }],
  zombie: [{ w: 1.9, m: [0, 0, 1, 1], d: [.29, .8, 1.03, .9, 2.4, .8, 3.08, .8, 3.61, .7, 4.08, 1] }],
  puppet: [
    { w: 1, m: [0, 0, 1.9, 1.7, 3.5, 3.1, 3.95, 3.7, 4.37, 4.12, 5.3, 5.05], d: [.3, .6, .9, .9, 2.5, 1, 3.37, 1] },
    { w: 1, m: [0, 0, 1.6, 1.4, 3.2, 2.6, 3.57, 3.1, 4.24, 3.45, 4.64, 3.75, 5.2, 4.12, 5.84, 5.07, 6.6, 5.83], d: [.37, .4, .86, .5, 2.57, 1, 3.24, .7, 3.64, .7, 4.84, .9, 5.36, .6, 5.73, .8, 6.46, 1, 7.1, .7, 7.61, 1, 8.56, .7, 9.32, .5] },
    { w: 1, m: [0, 0, 2.2, 1.6, 3.5, 2.55, 4.02, 3.1, 4.34, 3.45, 4.7, 3.75, 5.4, 4.12, 6.1, 5.07, 6.9, 5.87], d: [.41, .8, 1.14, .9, 1.43, .9, 1.97, .9, 3.02, .7, 3.7, 1, 4.25, .8, 5.3, .7] },
    { w: 1, m: [0, 0, 1.7, 1.7, 2.6, 2.85, 2.9, 3.1, 3.3, 3.5, 3.6, 3.75, 3.95, 4.12, 5.59, 5.17, 6.4, 6], d: [.2, 1, .73, .9, 2.86, .7, 3.5, .9, 4.59, .6] },
    { w: 1, m: [0, 0, 2.2, 1.7, 3.6, 2.75, 4.07, 3.1, 4.44, 3.45, 4.95, 3.75, 5.85, 4.14, 6.65, 5.17, 7.5, 6.02], d: [.53, .7, 1.45, .8, 1.87, .6, 3.07, .6, 3.72, .6, 4.03, .7, 4.85, 1, 5.65, .7] }]
};
// důraz ve větě: krátké přikývnutí, které vrcholí přesně na slově; s = střídavě na jednu a druhou stranu
const duraz = (d, x) => { let k = 0, s = 0; for (let i = 0; i < d.length; i += 2) { const y = x - d[i], b = y < -.2 || y > .42 ? 0 : (.5 + .5 * Math.cos(Math.PI * y / (y < 0 ? .2 : .42))) * d[i + 1]; k += b; s += i & 2 ? b : -b; } return [Math.min(k, 1.1), s]; };
// dvojitý měkký filtr přes všechny klouby, ať na sebe pohyby navazují bez trhnutí; póza se počítá o PREDSTIH napřed, takže se nic neopožďuje
const TAU = .036, PREDSTIH = TAU * 2;
const hladce = (q, a, b, dt) => {
  const v = [a.lean, a.roll, a.twist, ...a.head]; for (const s of [-1, 1]) v.push(a.hip(s), a.knee(s), a.out(s), ...a.hand(s), ...a.pole(s));
  const F = q.f ||= [v.slice(), v.slice()], k = 1 - Math.exp(-dt / TAU); for (let i = 0; i < v.length; i++) { F[0][i] += (v[i] - F[0][i]) * k; F[1][i] += (F[0][i] - F[1][i]) * k; }
  const o = F[1], g = i => s => o[(s < 0 ? 6 : 15) + i], g3 = i => s => o.slice((s < 0 ? 6 : 15) + i, (s < 0 ? 6 : 15) + i + 3), p = { ...b, lean: o[0], roll: o[1], twist: o[2], head: o.slice(3, 6), hip: g(0), knee: g(1), out: g(2), hand: g3(3), pole: g3(6) };
  const zem = VITEZ[q.k].zem || naZem; p.y = zem(p) + b.y - zem(b); return p;
};
// výška, při které se níž položená noha dotkne země
const naZem = p => { const [a, b] = [-1, 1].map(s => (.43 * Math.cos(p.hip(s)) + .49 * Math.cos(p.hip(s) + p.knee(s))) * Math.cos(p.out(s))), h = Math.max(.02 - Math.abs(a - b), 0); return Math.max(a, b) + h * h / .08 - .92; };
// ev = zvuky [čas, jméno, hlasitost]
const KOUS = [1, 7, 9.2, 11.5, 13.8, 16.1]; // kdy zombie kousne: jednou před hláškou, pak až domluví
const VITEZ = {
  // stojí na střeše, skočí dolů do záběru, ve vzduchu udělá salto, dopadne do dřepu; pak otočka a tlapka u tváře
  fox: { col: 0xb050ff, tres: [2.3, .8], ev: [[1.15, 'jump', .8], [2.3, 'step', 1.6], [2.32, 'heavy', .35]], f(t, e) {
    const air = clamp((t - 1.15) / 1.15, 0, 1), fly = t > 1.15 && t < 2.3, cr = kf(t, .6, 0, 1.05, 1, 1.2, .2, 2.2, .3, 2.42, 1, 2.75, .8, 3.35, 0), k = kf(air, .16, 0, .86, 1), tuck = Math.sin(clamp((air - .06) / .86, 0, 1) * Math.PI) ** 2, id = kf(t, 3.2, 0, 3.8, 1), sp = kf(t, 6.2, 0, 7.3, 1), bow = kf(t, 7.8, 0, 8.5, 1, 9.2, 1, 10, 0);
    e.ground = !fly; e.vy = fly ? 4 - 12 * air : 0;
    const p = { hip: s => cr * 1.0 + tuck * 1.25 + id * (s > 0 ? .16 : -.04) + bow * .1, knee: s => -cr * 1.75 - tuck * 1.6 - id * (s > 0 ? .34 : .02) - bow * .1, out: s => s * (.09 + cr * .16) };
    const w = Math.sin(t * 5) * .035, up = clamp(id - bow, 0, 1) * (1 - Math.sin(clamp(sp, 0, 1) * Math.PI)), jump = Math.max(kf(t, .95, 0, 1.2, .85, 2.25, .85, 3, 0), cr);
    return { ...p, y: naZem(p), trav: t < 1.15 ? 0 : air, yaw: sp * Math.PI * 2 + id * -.12, root: fly ? [-k * Math.PI * 2, .95] : null, lean: -cr * .5 - bow * .8, roll: id * .05 * Math.sin(t * 1.6) - id * .05, twist: id * .18, head: [cr * .3 + bow * .25 - (1 - bow) * id * .05 - kf(t, .5, .35, 1.1, 0), id * -.12, id * (.16 + .05 * Math.sin(t * 1.6)) * (1 - bow)],
      hand: s => { const b = [s * mixA(.27, .44, jump), mixA(.93, 1.12, jump), mixA(-.02, .2, jump)], q = s > 0 ? [.235, 1.6 + w, -.2 - w * .5] : [-.235, .985, -.03], n = s > 0 ? [.1, 1.16, -.24] : [-.4, 1.05, .22]; return b.map((v, i) => lerp(lerp(v, q[i], up), n[i], bow)); }, pole: s => [s * .9, -.35, .45] };
  } },
  // drží v rukou mozek, kouše do něj a trhá; krev kape na zem
  zombie: { col: 0xff3a1c, ev: KOUS.flatMap(b => [[b - .05, 'mlask', .9], [b + .22, 'mlask', .6], [b + .8, 'mlask', .3]]), f(t, e) {
    let n = 0; for (let i = 0; i < KOUS.length; i++) if (t > KOUS[i] - 1) n = i; const x = t - KOUS[n], d = n & 1 ? -1 : 1, near = kf(x, -.75, 0, -.12, 1, .2, 1, .7, 0), tear = kf(x, .1, 0, .28, 1, .42, .85, .9, 0), L = n ? 1.05 : .55, chew = x > .5 && x < .5 + L ? Math.sin((x - .5) * 13) * .06 * Math.sin((x - .5) / L * Math.PI) : 0, br = Math.sin(t * 2.1), look = (1 - near) * (t < 7 ? kf(t, 3.4, 0, 3.75, .8, 4.2, 0) : kf(Math.sin(t * .55), -.2, 0, .5, 1)); // v pauze mezi větami mrkne na mozek
    const p = { hip: s => s > 0 ? .34 : -.1, knee: s => -(s > 0 ? .48 : .16), out: s => s * .17 };
    return { ...p, y: naZem(p), lean: -.2 - near * .13 + tear * .16 + br * .012, roll: tear * d * -.06, twist: tear * d * .1, head: [-.24 * (1 - look) - near * .1 + tear * .42 + chew, look * .16 * Math.sin(t * .9) - tear * d * .22, tear * d * .24 + look * .1], pulse: .7 + near * .7 + br * .2,
      hand: s => [s * .098, 1.33, -.33].map((v, i) => lerp(v, [s * .098, 1.535 - tear * .1, -.27 - tear * .06][i], near) + (i === 1 ? br * .006 : 0)), pole: s => [s, -.75, .2], brain: Math.min(3, KOUS.filter(b => t > b + .15).length), bite: x > -.02 && x < .5 };
  } },
  // bodne do lebky na zemi, zapře se a protlačí ji mečem až do půlky čepele a do země, pak ji zvedne nad hlavu
  knight: { col: 0x8a3cff, tres: [1.6, 1, 2.12, .8], stab: 1.6, att: 2.6, ev: [[1.42, 'heavy', .7], [1.6, 'krup', 1.1], [1.9, 'krup', .8], [2.12, 'clack2', 1.1], [3.1, 'heavy', .4]], f(t, e) {
    const pre = t < 1.36 ? kf(t, .55, 0, 1.3, 1) : 1 - uder(t, 1.36, 1.6), hit = t < 2 ? uder(t, 1.36, 1.6) : kf(t, 2.7, 1, 3.7, 0), push = t < 2.4 ? uder(t, 1.68, 2.12) : kf(t, 2.75, 1, 3.6, 0), up = kf(t, 2.85, 0, 4.15, 1), br = Math.sin(t * 1.5) * .012, tw = t > 2.15 && t < 2.6 ? Math.sin((t - 2.15) * 21) * .02 : 0;
    const p = { hip: s => .08 + hit * (s < 0 ? .35 : .1) + push * (s < 0 ? .95 : -.2), knee: s => -.1 - hit * .5 - push * (s < 0 ? .85 : .82), out: s => s * (.12 + hit * .05) };
    const h0 = [tw, 1.34 + pre * .22 - hit * .105 + push * .005, -.37 + hit * .1 - push * .085], top = [.3, 1.74, -.24 + br], h = h0.map((v, i) => lerp(v, top[i], up));
    return { ...p, y: naZem(p), lean: -.05 - hit * .25 - push * .25 + pre * .08 + up * .1 + br, roll: -up * .05 + tw, twist: up * .16, head: [-.22 * (1 - up) - hit * .1 + push * .12 + up * .34 + br, 0, -up * .06], hand: s => s > 0 ? h : h0.map((v, i) => lerp(v + (i === 1 ? -.08 : i === 0 ? -.01 : 0), [-.31, .97, -.06][i], kf(t, 2.8, 0, 3.6, 1))), pole: s => [s * .9, -.4 + up * (s > 0 ? .6 : 0) + push * .3, .3], gun: 33, tip: up, aim: kf(t, 1.2, 0, 1.5, 1, 2.6, 1, 3.1, 0), pulse: 1 + up * 1.2, slip: kf(t, 2.9, 0, 4.1, 1), push };
  } },
  // připlíží se po čtyřech, trhaně se zastavuje, skočí do záběru, vztyčí se, rozevře zadní nohy i tlamu a zasyčí
  crawler: { col: 0x6f8cff, zem: p => crawlZem(p), tres: [2.05, 1, 2.5, .5], ev: [[.3, 'drap', .8], [.42, 'drap', .5], [.8, 'drap', .8], [.92, 'drap', .5], [1.25, 'drap', .9], [1.62, 'praskot', .8], [2.05, 'heavy', .5], [2.05, 'drap', 1], [2.45, 'sykot', 1], [5.2, 'praskot', .5], [7.6, 'drap', .7], [7.75, 'drap', .6], [7.9, 'drap', .7], [8.05, 'drap', .6], [9.5, 'sykot', .7]], f(t, e) {
    const low = kf(t, 1.55, 1, 1.75, 1.12, 2.02, .75, 2.12, 1, 2.75, 0), air = clamp((t - 1.72) / .33, 0, 1), fly = t > 1.72 && t < 2.05, go = t < 1.72 ? kf(t, .2, -2.1, .5, -1.85, .7, -1.85, 1.0, -1.55, 1.15, -1.55, 1.4, -1.35, 1.72, -1.4) : -1.4 + 1.4 * air, st = t < 1.5 ? Math.sin(kf(t, .2, 0, .5, 1, .7, 1, 1.0, 2, 1.15, 2, 1.4, 3) * Math.PI) : 0;
    const rear = kf(t, 2.12, 0, 2.7, 1, 3.7, 1, 4.6, .35, 9.3, .35, 9.7, .9, 10.6, .9, 11.6, .35), his = Math.max(kf(t, 2.35, 0, 2.6, 1, 3.5, .9, 4, 0), kf(t, 9.4, 0, 9.65, .8, 10.4, .7, 10.9, 0)), sh = his * Math.sin(t * 43) * .012, br = Math.sin(t * 1.7); e.ground = !fly; e.vy = 0;
    const hip = s => .4 + s * .1 * (1 - low) + low * (1.0 + s * (.1 + st * .22)) - rear * .06 + (fly ? .2 : 0), p = { hip, knee: s => -(.42 + hip(s)) - low * .12 - (fly ? .5 : 0), out: s => s * (.14 + low * .2) };
    return { ...p, go, y: crawlZem(p) + (fly ? Math.sin(air * Math.PI) * .42 : 0), lean: -.17 - low * 1.0 + rear * .3 + br * .012 + sh, roll: st * .06 + (1 - low) * Math.sin(t * .8) * .03, twist: st * .12 + (1 - low) * .08 * Math.sin(t * .55),
      head: [low * .95 - .02 + rear * .12 - his * .08 + sh * 2, st * -.15 + (1 - low) * .1 * Math.sin(t * .7), (1 - low) * (.1 * Math.sin(t * .9) + .18 * kf(t, 5, 0, 5.15, 1, 6.6, 1, 6.75, 0))], maw: his * 1.1, look: .75, eye: o => { const x = t - 5.4 - o * .16; return x > 0 && x < .3 ? Math.sin(x / .3 * Math.PI) : 0; },
      hand: s => { const a = [s * (.34 + st * s * .04), .74, -.5 - st * s * .1], b = [s * (.37 + his * .07), 1.02 + rear * .24 + his * .05 + br * .01, -.3 - rear * .06]; return b.map((v, i) => lerp(v, a[i], clamp(low, 0, 1))); }, pole: s => [s, -.35 + low * .4, .5], pulse: 1 + his,
      leg: (j, d) => { const i = j * 2 + (d > 0 ? 1 : 0), tp = kf(t - i * .15, 7.4, 0, 7.55, 1, 7.7, 0), G_ = [d * (.78 - j * .06), .12, j ? .3 : -.5], UP = [d * (.62 + j * .18 + .03 * Math.sin(t * 2.1 + i)), 1.98 - j * .5 + .05 * Math.sin(t * 1.7 + i * 2) + his * .06, -.2 + j * .1 - his * .06], k = low > .02 ? [d * .6, 1.0 - j * .3, .0] : [d * .66, 1.12 - j * .32 + tp * .1, .02 - tp * .1], q = k.map((v, x) => lerp(v, UP[x], rear)); return low > .5 && !fly && t < 2.4 ? { t: q.map((v, x) => lerp(v, G_[x] + (x === 1 ? Math.max(0, st * (i % 2 ? 1 : -1)) * .12 : x === 2 ? st * (i % 2 ? -.12 : .12) : 0), clamp((low - .5) * 3, 0, 1))), k: 1, s: 1.12 } : { t: q, k: 1, s: 1 + rear * .12 }; } };
  } },
  // rozevře zadní nohy, zabodne je do země a zvedne se na nich do vzduchu
  crawlerf: { col: 0xb06cff, zem: p => crawlZem(p), tres: [1.62, .5], ev: [[.55, 'praskot', .8], [1.3, 'drap', 1], [1.42, 'drap', .9], [1.52, 'drap', 1], [1.62, 'drap', 1], [1.62, 'heavy', .3], [1.95, 'praskot', .7], [3.6, 'sykot', .55], [6.0, 'drap', .9], [6.35, 'drap', .7], [6.6, 'drap', .7], [10.5, 'praskot', .5]], f(t, e) {
    const un = kf(t, .45, 0, 1.15, 1), pl = i => kf(t, 1.0 + i * .1, 0, 1.32 + i * .1, 1), L = kf(t, 1.75, 0, 1.9, -.05, 3.3, 1), br = Math.sin(t * 1.5), sw = Math.sin(t * .9) * L, his = kf(t, 3.5, 0, 3.75, 1, 4.4, .8, 4.9, 0), hello = kf(t, 5.6, 0, 6.1, 1, 6.9, 1, 7.5, 0), jab = hello * (Math.max(0, Math.sin(clamp((t - 6) / .6, 0, 1) * Math.PI * 2)) * .14), cr = kf(t, .3, 1, 1.2, 0); e.ground = true; e.vy = 0;
    const hip = s => .4 + s * .1 + cr * .5 - L * (s > 0 ? .05 : -.12) + sw * .05 * s, p = { hip, knee: s => -(.42 + hip(s)) - L * (s > 0 ? .1 : .35), out: s => s * .12 * (1 - L * .5) };
    return { ...p, y: crawlZem(p) + L * .52 + L * .012 * Math.sin(t * 2.2), lean: -.17 - cr * .35 - L * .06 + br * .012, roll: sw * .06, twist: sw * .1 - hello * .1, head: [cr * .3 + .02 - his * .1, sw * -.12, .16 * Math.sin(t * .6) * L + hello * .22], maw: his, look: .8, eye: o => { const x = t - 4.9 - (o * 3 % 10) * .1; return x > 0 && x < .26 ? Math.sin(x / .26 * Math.PI) : 0; }, pulse: 1 + his * .6,
      hand: s => { const a = [s * .1, 1.18, -.3], b = [s * (.34 + .03 * br), .98 + .02 * Math.sin(t * 1.9 + s), -.12]; return b.map((v, i) => lerp(v, a[i], cr)); }, pole: s => [s, -.5, .45],
      leg: (j, d) => { const i = j * 2 + (d > 0 ? 1 : 0), o = [d * .8, 1.75 - j * .5, .1], c = Math.cos(e.yaw), n = Math.sin(e.yaw), gx = d * (j ? .74 : .82), gz = j ? .55 : -.42, w = [e.x + gx * c + gz * n, e.y - .01, e.z - gx * n + gz * c], k = pl([2, 0, 3, 1][i]), Ui = q => q, up = { t: o, k: un, s: 1 + un * .3 }; if (k <= 0) return up; const h = i === 1 ? hello : 0; return { w: h ? [lerp(w[0], e.x + (.34 * c - (1.0 + jab) * n), h), lerp(w[1], e.y + 1.75, h), lerp(w[2], e.z + (-.34 * n - (1.0 + jab) * c), h)] : w.map((v, x) => x === 1 ? v + (1 - k) * 1.1 : v), k: 1, s: 1.3 + L * .16 }; } };
  } },
  // nitky ji zvednou ze země, odšroubuje si hlavu a roztočí ji na prstu jako basketbalový míč
  puppet: { col: 0xffa040, tres: [4.02, .4], ev: [[2.1, 'clack2', 1], [3.05, 'clack', .8], [3.4, 'clack', .8], [3.75, 'clack2', .8], [4, 'krup', .5], [5.15, 'jump', .5], [8.65, 'jump', .4], [12.15, 'jump', .4], [15.65, 'jump', .4]], f(t, e) {
    const sit = kf(t, .55, 1, 1.25, 0), hoist = kf(t, .55, 0, 1.25, 1, 1.75, 1, 2.05, 0), g = kf(t, 2.25, 0, 2.85, 1), tw = kf(t, 3, 0, 3.2, .75, 3.35, .75, 3.55, 1.6, 3.7, 1.6, 3.9, 2.5), pull = kf(t, 3.95, 0, 4.3, 1), go = kf(t, 4.3, 0, 5, 1), J = Math.sin(clamp((t - 3) / .9, 0, 1) * Math.PI * 3) * (t < 3.9 ? 1 : 0), sw = Math.sin(t * 1.7) * go, z = (t - 5.05) % 3.5, slap = t > 4.8 ? kf(z, 0, 0, .12, 1, .3, 1, .75, 0) : 0;
    const p = { hip: s => sit * (s < 0 ? 1.85 : 1.5) + hoist * (s * .22 + .1) + go * (s < 0 ? .2 + sw * .05 : 0), knee: s => -sit * (s > 0 ? .12 : .5) - hoist * .4 - go * (s < 0 ? .3 : 0), out: s => s * (.085 + sit * .28) }, y0 = naZem(p);
    return { ...p, y: Math.max(y0, lerp(y0 + hoist * .3, -.775, sit)), lean: -sit * .5 + hoist * .12 + pull * (1 - go) * .1 + go * .04, roll: sit * .12 + sw * .035 + J * .05, twist: go * -.12 + J * .08, head: [-sit * .6 + hoist * .3, Math.min(tw, .4) * (1 - pull), sit * .3 - hoist * .2],
      hand: s => { const lim = [s * .33, .86, -.3], up = [s * .3, 1.78, -.1], hang = [s * .27, .92, -.03], a = kf(t, .3, 0, .75, 1, 1.75, 1, 2.2, 0); let q = lim.map((v, i) => lerp(lerp(v, hang[i], kf(t, 1.2, 0, 1.7, 1)), up[i], a)); q = q.map((v, i) => lerp(v, [s * .15, 1.6 + pull * .17, -.035 + J * s * .05][i], g)); const n = s > 0 ? [.36, 1.37 + sw * .012, -.27] : [-.31, 1, -.01]; q = q.map((v, i) => lerp(v, n[i], go)); return s < 0 && slap ? q.map((v, i) => lerp(v, [.16, 1.72, -.34][i], slap)) : q; },
      pole: s => s > 0 ? [.9, -.9, .1] : [-1, -.15, .35], strings: 1 - go, off: { tw, pull, go, spin: t > 5 ? 11.5 * (t - 5) ** 2 / (t - 5 + .35) : 0 } };
  } }
};
// kde na mapě se vítěz předvede: [x, y, z, odkud se kamera dívá]; liška navíc střecha, ze které skočí; vybráno tak, aby seděl k animaci a nic nestálo v záběru
const MISTA = {
  strechy: { fox: [26.5, 0, 7.5, 6.2832, [26.5, 4.8, 3.55]], zombie: [-3.5, 0, 7.5, .79], crawler: [-3.5, 0, 7.5, .79], knight: [6.5, 2, 23.5, .39], puppet: [3.5, 0, -5.5, .39], crawlerf: [3.5, 0, -5.5, .39] },
  chram: { fox: [-4.5, 0, 8.5, 5.58, [-3.45, 7.1, 3.45]], zombie: [-10.5, 0, 16.5, 5.11], crawler: [-10.5, 0, 16.5, 5.11], knight: [-21.5, 4, 6.5, 5.89], puppet: [4.5, 0, 16.5, 5.5], crawlerf: [4.5, 0, 16.5, 5.5] },
  portal: { fox: [-13.5, 0, -5.5, 1.5708, [-17.25, 4.2, -5.5]], zombie: [.5, 0, 13.5, .39], crawler: [.5, 0, 13.5, .39], knight: [3.5, 2, -3.5, 1.96], puppet: [2.5, 0, -10.5, 1.18], crawlerf: [2.5, 0, -10.5, 1.18] },
  zona: { fox: [-2.5, 0, 12.5, 5.78, [-2.5, 7, 8.05]], zombie: [-24.5, 0, -10.5, 4.71], crawler: [-24.5, 0, -10.5, 4.71], knight: [25.5, 3.2, -1.5, .79], puppet: [-4.5, 0, 16.5, 5.11], crawlerf: [-4.5, 0, 16.5, 5.11] },
  divadlo: { fox: [-2.6, 1.2, -11.6, -.1, [-4.4, 3.6, -16.9]], zombie: [2.1, 1.2, -11.6, 0], crawler: [2.1, 1.2, -11.6, 0], knight: [-2.5, 1.2, -11.7, -.1], puppet: [-2.3, 1.2, -11.6, -.05], crawlerf: [-2.3, 1.2, -11.6, -.05] }
};
// obrácená matice i s rovnoměrným zvětšením; samotné otočení bez posunu a měřítka
const invM = m => { const l = 1 / (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]), o = M4.rigidInv(m); for (let i = 0; i < 12; i++) if (i % 4 < 3) o[i] *= l; for (let j = 12; j < 15; j++) o[j] *= l; return o; };
const rot3 = m => { const l = 1 / Math.hypot(m[0], m[1], m[2]), o = new Float32Array(m); for (let i = 0; i < 12; i++) o[i] *= l; o[12] = o[13] = o[14] = 0; return o; };
const mixA = (a, b, t) => a + (b - a) * t;

const Vitez = {
  on: null, t: 0,
  begin() {
    this.end(); const w = ranks()[0], ho = w && w.k > 0 && !w.bot && holoOf(w); if (!ho || !VITEZ[ho.k]) return;
    this.on = { k: ho.k, team: w.team, e: mkEnt('vit', { ground: true, alive: true, own: true, w: -1, prot: 0, holo: ho, team: w.team }), i: Math.floor((tnow() - G.ro) / PERIOD) + [...String(w.name)].reduce((a, c) => a + c.charCodeAt(0), 0) }; this.t = 0; $('vnick').textContent = w.name; $('vholo').textContent = tr('h.' + ho.k).split(',')[0];
    Hlaska.play(ho.k, this.on.i, this.rytmus(this.on).w); $('hud').classList.add('vit'); $('vitez').hidden = false;
    this.rekvizity(ho.k);
  },
  rytmus: q => { const a = RYTMUS[q.k], n = a.length; return a[((q.i || 0) % n + n) % n]; },
  rekvizity(k) { if (cfg.q > 0) for (const m of { zombie: ['mozek3', 'mozek2', 'mozek1', 'mozek0'], knight: ['lebka'], puppet: ['prst'] }[k] || []) if (!Mod.fine.has(m)) Mod.want(m); },
  // těsně před koncem kola stáhne hlášky a rekvizity vedoucích hráčů, ať se závěr nezasekne a hlas začne včas
  priprav() { for (const w of ranks().slice(0, 3)) { const k = !w.bot && holoOf(w)?.k; if (!HLAS[k]) continue; this.rekvizity(k); if (Snd.ctx) for (let i = 0; i < HLAS[k]; i++) Hlaska.load(k, i); } },
  end() { if (!this.on) return; this.on = null; Hlaska.stop(); $('hud').classList.remove('vit'); $('vitez').hidden = true; },
  // celá obrazovka: nejdřív je vítěz uprostřed, pak se posune vlevo a vpravo se objeví tabulka
  frame(dt) {
    const q = this.on, k = q?.k; if (!q || !Skin.get(k)) return false; 
    // čas scény jemně dotahuje hodiny nahrávky, takže se od hlasu nerozejde ani při zaseknutí; animační čas t pak sedí na důrazy
    const Y = this.rytmus(q), hl = Hlaska.cas(), rz = hl === null ? 0 : hl + Y.w - this.t, T = this.t += dt + (Math.abs(rz) < 2 ? clamp(rz * .12, -dt * .4, dt * .8) : 0), t0 = q.at || 0, t = q.at = Math.max(t0, krivka(T, Y.m, 1));
    const V = VITEZ[k], e = q.e, [x, y, z, A, roof] = MISTA[srvOf(G.srv).map]?.[k] || Object.values(MISTA)[0].fox, pn = V.f(t + PREDSTIH, e), p = e.poz = hladce(q, pn, V.f(t, e), dt), u = roof ? p.trav : 1, D = roof ? roof[1] - y : 0;
    const [du, ds] = duraz(Y.d, T - Y.w), hr = p.hand; p.head[0] -= du * .11; p.head[1] += ds * .07; p.head[2] += ds * .035; p.lean -= du * .03; if (p.off) p.off.b = du; else if (!p.gun || t > 4.2) p.hand = s => { const h = hr(s); h[1] += du * .022; h[2] -= du * .015; return h; };
    q.dt = dt; for (const [w, n, v] of V.ev || []) if (t0 < w && t >= w) Snd.play(n, v);
    Object.assign(e, { x: roof ? lerp(roof[0], x, u) : x + (p.go || 0) * Math.sin(A), y: y + .02 + (roof ? D + 5 * u - (D + 5) * u * u : 0), z: roof ? lerp(roof[2], z, u) : z + (p.go || 0) * Math.cos(A), yaw: A + Math.PI + .22 + (p.yaw || 0), pitch: 0 });
    const d = k === 'puppet' ? kf(t, 0, 3.1, 1.4, 3.8, 4, 3.4) : k === 'fox' ? kf(t, 1.2, 4.7, 2.4, 4, 4.2, 3.25) : k === 'knight' ? kf(t, 1.6, 3.2, 2.8, 3.2, 4.2, 4.7) : V.zem ? kf(t, 0, 3.5, 2.2, 3.7, 4.2, 4.3) : kf(t, 0, 2.9, 5, 3.2), a = A + Math.sin(t * .22) * .1 - kf(t, 0, .22, 4, 0), H = d * .754, cy = H / 2 - H * .135 + (k === 'puppet' ? kf(t, 0, -.1, 1.4, .1, 3, 0) : 0), C = [x + Math.sin(a) * d, y + cy, z + Math.cos(a) * d];
    // u lišky kamera nejdřív hledí nahoru na střechu a skok sleduje
    let yw = a, pt = 0, fov = .72; if (roof) { const f = kf(t, 2, 1, 3, 0), T = [e.x - C[0], e.y + 1 - C[1], e.z - C[2]], l = Math.hypot(T[0], T[2]); yw = a + angDiff(Math.atan2(-T[0], -T[2]), a) * f; pt = Math.atan2(T[1], l) * f; fov = kf(t, .2, .42, 1.1, .5, 2.2, .72); }
    // náraz zatřese kamerou
    for (let i = 0; i < (V.tres || []).length; i += 2) { const v = t - V.tres[i]; if (v > 0 && v < .6) { const a = V.tres[i + 1] * Math.exp(-v * 8) * Math.min(1, v * 40); pt += Math.sin(v * 46) * .009 * a; yw += Math.sin(v * 37 + 1) * .005 * a; } }
    G.cam = { m: M4.trs(...C, 1, 1, 1, pt, yw, 0), fov, off: kf(T, 3.1, 0, 4.6, -.5) }; R.frame(G.cam, G.t, () => { drawWorldDyn(G.t); this.world(q, p, t, A); }, null); e.poz = null; return true;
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
    if (o.go > .2) Mod.draw('prst', M4.mul(sk[12], M4.trs(0, 0, 0, 1.1, 1.1, 1.1)), WHITE3, 0, false); if (o.tw <= 0 && !o.pull) return; const H = sk[2], U = sk[1], F = M4.point(sk[12], 0, -.208, -.036), P = [0, 1, 2].map(i => lerp(H[12 + i] + U[4 + i] * o.pull * .17, F[i], o.go) + (i === 1 ? Math.sin(o.go * Math.PI) * .12 + (o.b || 0) * o.go * .03 : 0)), wob = o.go * .07;
    const base = o.pull > 0 ? M4.trs(...P, 1, 1, 1, Math.sin(o.spin * .31) * wob, e.yaw + (o.tw - .4 * (1 - o.pull)) * 1 + o.spin, Math.cos(o.spin * .27) * wob) : M4.mul(M4.trs(...P), M4.mul(rot3(H), M4.trs(0, 0, 0, 1, 1, 1, 0, Math.max(0, o.tw - .4), 0))), N = M4.mul(base, M4.trs(0, -.075 * o.go, 0, 1.07, 1.07, 1.07)), k = M4.mul(N, invM(H)); for (const i of [17, 18, 19]) sk[i] = M4.mul(k, sk[i]); sk[2] = N;
  },
  strings(sk, e, f) { // nitky od zápěstí, hlavy a kolen nahoru mimo obraz
    const c = hex(0xcfc6b0); for (const [i, y] of [[11, 0], [12, 0], [5, 0], [6, 0]]) { const m = sk[i], a = [m[12], m[13], m[14]], b = [e.x + (a[0] - e.x) * .6, e.y + 6, e.z + (a[2] - e.z) * .5], d = v3.sub(b, a), l = Math.hypot(...d), M = boneM(b, a, [0, 0, 1], 1); R.part('box', M, 0, -l / 2, 0, .0045 * f, l, .0045 * f, c, .25); }
  }
};
