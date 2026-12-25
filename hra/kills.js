// Animace za sérii: DOUBLE, TRIPLE a QUAD KILL a velké GOKILL! s logem a lebkou.
'use strict';
const GLY = { // písmena loga jako lomené tahy: [cesta, šířka]
  G: ['M102 15H34L15 34V106L34 125H84L102 107V84', 117], O: ['M34 15H84L102 34V106L84 125H34L15 106V34Z', 117], S: ['M102 15H34L15 34V51L34 70H84L102 88V106L84 125H12', 117], T: ['M2 15H112M57 15V140', 114], R: ['M15 140V15H84L102 34V57L84 76H15M58 74L97 142', 117], I: ['M15 0V140', 30], K: ['M15 0V140M103 -4L32 70L103 144', 113], E: ['M102 15H15V125H102M15 70H90', 107],
  D: ['M15 15H80L102 37V103L80 125H15Z', 117], U: ['M15 0V106L34 125H84L102 106V0', 117], B: ['M15 15H82L100 32V52L84 68H15M84 68L102 86V107L84 125H15V0', 117], L: ['M15 0V125H98', 102], P: ['M15 140V15H84L102 34V63L84 82H15', 117], Q: ['M34 15H84L102 34V106L84 125H34L15 106V34ZM62 84L112 140', 121], A: ['M15 140V38L38 15H79L102 38V140M15 88H102', 117], '!': ['M15 0V92M15 110V140', 30], ' ': ['', 34]
};
const NSVG = 'http://www.w3.org/2000/svg', BOLTP = 'M128 44L74 58L84 71L44 97L104 86L93 72Z';
let glyN = 0;
function wordSvg(txt, cols, acc) { // cols: barva pro každé písmeno
  let x = 0, o = ''; [...txt].forEach((c, i) => { const [d, w] = GLY[c]; o += `<g transform="translate(${x} 0)"><path d="${d}" fill="none" stroke="#10191d" stroke-width="46" stroke-miterlimit="4"/></g>`; x += w + (c === 'G' && acc ? 26 : 14); }); const W = x; x = 0;
  [...txt].forEach((c, i) => { const [d, w] = GLY[c]; o += `<g transform="translate(${x} 0)"><path d="${d}" fill="none" stroke="${cols(i)}" stroke-width="30" stroke-miterlimit="6"/>${c === 'G' && acc ? `<path d="${BOLTP}" fill="${acc}"/>` : ''}${c === 'O' && acc ? `<path d="M58.5 40V58M58.5 82V100M40 70H49M68 70H77" stroke="${acc}" stroke-width="8"/>` : ''}</g>`; x += w + (c === 'G' && acc ? 26 : 14); });
  const id = 'gl' + ++glyN; return `<svg xmlns="${NSVG}" viewBox="-14 -12 ${W + 62} 164"><defs><clipPath id="${id}"><rect x="-20" y="-9" width="${W + 40}" height="158"/></clipPath></defs><g transform="translate(32 0) skewX(-13)" clip-path="url(#${id})">${o}</g></svg>`;
}
const SKULL = '<path d="M60 6C26 6 8 30 8 58C8 74 14 84 24 92L27 110H93L96 92C106 84 112 74 112 58C112 30 94 6 60 6Z" fill="#f6efe0" stroke="#10191d" stroke-width="6" stroke-linejoin="round"/><path d="M24 56L52 62L46 80L30 80Z M96 56L68 62L74 80L90 80Z" fill="#10191d"/><path d="M60 78L52 92H68Z" fill="#10191d"/><path d="M33 112H87L83 134H37Z" fill="#f6efe0" stroke="#10191d" stroke-width="6" stroke-linejoin="round"/><path d="M47 112V132M60 112V133M73 112V132" stroke="#10191d" stroke-width="5"/>';
const BONEP = '<g fill="#f6efe0" stroke="#10191d" stroke-width="6" stroke-linejoin="round"><path d="M-104 -9H104C100 -26 122 -32 128 -18C146 -20 146 2 132 2C146 6 142 24 126 20C120 32 100 26 104 9H-104C-100 26 -120 32 -126 20C-142 24 -146 6 -132 2C-146 2 -146 -20 -128 -18C-122 -32 -100 -26 -104 -9Z"/></g>';
const skullSvg = () => `<svg xmlns="${NSVG}" viewBox="0 0 120 140">${SKULL}</svg>`, bonesSvg = () => `<svg xmlns="${NSVG}" viewBox="-170 -120 340 240"><g transform="translate(0 28) rotate(24)"><g class="bl">${BONEP}</g></g><g transform="translate(0 28) rotate(-24)"><g class="br">${BONEP}</g></g><g transform="translate(-66 -96) scale(1.1)"><g class="sk">${SKULL}</g></g></svg>`;
const MK = { 2: ['DOUBLE KILL', '#ffd34d', 2200], 3: ['TRIPLE KILL', '#ff9a3d', 2500], 4: ['QUAD KILL', '#ff5a3a', 2900] };
let mkT = 0;
function killFx(n) { // n: 2 až 4 série, 5 = GOKILL!
  const E = $('mk'); if (!E) return; clearTimeout(mkT); E.hidden = true; E.className = 'm' + n; let h;
  const rays = k => `<div class="rays">${Array.from({ length: k }, (_, i) => `<i style="transform:rotate(${i * 360 / k}deg)"><s style="animation-delay:${(i % 4) * 40}ms"></s></i>`).join('')}</div>`;
  if (n < 5) { const [t, c] = MK[n], f = t.indexOf(' '); h = `${rays(n * 6)}<div class="sks">${Array.from({ length: n }, (_, i) => `<span style="animation-delay:${120 + i * 150}ms">${skullSvg()}</span>`).join('')}</div><div class="wd">${wordSvg(t, i => i < f ? c : '#f6efe0')}</div>`; }
  else h = `<div class="fl"></div>${rays(28)}<div class="lg">${wordSvg('GOSTRIKE', i => i < 2 ? '#ff6a45' : '#f6efe0', '#f6b81f')}</div><div class="bn">${bonesSvg()}</div><div class="wd">${wordSvg('GOKILL!', i => i < 2 ? '#ff6a45' : '#f6b81f', '#f6efe0')}</div>${Array.from({ length: 22 }, (_, i) => `<b class="sp" style="--a:${i * 16.4 + rnd(12)}deg;--d:${rnd(120, 330) | 0}px;animation-delay:${rnd(.2, .8).toFixed(2)}s;background:${['#f6b81f', '#ff6a45', '#fff3cf'][i % 3]}"></b>`).join('')}`;
  E.innerHTML = h; void E.offsetWidth; E.hidden = false; mkT = setTimeout(() => { E.hidden = true; E.textContent = ''; }, n < 5 ? MK[n][2] : 4300);
  Snd.play('mk' + n, Snd.say('mk' + n, 1.5) ? .4 : .9); G.shake = Math.min(1.2, G.shake + [0, 0, .15, .25, .4, .8][n]);
}
