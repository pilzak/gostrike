"""Zvuk úvodní animace: hudba složená výpočtem + hláška. python3 tools/intro.py <nahrávka.mp3> → hra/intro.mp3
Časy níž musí sedět s hra/intro.js (GO, SEK, DOPAD)."""
import os, subprocess, sys
import numpy as np
SR, LEN = 44100, 10.8; N = int(SR * LEN); t = np.arange(N) / SR; rng = np.random.default_rng(77)
VOICE, GO, SEK, DOPAD, ZAVER = 3.42, 4.60, 4.80, 5.02, 8.10
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, lo=None, hi=None, o=2):
    n = len(x); f = np.fft.rfftfreq(n * 2, 1 / SR); X = np.fft.rfft(x, n * 2); g = np.ones(len(f))
    if lo: g /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * o))
    if hi: g /= np.sqrt(1 + (f / hi) ** (2 * o))
    return np.fft.irfft(X * g, n * 2)[:n]
def add(b, x, at, v=1., pan=0.):
    i = int(at * SR); n = min(len(x), N - i)
    if n > 0: b[0, i:i + n] += x[:n] * v * np.cos((pan + 1) * np.pi / 4) * 1.41; b[1, i:i + n] += x[:n] * v * np.sin((pan + 1) * np.pi / 4) * 1.41
def hall(b, d, hi, seed, pre=.02):
    o = []; n = int(6.9 / d * SR)
    for c in range(2):
        h = np.random.default_rng(seed + c).standard_normal(n) * np.exp(-np.arange(n) / SR * d); h[:int(pre * SR)] = 0; h = filt(h, 120, hi); h /= np.sqrt((h ** 2).sum()); m = N + n; o.append(np.fft.irfft(np.fft.rfft(b[c], m) * np.fft.rfft(h, m), m)[:N])
    return np.stack(o)
seg = lambda L: np.arange(int(L * SR)) / SR
def saw(f, q, hmax=9000, tilt=1.):  # součet harmonických, bez ostrého šumu nahoře
    s = np.zeros(len(q)); p = rng.random(64) * 6.28
    for h in range(1, min(60, int(hmax / f)) + 1): s += np.sin(2 * np.pi * f * h * q + p[h]) / h ** tilt
    return s
def ens(m, L, voices=5, det=8, hmax=6000, tilt=1.): q = seg(L); return [saw(hz(m) * 2 ** ((k - (voices - 1) / 2) * det / 1200), q, hmax, tilt) for k in range(voices)]
def swell(q, a, r, L): return np.clip(q / a, 0, 1) ** 1.4 * np.clip((L - q) / r, 0, 1) ** 1.2
def drum(f0, f1, L, d, v=1., nz=.25): q = seg(L); f = f1 + (f0 - f1) * np.exp(-q * 22); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-q * d); s += filt(rng.standard_normal(len(q)), 60, 1400) * np.exp(-q * 38) * nz * 3; return np.tanh(s * 1.6) * v
dry, wet, vox = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
# --- napětí ---
L = 4.45
for m, v in ((26, .9), (38, .5), (45, .16)):
    for k, s in enumerate(ens(m, L, 5, 9, 1800, 1.15)):
        q = seg(L); g = swell(q, 2.6, .05, L); lo, hi = filt(s, 28, 150), filt(s, 28, 1300, 1); u = np.clip(q / L, 0, 1) ** 2.2; add(dry, (lo * (1 - u) + hi * u) * g, 0, v * .075, (k - 2) * .35)
for a in (.35, 1.40, 2.35, 3.15, 3.80): add(dry, drum(70, 36, 1., 7, 1, .10), a, .62); add(dry, drum(62, 34, .8, 9, 1, .08), a + .24, .36); add(wet, drum(70, 36, 1., 7, 1, .1), a, .18)
ost = [62, 62, 65, 62, 69, 62, 65, 62, 62, 62, 65, 62, 70, 69, 65, 64]
for i in range(27):  # smyčcové ostinato, které zesiluje a houstne
    a = 1.55 + i * .1075; u = i / 26; q = seg(.22); n = ost[i % 16]
    if a > 4.42: break
    for k, s in enumerate(ens(n, .22, 3, 12, 1500 + 5500 * u)): x = s * np.exp(-q * 17) * np.minimum(1, q / .006); add(dry, x, a, .020 + .055 * u ** 1.5, (k - 1) * .6 * (1 if i % 2 else -1)); add(wet, x, a, .012 + .03 * u, 0)
    if u > .5: add(dry, saw(hz(n - 12), q, 3000) * np.exp(-q * 14), a, .05 * u, 0)
