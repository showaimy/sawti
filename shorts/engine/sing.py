"""Words and a tune -> a sung voice with exact word timings, and the band under it.

engine/voice.py calls this when video.json has a "song":
  "song": {"tune": "old-macdonald", "bpm": 126, "do": 65, "voice": "af_heart", "lines": ["Old Mac-Don-ald had a farm,", ...]}
Every line takes the next phrase of the tune (engine/tunes.py) and needs one syllable for each of its notes: split words with "-", hold a
syllable over one more note with "_". [[shown|sung]] as in voice.py. Single capitals are letters by name when a line has three or more, and W is [[W|dou-ble you]].
A line can also be {"say": ..., "phrase": 2, "notes": "...", "id": "cow"} to pick another phrase or its own notes.

The voice is the narrator's: each syllable is stretched to its note and moved to its pitch with the WORLD vocoder, the formants a little
higher so that it sounds small, and two more voices sing along softly. Writes build/voice.wav, build/band.wav and build/timing.json, which has
"song": {"bpm", "beat", "start", "notes": [{"t", "d", "midi", "line", "word"}]}, so a scene can move on every note.
"""
import json
import re

import numpy as np
import pyworld
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

from tunes import TUNES

RATE, FRAME = 48000, 5.0  # output rate; WORLD frame in ms
ONSET, CODA, CRISP, SPEED, FIRST = 0.2, 0.2, 2.8, 0.75, 1.0  # longest consonants before and after a vowel in seconds, how much louder they are, how fast the words are read
STEPS = {"1": 0, "2": 2, "3": 4, "4": 5, "5": 7, "6": 9, "7": 11}
CHORDS = {"I": (0, 4, 7), "II": (2, 6, 9), "ii": (2, 5, 9), "IV": (5, 9, 12), "V": (7, 11, 14), "vi": (9, 12, 16)}
LETTERS = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "ay bee see dee ee eff jee aitch eye jay kay ell em en oh pee cue are ess tee you vee W ex why zee".split()))
VOWELS, QUIET = set("aeiouæɑɐɒɔəɚɛɜɝɪʊʌyøœᵻ"), set("ptkfθsʃhʧʦ")
STARTS = {"pl", "pɹ", "tɹ", "tw", "kl", "kɹ", "kw", "bl", "bɹ", "dɹ", "gl", "ɡl", "gɹ", "ɡɹ", "fl", "fɹ", "θɹ", "sl", "sw", "sm", "sn", "sp", "st", "sk", "tʃ", "dʒ", "ʃɹ", "bj", "fj", "mj", "kj"}


def notes_of(text, do):
    """'5,:.5 1 3#:2 0' -> [(midi or None, beats)]"""
    out = []
    for tok in text.replace("|", " ").split():
        m = re.fullmatch(r"([0-7])([#b]?)([,']*)(?::([\d.]+))?", tok)
        if not m:
            raise SystemExit(f"cannot read the note '{tok}'")
        step, sign, octave, beats = m.groups()
        midi = None if step == "0" else do + STEPS[step] + {"#": 1, "b": -1, "": 0}[sign] + 12 * (octave.count("'") - octave.count(","))
        out.append((midi, float(beats or 1)))
    return out


def words_of(say, parse):
    """-> [(shown, [[syllables of a sung word]])]; '_' comes as its own syllable of the word before it."""
    out, tokens = [], parse(say)
    spelled = sum(bool(re.fullmatch(r"[A-Z][.,!?]?", t)) for t, _ in tokens) >= 3
    for text, spoken in tokens:
        if text == "_":
            out[-1][1][-1].append("_")
            continue
        sung = []
        for w in spoken:
            w = re.sub(r"[.,!?;:\"]", "", w)
            sung.append(LETTERS[w].split("-") if spelled and w in LETTERS else w.split("-"))
        out.append((text.replace("-", ""), sung))
    return out


