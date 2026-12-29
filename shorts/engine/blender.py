"""Renders the 3D part of a video with Blender (Cycles), headless.

usage: python engine/blender.py videos/<id> prepare              -> build/screen.json (where things are on screen, per frame)
       python engine/blender.py videos/<id> frames A B           -> build/frames/NNNNN.png for frames A..B-1
       python engine/blender.py videos/<id> share K N            -> frames K, K+N, K+2N, ... (one machine's share)
       python engine/blender.py videos/<id> still F [F ...]      -> build/stills/NNNNN.png
options: --samples N  --scale P (resolution percent, for tests)  --fps N (default: video.json fps)

Outside Blender this finds the binary (env BLENDER, or .blender/ from engine/get_blender.py) and runs itself inside it.
The scene is videos/<id>/scene.py: build(ctx) -> {"screen": fn(frame) -> dict} after building the bpy scene.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def binary():
    if os.environ.get("BLENDER"):
        return os.environ["BLENDER"]
    found = sorted((ROOT / ".blender").glob("blender-*/blender"))
    if not found:
        raise SystemExit("no Blender: run python engine/get_blender.py first, or set BLENDER")
    return str(found[-1])


def outside():
    cmd = [binary(), "-b", "--factory-startup", "-noaudio", "--python-exit-code", "1", "-P", __file__, "--", *sys.argv[1:]]
    sys.exit(subprocess.call(cmd))


def arg(args, name, default):
    if f"--{name}" in args:
        i = args.index(f"--{name}")
        v = args[i + 1]
        del args[i : i + 2]
        return type(default)(v)
    return default


def inside():
    import importlib.util

    import bpy

    sys.path.insert(0, str(ROOT / "engine/bl"))
    import kit

    args = sys.argv[sys.argv.index("--") + 1 :]
    samples, scale = arg(args, "samples", 0), arg(args, "scale", 100)
    folder, mode, nums = Path(args[0]).resolve(), args[1], [int(a) for a in args[2:]]
    meta = json.loads((folder / "video.json").read_text())
    fps = arg(args, "fps", int(meta.get("fps", 30)))
    ctx = kit.Ctx(folder, fps)
    spec = importlib.util.spec_from_file_location("scene", folder / "scene.py")
    scene = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(scene)
    t0 = time.time()
    hooks = scene.build(ctx, kit)
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 0, ctx.frames - 1
    if samples:
        sc.cycles.samples = samples
    sc.render.resolution_percentage = scale
    sc.render.image_settings.color_depth = "8"  # dithered by Blender; the overlay adds grain on top
    print(f"scene built in {time.time() - t0:.1f}s, {ctx.frames} frames at {fps} fps", flush=True)
    build = folder / "build"
    if mode == "prepare":
        out = []
        for f in range(ctx.frames):
            sc.frame_set(f)
            out.append(hooks["screen"](f))
        (build / "screen.json").write_text(json.dumps({"fps": fps, "frames": out}, separators=(",", ":")))
        print(f"screen: {ctx.frames} frames")
        return
    if mode == "share":  # every N-th frame from K: each machine gets the same mix of easy and hard shots
        k, n = nums
        todo, where = range(k, ctx.frames, n), build / "frames"
    elif mode == "frames":
        todo, where = range(nums[0], min(nums[1], ctx.frames)), build / "frames"
    elif mode == "still":
        todo, where = nums, build / "stills"
    else:
        raise SystemExit(f"unknown mode {mode}")
    where.mkdir(parents=True, exist_ok=True)
    times = []
    for f in todo:
        path = where / f"{f:05d}.png"
        if mode != "still" and path.exists():
            continue  # a re-run picks up where it stopped
        t = time.time()
        sc.frame_set(f)
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        times.append(time.time() - t)
        print(f"frame {f}: {times[-1]:.1f}s", flush=True)
    if times:
        print(f"{len(times)} frames, {sum(times) / len(times):.1f}s per frame, {sum(times):.0f}s in all")


if __name__ == "__main__":
    try:
        import bpy  # noqa: F401
    except ImportError:
        outside()
    else:
        inside()
