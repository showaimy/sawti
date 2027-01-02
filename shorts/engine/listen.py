"""Check by ear, without ears: transcribe the finished audio and compare it with the script.

usage: python engine/listen.py videos/<id>     exits 1 when too many words are not understood
"""
import difflib
import json
import re
import sys
import tarfile
import urllib.request
from pathlib import Path

import numpy as np
import sherpa_onnx
import soundfile as sf
from scipy.signal import resample_poly

MODELS = Path(__file__).resolve().parent.parent / ".models"
NAME = "sherpa-onnx-whisper-base.en"
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()


def spell(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    for size, name in ((10**12, "trillion"), (10**9, "billion"), (10**6, "million"), (1000, "thousand"), (100, "hundred")):
        if n >= size:
            return spell(n // size) + " " + name + ("" if n % size == 0 else " " + spell(n % size))
    return str(n)


def norm(text):
    text = text.lower().replace("%", " percent").replace("-", " ").replace("u.s.", "us")
    text = re.sub(r"\$\s?([\d,.]+)( million| billion| trillion)?", lambda m: f"{m.group(1)}{m.group(2) or ''} dollars", text)
    text = re.sub(r"\d[\d,]*", lambda m: spell(int(m.group().replace(",", ""))), text)
    text = re.sub(r"[^a-z' ]", " ", text).replace("metres", "meters").replace("'", "")
    return text.split()


def in_tune(build, notes):
    """The sung voice against its notes, and its level against the band."""
    import pyworld
    v, rate = sf.read(build / "voice.wav")
    b, _ = sf.read(build / "band.wav")
    f0, t = pyworld.harvest(resample_poly(v, 1, 2), rate // 2, f0_floor=90, f0_ceil=900, frame_period=5.0)
    off = []
    for n in notes:
        on = (t > n["t"] + min(0.1, n["d"] * 0.3)) & (t < n["t"] + n["d"] * 0.75) & (f0 > 0)
        off.append(abs(69 + 12 * np.log2(np.median(f0[on]) / 440) - n["midi"]) if on.sum() > 2 else 9)
    ok, loud = np.mean(np.array(off) < 0.5), 20 * np.log10(np.sqrt((v**2).mean()) / np.sqrt((b**2).mean()))
    print(f"sung: {ok:.0%} of {len(notes)} notes in tune, the voice {loud:+.1f} dB against the band")
    return ok >= 0.9 and loud > -6


def main():
    build = Path(sys.argv[1]).resolve() / "build"
    if not json.loads((build / "timing.json").read_text(encoding="utf-8"))["beats"]:
        return print("nothing is said")
    folder = MODELS / NAME
    if not folder.exists():
        with urllib.request.urlopen(f"https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{NAME}.tar.bz2") as r, tarfile.open(fileobj=r, mode="r|bz2") as z:
            z.extractall(MODELS, filter="data")
    asr = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=str(folder / "base.en-encoder.int8.onnx"), decoder=str(folder / "base.en-decoder.int8.onnx"), tokens=str(folder / "base.en-tokens.txt"), num_threads=4)
    x, rate = sf.read(build / "audio.wav", always_2d=True)
    x = resample_poly(x.mean(1), 16000, rate).astype(np.float32)
    beats = json.loads((build / "timing.json").read_text(encoding="utf-8"))["beats"]
    # Whisper takes 30 s at a time: cut in the pauses between lines
    said, heard, group = [], [], []
    for i, b in enumerate(beats):
        group.append(b)
        nxt = beats[i + 1] if i + 1 < len(beats) else None
        if nxt is None or nxt["end"] - group[0]["start"] > 26:
            s = asr.create_stream()
            a, z = max(0, group[0]["start"] - 0.2), group[-1]["end"] + 0.25
            s.accept_waveform(16000, x[int(a * 16000):int(z * 16000)])
            asr.decode_stream(s)
            heard += norm(s.result.text)
            said += norm(" ".join(w["say"] for g in group for w in g["words"]))
            group = []
    m = difflib.SequenceMatcher(None, said, heard, autojunk=False)
    ok = sum(k.size for k in m.get_matching_blocks()) / max(1, len(said))
    print(f"heard: {ok:.0%} of {len(said)} words understood in the final mix")
    for tag, a, b, c, d in m.get_opcodes():
        if tag != "equal":
            print(f"   script '{' '.join(said[a:b])}' -> heard '{' '.join(heard[c:d])}'"[:200])
    song = json.loads((build / "timing.json").read_text(encoding="utf-8")).get("song")
    if song:  # the listener was made for speech and hears little of a melody, so here it only informs
        sys.exit(0 if in_tune(build, song["notes"]) else 1)
    sys.exit(0 if ok >= 0.85 else 1)


if __name__ == "__main__":
    main()