def syllables(phones, count, word):
    """The phonemes of a word -> `count` lists of indexes (onset, vowel, coda); stress marks go with the vowel after them."""
    marks = [i for i, p in enumerate(phones) if p in VOWELS]
    nuclei = []
    for i in marks:
        last = nuclei[-1] if nuclei else None
        if last and i == last[-1] + 1:
            last.append(i)
        else:
            nuclei.append([i])
    while len(nuclei) > count:  # "ev(e)ry": the weakest vowel, one without a stress mark, joins the one before it
        weak = [k for k in range(1, len(nuclei)) if phones[nuclei[k][0] - 1] not in "ˈˌ"] or [len(nuclei) - 1]
        k = next((k for k in weak if phones[nuclei[k][0]] in "əɐɪ"), weak[0])
        nuclei[k - 1:k + 1] = [list(range(nuclei[k - 1][0], nuclei[k][-1] + 1))]
    if len(nuclei) < count:
        raise SystemExit(f"'{word}' has {len(nuclei)} sung syllables, not {count}")
    for n in nuclei:  # stress before and length after belong to the vowel
        while n[0] and phones[n[0] - 1] in "ˈˌ":
            n.insert(0, n[0] - 1)
        while n[-1] + 1 < len(phones) and phones[n[-1] + 1] in "ːˑ":
            n.append(n[-1] + 1)
    out, start = [], 0
    for k, n in enumerate(nuclei):
        if k + 1 < len(nuclei):
            between = list(range(n[-1] + 1, nuclei[k + 1][0]))
            keep = len(between) - (2 if len(between) > 1 and "".join(phones[i] for i in between[-2:]) in STARTS else 1) if between else 0
            end = n[-1] + 1 + max(0, keep)
        else:
            end = len(phones)
        out.append((list(range(start, n[0])), n, list(range(n[-1] + 1, end))))
        start = end
    return out


def warp(points, t):
    """Source time for every target time, along straight pieces."""
    dst, src = zip(*points)
    return np.interp(t, dst, src)


