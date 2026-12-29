"""All the water on Earth pulled into one ball, at true scale, in 3D (Blender, Cycles).

Sources (USGS Water Science School, "How Much Water is There on Earth?"; NASA Earth fact sheet):
  all water, oceans to clouds: 1,386,000,000 km3 -> a ball 1,385 km (860 mi) across
  liquid fresh water (ground water, swamps, lakes, rivers): a ball 272.8 km (169.5 mi) across
  fresh water in lakes and rivers: 93,113 km3 -> a ball 56.2 km (34.9 mi) across
  Earth: mean radius 6,371 km (diameter 12,742 km); nine balls in a row are 12,465 km.
  The oceans hold about 96.5 % of it.
Units: 1 Blender unit = 1 km.
"""
import copy
import math
import os
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

IMG = Path(__file__).resolve().parents[2] / "node_modules/three-globe/example/img"  # NASA Blue Marble maps
R = 6371.0
BALLS = {  # name: (diameter km, lat, lon)
    "all": (1385.0, 38.6, -98.4),  # over Kansas
    "fresh": (272.8, 37.6, -85.3),  # over Kentucky
    "lakes": (56.2, 33.75, -84.39),  # over Atlanta
}
SUN = Vector((0.70, -0.55, 0.45)).normalized()  # towards the sun: from the right, a little behind and above


