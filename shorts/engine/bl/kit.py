"""Building blocks for Blender scenes, used inside Blender's own Python.

Units: 1 Blender unit = 1 km, so true scale is just the real number.
A scene.py gets a Ctx (timing, beats, fps) and builds with these helpers.
"""
import json
import math
import os
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

W, H = 1080, 1920


# ---------- timing, the same easing as engine/lib/core.mjs ----------
def clamp(x, a=0.0, b=1.0):
    return min(b, max(a, x))


def lerp(a, b, t):
    return a + (b - a) * t


def inv(a, b, x):
    return clamp((x - a) / (b - a)) if b != a else float(x >= b)


def smooth(a, b, x):
    t = inv(a, b, x)
    return t * t * (3 - 2 * t)


EASE = {
    "linear": lambda t: t,
    "in": lambda t: t ** 3,
    "out": lambda t: 1 - (1 - t) ** 3,
    "inOut": lambda t: 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2,
    "inOut5": lambda t: 16 * t ** 5 if t < 0.5 else 1 - (-2 * t + 2) ** 5 / 2,
    "outBack": lambda t: 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
}


def segment(t, keys):
    """keys: [(time, value, ease into this key)] -> (value before, value after, eased 0..1)."""
    if t <= keys[0][0]:
        return keys[0][1], keys[0][1], 0.0
    for (t0, v0, *_), (t1, v1, *e) in zip(keys, keys[1:]):
        if t <= t1:
            return v0, v1, EASE[e[0] if e else "inOut"](inv(t0, t1, t))
    return keys[-1][1], keys[-1][1], 1.0


def kf(t, keys):
    a, b, k = segment(t, keys)
    return lerp(a, b, k)


def kf_log(t, keys):
    a, b, k = segment(t, keys)
    return math.exp(lerp(math.log(a), math.log(b), k))


class Ctx:
    def __init__(self, folder, fps):
        self.folder = Path(folder)
        self.meta = json.loads((self.folder / "video.json").read_text())
        self.timing = json.loads((self.folder / "build/timing.json").read_text())
        self.beat = {b["id"]: b for b in self.timing["beats"]}
        self.fps = fps
        self.duration = self.timing["duration"]
        self.frames = round(self.duration * fps)


# ---------- render settings ----------
def setup(fps, samples=64, view="ACES 1.3", look=None, exposure=0.0):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    sc.cycles.max_bounces = 8
    sc.cycles.transmission_bounces = 8
    sc.cycles.volume_bounces = 1
    # Ray-marched volumes: measured on the water-ball scene, 15-20 s against 274 s a frame for the
    # unbiased (null-scattering) default, with the same look once denoised.
    sc.cycles.volume_biased, sc.cycles.volume_step_rate, sc.cycles.volume_max_steps = True, 4.0, 96
    if os.environ.get("VOL"):  # biased,step_rate,max_steps: for timing tests
        bi, sr, ms = os.environ["VOL"].split(",")
        sc.cycles.volume_biased, sc.cycles.volume_step_rate, sc.cycles.volume_max_steps = bi == "1", float(sr), int(ms)
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.cycles.sample_clamp_indirect = 8.0
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    sc.render.fps = fps
    sc.render.use_persistent_data = True  # keep the BVH and images between frames
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.5
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.color_depth = "16"
    sc.render.image_settings.compression = 15
    sc.display_settings.display_device = "sRGB"
    view = os.environ.get("VIEW", view)  # for comparing looks
    try:
        sc.view_settings.view_transform = view
    except TypeError as e:
        raise SystemExit(f"this Blender has no {view!r} view: {e}")
    if look:
        sc.view_settings.look = look
    sc.view_settings.exposure = exposure
    return sc


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    w = bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    return w


