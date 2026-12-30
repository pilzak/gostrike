#!/usr/bin/env python3
# Logo GOSTRIKE: z jedné sady tahů skládá kresbu do stránky (SVG) i obrysy pro 3D úvod.
# Po změně tvaru: python3 tools/logo.py  (přepíše hra/index.html, hra/kills.js a hra/intro.js)
import math, json, re, os
H = 7.5  # půl tloušťky tahu
OX = 176  # střed písmene O, kde je zaměřovač
SVG = [(0, 'M98 7.5H50A42.5 42.5 0 0 0 50 92.5H78.5A14 14 0 0 0 92.5 78.5V52H56'), (256, 'M95 7.5H28.75A21.25 21.25 0 0 0 28.75 50H71.25A21.25 21.25 0 0 1 71.25 92.5H5'), (377, 'M0 7.5H100M50 7.5V100'), (503, 'M7.5 100V7.5H68A22.5 22.5 0 0 1 68 52.5H30'), (624, 'M7.5 0V100'), (667, 'M7.5 0V100'), (782, 'M0 7.5H88M0 50H76M0 92.5H88')]
FILL = 'M568 60H585.6L609 100H591.4ZM752 0H773.2L714.1 50L773.2 100H752L692 50Z'

def svg(attr=''):
    d = ''.join(f'<path transform="translate({x} 0)" d="{p}"/>' if x else f'<path d="{p}"/>' for x, p in SVG)
    q = ''.join(f'<path d="M{OX+42.36:g} {50-3.4:g}A42.5 42.5 0 0 0 {OX+3.4:g} 7.64" transform="rotate({a} {OX} 50)"/>' for a in (0, 90, 180, 270))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 870 100"{attr}><g fill="none" stroke="#f4f2fb" stroke-width="15">{d}</g><path fill="#f4f2fb" d="{FILL}"/><g class="lo" fill="none" stroke="#9a7bff" stroke-width="15">{q}</g><circle cx="{OX}" cy="50" r="10" fill="#9a7bff"/></svg>'

def arc(cx, cy, r, a0, a1, n=None):
    n = n or max(6, int(abs(a1 - a0) / 5)); return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
rect = lambda x, y, w, h: [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
G = [(98, 0)] + arc(50, 50, 50, 270, 90, 40) + arc(78.5, 78.5, 21.5, 90, 0) + [(100, 44.5), (56, 44.5), (56, 59.5), (85, 59.5)] + arc(78.5, 78.5, 6.5, 0, 90) + arc(50, 50, 35, 90, 270, 40) + [(98, 15)]
S = [(95, 0)] + arc(28.75, 28.75, 28.75, 270, 90, 30) + arc(71.25, 71.25, 13.75, -90, 90, 20) + [(5, 85), (5, 100)] + arc(71.25, 71.25, 28.75, 90, -90, 30) + arc(28.75, 28.75, 13.75, 90, 270, 20) + [(95, 15)]
T = [(0, 0), (100, 0), (100, 15), (57.5, 15), (57.5, 100), (42.5, 100), (42.5, 15), (0, 15)]
R = [(0, 100), (0, 0)] + arc(68, 30, 30, -90, 73, 26) + [(106, 100), (88.4, 100), (65, 60), (30, 60), (30, 45)] + arc(68, 30, 15, 90, -90, 20) + [(15, 15), (15, 100)]
K = [(85, 0), (106.2, 0), (47.1, 50), (106.2, 100), (85, 100), (25, 50)]
LET = [(0, 0, [G]), (2, 256, [S]), (3, 377, [T]), (4, 503, [R]), (5, 624, [rect(0, 0, 15, 100)]), (6, 667, [rect(0, 0, 15, 100), K]), (7, 782, [rect(0, 0, 88, 15), rect(0, 42.5, 76, 15), rect(0, 85, 88, 15)])]
cut = lambda x: 73 - (x + 60) * 46 / 1015  # šikmý řez čepelí

def split(P):  # rozdělí obrys přímkou řezu na kusy nad a pod ní
    f = [p[1] - cut(p[0]) for p in P]; f = [v if abs(v) > 1e-6 else 1e-6 for v in f]
    if min(f) > 0 or max(f) < 0: return [(1 if f[0] < 0 else 0, P)]
    Q, X = [], []
    for i, p in enumerate(P):
        q, a, b = P[(i + 1) % len(P)], f[i], f[(i + 1) % len(P)]; Q.append((p, a > 0, None))
        if (a > 0) != (b > 0): u = a / (a - b); c = (p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u); X.append(c); Q.append((c, None, len(X) - 1))
    order = sorted(range(len(X)), key=lambda i: X[i][0]); pair = {}
    for i in range(0, len(order), 2): pair[order[i]] = order[i + 1]; pair[order[i + 1]] = order[i]
    at = {q[2]: i for i, q in enumerate(Q) if q[2] is not None}; out = []
    for side in (True, False):
        todo = {k for k in at if Q[(at[k] + 1) % len(Q)][1] is side or (Q[(at[k] + 1) % len(Q)][1] is None and False)}
        while todo:
            k0 = k = min(todo); r = []
            while True:
                todo.discard(k); r.append(X[k]); i = (at[k] + 1) % len(Q)
                while Q[i][2] is None: r.append(Q[i][0]); i = (i + 1) % len(Q)
                r.append(X[Q[i][2]]); k = pair[Q[i][2]]
                if k == k0: break
            out.append((0 if side else 1, r))
    return out
rnd = lambda P, x: [[round(a + x, 2), round(b, 2)] for a, b in P]
def area(P): return abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))) / 2
cele, pul = [], []
for l, x, Ps in LET:
    for P in Ps:
        cele.append({'l': l, 'r': [rnd(P, x)]}); s = split([(a + x, b) for a, b in P]); assert abs(sum(area(p) for _, p in s) - area(P)) < 1e-3, l
        pul += [{'l': l, 't': t, 'r': [rnd(p, 0)]} for t, p in s]
g = math.degrees(3.4 / 42.5); o = [rnd(arc(0, 0, 50, g, 90 - g, 20) + arc(0, 0, 35, 90 - g, g, 20), 0)]
if __name__ == '__main__':
    D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hra'); j = lambda v: json.dumps(v, separators=(',', ':'))
    def sub(f, a, b):
        p = os.path.join(D, f); s = open(p, encoding='utf-8').read(); n, k = re.subn(a, lambda m: b, s, flags=re.S); assert k == 1, (f, k); open(p, 'w', encoding='utf-8').write(n)
    sub('index.html', r'(?<=<h1 id="logo">).*?(?=</h1>)', svg(' role="img" aria-label="GOSTRIKE"')); sub('index.html', r'(?<=<div id="load">).*?(?=<p data-i="loading">)', svg(' aria-hidden="true"'))
    sub('kills.js', r'(?<=const LOGO = `).*?(?=`;)', svg(' role="img" aria-label="GOSTRIKE"')); sub('intro.js', r'(?<=\nconst LOGO3 = ).*?(?=;\n)', j(pul)); sub('intro.js', r'(?<=\nconst LOGO3C = ).*?(?=, LOGO3O = )', j(cele)); sub('intro.js', r'(?<=, LOGO3O = ).*?(?=;\n)', j(o))
