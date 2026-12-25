"""The star's own sounds, made here out of sine waves: it never speaks. python3 cries.py writes them as mp3 with their lengths
into the plugin's cries folder. A small glassy voice that slides up and breaks, with bell partials and a long hall behind it."""
import json, os, subprocess, numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../server/plugins/areas/asterfell/cries"); R = 44100; g = np.random.default_rng(7)
def curve(points, n): t, v = zip(*points); return np.interp(np.linspace(0, 1, n), t, v)
def voice(sec, pitch, loud, shake=5.5, depth=.018, breath=.02, bells=(1, 2.76, 5.4)):
    n = int(sec * R); t = np.arange(n) / R; f = curve(pitch, n) * (1 + depth * np.sin(2 * np.pi * shake * t + 1.3 * np.sin(2 * np.pi * 1.1 * t))); ph = 2 * np.pi * np.cumsum(f) / R
    y = sum(a * np.sin(k * ph) for k, a in ((1, 1), (2, .42), (3, .20), (4, .07))) + sum(.10 / (j + 1) * np.sin(b * ph * 1.5 + j) for j, b in enumerate(bells)); return (y + breath * g.standard_normal(n) * 3) * curve(loud, n)
def pad(sec, notes, loud): n = int(sec * R); t = np.arange(n) / R; return sum(np.sin(2 * np.pi * f * t * (1 + d)) * (.6 + .4 * np.sin(2 * np.pi * (.23 + .07 * k) * t + k)) for k, f in enumerate(notes) for d in (-.0016, .0016)) / len(notes) * curve(loud, n)
def mix(sec, *parts): y = np.zeros(int(sec * R)); [y.__setitem__(slice(a, a + len(p)), y[a:a + len(p)] + p[:max(0, len(y) - a)]) for at, p in parts for a in [int(at * R)]]; return y
def hall(y, sec=2.6, wet=.55): n = int(sec * R); ir = g.standard_normal(n) * np.exp(-np.linspace(0, 6.5, n)); ir = np.convolve(ir, np.ones(9) / 9, "same"); m = len(y) + n; w = np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m); w /= np.abs(w).max() + 1e-9; d = np.concatenate([y / (np.abs(y).max() + 1e-9), np.zeros(n)]); return d * (1 - wet * .5) + w * wet
SOB = lambda f, s=1.0: voice(1.05 * s, [(0, f * .82), (.18, f * 1.22), (.6, f), (1, f * .70)], [(0, 0), (.08, .9), (.55, .7), (1, 0)])
MADE = dict(
    starcry=lambda: mix(4.2, (0, SOB(620)), (1.0, SOB(700)), (2.05, SOB(640, 1.6)), (0, .35 * pad(4.2, (110, 164.8, 233.1), [(0, 0), (.3, 1), (1, .2)]))),
    starblood=lambda: mix(3.2, (0, pad(3.2, (55, 58.3, 82.4), [(0, 0), (.1, 1), (1, 0)])), *[(.55 * k, .9 * pad(.35, (62, 93), [(0, 0), (.08, 1), (1, 0)])) for k in range(5)], (.4, .35 * SOB(420, 1.8))),
    starpain=lambda: mix(3.0, (0, voice(.9, [(0, 700), (.2, 1150), (1, 480)], [(0, 0), (.04, 1), (1, 0)], shake=11, depth=.05)), (.8, .6 * voice(.9, [(0, 700), (.2, 1100), (1, 470)], [(0, 0), (.04, 1), (1, 0)], shake=11, depth=.05)), (1.5, .3 * voice(.9, [(0, 690), (.2, 1080), (1, 460)], [(0, 0), (.04, 1), (1, 0)], shake=11, depth=.05))),
    starlight=lambda: mix(3.4, (0, pad(3.4, (523.3, 784, 1046.5, 1396.9), [(0, 0), (.6, 1), (1, 0)])), (.6, .4 * voice(2.4, [(0, 880), (1, 1320)], [(0, 0), (.5, 1), (1, 0)], depth=.01))),
    starcalm=lambda: mix(3.6, (0, .8 * SOB(520, 1.4)), (1.3, .5 * SOB(440, 1.7)), (0, .3 * pad(3.6, (130.8, 196, 261.6), [(0, 0), (.4, 1), (1, 0)]))),
    starhurt=lambda: mix(1.2, (0, voice(1.0, [(0, 800), (.15, 1300), (1, 600)], [(0, 0), (.05, 1), (1, 0)], shake=9, depth=.04))),
    starhush=lambda: mix(4.0, (0, .8 * voice(1.4, [(0, 440), (.5, 523), (1, 440)], [(0, 0), (.3, 1), (1, 0)], depth=.008, breath=.01)), (1.5, .6 * voice(1.9, [(0, 392), (.5, 440), (1, 330)], [(0, 0), (.3, 1), (1, 0)], depth=.008, breath=.01)), (0, .4 * pad(4, (165, 220, 330), [(0, 0), (.4, 1), (1, 0)]))))
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); lengths = {}
    for name, make in MADE.items():
        y = hall(make()); y = (y / np.abs(y).max() * .72 * 32767).astype("<i2"); lengths[name] = round(len(y) / R, 2)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(R), "-ac", "1", "-i", "-", "-b:a", "96k", os.path.join(OUT, name + ".mp3")], input=y.tobytes(), check=True)
    json.dump(lengths, open(os.path.join(OUT, "lines.json"), "w"), indent=1); print(lengths)