for m in (62, 65, 69):  # sbor, který se zvedá
    for k, s in enumerate(ens(m, 3.3, 4, 14, 2600, 1.4)): q = seg(3.3); add(wet, filt(s, 250, 1500) * swell(q, 3.1, .08, 3.3), 1.15, .045, (k - 1.5) * .5)
q = seg(2.35); nzs = rng.standard_normal(len(q)); u = q / 2.35; r = sum(filt(nzs, c * .7, c * 1.4) * np.exp(-((u - p) / .22) ** 2) for c, p in ((400, .2), (900, .45), (2000, .68), (4500, .88), (8000, 1.02))); add(dry, r * u ** 2.2 * np.clip((2.35 - q) / .03, 0, 1), 2.10, .55); add(wet, r * u ** 2, 2.10, .2)
q = seg(1.9); f = 110 * 2 ** (q / 1.9 * 2.0); add(wet, np.sin(2 * np.pi * np.cumsum(f) / SR) * (q / 1.9) ** 2 * np.clip((1.9 - q) / .03, 0, 1), 2.55, .10)
# --- GO ---
for p in (-.35, .35): add(dry, drum(120, 44, 1.2, 6, 1, .5), GO, .55, p)
def braam(notes, at, L, v, bright, att=.02, rel=1.2):
    for m in notes:
        for k, s in enumerate(ens(m, L, 5, 11, bright, .95)): q = seg(L); x = np.tanh(s * .9) * swell(q, att, rel, L) * (.55 + .45 * np.exp(-q * 2.2)); add(dry, filt(x, 35, bright, 1), at, v, (k - 2) * .42); add(wet, filt(x, 80, bright, 1), at, v * .55, (2 - k) * .42)
braam((38, 45, 50), GO, .34, .055, 2600, .006, .12)
# --- švih ---
q = seg(.42); u = q / .42; z = rng.standard_normal(len(q)); sw = filt(z, 2500, 9000) * np.exp(-((u - .55) / .2) ** 2) + filt(z, 700, 2500) * np.exp(-((u - .4) / .22) ** 2) * .8
for i in range(12): x = sw * np.exp(-((u - i / 11) / .09) ** 2); add(dry, x, SEK - .06, .55, -1 + 2 * i / 11)
q = seg(1.8); ring = sum(np.sin(2 * np.pi * f * q + f) * np.exp(-q * d) * a for f, d, a in ((1870, 3.4, 1), (2793, 4.2, .7), (4120, 5.5, .5), (5333, 7, .35), (7100, 9, .25))); add(dry, ring * np.minimum(1, q / .004), SEK + .05, .055, .35); add(wet, ring, SEK + .05, .07, -.3)
# --- STRIKE: výbuch ---
q = seg(3.4); f = 27 + 75 * np.exp(-q * 5); add(dry, np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 1.8) * np.exp(-q * 1.25) * np.minimum(1, q / .003), DOPAD, .62)
for p in (-.5, 0, .5): add(dry, drum(150, 48, 1.6, 4.6, 1, .8), DOPAD, .42, p); add(wet, drum(150, 48, 1.6, 4.6, 1, .8), DOPAD, .25, -p)
for p in (-.6, .6): q = seg(2.6); add(dry, filt(rng.standard_normal(len(q)), 1800, 11000) * np.exp(-q * 2.3) * np.minimum(1, q / .002), DOPAD, .13, p); add(dry, filt(rng.standard_normal(len(q)), 90, 900) * np.exp(-q * 5), DOPAD, .5, p)
braam((26, 38, 45, 50, 53), DOPAD, 1.95, .050, 3200, .008, .7)
# --- finále: Dm, B, prázdná kvinta ---
braam((34, 41, 46, 50, 53), 6.72, 1.55, .030, 2300, .10, .45); add(dry, drum(105, 42, 1.2, 5.5, 1, .4), 6.72, .5); add(wet, drum(105, 42, 1.2, 5.5), 6.72, .25)
for i, a in enumerate((7.38, 7.54, 7.70, 7.82, 7.94)): add(dry, drum(95 + i * 4, 44, .5, 10, 1, .5), a, .22 + .06 * i, (-1) ** i * .4)
for m, a, L_, v in ((57, 5.70, 1.1, .8), (62, 6.72, .75, 1), (65, 7.42, .72, 1.1), (69, ZAVER, 2.4, 1.15)):  # lesní rohy: vzestupný motiv
    for k, s in enumerate(ens(m, L_, 4, 9, 2600, 1.25)): q = seg(L_); add(dry, filt(s, 150, 1700, 1) * swell(q, .07, min(.9, L_ * .6), L_), a, .050 * v, (k - 1.5) * .25); add(wet, filt(s, 150, 1900, 1) * swell(q, .07, .3, L_), a, .045 * v, (1.5 - k) * .4)
