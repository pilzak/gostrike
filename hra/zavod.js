// Arms Race: všichni začínají stejnou zbraní, každé vyřazení dá další. Poslední je zbraň nablízko a kdo s ní vyřadí soupeře, vyhrál.
// Úroveň = počet vyřazení (e.k), po síti proto nejde nic navíc. Kolo jinak běží podle hodin serveru jako v ostatních režimech.
'use strict';
const LADDER = [41, 45, 42, 22, 43, 19, 10, 12, 18, 27, 11, 40, 24, 28, 39], STUP = LADDER.length + 1;
const armsOn = () => G.mode === 'play' && srvOf(G.srv).arms;
const Zavod = {
  lvl: e => clamp(e.k, 0, STUP - 1),
  gun: (e, l) => l < LADDER.length ? LADDER[l] : e.mel,
  melee: w => !!WPN[w]?.range,
  // vyřazení nablízko navíc srazí soupeře o úroveň; na posledním stupni se počítá jen zbraň nablízko
  hit(k, v, w) { if (k.local && G.phase !== 'end' && (k.k < STUP - 1 || this.melee(w))) k.k++; if (v.local && this.melee(w) && v.k > 0 && v.k < STUP) v.k--; },
  // vítěz platí, jen když jsme ho v tomhle kole viděli i s nižší úrovní; jinak by se po začátku kola počítal starý stav ze sítě
  won() { let r = false; for (const e of G.ents.values()) if (e.k < STUP) e.low = true; else if (e.low) r = true; return r; },
  load(w) { if (cfg.q > 0) for (const k of Models.PARTS) if (k.match(/^w\d+/)?.[0] === 'w' + w && !Mod.fine.has(k) && !Mod.q.includes(k) && Mod.busy !== k) Mod.q.push(k); Mod.next(); },
  tick() {
    if (!armsOn() || !G.ready) return; if (G.st) G.st.ar = 1;
    for (const e of G.ents.values()) {
      if (!e.local) { e.lv = undefined; continue; } e.mel ??= e.lo[3]; const l = this.lvl(e), w = this.gun(e, l);
      if (e.lv !== l) {
        const up = e.lv === undefined ? 0 : l - e.lv; e.lv = l; e.lo = [w, w, w, e.mel]; e.mag[w] = WPN[w].mag || 0;
        if (e !== G.me) { e.w = w; e.rel = 0; e.burst = e.pend = null; continue; }
        if (e.alive) { setW(w); e.cool = Math.min(e.cool, .35); } e.w = w; V.lastW = w; e.rel = 0; e.zoom = false; buildBar(); this.load(w); this.load(this.gun(e, Math.min(l + 1, STUP - 1)));
        if (up && G.phase === 'play') { if (!(G.multi > 1 && up > 0)) banner(WPN[w].name, tr(l === STUP - 1 ? 'ar.last' : up > 0 ? 'ar.up' : 'ar.down', l + 1)); if (up > 0) Snd.play('lvl', .5); }
      }
      if (e.ammo[w] < WPN[w].amm) e.ammo[w] = WPN[w].amm; // zásoba nedojde, zásobníky se nabíjejí dál
    }
  },
  hud() {
    const B = $('arms'), on = armsOn() && G.phase !== 'end'; B.hidden = !on; if (!on) return; const l = this.lvl(G.me), s = LANG + ':' + l; if (B._s === s) return; B._s = s;
    if (B.children.length < 2) { const p = el('div', 'pips'); for (let i = 0; i < STUP; i++) p.append(el('i')); B.append(p, el('p')); }
    [...B.firstChild.children].forEach((q, i) => q.className = i < l ? 'done' : i === l ? 'now' : ''); B.lastChild.textContent = ''; B.lastChild.append(el('b', '', tr('ar.lv', l + 1, STUP)), el('span', '', l === STUP - 1 ? tr('ar.fin') : tr('ar.next', WPN[this.gun(G.me, l + 1)].name)));
  }
};