def sing_line(kokoro, phonemize, voice, words, notes, small, cents, seed):
    """words: [[syllables]], notes: [(start, end, [midi, ...])] one per syllable, in seconds from the line's own zero -> (audio, zero)"""
    phones, spans, text = [], [], ""
    for w in words:
        plain = "".join(s for s in w if s != "_")
        ph = re.sub(r"[\s.,!?]", "", phonemize(plain))
        parts = syllables(ph, sum(s != "_" for s in w), plain)
        text += (" " if text else "") + ph
        phones.append(ph), spans.append(parts)
    audio, rate, timed = kokoro.create_timed(text + ".", voice, SPEED, "en-us", is_phonemes=True, trim=False, sentence_pause=0, clause_pause=0)
    groups, cur = [], []
    for p in timed:
        if p.phoneme == " ":
            groups.append(cur); cur = []
        elif p.phoneme not in ".,!?":
            cur.append(p)
    groups.append(cur)
    if [len(g) for g in groups] != [len(p) for p in phones]:
        raise SystemExit(f"the voice left sounds out of '{text}'")
    x = audio.astype(np.float64)
    f0, tt = pyworld.harvest(x, rate, f0_floor=70, f0_ceil=520, frame_period=FRAME)
    sp, ap = pyworld.cheaptrick(x, f0, tt, rate), pyworld.d4c(x, f0, tt, rate)

    # where every sound goes: the vowel starts on the note, the consonants before it, the last ones just before the next syllable
    syl = [(g, s) for g, parts in zip(groups, spans) for s in parts]
    dur = lambda g, ix, most: min(most, g[ix[-1]].end - g[ix[0]].start) if ix else 0.0
    pre = []
    for k, ((g, (on, _, _)), (t0, _, _)) in enumerate(zip(syl, notes)):
        free = t0 - notes[k - 1][0] if k else 9
        pre.append(min(dur(g, on, ONSET), free * 0.35))
    zero = pre[0] + 0.05
    points, quiet, edges = [(0.0, max(0, syl[0][0][0].start - 0.05))], [], []
    for k, ((g, (on, vo, co)), (t0, t1, _)) in enumerate(zip(syl, notes)):
        last = min(t1, notes[k + 1][0] - pre[k + 1]) if k + 1 < len(notes) else t1
        tail = min(dur(g, co, CODA), (last - t0) * 0.4)
        a, b = zero + t0, zero + last - tail  # the sung vowel
        v0, v1 = g[vo[0]].start, g[vo[-1]].end
        if phones and len(vo) and g[vo[0]].phoneme in "ˈˌ":  # the mark often still holds the consonant
            v0 += 0.4 * (g[vo[0]].end - v0)
        both = [i for i in vo if g[i].phoneme in VOWELS]
        hold = min(g[both[0]].end, v0 + FIRST * (v1 - v0)) if len(both) > 1 else v1  # of two vowels ("oh", "eye") the first is held and the second closes the note
        edge = min(0.045, (v1 - v0) * 0.3, (b - a) * 0.3)
        close = min(v1 - hold, (b - a) * 0.35) if hold < v1 else edge
        if on:
            points.append((a - pre[k], g[on[0]].start))
        points += [(a, v0), (a + edge, v0 + edge), (max(a + edge + 1e-3, b - close), max(v0 + edge, (hold if hold < v1 else v1 - edge)))]
        points.append((b, v1))
        points.append((zero + last, g[co[-1]].end if co else v1))
        for i in (*on, *co):
            if g[i].phoneme in QUIET:
                quiet.append((g[i].start, g[i].end))
        edges.append((a, b, zero + last))
    points.sort(key=lambda p: p[0])
    points.append((points[-1][0] + 0.08, points[-1][1] + 0.05))
    n = int(points[-1][0] * 1000 / FRAME) + 1
    t = np.arange(n) * FRAME / 1000
    at = warp(points, t)
    hushed = np.zeros(n, bool)
    for a, b in quiet:
        hushed |= (at >= a + 0.004) & (at < b - 0.004)
    src = np.clip(at * 1000 / FRAME, 0, len(tt) - 1.001)
    # a speaker lets the voice creak or fade at the end of a line; a held note must not: there, take the last clear sound
    clear = np.flatnonzero(f0 > 0)
    near = clear[np.abs(clear[None, :] - src[:, None]).argmin(1)]
    src = np.where(hushed | (f0[np.round(src).astype(int)] > 0) & (f0[np.floor(src).astype(int)] > 0) & (f0[np.ceil(src).astype(int)] > 0), src, np.minimum(near, len(tt) - 1.001))
    i0 = src.astype(int)
    w = (src - i0)[:, None]
    lsp = np.log(sp + 1e-16)
    SP, AP = np.exp(lsp[i0] * (1 - w) + lsp[i0 + 1] * w), ap[i0] * (1 - w) + ap[i0 + 1] * w
    # a smaller singer: every resonance a little higher
    bins = np.arange(SP.shape[1]) / small
    b0 = bins.astype(int)
    bw = bins - b0
    b1 = np.minimum(b0 + 1, SP.shape[1] - 1)
    SP, AP = np.exp(np.log(SP[:, b0]) * (1 - bw) + np.log(SP[:, b1]) * bw), AP[:, b0] * (1 - bw) + AP[:, b1] * bw

    # the melody: a short slide into every note, and a little vibrato on the long ones
    rng = np.random.default_rng(seed)
    pitch = np.zeros(n)
    now = notes[0][2][0]
    for k, (t0, t1, midis) in enumerate(notes):
        each = (edges[k][2] - edges[k][0]) / len(midis)
        for j, m in enumerate(midis):
            s, e = edges[k][0] + j * each - (pre[k] if j == 0 else 0.03), edges[k][0] + (j + 1) * each
            on = (t >= s - 1e-9) & (t <= max(e, n * FRAME / 1000 if k == len(notes) - 1 else e))
            u = np.clip((t[on] - s) / 0.07, 0, 1)
            pitch[on] = now + (m - now) * (u * u * (3 - 2 * u))
            if e - s > 0.42:
                v = np.clip((t[on] - s - 0.25) / 0.25, 0, 1)
                pitch[on] += 0.22 * v * np.sin(2 * np.pi * 5.6 * (t[on] - s))
            now = m
    pitch = np.where(pitch == 0, now, pitch)
    drift = np.convolve(rng.standard_normal(n + 60), np.ones(61) / 61, "valid")[:n] * 0.5
    F0 = 440 * 2 ** ((pitch + drift + cents / 100 - 69) / 12)
    F0[hushed] = 0
    y = pyworld.synthesize(F0, np.ascontiguousarray(SP), np.ascontiguousarray(np.where(hushed[:, None], np.clip(AP, 0, 1), np.clip(AP, 0, 1) ** 1.3)), rate, FRAME)
    y = resample_poly(y, RATE // rate, 1)

    # every note equally present, each with its own small rise and fall
    gain = np.ones(len(y))
    secs = np.arange(len(y)) / RATE
    level = []
    for a, b, _ in edges:
        seg = y[int(a * RATE):max(int(a * RATE) + 64, int(b * RATE))]
        level.append(np.sqrt(np.mean(seg**2)) + 1e-6)
    want = np.median(level)
    knots = [(0, np.clip(want / level[0], 0.4, 3))]
    for (a, b, _), lv in zip(edges, level):
        g = np.clip(want / lv, 0.4, 3)
        knots += [(a, g), (max(a + 0.01, b), g * 0.86)]
    gain *= np.interp(secs, *zip(*knots))
    soft = np.ones(n)  # consonants: a singer spits them out
    for k, (a, b, last) in enumerate(edges):
        soft[(t >= a - pre[k]) & (t < a)] = CRISP
        soft[(t >= b) & (t < last)] = CRISP
    gain *= np.interp(secs, t, np.convolve(np.pad(soft, 2, "edge"), np.ones(5) / 5, "valid"))
    stop = edges[-1][2]
    gain *= np.clip((stop + 0.05 - secs) / 0.06, 0, 1) * np.clip(secs / 0.01, 0, 1)
    return y * gain / want * 0.1, zero


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def pluck(midi, d, bright=0.5, seed=0):
    """A nylon string: Karplus and Strong's delay line, one period at a time."""
    n, period = int(d * RATE), RATE / hz(midi)
    p = int(period)
    buf = np.random.default_rng(1000 + int(midi) * 7 + seed).uniform(-1, 1, p)
    buf = sosfilt(butter(1, 1500 + 5000 * bright, "lp", fs=RATE, output="sos"), np.tile(buf, 3))[p:2 * p]
    out = np.zeros(n + p)
    for i in range(0, n, p):
        out[i:i + p] = buf[: len(out[i:i + p])]
        buf = 0.994 * (0.5 * buf + 0.5 * np.roll(buf, 1))
    t = np.arange(n) / RATE
    exact = np.interp(np.arange(n) * p / period, np.arange(n + p), out)  # the exact pitch, not the nearest whole period
    return exact * np.clip((d - t) / 0.03, 0, 1)


def bell(midi, d=0.9):
    t = np.arange(int(d * RATE)) / RATE
    f = hz(midi)
    return sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * k) for h, a, k in ((1, 1, 4.5), (3.93, 0.3, 12), (9.2, 0.08, 28))) * np.clip(t / 0.002, 0, 1) * np.clip((d - t) / 0.04, 0, 1)


