// Denní a týdenní mise. Vybírají se podle data, takže je mají všichni stejné; postup a vybrané odměny jsou v profilu (pf.mis).
// Druhy: k vyřazení, hs do hlavy, as asistence, sn odstřelovačka, sec sekundární, ml nablízko, d3 trojité, go GOKILL!, dm poškození, tm minuty, m zápasy, win výhry
'use strict';
const MIS = { // [odměna, možnosti [druh, cíl]]; jeden řádek = jedna mise, od nejlehčí
  d: [[500, [['k', 15], ['m', 2], ['tm', 15], ['as', 5]]], [1000, [['hs', 8], ['sec', 8], ['dm', 3000], ['sn', 8], ['ml', 5]]], [1500, [['win', 2], ['k', 50], ['d3', 3], ['go', 3], ['hs', 15]]]],
  w: [[3000, [['k', 150], ['tm', 120], ['as', 40]]], [5000, [['sn', 50], ['ml', 35], ['hs', 60], ['sec', 50]]], [7000, [['dm', 30000], ['d3', 15], ['m', 20]]], [10000, [['win', 12], ['go', 20], ['k', 400]]]]
};
const MIS_MATCH = 240; // zápas se počítá, když v něm hráč aspoň 4 minuty opravdu hrál
const misDay = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, misNow = g => g === 'd' ? misDay() : Math.floor((misDay() + 3) / 7); // den 4 (5. 1. 1970) bylo pondělí
const misEnd = g => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (g === 'd' ? 1 : (8 - d.getDay()) % 7 || 7)) - d; };
// mise pro dané období: každý den se možnosti posunou o jednu, stejný druh se v jednom období neopakuje
function misList(g, n) { const used = new Set(); return MIS[g].map(([c, o], i) => { let j = (n + i) % o.length; while (used.has(o[j][0])) j = (j + 1) % o.length; used.add(o[j][0]); return { c, k: o[j][0], n: o[j][1] }; }); }
const misNew = (g, n = misNow(g)) => ({ n, p: MIS[g].map(() => 0), c: MIS[g].map(() => 0) });
function cleanMis(o) { const r = {}; for (const g in MIS) { const q = o?.[g], m = r[g] = misNew(g, Number.isInteger(q?.n) ? q.n : undefined); if (q && Number.isInteger(q.n)) for (const i in m.p) { m.p[i] = Number.isFinite(q.p?.[i]) ? Math.max(0, q.p[i]) : 0; m.c[i] = q.c?.[i] ? 1 : 0; } } return r; }
// dva počítače u jednoho účtu: novější období vyhrává, ve stejném platí vyšší postup a co je vybrané, zůstane vybrané
const misMerge = (a, b) => { const r = {}; for (const g in MIS) { const x = a[g], y = b[g]; r[g] = x.n !== y.n ? (x.n > y.n ? x : y) : { n: x.n, p: x.p.map((v, i) => Math.max(v, y.p[i])), c: x.c.map((v, i) => v || y.c[i]) }; } return r; };
// nové období: splněné a nevybrané odměny se připíšou samy, ať o ně nikdo nepřijde
function misRoll() {
  let sum = 0, ch = false; for (const g in MIS) { const m = pf.mis[g], n = misNow(g); if (n === m.n || m.n === n + 1) continue; misList(g, m.n).forEach((q, i) => { if (!m.c[i] && m.p[i] >= q.n) sum += q.c; }); pf.mis[g] = misNew(g, n); ch = true; }
  if (sum) { pf.coins += sum; note(tr('mis.auto', nf(sum))); } if (ch) savePf(); return ch;
}
let misT = 0;
function misAdd(o) {
  misRoll(); let ch = false; for (const g in MIS) { const m = pf.mis[g]; misList(g, m.n).forEach((q, i) => { const v = +o[q.k] || 0; if (v <= 0 || m.p[i] >= q.n) return; m.p[i] = Math.min(q.n, m.p[i] + v); ch = true; if (m.p[i] >= q.n) { clearTimeout(misT); misT = setTimeout(() => { const s = tr('mis.' + q.k) + ' · ' + tr('coins', nf(q.c)); if (G.mode === 'play') banner(tr('mis.done'), s); else note(tr('mis.done') + ' ' + s); Snd.play('lvl', .8); }, 1500); } }); }
  if (ch) { store.set('pf', pf); misUi(); }
}
const misReady = () => Object.keys(MIS).reduce((a, g) => a + misList(g, pf.mis[g].n).filter((q, i) => !pf.mis[g].c[i] && pf.mis[g].p[i] >= q.n).length, 0);
function misClaim(g, i, n) { misRoll(); const m = pf.mis[g], q = misList(g, m.n)[i]; if (m.n !== n || m.c[i] || m.p[i] < q.n) return misUi(); m.c[i] = 1; pf.coins += q.c; savePf(); Snd.start(); Snd.play('kill', .8); note(tr('coins', nf(q.c))); misUi(); }
const misKill = (w, head, go) => misAdd({ k: 1, hs: head ? 1 : 0, sn: ARMS.snip.some(a => a.w === w) ? 1 : 0, sec: ARMS.sec.some(a => a.w === w) ? 1 : 0, ml: ARMS.melee.some(a => a.w === w) ? 1 : 0, d3: G.multi === 3 ? 1 : 0, go: go ? 1 : 0 });
const misMatch = (st, win) => misAdd({ dm: st.dm, tm: st.tm / 60, m: st.tm >= (armsOn() ? 60 : MIS_MATCH) ? 1 : 0, win: win ? 1 : 0 });
function misUi() {
  const r = misReady(), I = $('misn'); navBadge(); I.hidden = !r; I.textContent = r; if (G.mode !== 'menu' || L.tab !== 'mis') return; const B = $('tmis'); B.textContent = '';
  for (const g in MIS) {
    const m = pf.mis[g], e = Math.max(0, misEnd(g) / 6e4), d = Math.floor(e / 1440), h = Math.floor(e % 1440 / 60), H = el('div', 'shead'); H.append(el('h2', '', tr('mis.' + (g === 'd' ? 'day' : 'week'))), el('span', 'mute', tr(d ? 'mis.ind' : 'mis.inh', d || h, d ? h : Math.floor(e % 60)))); B.append(H);
    misList(g, m.n).forEach((q, i) => {
      const ok = m.p[i] >= q.n, C = el('div', 'mis' + (m.c[i] ? ' got' : ok ? ' ok' : '')), t = el('div', 'mt'), b = el('span', 'bar'), f = el('i'), x = el('div', 'mb'); t.append(el('b', '', tr('mis.' + q.k)), el('b', 'coin', '+' + nf(q.c))); f.style.width = m.p[i] / q.n * 100 + '%'; b.append(f);
      if (ok && !m.c[i]) { const a = el('button', 'act gold', tr('mis.take')); a.type = 'button'; a.onclick = () => misClaim(g, i, m.n); x.append(a); } else x.append(b, el('span', '', m.c[i] ? tr('mis.got') : nf(Math.floor(m.p[i])) + ' / ' + nf(q.n))); C.append(t, x); B.append(C);
    });
  }
  B.append(el('p', 'mute', tr('mis.info')));
}
setInterval(() => { if (G.mode === 'menu' && (misRoll() || L.tab === 'mis')) misUi(); }, 30000);
