"""Script -> narration + exact word timings.

usage: python engine/voice.py videos/<id>

Reads video.json, writes build/voice.wav (48 kHz mono) and build/timing.json.
In a beat's "say", [[shown|spoken]] shows one thing in the captions and says another,
e.g. "This is [[$1 MILLION|one million dollars]]."
"""
import json
import os
import re
import sys
import traceback
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import butter, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / ".models"
RATE = 48000
PUNCT = ".,!?;:…"


def parse(say):
    """-> [(shown text, [spoken words])]; punctuation stays on the spoken words."""
    out = []
    for m in re.finditer(r"\[\[(.+?)\|(.+?)\]\]([.,!?;:…]*)|(\S+)", say):
        if m.group(1):
            words = m.group(2).split()
            words[-1] += m.group(3)
            out.append((m.group(1) + m.group(3), words))
        else:
            out.append((m.group(4), [m.group(4)]))
    return out


def edit(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]


def bare(ph):
    return re.sub(r"[ˈˌː.,!?;:…\s]", "", ph)


def align(words, groups, phonemize):
    """Spoken words -> (start, end). The phonemizer may merge words ("of the") or split them."""
    ph = [bare(phonemize(w)) for w in words]
    n, m = len(words), len(groups)
    best = {(0, 0): (0, None)}
    for i in range(n + 1):
        for j in range(m + 1):
            if (i, j) not in best:
                continue
            for a, b in ((1, 1), (2, 1), (3, 1), (1, 2), (1, 3)):
                if i + a > n or j + b > m:
                    continue
                cost = edit("".join(ph[i:i + a]), "".join(bare(g[0]) for g in groups[j:j + b]))
                total = best[(i, j)][0] + cost + 0.1 * (a + b - 2)
                if (i + a, j + b) not in best or total < best[(i + a, j + b)][0]:
                    best[(i + a, j + b)] = (total, (i, j))
    if (n, m) not in best:
        raise SystemExit(f"could not line up the words {words} with the audio")
    spans, at = [None] * n, (n, m)
    while at != (0, 0):
        i, j = best[at][1]
        start, end = groups[j][1], groups[at[1] - 1][2]
        size = [max(1, len(p)) for p in ph[i:at[0]]]
        edge = start
        for k, s in enumerate(size):
            nxt = edge + (end - start) * s / sum(size)
            spans[i + k] = (edge, nxt)
            edge = nxt
        at = (i, j)
    return spans


def polish(x):
    """Rumble out, a little body and presence, gentle compression."""
    x = sosfilt(butter(2, 75, "hp", fs=RATE, output="sos"), x)
    x = x + 0.22 * sosfilt(butter(1, [2500, 6500], "bp", fs=RATE, output="sos"), x)
    x = x + 0.12 * sosfilt(butter(1, [110, 260], "bp", fs=RATE, output="sos"), x)
    env = np.abs(x)
    a, r = np.exp(-1 / (0.004 * RATE)), np.exp(-1 / (0.12 * RATE))
    step = 16
    e, cur = env[: len(env) // step * step].reshape(-1, step).max(1), 0.0
    ea, er = a ** step, r ** step
    for i, v in enumerate(e):
        k = ea if v > cur else er
        cur = k * cur + (1 - k) * v
        e[i] = cur
    e = np.interp(np.arange(len(x)), np.arange(len(e)) * step, e)
    thr = 0.16
    gain = (np.maximum(e, thr) / thr) ** (1 / 2.6 - 1)
    x = x * gain
    return x / (np.max(np.abs(x)) + 1e-9) * 0.89


def main():
    folder = Path(sys.argv[1]).resolve()
    video = json.loads((folder / "video.json").read_text())
    build = folder / "build"
    build.mkdir(exist_ok=True)
    if "song" in video:  # sung, not spoken
        from sing import make
        kokoro = Kokoro(str(MODELS / "kokoro-timed.onnx"), str(MODELS / "voices-v1.0.bin"))
        return make(video, build, kokoro, parse, polish)
    if not video["beats"]:  # a loop or a silent cartoon: "seconds" in video.json says how long
        total = float(video["seconds"])
        sf.write(build / "voice.wav", np.zeros(int(total * RATE), np.float32), RATE, subtype="PCM_24")
        (build / "timing.json").write_text(json.dumps({"duration": total, "beats": []}))
        return print(f"no voice: {total:.2f}s")
    kokoro = Kokoro(str(MODELS / "kokoro-timed.onnx"), str(MODELS / "voices-v1.0.bin"))
    if not kokoro.has_timings:
        raise SystemExit("the voice model has no timing output, run engine/setup.py")
    voice, lang = video.get("voice", "bm_george"), "en-gb" if video.get("voice", "bm_george")[0] == "b" else "en-us"
    phonemize = lambda w: kokoro.tokenizer.phonemize(w, lang)

    parts, beats, now = [], [], float(video.get("lead", 0.12))
    parts.append(np.zeros(int(now * RATE)))
    for beat in video["beats"]:
        shown = parse(beat["say"])
        words = [w for _, ws in shown for w in ws]
        audio, rate, phones = kokoro.create_timed(
            " ".join(words), voice, float(beat.get("speed", video.get("speed", 1.05))), lang,
            sentence_pause=0.12, clause_pause=0.05)
        audio = resample_poly(audio.astype(np.float64), RATE // rate, 1)
        groups, cur = [], None
        for p in phones:
            if p.phoneme == " ":
                if cur:
                    groups.append(cur)
                cur = None
            else:
                cur = [cur[0] + p.phoneme, cur[1], p.end] if cur else [p.phoneme, p.start, p.end]
        if cur:
            groups.append(cur)
        groups = [g for g in groups if bare(g[0])]
        spans = align(words, groups, phonemize)
        tokens, i = [], 0
        for text, ws in shown:
            tokens.append({"text": text, "say": " ".join(ws), "start": round(now + spans[i][0], 3),
                           "end": round(now + spans[i + len(ws) - 1][1], 3)})
            i += len(ws)
        length = len(audio) / RATE
        beats.append({"id": beat["id"], "start": round(now, 3), "end": round(now + length, 3), "words": tokens})
        gap = float(beat.get("gap", 0.2))
        parts += [audio, np.zeros(int(gap * RATE))]
        now += length + gap
    voice_track = polish(np.concatenate(parts))
    sf.write(build / "voice.wav", voice_track.astype(np.float32), RATE, subtype="PCM_24")
    total = round(now + float(video.get("tail", 0.3)), 3)
    (build / "timing.json").write_text(json.dumps({"duration": total, "beats": beats}, indent=1, ensure_ascii=False))
    print(f"voice: {total:.2f}s, {sum(len(b['words']) for b in beats)} caption words")


if __name__ == "__main__":
    try:
        main()
    except (Exception, SystemExit) as e:  # say it on the run's page
        if os.environ.get("GITHUB_ACTIONS") and not (isinstance(e, SystemExit) and not e.code):
            at = traceback.extract_tb(e.__traceback__)[-1]
            print(f"::error::{type(e).__name__}: {e} ({Path(at.filename).name}:{at.lineno})".replace("\n", " "))
        raise
