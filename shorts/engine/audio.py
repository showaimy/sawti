"""Music, sound effects and the final mix. Everything is synthesised here, so nothing can be claimed.

usage: python engine/audio.py videos/<id>     reads build/voice.wav + build/cues.json, writes build/audio.wav
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft

SR = 48000
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, r=0.1, curve=4.0):
    """Attack then exponential fall over n samples."""
    x = np.arange(n) / SR
    d = n / SR
    return np.clip(x / max(a, 1e-4), 0, 1) * np.exp(-curve * np.maximum(0, x - a) / max(d - a, 1e-4)) * np.clip((d - x) / max(min(r, d), 1e-4), 0, 1)


def filt(x, lo=None, hi=None, order=2):
    if lo and hi:
        return sosfilt(butter(order, [lo, hi], "bp", fs=SR, output="sos"), x, axis=0)
    return sosfilt(butter(order, lo or hi, "hp" if lo else "lp", fs=SR, output="sos"), x, axis=0)


def swept_noise(d, centre, width=0.55, seed=1):
    """Noise whose colour follows centre(u) in Hz, u from 0 to 1. Stereo."""
    n = int(d * SR)
    out = []
    for ch in range(2):
        z = np.random.default_rng(seed * 10 + ch).standard_normal(n)
        f, tt, s = stft(z, SR, nperseg=1024, noverlap=768)
        c = np.array([centre(min(1, u / max(d, 1e-6))) for u in tt])
        shape = np.exp(-0.5 * (np.log(np.maximum(f, 20)[:, None] / c[None, :]) / width) ** 2)
        _, y = istft(s * shape, SR, nperseg=1024, noverlap=768)
        y = np.pad(y, (0, max(0, n - len(y))))[:n]
        out.append(y / (np.sqrt(np.mean(y**2)) + 1e-9) * 0.2)
    return np.stack(out, 1)


def st(x, pan=0.0):
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414


# ---------- effects: each returns a stereo array ----------
def impact(size=1.0, d=1.1, **_):
    t = t_(d * (0.7 + 0.5 * size))
    f = 36 + 95 * np.exp(-t * 22)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (5.2 / (0.6 + size * 0.7)))
    crack = filt(rng.standard_normal(len(t)), 300, 5200) * np.exp(-t * 60) * 0.5
    tail = filt(rng.standard_normal(len(t)), None, 260) * np.exp(-t * 6) * 0.9
    x = np.tanh((body * 1.5 + crack * 0.35 + tail * 0.35) * 1.3)
    return st(x * np.clip(t / 0.002, 0, 1)) * 0.85


def whoosh(d=0.9, up=True, peak=0.6, lo=180, hi=4200, **_):
    n = int(d * SR)
    u = np.linspace(0, 1, n)
    c = (lambda v: lo * (hi / lo) ** (v if up else 1 - v))
    x = swept_noise(d, c, 0.62, 3)
    a = np.where(u < peak, (u / peak) ** 2.2, ((1 - u) / (1 - peak)) ** 1.6)
    pan = np.stack([np.cos(u * np.pi / 2), np.sin(u * np.pi / 2)], 1)
    return x * a[:, None] * (0.55 + 0.6 * pan) * 1.5


def riser(d=2.0, note=50, **_):
    t = t_(d)
    u = t / d
    x = np.zeros(len(t))
    for k, det in enumerate((-0.09, 0.0, 0.08, 12.05)):
        f = 440 * 2 ** ((note - 69 + det + 12 * u**1.6) / 12)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x += sum(np.sin(ph * h) / h**1.35 for h in range(1, 9)) * (0.5 if k == 3 else 1)
    x = filt(x, 120) * 0.09
    trem = 0.72 + 0.28 * np.sin(2 * np.pi * np.cumsum(4 + 12 * u) / SR)
    noise = swept_noise(d, lambda v: 500 * 14**v, 0.7, 5) * (u**2.4)[:, None] * 0.8
    return (st(x * trem) * (u**1.8)[:, None] + noise) * np.clip((d - t) / 0.012, 0, 1)[:, None]


def tick(pitch=1.0, **_):
    t = t_(0.05)
    x = np.sin(2 * np.pi * 2300 * pitch * t) * np.exp(-t * 170) + 0.5 * filt(rng.standard_normal(len(t)), 3000) * np.exp(-t * 420)
    return st(x) * 0.32


def pop(pitch=1.0, pan=0.0, **_):
    t = t_(0.16)
    f = pitch * (380 + 560 * (1 - np.exp(-t * 55)))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 34) * np.clip(t / 0.002, 0, 1)
    return st(x, pan) * 0.5


def chime(note=74, d=2.6, chord=(0, 7, 12, 16, 19), spread=0.055, **_):
    n = int((d + spread * len(chord)) * SR)
    out = np.zeros((n, 2))
    for i, c in enumerate(chord):
        t = t_(d)
        f = 440 * 2 ** ((note + c - 69) / 12)
        x = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * dec) for h, a, dec in ((1, 1, 2.2), (2.004, 0.45, 3.6), (3.01, 0.2, 6), (5.43, 0.12, 11)))
        s = int(i * spread * SR)
        out[s:s + len(t)] += st(x * np.clip(t / 0.003, 0, 1), -0.6 + 1.2 * i / max(1, len(chord) - 1)) * 0.13
    return out


def note(note=72, d=1.1, soft=False, pan=0.0, **_):
    """A toy xylophone bar; soft: a round, quiet accompaniment."""
    t = t_(d)
    f = 440 * 2 ** ((note - 69) / 12)
    parts = ((1, 1, 4.5), (2, 0.25, 7)) if soft else ((1, 1, 4.2), (3.93, 0.34, 11), (9.2, 0.1, 26))
    x = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * dec) for h, a, dec in parts)
    return st(x * np.clip(t / 0.003, 0, 1) * np.clip((d - t) / 0.04, 0, 1), pan) * 0.34


def stamp(**_):
    t = t_(0.5)
    thump = np.sin(2 * np.pi * np.cumsum(58 + 130 * np.exp(-t * 45)) / SR) * np.exp(-t * 15)
    slap = filt(rng.standard_normal(len(t)), 700, 7000) * np.exp(-t * 95)
    return st(np.tanh(thump * 1.7 + slap * 1.1)) * 0.8


def paper(d=0.45, **_):
    u = t_(d) / d
    crackle = (rng.random(len(u)) > 0.9965) * rng.standard_normal(len(u)) * 7
    return (swept_noise(d, lambda v: 2600 + 2200 * v, 0.5, 9) * 0.8 + st(filt(crackle, 1800)) * 0.5) * (np.sin(np.pi * u) ** 1.4)[:, None]


def splash(d=1.7, **_):
    t = t_(d)
    x = swept_noise(d, lambda v: 3200 * 0.16**v, 0.95, 13) * (np.exp(-t * 3.1) * np.clip(t / 0.012, 0, 1))[:, None] * 2.2
    low = np.sin(2 * np.pi * np.cumsum(44 + 120 * np.exp(-t * 14)) / SR) * np.exp(-t * 5)
    return np.tanh(x + st(low) * 0.8) * 0.8


def bubbles(d=2.0, n=26, **_):
    out = np.zeros((int((d + 0.2) * SR), 2))
    r = np.random.default_rng(21)
    for _i in range(int(n)):
        t = t_(0.05 + r.random() * 0.07)
        f = 320 + r.random() * 800
        x = np.sin(2 * np.pi * np.cumsum(f * (1 + 9 * t)) / SR) * env(len(t), 0.004, 0.03, 3.5)
        s = int(r.random() * d * SR)
        out[s:s + len(t)] += st(x, r.random() * 1.6 - 0.8) * (0.05 + 0.13 * r.random())
    return out


def sonar(note=86, d=2.8, **_):
    t = t_(d)
    f = 440 * 2 ** ((note - 69) / 12)
    x = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9)) * np.exp(-t * 3.1) * np.clip(t / 0.004, 0, 1)
    return st(x) * 0.26


def drone(d=6.0, note=38, **_):
    t = t_(d)
    f = 440 * 2 ** ((note - 69) / 12)
    x = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.004 * t) + 0.35 * np.sin(2 * np.pi * f * 1.5 * t + 1)
    air = swept_noise(d, lambda v: 300 + 160 * np.sin(v * 9), 0.8, 17) * 0.5
    fade = np.clip(t / min(1.2, d / 3), 0, 1) * np.clip((d - t) / min(1.4, d / 3), 0, 1)
    return (st(x) * 0.16 + air) * fade[:, None]


def zap(d=0.5, **_):
    t = t_(d)
    f = 1800 * np.exp(-t * 5) + 240
    x = np.sin(2 * np.pi * np.cumsum(f) / SR + 2.2 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)) * np.exp(-t * 7)
    return st(x) * 0.3


FX = {f.__name__: f for f in (impact, whoosh, riser, tick, pop, chime, stamp, paper, splash, bubbles, sonar, drone, zap, note)}
WET = {"impact": 0.22, "whoosh": 0.25, "pop": 0.2, "chime": 0.55, "stamp": 0.12, "splash": 0.3, "bubbles": 0.35, "sonar": 0.9, "drone": 0.3, "tick": 0.08, "zap": 0.4, "riser": 0.2, "paper": 0.08, "note": 0.16}


def reverb(x, d=2.2, seed=5):
    n = int(d * SR)
    ir = np.random.default_rng(seed).standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * (6.2 / d))[:, None]
    ir = filt(filt(ir, None, 5200, 1), 220, None, 1)
    ir[: int(0.012 * SR)] *= 0
    ir /= np.sqrt((ir**2).sum(0))
    return np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)


# ---------- music ----------
MOODS = {  # chords as scale steps above the root (minor key), one per two bars
    "rise": dict(chords=[(0, 7, 12, 15), (8, 12, 15, 20), (3, 10, 15, 19), (10, 14, 17, 22)], arp=(0, 2, 1, 3, 2, 1, 3, 2), bright=1.0),
    "wonder": dict(chords=[(0, 7, 12, 16), (9, 12, 16, 21), (5, 12, 17, 21), (7, 14, 19, 23)], arp=(0, 1, 2, 3, 2, 3, 1, 2), bright=0.9),
    "playful": dict(chords=[(0, 7, 12, 16), (5, 12, 16, 21), (7, 14, 19, 23), (0, 7, 12, 16)], arp=(0, 2, 1, 3, 2, 1, 3, 2), bright=0.8),
    "deep": dict(chords=[(0, 7, 12, 14), (0, 7, 12, 15), (8, 12, 15, 19), (5, 12, 15, 20)], arp=(0, 3, 1, 2, 3, 1, 2, 1), bright=0.6),
}


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def music(total, cfg):
    mood = MOODS[cfg.get("mood", "rise")]
    bpm, root = float(cfg.get("bpm", 110)), int(cfg.get("root", 50))
    beat = 60 / bpm
    n = int(total * SR)
    pad, bass, arp, drums = (np.zeros((n, 2)) for _ in range(4))

    def put(bus, x, at, g=1.0):
        s = int(at * SR)
        e = min(n, s + len(x))
        if 0 <= s < n:
            bus[s:e] += x[: e - s] * g

    span = beat * 8
    for i in range(int(np.ceil(total / span)) + 1):
        ch = mood["chords"][i % len(mood["chords"])]
        t = t_(span + 0.8)
        fade = np.clip(t / 0.5, 0, 1) * np.clip((span + 0.8 - t) / 0.8, 0, 1)
        for k, note in enumerate(ch):
            for det, pan in ((-0.07, -0.7), (0.06, 0.7)):
                f = hz(root + note + det)
                x = sum(np.sin(2 * np.pi * f * h * t + k * 1.7 + h) * np.exp(-0.42 * (h - 1) / mood["bright"]) / h for h in range(1, 10))
                put(pad, st(x * fade * (0.85 + 0.15 * np.sin(2 * np.pi * 0.23 * t + k)), pan), i * span, 0.045)
        low = root + ch[0] - 24 if root + ch[0] - 24 >= 26 else root + ch[0] - 12
        for q in range(16):
            tt = t_(beat * 0.48)
            x = np.tanh((np.sin(2 * np.pi * hz(low + 12) * tt) + 0.4 * np.sin(4 * np.pi * hz(low + 12) * tt)) * 1.2) * env(len(tt), 0.006, 0.04, 2.2)
            put(bass, st(x), i * span + q * beat / 2, 0.24 if q % 2 else 0.32)
            for z in range(2):
                note = ch[mood["arp"][(q * 2 + z) % 8] % len(ch)] + (12 if (q * 2 + z) % 16 < 8 else 24)
                tt = t_(0.34)
                f = hz(root + note)
                x = np.sin(2 * np.pi * f * tt + 1.6 * np.exp(-tt * 26) * np.sin(4 * np.pi * f * tt)) * env(len(tt), 0.002, 0.05, 6)
                put(arp, st(x, 0.55 if z else -0.55), i * span + (q * 2 + z) * beat / 4, 0.085 if (q * 2 + z) % 4 else 0.12)
        for q in range(8):
            tt = t_(0.32)
            kick = np.sin(2 * np.pi * np.cumsum(46 + 110 * np.exp(-tt * 40)) / SR) * np.exp(-tt * 13)
            put(drums, st(np.tanh(kick * 1.5)), i * span + q * beat, 0.42)
            for z in (0.5, 0.75):
                tt = t_(0.06)
                put(drums, st(filt(rng.standard_normal(len(tt)), 7000) * np.exp(-tt * 95), 0.3), i * span + (q + z) * beat, 0.07 if z == 0.5 else 0.035)
            if q % 2:
                tt = t_(0.22)
                put(drums, st(filt(rng.standard_normal(len(tt)), 1100, 5200) * np.exp(-tt * 24)), i * span + q * beat, 0.1)
    delay = int(beat * 0.75 * SR)
    echo = np.zeros_like(arp)
    for r in range(1, 4):
        if delay * r < n:
            echo[delay * r:] += arp[: n - delay * r][:, ::-1 if r % 2 else 1] * 0.42**r
    arp += echo
    buses = {"pad": pad + 0.5 * reverb(pad, 3.0, 8), "bass": bass, "arp": arp + 0.35 * reverb(arp, 2.4, 9), "drums": drums}
    secs = sorted(cfg.get("sections") or [{"t": 0, "pad": 1, "bass": 1, "arp": 1, "drums": 1}], key=lambda s: s["t"])
    grid, out = np.arange(0, total + 0.02, 0.01), np.zeros((n, 2))
    for name, bus in buses.items():
        level, cur = np.zeros(len(grid)), 0.0
        for s in secs:
            cur = s.get(name, cur)
            level[grid >= s["t"]] = cur
        k = np.ones(9) / 9
        level = np.convolve(np.pad(level, 4, "edge"), k, "valid")
        out += bus * np.interp(np.arange(n) / SR, grid, level)[:, None]
    return out


def peaking(x, f0, gain_db, q=1.0):
    """RBJ peaking EQ biquad."""
    a_ = 10 ** (gain_db / 40)
    w = 2 * np.pi * f0 / SR
    al = np.sin(w) / (2 * q)
    b = np.array([1 + al * a_, -2 * np.cos(w), 1 - al * a_])
    a = np.array([1 + al / a_, -2 * np.cos(w), 1 - al / a_])
    return sosfilt(np.concatenate([b / a[0], a / a[0]])[None, :], x)


def polish_voice(v):
    """Broadcast chain: low cut, less mud, a little presence, gentle 3:1 compression."""
    v = filt(v, 75, None, 2)
    v = peaking(v, 260, -1.5, 0.9)
    v = peaking(v, 4200, 1.8, 0.8)
    step = 240
    rms = np.sqrt(np.convolve(v**2, np.ones(step * 4) / (step * 4), "same") + 1e-12)
    db = 20 * np.log10(rms)
    thresh, ratio = -24.0, 3.0
    over = np.maximum(0, db - thresh)
    g = 10 ** (-(over - over / ratio) / 20)
    g = np.convolve(g, np.ones(step) / step, "same")  # smooth so it never pumps
    v = v * g
    return v / (np.abs(v).max() + 1e-9) * 0.9


def loudness(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    return json.loads(log[log.rindex("{"):log.rindex("}") + 1])


def main():
    build = Path(sys.argv[1]).resolve() / "build"
    cues = json.loads((build / "cues.json").read_text())
    total = cues["duration"]
    n = int(round(total * SR))
    voice, _ = sf.read(build / "voice.wav")
    if voice.ndim > 1:
        voice = voice.mean(1)
    voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
    raw_voice = voice.copy()
    voice = polish_voice(voice) * (np.abs(raw_voice).max() / 0.9)

    loop = cues.get("loop", False)
    room = n + 3 * SR if loop else n  # what still rings at the end of a loop is heard at its start
    dry, wet = np.zeros((room, 2)), np.zeros((room, 2))
    for c in cues["cues"]:
        x = FX[c["type"]](**{k: v for k, v in c.items() if k not in ("t", "type", "gain")}) * c.get("gain", 1.0)
        s = int(c["t"] * SR)
        if s < 0:
            x, s = x[-s:], 0
        e = min(room, s + len(x))
        if e > s:
            dry[s:e] += x[: e - s]
            wet[s:e] += x[: e - s] * WET[c["type"]]
    fx = dry + reverb(wet)
    if loop:
        fx[: 3 * SR] += fx[n:]
        fx = fx[:n]

    fit = lambda x: np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]  # int() vs round() can differ by a sample
    sung = "song" in json.loads((build / "timing.json").read_text(encoding="utf-8"))  # then engine/sing.py made the band
    bed, fx = fit(sf.read(build / "band.wav")[0] if sung else music(total, cues["music"])), fit(fx)
    # the bed steps back while someone is speaking
    e = np.abs(voice)
    step = 480
    e = np.pad(e, (0, -len(e) % step)).reshape(-1, step).max(1)
    speaking = np.convolve((e > 0.03).astype(float), np.ones(26) / 26, "same")
    duck = np.interp(np.arange(n), np.arange(len(speaking)) * step, np.clip(speaking * 1.3, 0, 1))
    gain = cues["music"].get("gain", 1.0)
    # a breath of silence before every big hit, so it lands
    hush = np.ones(n)
    for c in cues["cues"]:
        if c["type"] in ("impact", "stamp", "splash"):
            s, e = int((c["t"] - 0.32) * SR), int(c["t"] * SR)
            if 0 <= s < e <= n:
                hush[s:e] = np.minimum(hush[s:e], np.cos(np.linspace(0, np.pi / 2, e - s)) ** 2 * 0.85 + 0.15)
    # the bed drops about 12 dB under the voice and comes back in the gaps
    under = 0.62 - 0.08 * duck if sung else (0.62 - 0.46 * duck) * hush  # a band plays on under its singer
    mix = st(voice) * 0.92 / 1.414 * 1.25 + bed * gain * under[:, None] + fx * (0.8 - 0.3 * duck)[:, None]
    fade = np.ones(n)
    if loop:
        cut = int(0.002 * SR)
        fade[:cut], fade[-cut:] = np.linspace(0, 1, cut), np.linspace(1, 0, cut)
    else:
        fade[: int(0.004 * SR)] = np.linspace(0, 1, int(0.004 * SR))
        fade[-int(0.012 * SR):] = np.linspace(1, 0, int(0.012 * SR))
    mix = np.tanh(mix * 0.82 * fade[:, None]) / 0.82
    mix /= max(1.0, np.abs(mix).max() / 0.98)
    raw = build / "mix.wav"
    sf.write(raw, mix.astype(np.float32), SR, subtype="PCM_24")
    m = loudness(raw)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af",
                    f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true",
                    "-ar", str(SR), "-c:a", "pcm_s24le", str(build / "audio.wav")], check=True)
    raw.unlink()
    done = loudness(build / "audio.wav")
    print(f"audio: {total:.2f}s, {done['input_i']} LUFS, peak {done['input_tp']} dB, {len(cues['cues'])} effects")


if __name__ == "__main__":
    main()
