"""Vyrobí zvuky zbraní do hra/voice.js.
Střely Abaddonu jsou celé spočítané tady (nic převzatého), ostatní se vystřihnou z nahrávek majitele hry.
Použití: python3 tools/zvuky.py <složka s nahrávkami>"""
import sys, os, re, json, glob, base64, subprocess, tempfile
import numpy as np
SR = 44100
rng = np.random.default_rng(666)
T = lambda s: np.arange(int(s * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    f = np.fft.rfftfreq(len(x) * 2, 1 / SR); X = np.fft.rfft(x, len(x) * 2); g = np.ones(len(f))
    if lo: g /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * o))
    if hi: g /= np.sqrt(1 + (f / hi) ** (2 * o))
    return np.fft.irfft(X * g)[:len(x)]
noise = lambda s, lo, hi: (lambda x: x / np.abs(x).max())(filt(rng.standard_normal(int(s * SR)), lo, hi))
def at(buf, x, t, v=1.):
    i = int(t * SR); n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * v
def sweep(s, f0, f1, k):  # klouzavý tón
    t = T(s); f = f1 + (f0 - f1) * np.exp(-t * k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def ring(s, fs, d):       # kovové tělo zbraně
    t = T(s); return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (d + i * 5)) / (1 + i * .6) for i, f in enumerate(fs))
def room(x, s, d, hi, v, seed=1):  # dozvuk
    r = np.random.default_rng(seed); n = int(s * SR); h = r.standard_normal(n) * np.exp(-np.arange(n) / SR * d); h = filt(h, 60, hi); h /= np.sqrt((h ** 2).sum())
    N = 2 ** int(np.ceil(np.log2(len(x) + n))); y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N); return np.pad(x, (0, n)) + y[:len(x) + n] * v
def shot():
    b = np.zeros(int(1.25 * SR)); t = T(.05)
    at(b, noise(.05, 1800, 14000) * np.exp(-t * 190), 0, 1.15)                       # ostré prásknutí
    t = T(.35); at(b, noise(.35, 180, 3200) * np.exp(-t * 19), .001, .95)             # tělo výstřelu
    t = T(.7); at(b, sweep(.7, 165, 38, 17) * np.exp(-t * 6.2), .002, 1.05)           # hluboký úder
    t = T(.9); at(b, noise(.9, 30, 210) * np.exp(-t * 5), .02, .55)
    at(b, ring(.4, [612, 1187, 1733, 2590], 17), .012, .10)                           # kov
    t = T(.62); w = sweep(.62, 1500, 210, 7) * (.6 + .4 * np.sin(2 * np.pi * 27 * t)); w += .6 * sweep(.62, 1512, 157, 6.4)  # rudá energie
    at(b, w * np.exp(-t * 6.5) * np.minimum(1, t / .015), .02, .15); at(b, noise(.62, 2400, 7000) * np.exp(-t * 9) * np.abs(np.sin(2 * np.pi * 34 * t)), .03, .10)
    return np.tanh(room(b, .9, 6.5, 2600, .42) * 1.25)
def far():
    b = np.zeros(int(.5 * SR)); t = T(.4); at(b, noise(.4, 50, 700) * np.exp(-t * 11), 0, 1); at(b, sweep(.4, 110, 36, 12) * np.exp(-t * 7), .005, 1)
    return room(b, 1.6, 3.2, 900, .9, 3)
def click(f, v=1., s=.07, d=60): t = T(s); return (noise(s, 1200, 9000) * np.exp(-t * 130) * .8 + ring(s, [f, f * 1.51, f * 2.27], d) * .5) * v
def slide(s, lo, hi): t = T(s); return noise(s, lo, hi) * np.sin(np.pi * t / s) ** .7 * (.7 + .3 * np.sign(np.sin(2 * np.pi * 95 * t)))
def bolt():
    b = np.zeros(int(.85 * SR)); at(b, click(1450), .0, .7); at(b, slide(.15, 900, 5200), .11, .26); at(b, click(820, s=.1, d=38), .27, .9); at(b, slide(.17, 1100, 6200), .40, .28); at(b, click(980, s=.1, d=40), .57, 1); at(b, click(1720), .70, .75); return room(b, .22, 22, 5000, .15, 5)
def reload_():
    b = np.zeros(int(1.5 * SR)); at(b, click(700, s=.09), .0, .8); at(b, slide(.16, 500, 3000), .03, .3); at(b, slide(.15, 600, 3400), .62, .3); at(b, click(430, s=.14, d=30), .76, 1.1); at(b, click(1300), .80, .7); at(b, noise(.09, 120, 900) * np.exp(-T(.09) * 40), .76, .7); return room(b, .22, 22, 4200, .15, 6)
def dry(): b = np.zeros(int(.16 * SR)); at(b, click(1900, s=.05), 0, .8); at(b, click(880, s=.08), .028, .55); return b
def cut(d, pat, a, z, fade, lo=None, hi=None):
    f = glob.glob(os.path.join(d, pat)); assert len(f) == 1, pat
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f[0], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float)[int(a * SR):int(z * SR)]
    x = filt(x, lo, hi); n = int(fade * SR); x[-n:] *= np.linspace(1, 0, n) ** 1.6; x[:44] *= np.linspace(0, 1, 44); return x
def loud(x):  # nejhlasitějších 60 ms s útlumem basů, podle toho se zvuky srovnají
    y = filt(x, 150, 9000, 1); n = int(.06 * SR); c = np.cumsum(np.pad(y ** 2, (1, 0))); return np.sqrt((c[n:] - c[:-n]).max() / n) if len(y) > n else np.sqrt((y ** 2).mean())
def main(d):
    S = {'awp': (shot(), .30), 'awpfar': (far(), .22), 'awpbolt': (bolt(), .07), 'awprl': (reload_(), .075), 'awpdry': (dry(), .05),
         's1': (cut(d, '*machine-gun-burst*', 1.338, 1.44, .05), .10), 's6': (cut(d, '*heavy-machine-gun*', .57, .80, .16), .13), 's20': (cut(d, '*light-machine-gun*', .295, .62, .25), .14),
         's27': (cut(d, '*machine-gun-529098*', .968, 1.13, .09), .10), 's3': (cut(d, '*sci-fi-sfx*', .158, .62, .2), .22)}
    out = {}
    for k, (x, v) in S.items():
        x = x * v / loud(x); p = np.abs(x).max()
        if p > .97: x = np.tanh(x / p * 1.6) / np.tanh(1.6) * .97; x *= min(1, v / loud(x) if loud(x) > v else 1)
        w = os.path.join(tempfile.gettempdir(), k + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', w], input=x.astype('f4').tobytes(), check=True)
        b = open(w, 'rb').read(); out[k] = base64.b64encode(b).decode(); print(f'{k:8} {len(x)/SR:.2f} s  hlasitost {loud(x):.3f}  špička {np.abs(x).max():.2f}  {len(b)//1024} kB')
    p = os.path.join(os.path.dirname(__file__), '../hra/voice.js'); s = open(p).read(); s = re.sub(r'\n// Zvuky zbraní.*', '', s, flags=re.S).rstrip('\n')
    open(p, 'w').write(s + '\n// Zvuky zbraní, vyrábí je tools/zvuky.py\nconst SHOTS = ' + json.dumps(out) + ';\n')
if __name__ == '__main__': main(sys.argv[1])