# ---------- shader-node helper ----------
class Nodes:
    """n = Nodes(material); n('ShaderNodeMath', operation='MULTIPLY', inputs={1: 2.0})."""

    def __init__(self, owner):
        owner.use_nodes = True
        self.tree = owner.node_tree
        self.tree.nodes.clear()

    def __call__(self, kind, inputs=None, **props):
        node = self.tree.nodes.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        for k, v in (inputs or {}).items():
            self.set(node.inputs[k], v)
        return node

    def set(self, socket, v):
        if hasattr(v, "bl_idname") or isinstance(v, bpy.types.NodeSocket):
            self.link(v, socket)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and socket.type == "RGBA":
            socket.default_value = (*v, 1.0)
        else:
            socket.default_value = v

    def link(self, a, b):
        out = a.outputs[0] if hasattr(a, "outputs") and not isinstance(a, bpy.types.NodeSocket) else a
        self.tree.links.new(out, b)

    def math(self, op, a, b=0.0, clamp_=False):
        m = self("ShaderNodeMath", operation=op, use_clamp=clamp_)
        self.set(m.inputs[0], a)
        self.set(m.inputs[1], b)
        return m

    def mix(self, fac, a, b, blend="MIX"):
        m = self("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        self.set(m.inputs["Factor"], fac)
        self.set(m.inputs[6], a)
        self.set(m.inputs[7], b)
        return m.outputs[2]

    def value(self, v, name=None):
        node = self("ShaderNodeValue")
        node.outputs[0].default_value = v
        if name:
            node.name = node.label = name
        return node

    def image(self, path, vector=None, colorspace="sRGB", interpolation="Cubic"):
        img = bpy.data.images.load(str(path), check_existing=True)
        img.colorspace_settings.name = colorspace
        node = self("ShaderNodeTexImage", image=img, interpolation=interpolation, extension="EXTEND")
        if vector is not None:
            self.link(vector, node.inputs["Vector"])
        return node


def animate_value(node, keys_fn, frames, path="default_value"):
    """Keyframe a Value node every frame from a python function of the frame."""
    sock = node.outputs[0]
    for f in frames:
        sock.default_value = keys_fn(f)
        sock.keyframe_insert(path, frame=f)
    linear(node.id_data)


def linear(idblock):
    ad = getattr(idblock, "animation_data", None)
    if not ad or not ad.action:
        return
    for fc in fcurves(ad.action):
        for p in fc.keyframe_points:
            p.interpolation = "LINEAR"


def fcurves(action):
    if hasattr(action, "fcurves") and len(getattr(action, "fcurves", [])):
        return list(action.fcurves)
    out = []  # layered actions (Blender 4.4+)
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out += list(bag.fcurves)
    return out


# ---------- geometry ----------
def sphere(name, radius, level=5, location=(0, 0, 0), parent=None):
    """A cube made round by a subdivision surface and a cast: even quads, no poles, a clean silhouette."""
    mesh = bpy.data.meshes.new(name)
    v = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    mesh.from_pydata(v, [], f)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    sub = obj.modifiers.new("subdivision", "SUBSURF")
    sub.levels = min(level, 3)
    sub.render_levels = level
    cast = obj.modifiers.new("round", "CAST")
    cast.factor = 1.0
    cast.radius = 0
    cast.use_radius_as_size = False
    cast.size = 1.0
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj.scale = (radius,) * 3
    obj.location = location
    if parent:
        obj.parent = parent
    return obj


def surface_point(lat, lon, r):
    la, lo = math.radians(lat), math.radians(lon)
    return Vector((r * math.cos(la) * math.cos(lo), r * math.cos(la) * math.sin(lo), r * math.sin(la)))


def equirect(n):
    """Object coordinates -> (u, v) of an equirectangular map, done in the shader so there is no UV seam."""
    tc = n("ShaderNodeTexCoord")
    sep = n("ShaderNodeSeparateXYZ")
    n.link(tc.outputs["Object"], sep.inputs[0])
    lon = n.math("ARCTAN2", sep.outputs["Y"], sep.outputs["X"])
    length = n("ShaderNodeVectorMath", operation="LENGTH")
    n.link(tc.outputs["Object"], length.inputs[0])
    lat = n.math("ARCSINE", n.math("DIVIDE", sep.outputs["Z"], length.outputs["Value"]))
    u = n.math("MULTIPLY_ADD", lon, 1 / (2 * math.pi))
    u.inputs[2].default_value = 0.5
    v = n.math("MULTIPLY_ADD", lat, 1 / math.pi)
    v.inputs[2].default_value = 0.5
    comb = n("ShaderNodeCombineXYZ")
    n.link(u, comb.inputs[0])
    n.link(v, comb.inputs[1])
    return comb, tc


# ---------- light and air ----------
def sun(direction, strength=4.0, color=(1.0, 0.96, 0.9), angle=0.53, name="Sun"):
    data = bpy.data.lights.new(name, "SUN")
    data.energy = strength
    data.color = color
    data.angle = math.radians(angle)
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector(direction).normalized().to_track_quat("Z", "Y")  # the light shines along -Z
    return obj


# Rayleigh scattering of air at sea level, per km, for 680 / 550 / 440 nm: it goes as 1 / wavelength^4,
# which is why the limb is blue and the light that crosses more air turns orange.
RAYLEIGH = (0.0058, 0.0135, 0.0331)
SCALE_HEIGHT = 8.0  # km


def atmosphere(planet_r, top=60.0, density=1.0, haze=0.0, parent=None):
    """A real volume: Rayleigh-coloured scattering that thins exponentially with height, rendered by path tracing."""
    shell = sphere("Atmosphere", planet_r + top, level=5, parent=parent)
    mat = bpy.data.materials.new("Air")
    n = Nodes(mat)
    out = n("ShaderNodeOutputMaterial")
    tc = n("ShaderNodeTexCoord")
    length = n("ShaderNodeVectorMath", operation="LENGTH")
    n.link(tc.outputs["Object"], length.inputs[0])
    # object coordinates are in units of the shell radius
    h = n.math("SUBTRACT", n.math("MULTIPLY", length.outputs["Value"], planet_r + top), planet_r)
    rho = n.math("EXPONENT", n.math("DIVIDE", n.math("MULTIPLY", h, -1.0), SCALE_HEIGHT))
    m = max(RAYLEIGH)
    scatter = n("ShaderNodeVolumeScatter", inputs={"Color": tuple(c / m for c in RAYLEIGH), "Anisotropy": 0.0})
    n.link(n.math("MULTIPLY", rho, m * density), scatter.inputs["Density"])
    vol = scatter
    if haze > 0:  # a little Mie haze low down: forward scattering, grey
        mie = n("ShaderNodeVolumeScatter", inputs={"Color": (1, 1, 1), "Anisotropy": 0.76})
        hz = n.math("EXPONENT", n.math("DIVIDE", n.math("MULTIPLY", h, -1.0), 1.2))
        n.link(n.math("MULTIPLY", hz, haze), mie.inputs["Density"])
        add = n("ShaderNodeAddShader")
        n.link(scatter.outputs[0], add.inputs[0])
        n.link(mie.outputs[0], add.inputs[1])
        vol = add
    n.link(vol.outputs[0], out.inputs["Volume"])
    shell.data.materials.append(mat)
    shell.visible_shadow = False
    return shell


def stars(n_stars=2500, radius=4.0e6, seed=3, size=2600.0, strength=12.0):
    """Thousands of stars as instances of one tiny emissive sphere (geometry nodes)."""
    mesh = bpy.data.meshes.new("StarField")
    obj = bpy.data.objects.new("StarField", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("stars", "NODES")
    tree = bpy.data.node_groups.new("Stars", "GeometryNodeTree")
    tree.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    mod.node_group = tree
    N = tree.nodes
    L = tree.links
    out = N.new("NodeGroupOutput")
    ico = N.new("GeometryNodeMeshIcoSphere")
    ico.inputs["Radius"].default_value = radius
    ico.inputs["Subdivisions"].default_value = 6
    pts = N.new("GeometryNodeDistributePointsOnFaces")
    pts.inputs["Density"].default_value = n_stars / (4 * math.pi * radius ** 2)
    pts.inputs["Seed"].default_value = seed
    star = N.new("GeometryNodeMeshIcoSphere")
    star.inputs["Radius"].default_value = 1.0
    star.inputs["Subdivisions"].default_value = 1
    rnd = N.new("FunctionNodeRandomValue")
    rnd.inputs["Min"].default_value = 0.0
    rnd.inputs["Max"].default_value = 1.0
    pw = N.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 6.0
    sz = N.new("ShaderNodeMath")
    sz.operation = "MULTIPLY_ADD"
    sz.inputs[1].default_value = size * 2.5
    sz.inputs[2].default_value = size
    inst = N.new("GeometryNodeInstanceOnPoints")
    mat = bpy.data.materials.new("Star")
    nn = Nodes(mat)
    em = nn("ShaderNodeEmission", inputs={"Color": (1, 1, 1), "Strength": strength})
    attr = nn("ShaderNodeAttribute", attribute_type="INSTANCER", attribute_name="tint")
    ramp = nn("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.75, 0.82, 1.0, 1)
    ramp.color_ramp.elements[1].color = (1.0, 0.86, 0.7, 1)
    nn.link(attr.outputs["Fac"], ramp.inputs[0])
    nn.link(ramp.outputs[0], em.inputs["Color"])
    o = nn("ShaderNodeOutputMaterial")
    nn.link(em, o.inputs["Surface"])
    setm = N.new("GeometryNodeSetMaterial")
    setm.inputs["Material"].default_value = mat
    store = N.new("GeometryNodeStoreNamedAttribute")
    store.data_type = "FLOAT"
    store.domain = "INSTANCE"
    store.inputs["Name"].default_value = "tint"
    rnd2 = N.new("FunctionNodeRandomValue")
    rnd2.inputs["Seed"].default_value = 9
    L.new(ico.outputs["Mesh"], pts.inputs["Mesh"])
    L.new(pts.outputs["Points"], inst.inputs["Points"])
    L.new(star.outputs["Mesh"], setm.inputs["Geometry"])
    L.new(setm.outputs["Geometry"], inst.inputs["Instance"])
    L.new(rnd.outputs["Value"], pw.inputs[0])
    L.new(pw.outputs[0], sz.inputs[0])
    L.new(sz.outputs[0], inst.inputs["Scale"])
    L.new(inst.outputs["Instances"], store.inputs["Geometry"])
    L.new(rnd2.outputs["Value"], store.inputs["Value"])
    L.new(store.outputs["Geometry"], out.inputs["Geometry"])
    obj.visible_shadow = False
    obj.visible_diffuse = False
    obj.visible_glossy = True
    return obj


# ---------- camera ----------
def look_quat(direction, up=(0, 0, 1)):
    """The camera orientation that looks along direction, with up as close to up as it can."""
    return Vector(direction).normalized().to_track_quat("-Z", "Y") if abs(Vector(direction).normalized().dot(Vector(up).normalized())) > 0.999 else _look(direction, up)


def _look(direction, up):
    f = Vector(direction).normalized()
    r = f.cross(Vector(up)).normalized()
    u = r.cross(f)
    m = Matrix((r, u, -f)).transposed()
    return m.to_quaternion()


class Shot:
    """Where the camera looks: a target, the way it looks there (quaternion), how far, the lens and the frame shift."""

    def __init__(self, target, direction, distance, up=(0, 0, 1), lens=70.0, shift=(0.0, 0.0)):
        self.target = Vector(target)
        self.q = look_quat(direction, up)
        self.distance = distance
        self.lens = lens
        self.shift = shift

    def closer(self, k):
        """The same shot, k times the distance: a hold that creeps in never reads as a frozen picture."""
        c = Shot.__new__(Shot)
        c.__dict__.update(self.__dict__)
        c.distance = self.distance * k
        return c


def blend(a, b, k):
    """Between two shots: quaternion slerp for the turn, log-space for the distance, so zooms feel even."""
    q = a.q.slerp(b.q, k)
    target = a.target.lerp(b.target, k)
    dist = math.exp(lerp(math.log(a.distance), math.log(b.distance), k))
    lens = lerp(a.lens, b.lens, k)
    shift = (lerp(a.shift[0], b.shift[0], k), lerp(a.shift[1], b.shift[1], k))
    return q, target, dist, lens, shift


def camera(clip=(1.0, 2.0e7)):
    data = bpy.data.cameras.new("Camera")
    data.sensor_fit = "VERTICAL"
    data.sensor_height = 36.0
    data.clip_start, data.clip_end = clip
    cam = bpy.data.objects.new("Camera", data)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    cam.rotation_mode = "QUATERNION"
    return cam


def fly(cam, path, frames, fps):
    """path(t) -> (quaternion, target, distance, lens, shift). Keys every frame, linear between, so motion blur follows it."""
    for f in frames:
        q, target, dist, lens, shift = path(f / fps)
        cam.rotation_quaternion = q
        cam.location = target - (q @ Vector((0, 0, -1))) * dist
        cam.data.lens = lens
        cam.data.shift_x, cam.data.shift_y = shift
        cam.keyframe_insert("rotation_quaternion", frame=f)
        cam.keyframe_insert("location", frame=f)
        cam.data.keyframe_insert("lens", frame=f)
        cam.data.keyframe_insert("shift_x", frame=f)
        cam.data.keyframe_insert("shift_y", frame=f)
    linear(cam)
    linear(cam.data)


def key_every_frame(obj, frames, fps, fn):
    """fn(obj, t) sets the object's state; it is keyed on every frame (linear), quaternions included."""
    for f in frames:
        for path in fn(obj, f / fps):
            obj.keyframe_insert(path, frame=f)
    linear(obj)


def project(cam, point, radius=0.0):
    """World point -> pixel (x, y from the top) and the on-screen radius of a sphere of that radius there."""
    from bpy_extras.object_utils import world_to_camera_view

    sc = bpy.context.scene
    p = world_to_camera_view(sc, cam, Vector(point))
    x, y = p.x * W, (1 - p.y) * H
    if not radius:
        return x, y, 0.0, p.z
    up = cam.matrix_world.to_quaternion() @ Vector((0, 1, 0))
    q = world_to_camera_view(sc, cam, Vector(point) + up * radius)
    # a sphere's outline is a little wider than its radius at the centre's depth: 1 / sqrt(1 - (r/d)^2)
    d = (Vector(point) - cam.matrix_world.translation).length
    wide = 1 / math.sqrt(max(1e-6, 1 - (radius / d) ** 2))
    return x, y, math.hypot(q.x * W - x, (1 - q.y) * H - y) * wide, p.z