def band(total, zero, beat, song, phrases, melody):
    """Ukulele, round bass, hand percussion, and bells that play the tune where nobody sings. Stereo."""
    n = int(total * RATE)
    out, rng = np.zeros((n + RATE, 2)), np.random.default_rng(3)
    swing, do = song.get("swing"), song["do"]

    def put(x, at, g, pan=0.0):
        s = int(round(at * RATE))
        if s < 0:
            x, s = x[-s:], 0
        e = min(len(out), s + len(x))
        if e > s:
            a = (pan + 1) * np.pi / 4
            out[s:e, 0] += x[: e - s] * g * np.cos(a) * 1.414
            out[s:e, 1] += x[: e - s] * g * np.sin(a) * 1.414

    def noise(d, lo, hi, fall):
        t = np.arange(int(d * RATE)) / RATE
        return sosfilt(butter(2, [lo, hi], "bp", fs=RATE, output="sos"), rng.standard_normal(len(t))) * np.exp(-t * fall)

    unit = beat * 3 if swing else beat  # one tap of the foot
    taps = {}  # tap number -> chord
    at = 0
    for p in phrases:
        for c in p["chords"].split():
            name, long = c.split(":")
            for k in range(int(round(float(long) * beat / unit * 2))):  # half taps, so that one-beat chords are heard
                taps[at + k] = CHORDS[name]
            at += int(round(float(long) * beat / unit * 2))
    first, last = -int(np.ceil(zero / unit)), at // 2
    for k in range(first, last + 1):
        when = zero + k * unit
        if when > total:
            break
        end = k >= last
        chord = taps.get(2 * k, CHORDS["I"])
        root = do + chord[0] - 24
        while root < 38:
            root += 12
        t = np.arange(int(unit * 0.9 * RATE)) / RATE
        low = root if k % 2 == 0 or end else root + (7 if root + 7 < 56 else -5)
        bass = np.tanh(1.3 * (np.sin(2 * np.pi * hz(low) * t) + 0.35 * np.sin(4 * np.pi * hz(low) * t))) * np.exp(-t * 3.2) * np.clip(t / 0.006, 0, 1) * np.clip((t[-1] - t) / 0.03, 0, 1)
        if when >= -0.01:
            put(bass, when, 0.3)
            kick = np.arange(int(0.25 * RATE)) / RATE
            put(np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-kick * 45)) / RATE) * np.exp(-kick * 15), when, 0.34 if k % 2 == 0 else 0.12)
            if k % 2 and not end:
                for z in range(3):
                    put(noise(0.09, 900, 4200, 42), when + z * 0.011, 0.16, 0.15 * (z - 1))  # a few hands clapping
        strums = [(0, 1.0)] if end else ([(0, 0.55), (2 / 3, 1.0)] if swing else [(0, 0.5), (0.5, 1.0)])
        for u, g in strums:
            ch = taps.get(2 * k + (1 if u >= 0.5 else 0), chord)
            notes = sorted(do + 12 * o + c for o in (0, 1) for c in ch if 57 <= do + 12 * o + c <= 76)[:4]
            for j, m in enumerate(notes if u else notes[::-1]):
                put(pluck(m, 1.6 if end else unit * 0.8, 0.45, j), when + u * unit + j * 0.012, 0.11 * g, -0.35)
        if not end:
            for u in ((0, 1 / 3, 2 / 3) if swing else (0, 0.5)):
                put(noise(0.05, 6000, 14000, 70), when + u * unit, 0.05 if u else 0.03, 0.45)
    for t0, midi, g in melody:
        put(bell(midi + 12), t0, 0.13 * g, 0.3)
    ir = np.random.default_rng(5).standard_normal((int(1.1 * RATE), 2)) * np.exp(-np.arange(int(1.1 * RATE)) / RATE * 6)[:, None]
    ir = sosfilt(butter(1, [250, 5000], "bp", fs=RATE, output="sos"), ir, axis=0)
    ir /= np.sqrt((ir**2).sum(0))
    wet = np.stack([fftconvolve(out[:, c], ir[:, c])[: len(out)] for c in range(2)], 1)
    return (out + 0.12 * wet)[:n]


