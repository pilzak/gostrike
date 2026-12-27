// Hudba: jedna temná smyčka pro lobby i zápas, každé má svou hlasitost (cfg.mus, cfg.musg). Skladbu počítá tools/hudba.py.
'use strict';
const Music = {
  g: null, busy: false, L0: .5, LEN: 64,
  // prohlížeč pustí zvuk až po prvním kliknutí nebo klávese
  start() { Snd.start(); const c = Snd.ctx; if (!c || this.busy || this.g) return; this.busy = true;
    fetch('hudba.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).then(b => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = this.L0; s.loopEnd = this.L0 + this.LEN; g.gain.value = 0; s.connect(g); g.connect(c.destination); s.start(0, this.L0); this.g = g; this.tick(); }).catch(() => { this.busy = false; }); },
  want() { return document.hidden || !$('intro').hidden ? 0 : (G.mode === 'play' ? cfg.musg : cfg.mus) * (Hlaska.on ? .3 : 1); },
  tick() { const b = $('mus'); if (b) { b.ariaPressed = cfg.mus > 0; b.textContent = (cfg.mus > 0 ? '♪ ' : '✕ ') + tr('mus.b'); } if (this.g) { const v = this.want(); if (v !== this.v) { this.v = v; this.g.gain.setTargetAtTime(v, Snd.ctx.currentTime, .6); } } }
};
{
  const b = el('button', 'act'); b.type = 'button'; b.id = 'mus'; $('sbtn').append(b);
  b.onclick = () => { if (cfg.mus > 0) { cfg.musL = cfg.mus; cfg.mus = 0; } else cfg.mus = cfg.musL || .35; saveCfg(); const i = $('o_mus'); i.value = cfg.mus; $('v_mus').textContent = Math.round(cfg.mus * 100) + ' %'; Music.tick(); };
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => Music.start(), { passive: true });
  document.addEventListener('visibilitychange', () => Music.tick()); setInterval(() => Music.tick(), 400); Music.tick();
}