def build(ctx, kit):
    b, fps, T = ctx.beat, ctx.fps, ctx.duration
    frames = range(ctx.frames + 1)
    kit.setup(fps, samples=16, view="ACES 1.3", exposure=0.75)
    world = kit.clear()

    # ---- the planet, turned so Kansas faces the camera (-Y) with north up ----
    earth = kit.sphere("Earth", R, level=7)
    earth.rotation_mode = "QUATERNION"
    turn = Quaternion((1, 0, 0), math.radians(38.6)) @ Quaternion((0, 0, 1), math.radians(-90 + 98.4))
    earth.rotation_quaternion = turn
    E = turn.to_matrix().to_4x4()
    site = {k: E @ kit.surface_point(lat, lon, R) for k, (_, lat, lon) in BALLS.items()}

    drain = earth_material(kit, earth, ctx)
    if not os.environ.get("NO_AIR"):
        kit.atmosphere(R, top=60.0, density=0.35, haze=0.0)
    kit.sun(SUN, strength=4.2, color=(1.0, 0.93, 0.84))
    kit.sun((-0.75, 0.55, 0.3), strength=0.35, color=(0.55, 0.7, 1.0), angle=2.0, name="Rim")  # a cool rim from behind
    kit.stars(n_stars=2600, radius=3.0e6, size=2200.0, strength=9.0)
    n = kit.Nodes(world)
    bg = n("ShaderNodeBackground", inputs={"Color": (0.004, 0.006, 0.014), "Strength": 1.0})
    n.link(bg, n("ShaderNodeOutputWorld").inputs["Surface"])

    # ---- the water balls: they sit on the ground, and grow as the cube root of the water in them ----
    def grow(t, a, z):
        return kit.clamp((t - a) / z) ** (1 / 3) if t > a else 0.0

    drained = lambda t: kit.EASE["inOut"](kit.inv(b["every"]["start"] - 0.1, b["squeeze"]["end"] + 0.2, t))
    kit.animate_value(drain, lambda f: drained(f / fps), frames)
    show = {
        "all": lambda t: drained(t) ** (1 / 3),
        "fresh": lambda t: grow(t, b["fresh"]["start"] + 0.5, 1.6),
        "lakes": lambda t: grow(t, b["lakes"]["start"] + 0.35, 1.0),
    }
    balls = {}
    for name, (d, _, _) in BALLS.items():
        ball = kit.sphere(f"Ball-{name}", d / 2, level=5)
        ball.data.materials.append(water(kit, d / 2))
        normal = site[name].normalized()

        def place(o, t, d=d, normal=normal, name=name):
            s = max(show[name](t), 1e-4)
            o.scale = (d / 2 * s,) * 3
            o.location = normal * (R + d / 2 * s - 0.02 * d)
            o.hide_render = s < 0.002
            return ["scale", "location", "hide_render"]

        kit.key_every_frame(ball, frames, fps, place)
        balls[name] = ball

    # ---- nine copies in a row under the globe: one mesh, nine instances ----
    proto = balls["all"]
    row_mesh = bpy.data.meshes.new_from_object(proto.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    row = []
    rz = R + 1385 / 2 + 420  # above the globe, in the sun
    for i in range(9):
        o = bpy.data.objects.new(f"Row-{i}", row_mesh)
        bpy.context.scene.collection.objects.link(o)
        row.append(o)
        x = (i - 4) * 1385.0
        t_in = b["nine"]["start"] + 0.9 + i * 0.17

        def pop(o, t, x=x, t_in=t_in):
            s = kit.EASE["outBack"](kit.inv(t_in, t_in + 0.45, t)) * (1 - kit.smooth(b["salt"]["start"] - 0.2, b["salt"]["start"] + 0.5, t))
            s = max(s, 1e-4)
            o.scale = (1385 / 2 * s,) * 3
            o.location = (x, 0.0, rz)
            o.hide_render = s < 0.002
            return ["scale", "location", "hide_render"]

        kit.key_every_frame(o, frames, fps, pop)

    # ---- the camera: shots joined by quaternion slerp ----
    def local(name):
        nrm = site[name].normalized()
        east = Vector((0, 0, 1)).cross(nrm).normalized()
        north = nrm.cross(east)
        return nrm, east, north

    def view(target, dist, elev, az, lens=50.0, shift=(0.0, -0.1)):
        """Look at a point from dist km away, elev degrees above its horizon, from az degrees east of south."""
        nrm = Vector(target).normalized()
        east = Vector((0, 0, 1)).cross(nrm).normalized()
        north = nrm.cross(east)
        a, e = math.radians(az), math.radians(elev)
        back = (-north * math.cos(a) + east * math.sin(a)) * math.cos(e) + nrm * math.sin(e)
        return kit.Shot(target, -back, dist, up=nrm, lens=lens, shift=shift)

    def top(name, lift=0.5):  # a point inside the ball, lift of the way up
        d0 = BALLS[name][0]
        return site[name].normalized() * (R + d0 * lift)

    full = kit.Shot((0, 0, 0), (0, 1, 0), 66000, lens=85.0, shift=(0.0, -0.11))
    full_in = kit.Shot((0, 0, 0), (0, 1, 0), 57000, lens=85.0, shift=(0.0, -0.11))
    rowshot = kit.Shot((0, 0, 1100), (0, 1, 0), 70000, lens=85.0, shift=(0.0, -0.1))
    big = view(top("all"), 5600, 22, 8)
    big_wide = view(top("all"), 6600, 26, 0)
    pair1 = view((top("all") * 0.55 + top("fresh") * 0.45), 6200, 28, 0)
    fresh = view(top("fresh"), 1900, 26, 0)
    pair2 = view((top("fresh") * 0.5 + top("lakes") * 0.5), 1900, 30, 90)
    lakes = view(top("lakes"), 430, 24, 70)
    away = view(top("lakes"), 2500, 60, 70)  # straight up first: a direct line to the full view runs through the planet

    def near(shot, f):
        """The same shot from f times the distance: a hold creeps towards it, so the picture never stops."""
        s = copy.copy(shot)
        s.distance = shot.distance * f
        return s

    keys = [
        (0.0, full),
        (b["every"]["start"], full_in, "inOut"),
        (b["squeeze"]["start"] - 0.2, full_in, "linear"),
        (b["size"]["start"] - 0.1, big, "inOut"),
        (b["size"]["end"] + 0.3, near(big, 0.94), "linear"),
        (b["nine"]["start"] + 1.2, rowshot, "inOut"),
        (b["nine"]["end"] + 0.4, near(rowshot, 1.05), "linear"),
        (b["salt"]["start"] + 1.4, big_wide, "inOut"),
        (b["fresh"]["start"] + 0.2, near(big_wide, 0.94), "linear"),
        (b["fresh"]["start"] + 2.2, pair1, "inOut"),
        (b["freshsize"]["start"] - 0.3, near(pair1, 0.95), "linear"),
        (b["freshsize"]["start"] + 1.0, fresh, "inOut"),
        (b["lakes"]["start"] - 0.1, near(fresh, 0.92), "linear"),
        (b["lakes"]["start"] + 1.3, pair2, "inOut"),
        (b["lakesize"]["start"] - 0.2, near(pair2, 0.96), "linear"),
        (b["lakesize"]["start"] + 1.0, lakes, "inOut"),
        (b["blue"]["start"] - 0.3, near(lakes, 0.92), "linear"),
        (b["blue"]["start"] + 0.5, away, "in"),
        (b["blue"]["start"] + 2.2, near(full, 1.06), "out"),
        (T, full, "linear"),  # where the video starts, so it loops
    ]

    def path(t):
        for (t0, s0, *_), (t1, s1, *e) in zip(keys, keys[1:]):
            if t <= t1:
                k = kit.EASE[e[0] if e else "inOut"](kit.inv(t0, t1, t))
                q, target, dist, lens, shift = kit.blend(s0, s1, k)
                # a slow drift, so no shot is ever quite still
                drift = Quaternion((0, 0, 1), math.radians(0.25 * math.sin(t * 0.35)))
                return drift @ q, target, dist, lens, shift
        return kit.blend(keys[-1][1], keys[-1][1], 0)

    for f in frames:
        q, target, dist, *_ = path(f / fps)
        height = (target - (q @ Vector((0, 0, -1))) * dist).length - R
        if height < 40:
            raise SystemExit(f"the camera is {height:.0f} km above the ground at {f / fps:.2f} s")

    cam = kit.camera(clip=(0.5, 1.0e7))
    kit.fly(cam, path, frames, fps)

    def screen(f):
        out = {}
        for name, o in balls.items():
            out[name] = [round(v, 2) for v in kit.project(cam, o.matrix_world.translation, o.scale[0])[:3]]
        out["earth"] = [round(v, 2) for v in kit.project(cam, (0, 0, 0), R)[:3]]
        out["row"] = [[round(v, 2) for v in kit.project(cam, o.matrix_world.translation, o.scale[0])[:3]] for o in row]
        out["drain"] = round(drained(f / fps), 4)
        return out

    return {"screen": screen}


def earth_material(kit, earth, ctx):
    """Blue Marble colour, glossy oceans that drain away, ice that melts back to rock, bumpy land, city lights at night."""
    mat = bpy.data.materials.new("Earth")
    n = kit.Nodes(mat)
    out = n("ShaderNodeOutputMaterial")
    uv, tc = kit.equirect(n)
    day = n.image(IMG / "earth-blue-marble.jpg", uv)
    wet = n.image(IMG / "earth-water.png", uv, colorspace="Non-Color", interpolation="Linear")
    topo = n.image(IMG / "earth-topology.png", uv, colorspace="Non-Color")
    night = n.image(IMG / "earth-night.jpg", uv)
    drain = n.value(0.0, "drain")

    ocean = n("ShaderNodeSeparateColor")
    n.link(wet.outputs["Color"], ocean.inputs[0])
    sea = ocean.outputs[0]
    dry = n.math("MULTIPLY", sea, drain)
    # a drained sea floor: the bathymetry shading of the map, in dry grey-brown rock
    gray = n("ShaderNodeRGBToBW")
    n.link(day.outputs["Color"], gray.inputs[0])
    floor_ramp = n("ShaderNodeValToRGB")
    e = floor_ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, (0.035, 0.028, 0.024, 1)
    e[1].position, e[1].color = 0.25, (0.30, 0.24, 0.19, 1)
    n.link(n.math("MULTIPLY", gray, 2.4), floor_ramp.inputs[0])
    # ice on land: bright and grey in the map; it goes with the water
    hsv = n("ShaderNodeSeparateColor", mode="HSV")
    n.link(day.outputs["Color"], hsv.inputs[0])
    ice = n.math("MULTIPLY", n.math("MULTIPLY", n("ShaderNodeMapRange", inputs={"Value": hsv.outputs[2], 1: 0.45, 2: 0.75}).outputs[0],
                                     n("ShaderNodeMapRange", inputs={"Value": hsv.outputs[1], 1: 0.35, 2: 0.1}).outputs[0]),
                 n.math("SUBTRACT", 1.0, sea))
    melt = n.math("MULTIPLY", ice, drain)
    color = n.mix(dry, day.outputs["Color"], floor_ramp.outputs[0])
    # the map is ~10 km a pixel: fine noise adds ground texture that only shows close up (2-30 km features)
    detail = n("ShaderNodeTexNoise", inputs={"Scale": 900.0, "Detail": 8.0, "Roughness": 0.62, "Lacunarity": 2.2})
    n.link(tc.outputs["Object"], detail.inputs["Vector"])
    grain = n("ShaderNodeMapRange", inputs={"Value": detail.outputs["Fac"], 1: 0.3, 2: 0.7, 3: 0.72, 4: 1.28})
    color = n.mix(1.0, color, grain.outputs[0], blend="MULTIPLY")
    color = n.mix(melt, color, (0.16, 0.14, 0.13))

    bsdf = n("ShaderNodeBsdfPrincipled")
    n.link(color, bsdf.inputs["Base Color"])
    # water is glossy, land and dry floor are rough
    rough = n("ShaderNodeMapRange", inputs={"Value": n.math("MULTIPLY", sea, n.math("SUBTRACT", 1.0, drain)), 1: 0.0, 2: 1.0, 3: 0.92, 4: 0.32})
    n.link(rough.outputs[0], bsdf.inputs["Roughness"])
    bsdf.inputs["Specular IOR Level"].default_value = 0.5
    bump = n("ShaderNodeBump", inputs={"Strength": 0.35, "Distance": 0.02})
    height = n.math("ADD", topo.outputs["Color"], n.math("MULTIPLY", detail.outputs["Fac"], 0.05))
    n.link(height, bump.inputs["Height"])
    n.link(bump.outputs[0], bsdf.inputs["Normal"])
    # city lights: only on the night side, fading through dusk
    geo = n("ShaderNodeNewGeometry")
    dot = n("ShaderNodeVectorMath", operation="DOT_PRODUCT")
    n.link(geo.outputs["Normal"], dot.inputs[0])
    dot.inputs[1].default_value = SUN
    dark = n("ShaderNodeMapRange", inputs={"Value": dot.outputs["Value"], 1: 0.05, 2: -0.18})
    lights = n.math("MULTIPLY", n.math("POWER", n("ShaderNodeRGBToBW", inputs={"Color": night.outputs["Color"]}), 1.6), dark.outputs[0])
    n.link(night.outputs["Color"], bsdf.inputs["Emission Color"])
    n.link(n.math("MULTIPLY", lights, 2.2), bsdf.inputs["Emission Strength"])
    n.link(bsdf, out.inputs["Surface"])
    earth.data.materials.append(mat)
    return drain


def water(kit, radius):
    """Clear water: refraction (IOR 1.333) and a blue body; its shadow lets blue light through."""
    mat = bpy.data.materials.new(f"Water-{radius:.0f}")
    n = kit.Nodes(mat)
    out = n("ShaderNodeOutputMaterial")
    bsdf = n("ShaderNodeBsdfPrincipled", inputs={"Base Color": (0.80, 0.93, 1.0), "Roughness": 0.0, "IOR": 1.333, "Transmission Weight": 1.0})
    shadow = n("ShaderNodeBsdfTransparent", inputs={"Color": (0.52, 0.62, 0.74)})
    path = n("ShaderNodeLightPath")
    mix = n("ShaderNodeMixShader")
    n.link(path.outputs["Is Shadow Ray"], mix.inputs[0])
    n.link(bsdf, mix.inputs[1])
    n.link(shadow, mix.inputs[2])
    n.link(mix, out.inputs["Surface"])
    # the same depth of blue whatever the size, so each reads as water: light scatters and is absorbed
    # over about one radius (homogeneous, so it costs little)
    vol = n("ShaderNodeVolumePrincipled", inputs={"Color": (0.12, 0.42, 1.0), "Density": 0.45 / radius, "Absorption Color": (0.03, 0.30, 0.92), "Anisotropy": 0.3})
    none = n("ShaderNodeVolumeAbsorption", inputs={"Density": 0.0})
    vmix = n("ShaderNodeMixShader")  # shadow rays skip the body, so the ball's shadow is soft blue, not black
    n.link(path.outputs["Is Shadow Ray"], vmix.inputs[0])
    n.link(vol, vmix.inputs[1])
    n.link(none, vmix.inputs[2])
    n.link(vmix, out.inputs["Volume"])
    return mat