def make(video, build, kokoro, parse, polish):
    song = {"bpm": 120, "do": 65, "voice": "af_heart", "small": 1.12, "friends": ["af_bella", "am_puck"], "lead": 2, "tail": 2, **video["song"]}
    if song["tune"] not in TUNES:
        raise SystemExit(f"no tune '{song['tune']}': choose from {', '.join(TUNES)}")
    tune = TUNES[song["tune"]]
    song["swing"] = tune.get("swing", False)
    beat = 60 / song["bpm"] / (3 if song["swing"] else 1)  # one count of the notes; the foot taps every beat, or every three in a swing tune
    phonemize = lambda w: kokoro.tokenizer.phonemize(w, "en-us")
    lines, phrases = [], []
    for i, line in enumerate(song["lines"]):
        line = {"say": line} if isinstance(line, str) else line
        phrase = {**tune["phrases"][line.get("phrase", i) % len(tune["phrases"])]}
        if "notes" in line:
            phrase["notes"] = line["notes"]
        words = words_of(line["say"], parse)
        notes = notes_of(phrase["notes"], song["do"])
        total = sum(b for _, b in notes)
        if total > phrase["beats"] + phrase.get("pickup", 0) + 1e-6:
            raise SystemExit(f"line {i + 1} has {total} beats of notes, the phrase has {phrase['beats'] + phrase.get('pickup', 0)}")
        have, need = sum(len(s) for _, ws in words for s in ws), sum(m is not None for m, _ in notes)
        if have != need:
            raise SystemExit(f"line {i + 1}, '{line['say']}': {have} syllables for {need} notes ({phrase['notes']}). Split words with '-', hold one with '_', or change the words")
        lines.append((line.get("id", f"l{i + 1}"), words, notes, phrase.get("pickup", 0)))
        phrases.append(phrase)
    unit = beat * (3 if song["swing"] else 1)
    zero = max(song["lead"] * unit, lines[0][3] * beat + 0.15)  # the first bar starts here
    length = zero + sum(p["beats"] for p in phrases) * beat
    total = round(length + (song["tail"] - 1) * unit, 3)
    track, beats, heard, now, done = np.zeros(int((total + 1) * RATE)), [], [], zero, {}
    line_of = lambda words: [ws for _, ws in words]
    for i, ((name, words, notes, pickup), phrase) in enumerate(zip(lines, phrases)):
        t, sung, tokens, k = now - pickup * beat, [], [], 0
        for midi, b in notes:
            if midi is not None:
                sung.append([t, t + b * beat, [midi]])
            t += b * beat
        flat = []  # '_' joins the note before it
        for shown, ws in words:
            start = len(flat)
            for s in (s for w in ws for s in w):
                if s == "_":
                    flat[-1][1] = sung[k][1]
                    flat[-1][2] += sung[k][2]
                else:
                    flat.append(sung[k])
                heard.append({"t": round(sung[k][0], 3), "d": round(sung[k][1] - sung[k][0], 3), "midi": sung[k][2][0] if s != "_" else sung[k][2][-1], "line": i, "word": len(tokens)})
                k += 1
            tokens.append({"text": shown, "say": " ".join("".join(s for s in w if s != "_") for w in ws), "start": round(flat[start][0], 3), "end": round(flat[-1][1], 3)})
        base = flat[0][0]
        rel = [(a - base, b - base, m) for a, b, m in flat]
        singers = [(song["voice"], song["small"], 0, 1.0, 0)] + [(v, song["small"] * (1.07 if v[1] == "f" else 1.16), c, 0.34, d) for v, c, d in zip(song["friends"], (9, -8), (0.014, 0.023))]
        for voice, small, cents, level, late in singers:
            same = json.dumps([voice, line_of(words), [[round(a, 4), round(b, 4), m] for a, b, m in rel]])
            if same not in done:  # a refrain is sung once
                done[same] = sing_line(kokoro, phonemize, voice, [w for _, ws in words for w in ws], rel, small, cents, i * 10 + len(voice))
            y, pre = done[same]
            s = int((base - pre + late) * RATE)
            if s < 0:
                y, s = y[-s:], 0
            e = min(len(track), s + len(y))
            track[s:e] += y[: e - s] * level
        beats.append({"id": name, "start": tokens[0]["start"], "end": tokens[-1]["end"], "words": tokens})
        now += phrase["beats"] * beat
    room = np.random.default_rng(11).standard_normal(int(0.7 * RATE)) * np.exp(-np.arange(int(0.7 * RATE)) / RATE * 9)
    room = sosfilt(butter(1, [300, 4500], "bp", fs=RATE, output="sos"), room)
    track = polish(track + 0.13 * fftconvolve(track, room / np.sqrt((room**2).sum()))[: len(track)])[: int(total * RATE)]
    sf.write(build / "voice.wav", track.astype(np.float32), RATE, subtype="PCM_24")
    # the bells answer in the rests: the last note of a line again, an octave up
    bells = [(x["t"], x["midi"], 0.35) for x in heard]
    sf.write(build / "band.wav", band(total, zero, beat, song, phrases, bells).astype(np.float32), RATE, subtype="PCM_24")
    info = {"bpm": song["bpm"], "beat": round(unit, 5), "start": round(zero, 4), "tune": tune["name"], "notes": heard}
    (build / "timing.json").write_text(json.dumps({"duration": total, "beats": beats, "song": info}, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"song: {total:.2f}s, {len(beats)} lines, {len(heard)} notes")
