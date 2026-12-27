"""Složí temnou hudbu do lobby a zápasu: hra/hudba.mp3. Vše je spočítané tady, nic není převzaté.
Smyčka 64 s; všechny ozvěny se počítají dokola, takže konec plynule navazuje na začátek."""
import os, subprocess
import numpy as np
SR, LEN = 44100, 64; N = SR * LEN; rng = np.random.default_rng(1313); t = np.arange(N) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, lo=None, hi=None, o=2):
    f = np.fft.rfftfreq(N, 1 / SR); X = np.fft.rfft(x); g = np.ones(len(f))
    if lo: g /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * o))
    if hi: g /= np.sqrt(1 + (f / hi) ** (2 * o))
    return np.fft.irfft(X * g, N)
def add(buf, x, at, v=1.): i = int(at * SR) % N; idx = (i + np.arange(len(x))) % N; np.add.at(buf, idx, x * v)
def hall(x, d, hi, seed):
    r = np.random.default_rng(seed); h = r.standard_normal(N) * np.exp(-t * d); h[int(8 / d * SR):] = 0; h = filt(h, 90, hi); h /= np.sqrt((h ** 2).sum()); return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), N)
def snap(f): return round(f * LEN) / LEN   # celý počet kmitů ve smyčce
# d moll, frygicky laděná: Dm | B | Gm | Es–A, dvakrát
CH = [[38, 50, 53, 57], [34, 50, 53, 58], [31, 50, 55, 58], [33, 49, 52, 57]] * 2; CH[6] = [39, 51, 55, 58]
env8 = lambda i: np.clip(np.minimum((t - i * 8 + 2.2) % LEN, 1e9), 0, None)
pad = np.zeros((2, N)); choir = np.zeros((2, N)); bass = np.zeros(N)
for i, c in enumerate(CH):
    u = (t - i * 8 + 1.6) % LEN; e = np.clip(u / 3.0, 0, 1) * np.clip((11.0 - u) / 3.2, 0, 1); e = e * e * (3 - 2 * e)
    for k, m in enumerate(c):
        for d in range(5):
            f = snap(hz(m) * 2 ** ((d - 2) * 6.5 / 1200)); ph = rng.random() * 6.28; s = np.zeros(N)
            for h in range(1, 13):
                if f * h < 2600: s += np.sin(2 * np.pi * f * h * t + ph * h) / h ** 1.25
            p = (d / 4 - .5) * .9 * (1 if k % 2 else -1) + .5; w = e * (.30 if k == 0 else .17); pad[0] += s * w * np.cos(p * 1.57); pad[1] += s * w * np.sin(p * 1.57)
    for m in c[1:]:  # vzdálený sbor: tón přes samohlásku „ó“
        for d in range(4):
            vib = 2 ** (np.sin(2 * np.pi * snap(4.6 + d * .3) * t + d) * .11 / 12); f = hz(m + 12) * 2 ** ((d - 1.5) * 9 / 1200); s = sum(np.sin(2 * np.pi * np.cumsum(f * vib) / SR * h + d * h) * a for h, a in ((1, 1), (2, .55), (3, .22), (4, .07))); choir[d % 2] += s * e * .05
    s = np.sin(2 * np.pi * snap(hz(c[0])) * t) + .35 * np.sin(2 * np.pi * snap(hz(c[0]) * 2) * t); bass += s * e * .55
breath = .78 + .22 * np.sin(2 * np.pi * t / 16)
pad = np.stack([filt(q, 55, 620, 1) * breath + filt(q, 500, 2100, 1) * .22 * (1 - breath) * 2.2 for q in pad])
# srdce: dva tlumené údery každé čtyři vteřiny, ve druhé půlce hustěji
drum = np.zeros(N)
def kick(v, f0=72, f1=33, L=.9): q = np.arange(int(L * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-q * 16); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-q * 5.5) * np.minimum(1, q / .004) * v
for b in range(16):
    add(drum, kick(1), b * 4); add(drum, kick(.55), b * 4 + .42)
    if b >= 8: add(drum, kick(.5), b * 4 + 2); 
    if b % 4 == 3: [add(drum, kick(.28 + .1 * k, 96, 48, .5), b * 4 + 3 + k * .25) for k in range(4)]
# zvonivý motiv s dlouhou ozvěnou
bell = np.zeros((2, N))
def bl(m, v): q = np.arange(int(5 * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * r * q) * a * np.exp(-q * d) for r, a, d in ((1, 1, 1.1), (2.01, .5, 1.8), (2.98, .28, 2.6), (4.17, .16, 3.8), (5.4, .09, 5))) * np.minimum(1, q / .006) * v
MOT = [(0, 74), (1.5, 77), (3, 76), (4, 69), (8, 74), (9.5, 77), (11, 82), (12, 81), (16, 79), (17.5, 77), (19, 74), (20, 70), (24, 73), (25.5, 76), (27, 73), (28, 69)]
for r in range(2):
    for k, (a, m) in enumerate(MOT):
        if r == 0 and k % 4 == 2: continue
        if r and 16 <= a < 24: m = {79: 79, 77: 75, 74: 74, 70: 67}[m]
        x = bl(m - 12, .5) + bl(m, .22); p = .3 + .4 * (k % 2); add(bell[0], x, r * 32 + a, 1 - p); add(bell[1], x, r * 32 + a, p)
# kov v dálce, vítr a nádechy před změnou akordu
amb = np.zeros((2, N)); nz = [filt(rng.standard_normal(N), 180, 900, 1) for _ in range(2)]
for c in range(2): amb[c] += nz[c] / nz[c].std() * .05 * (.55 + .45 * np.sin(2 * np.pi * t * 3 / 64 + c * 1.3))
for i in range(8):
    L = 3.2; q = np.arange(int(L * SR)) / SR; x = rng.standard_normal(len(q)) * (q / L) ** 3 * np.clip((L - q) / .05, 0, 1); b = np.zeros(N); add(b, x, i * 8 - L + 8); b = filt(b, 700, 4200, 1); amb += b * .10
    if i % 2: q = np.arange(int(4 * SR)) / SR; x = sum(np.sin(2 * np.pi * f * q + f) * np.exp(-q * (1.4 + j * .5)) for j, f in enumerate((211, 347, 518, 763, 1129))) * np.minimum(1, q / .01); add(amb[i // 2 % 2], x, i * 8 + 4, .045)
out = np.zeros((2, N))
for c in range(2):
    wet = hall(pad[c] * .16 + choir[c] * .8 + bell[c] * .55 + amb[c] * .5, .9, 3200, 10 + c) * .85 + hall(drum * .5, 1.8, 700, 20 + c) * .35
    out[c] = pad[c] * .24 + choir[c] * .35 + bell[c] * .22 + amb[c] + bass * .20 + filt(drum, 28, 400, 1) * .62 + wet
out = np.stack([filt(x, 30, 9000, 1) for x in out]); out /= np.sqrt((out ** 2).mean()); out = np.tanh(out * .17 * 1.25) / 1.05
print('RMS', np.sqrt((out ** 2).mean()).round(3), 'špička', np.abs(out).max().round(2), 'šev', np.abs(out[:, 0] - out[:, -1]).max().round(4), 'běžný krok', np.abs(np.diff(out[0])).max().round(4))
a, b = SR // 2, int(.7 * SR); x = np.concatenate([out[:, -a:], out, out[:, :b]], 1).T.astype('f4')
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../hra/hudba.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', p], input=x.tobytes(), check=True); print(os.path.getsize(p) // 1024, 'kB')