for m in (62, 69, 74):
    for k, s in enumerate(ens(m, 3.0, 4, 14, 3000, 1.35)): q = seg(3.); add(wet, filt(s, 250, 2000) * swell(q, .5, 1.2, 3.), DOPAD + .1, .040, (k - 1.5) * .5)
braam((26, 38, 45, 50), ZAVER, 2.5, .042, 2400, .01, 2.1); add(dry, drum(130, 40, 2., 3.6, 1, .6), ZAVER, .62); add(wet, drum(130, 40, 2., 3.6), ZAVER, .35)
q = seg(2.6); add(dry, np.sin(2 * np.pi * np.cumsum(29 + 45 * np.exp(-q * 6)) / SR) * np.exp(-q * 1.6), ZAVER, .42); add(dry, filt(rng.standard_normal(len(q)), 2500, 11000) * np.exp(-q * 2.8), ZAVER, .07)
# --- hláška ---
def load(extra): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', '1.72', '-t', '2.08', '-i', sys.argv[1], '-af', extra, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float)
v0 = load('highpass=f=85,afftdn=nr=10:nf=-45,acompressor=threshold=-24dB:ratio=3.5:attack=4:release=90:makeup=4,equalizer=f=180:t=q:w=1:g=3,equalizer=f=3200:t=q:w=1:g=3'); v0 *= np.clip(np.arange(len(v0)) / 400, 0, 1) * np.clip((len(v0) - np.arange(len(v0))) / 1800, 0, 1); v0 /= abs(v0).max()
k = 2 ** (-5 / 12); v1 = load(f'highpass=f=85,asetrate={int(48000 * k)},aresample={SR},atempo={1 / k:.6f}'); v1 = v1[:len(v0)]; v1 = np.pad(v1, (0, len(v0) - len(v1))); v1 /= abs(v1).max()  # hlubší vrstva pro sílu
v = np.tanh((v0 + .42 * filt(v1, 70, 2500)) * 1.35) / 1.1; add(vox, v, VOICE)
hv = hall(vox, 2.1, 5200, 5, .045); env = filt(np.abs(vox[0]), None, 6, 1); duck = 1 - .86 * np.clip(env / .09, 0, 1) * (1 - .22 * np.clip((t - DOPAD) / .02, 0, 1))
mus = dry + hall(wet + dry * .10, 1.25, 4800, 9) * .95; gap = 1 - .93 * np.clip((t - 4.43) / .02, 0, 1) * np.clip((GO - t) / .004, 0, 1); mus = mus * gap * duck
out = mus * .78 + vox * 1.12 + hv * .36; out = np.stack([filt(x, 26, 15000, 1) for x in out]); out *= np.clip(t / .05, 0, 1) * np.clip((LEN - t) / 1.3, 0, 1) ** 1.5
out = np.tanh(out * 1.05) * .93
rms = lambda a, b: 20 * np.log10(np.sqrt((out[:, int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9); print('hlasitost po úsecích', [(a, round(rms(a, a + .5), 1)) for a in np.arange(0, 10.5, .5)], 'špička', round(abs(out).max(), 2))
i0, i1 = int(VOICE * SR), int((VOICE + 1.95) * SR); print('hláška proti hudbě dB', round(20 * np.log10(np.sqrt((vox[:, i0:i1] ** 2).mean() / (mus[:, i0:i1] ** 2).mean()) * 1.15), 1))
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../hra/intro.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', p], input=out.T.astype('f4').tobytes(), check=True); print(os.path.getsize(p) // 1024, 'kB')
