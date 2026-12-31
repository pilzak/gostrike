// Dotykové ovládání: levý palec chodí, pravý míří, tlačítka střílejí, skáčou a mění zbraně. Zapne se samo při prvním dotyku, myš ho zase vypne.
'use strict';
const Dotyk = {
  on: matchMedia('(pointer:coarse)').matches, P: new Map(), R: 54,
  set(v) { if (this.on === v) return; this.on = v; this.dom(); },
  dom() { document.body.classList.toggle('dotyk', this.on); if (!this.on) this.pust(); if (typeof R !== 'undefined' && R) setQ(); },
  // místo zamčení myši: celá obrazovka a otočení na šířku, kde to telefon dovolí
  lock() {
    freeLook = true; const d = document.documentElement;
    if (!document.fullscreenElement) try { d.requestFullscreen?.({ navigationUI: 'hide' })?.then?.(() => screen.orientation?.lock?.('landscape')?.catch?.(() => { }), () => { }); } catch { }
  },
  konec() { this.pust(); if (!this.on) return; try { screen.orientation?.unlock?.(); } catch { } try { if (document.fullscreenElement) document.exitFullscreen()?.catch?.(() => { }); } catch { } },
  pust() { this.P.clear(); keys.jx = keys.jy = 0; keys.fire = keys.Space = keys.ShiftLeft = false; const p = $('dpaka'); if (p) p.className = ''; document.querySelectorAll('#dotyk .dole').forEach(b => b.classList.remove('dole')); },
  // když je zaměřovač na viditelném soupeři, míření se zpomalí, aby šel palcem udržet; samo nemíří
  brzda() {
    const e = G.me, m = G.cam?.m; if (!m) return 1; const o = [m[12], m[13], m[14]];
    for (const v of G.ents.values()) { if (v === e || !v.alive || !foes(e, v)) continue; const x = v.x - o[0], y = v.y + 1.1 - o[1], z = v.z - o[2], d = Math.hypot(x, y, z); if (d < 1.5 || d > 70) continue; const h = Math.hypot(x, z), a = Math.abs(angDiff(Math.atan2(-x, -z), e.yaw)) * h, b = Math.abs(Math.atan2(y, h) - e.pitch) * d; if (a < .75 + d * .012 && b < 1.15 && World.los(o, [v.x, v.y + 1.3, v.z])) return .5; } return 1;
  },
  mir(dx, dy) {
    const e = G.me; if (!inGame() || !e?.alive) return; const s = .0052 * cfg.sens * (e.zoom ? .32 : 1) * this.brzda(), c = v => clamp(v, -160, 160);
    e.yaw -= c(dx) * s; e.pitch = clamp(e.pitch - c(dy) * s * .85, -1.54, 1.54); V.sx = clamp(V.sx + dx * .0006, -.08, .08); V.sy = clamp(V.sy + dy * .0006, -.08, .08);
  },
  paka(q, x, y) {
    let dx = x - q.x0, dy = y - q.y0, l = Math.hypot(dx, dy); const R_ = this.R; if (l > R_ * 1.7) { const k = 1 - R_ * 1.7 / l; q.x0 += dx * k; q.y0 += dy * k; dx = x - q.x0; dy = y - q.y0; l = R_ * 1.7; } // páka jede za palcem
    const m = Math.min(1, l / R_), a = m < .16 ? 0 : (m - .16) / .84, n = l || 1; keys.jx = dx / n * a; keys.jy = -dy / n * a; const b = keys.ShiftLeft = l > R_ * 1.25 && keys.jy > .72;
    const p = $('dpaka'); p.className = 'je' + (b ? ' beh' : ''); p.style.transform = `translate(${q.x0}px,${q.y0}px)`; p.firstChild.style.transform = `translate(${dx / n * Math.min(l, R_)}px,${dy / n * Math.min(l, R_)}px)`;
  },
  akce(k, dolu) {
    const e = G.me; if (k === 'fire') { keys.fire = dolu; if (dolu) keys.click = true; return; } if (k === 'jump') { keys.Space = dolu; return; } if (!dolu || !e?.alive || !inGame()) return;
    if (k === 'rel') reload(e); if (k === 'aim') { if (WPN[e.w].arc) keys.heavy = true; else e.zoom = WPN[e.w].zoom ? !e.zoom : false; }
  },
  tick() { // co zrovna držená zbraň umí
    if (!this.on) return; const e = G.me, W = WPN[e.w], a = $('d_aim'), r = $('d_rel'); a.hidden = !(W.zoom || W.arc); a.classList.toggle('uder', !!W.arc); a.classList.toggle('ma', !!e.zoom); r.hidden = !W.mag; r.classList.toggle('ma', !!W.mag && e.mag[e.w] <= W.mag * .25 && !(e.rel > 0)); $('d_fire').classList.toggle('uder', !!W.arc);
  },
  popis() { for (const [i, k] of [['d_fire', 'd.fire'], ['d_jump', 'd.jump'], ['d_rel', 'd.rel'], ['d_aim', 'd.aim'], ['d_menu', 'pause'], ['d_sk', 'd.score'], ['d_chat', 'd.chat']]) $(i).setAttribute('aria-label', tr(k)); $('otoc').lastChild.textContent = tr('d.turn'); },
  init() {
    const I = { fire: '<circle cx="12" cy="12" r="6.500"/><path d="M12 1.500v5M12 17.500v5M1.500 12h5M17.500 12h5"/>', jump: '<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>', rel: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 2.500V7h-4.500"/>', aim: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M3.500 12h17"/>', menu: '<path d="M8.500 5v14M15.500 5v14"/>', sk: '<path d="M5 20v-8M12 20V4M19 20v-5"/>', chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>' };
    const btn = k => { const b = el('button'); b.type = 'button'; b.id = 'd_' + k; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`; return b; };
    const o = el('div'), pole = el('div'), p = el('div'); o.id = 'dotyk'; pole.id = 'dpole'; p.id = 'dpaka'; p.append(el('i')); o.append(pole, p, ...['fire', 'jump', 'rel', 'aim'].map(btn)); $('hud').insertBefore(o, $('top')); const m = el('div'); m.id = 'dmenu'; m.append(...['menu', 'sk', 'chat'].map(btn)); $('hud').append(m);
    const t = el('div'); t.id = 'otoc'; t.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="21" y="8" width="22" height="40" rx="4"/><path d="M10 40a24 24 0 0 0 15 15M10 40l-2 8M10 40l8 2"/></svg>'; t.append(el('p')); document.body.append(t);
    // prohlížeč po dotyku posílá i falešnou myš, ta by pustila spoušť
    for (const x of [o, $('bar')]) for (const n of ['touchstart', 'touchend']) x.addEventListener(n, ev => ev.preventDefault(), { passive: false });
    const dolu = (ev, k) => { if (ev.pointerType === 'mouse') return; G.act = now(); Snd.ctx?.state === 'suspended' && Snd.start(); const w = innerWidth, L = k === 'pole' && ev.clientX < w * .42; if (L && [...this.P.values()].some(q => q.k === 'paka')) return; const q = { k: L ? 'paka' : k, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY }; try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { } this.P.set(ev.pointerId, q); if (L) this.paka(q, q.x, q.y); else if (k !== 'pole') { ev.currentTarget.classList.add('dole'); this.akce(k, true); } };
    const hyb = ev => { const q = this.P.get(ev.pointerId); if (!q) return; G.act = now(); if (q.k === 'paka') this.paka(q, ev.clientX, ev.clientY); else this.mir(ev.clientX - q.x, ev.clientY - q.y); q.x = ev.clientX; q.y = ev.clientY; };
    const pryc = ev => { const q = this.P.get(ev.pointerId); if (!q) return; this.P.delete(ev.pointerId); if (q.k === 'paka') { keys.jx = keys.jy = 0; keys.ShiftLeft = false; p.className = ''; } else if (q.k !== 'pole') { ev.currentTarget.classList.remove('dole'); this.akce(q.k, false); } };
    for (const [x, k] of [[pole, 'pole'], ...['fire', 'jump', 'rel', 'aim'].map(k => [$('d_' + k), k])]) { x.addEventListener('pointerdown', ev => dolu(ev, k)); x.addEventListener('pointermove', hyb); x.addEventListener('pointerup', pryc); x.addEventListener('pointercancel', pryc); }
    $('bar').addEventListener('pointerdown', ev => { const b = ev.target.closest('b'), e = G.me; if (!b || ev.pointerType === 'mouse' || !inGame() || !e?.alive) return; G.act = now(); setW(+b.dataset.w); });
    $('d_menu').onclick = () => pause(true); $('d_sk').onclick = () => { G.board = !G.board; }; $('d_chat').onclick = () => { if (!inGame()) return; this.pust(); G.chatting = true; $('say').hidden = false; $('say').focus(); }; $('say').addEventListener('blur', () => { if (this.on && G.chatting) endChat(); });
    addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') this.set(true); }, true); for (const n of ['pointerdown', 'pointermove']) addEventListener(n, ev => { if (ev.pointerType === 'mouse' && (ev.movementX || ev.movementY || n === 'pointerdown')) this.set(false); }, true);
    addEventListener('click', () => { if (Snd.ctx?.state === 'suspended') Snd.start(); }, true); // telefony pustí zvuk až po klepnutí
    addEventListener('blur', () => this.pust()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.on) this.pust(); });
    if (this.on && !store.get('dq', 0)) { store.set('dq', 1); cfg.q = Math.min(cfg.q, 1); saveCfg(); } // telefon začíná na střední grafice, dál si ji hra nebo hráč upraví
    this.popis(); this.dom();
  }
};
Dotyk.init();
