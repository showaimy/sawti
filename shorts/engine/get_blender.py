"""Download the official Blender LTS build once, verified against its published SHA-256, into .blender/.

usage: python engine/get_blender.py
"""
import hashlib
import tarfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSION = "5.2.6"  # LTS; it ships the ACES 1.3 and ACES 2.0 views
NAME = f"blender-{VERSION}-linux-x64"
URL = f"https://download.blender.org/release/Blender{VERSION.rsplit('.', 1)[0]}/{NAME}.tar.xz"
SHA256 = "cb46b4a3f2cb033e4a1813d024ca5b184bd8738194e5aca8e6d313cd8a4cde4e"  # from blender-5.2.6.sha256 on download.blender.org


def main():
    home = ROOT / ".blender"
    if (home / NAME / "blender").exists():
        return print("blender ready:", home / NAME)
    home.mkdir(exist_ok=True)
    tar = home / f"{NAME}.tar.xz"
    if not tar.exists():
        print("downloading", URL)
        urllib.request.urlretrieve(URL, tar.with_suffix(".part"))
        tar.with_suffix(".part").rename(tar)
    h = hashlib.sha256()
    with open(tar, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    if h.hexdigest() != SHA256:
        tar.unlink()
        raise SystemExit("the Blender download does not match its checksum, deleted it")
    with tarfile.open(tar) as t:
        t.extractall(home, filter="tar")
    tar.unlink()
    print("blender ready:", home / NAME)


if __name__ == "__main__":
    main()
