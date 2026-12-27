"""Download the free Kokoro voice model once and expose its word timings.

usage: python engine/setup.py        (about 350 MB into .models/, skipped when already there)
"""
import hashlib
import urllib.request
from pathlib import Path

import onnx
from onnx import TensorProto, helper

MODELS = Path(__file__).resolve().parent.parent / ".models"
BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
FILES = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}


def fetch(name, digest):
    path = MODELS / name
    if not path.exists():
        print("downloading", name)
        tmp = path.with_suffix(".part")
        urllib.request.urlretrieve(BASE + name, tmp)
        tmp.rename(path)
    got = hashlib.sha256(path.read_bytes()).hexdigest()
    if got != digest:
        path.unlink()
        raise SystemExit(f"{name} does not match its checksum, deleted it; run again")
    return path


def main():
    MODELS.mkdir(exist_ok=True)
    timed = MODELS / "kokoro-timed.onnx"
    fetch("voices-v1.0.bin", FILES["voices-v1.0.bin"])
    if timed.exists():
        return print("voice model ready")
    source = fetch("kokoro-v1.0.onnx", FILES["kokoro-v1.0.onnx"])
    model = onnx.load(str(source))
    clip = [n for n in model.graph.node if n.name == "/encoder/Clip"]
    assert len(clip) == 1, "the voice model changed, cannot find its durations"
    model.graph.node.append(helper.make_node("Cast", [clip[0].output[0]], ["duration"], to=TensorProto.INT64))
    model.graph.output.append(helper.make_tensor_value_info("duration", TensorProto.INT64, None))
    onnx.save(model, str(timed))
    source.unlink()
    print("voice model ready")


if __name__ == "__main__":
    main()
