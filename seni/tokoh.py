"""Tokoh Yuzui dari tanah liat, dibentuk dan dirender dengan Blender (modul bpy).
Pakai: python3 seni/tokoh.py <folder hasil> [tokoh:mood ...] [--kecil]
Manik mata tidak ikut dirender; posisinya ditulis ke mata-<tokoh>.json lalu digambar oleh public/art.js."""
import bpy, json, math, os, sys
from mathutils import Vector, noise, Euler
from bpy_extras.object_utils import world_to_camera_view

ARGS = [a for a in sys.argv[2:] if not a.startswith('--')]
OUT, KECIL = sys.argv[1], '--kecil' in sys.argv
C = dict(kulit='#f0a27c', kulit2='#f3b993', merah='#dd4a3a', ungu='#7440b8', krem='#fff0cf', kumis='#ebe3f7', toska='#2c9fb3', magenta='#d6327a',
         plum='#51307f', oranye='#ff8a3a', mint='#4fc7ab', hijau='#93cf3a', perut='#e4ee9a', mulut='#6d1020', lidah='#ef7468', putih='#fffdf6', kuning='#ffc93c', pink='#ffb3d2')
mats = {}

def mat(n):
    if n in mats: return mats[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; N, L = t.nodes.new, t.links.new
    rgb = [int(C[n][i:i + 2], 16) / 255 for i in (1, 3, 5)]
    b.inputs['Base Color'].default_value = [((c + .055) / 1.055) ** 2.4 for c in rgb] + [1]
    gloss = n in ('putih', 'mulut', 'lidah')
    b.inputs['Roughness'].default_value = .22 if gloss else .5
    b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.06, .03, .02)
    if not gloss:  # sidik jari dan bekas tekanan
        co = N('ShaderNodeTexCoord'); w = N('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = 9; w.inputs['Distortion'].default_value = 7; w.inputs['Detail Scale'].default_value = .7
        ns = N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 5; mul = N('ShaderNodeMath'); mul.operation = 'MULTIPLY'; ramp = N('ShaderNodeMath'); ramp.operation = 'GREATER_THAN'; ramp.inputs[1].default_value = .5
        L(co.outputs['Object'], w.inputs['Vector']); L(co.outputs['Object'], ns.inputs['Vector']); L(ns.outputs[0], mul.inputs[1]); L(w.outputs['Fac'], mul.inputs[0])
        bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .16; bp.inputs['Distance'].default_value = .02; L(mul.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    mats[n] = m; return m

def rapi(o, m, amp=.012, k=4.0):
    me = o.data; me.materials.clear(); me.materials.append(mat(m)); s = Vector((hash_(o.name), 0, 0))
    vs = [(v.co.copy(), v.normal.copy()) for v in me.vertices]
    for v, (c, n) in zip(me.vertices, vs): v.co = c + n * (noise.noise((o.matrix_world @ c) * k + s) * amp + noise.noise((o.matrix_world @ c) * k * 3 + s) * amp * .3)
    for p in me.polygons: p.use_smooth = True
    return o
cnt = [0]
def hash_(_): cnt[0] += 1; return cnt[0] * 3.7

def bola(m, loc, s, rot=(0, 0, 0), amp=.012):
    s = (s,) * 3 if isinstance(s, (int, float)) else s
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, location=(0, 0, 0)); o = bpy.context.object
    for v in o.data.vertices: v.co = Vector(a * b for a, b in zip(v.co, s))
    o.data.update(); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.view_layer.update()
    return rapi(o, m, min(amp, min(s) * .12))

def tali(m, pts, rad, amp=.01, tutup=False, flat=1.0, dasar=None):
    """Gulungan tanah liat lewat titik pts dengan jari-jari rad (angka atau daftar)."""
    rad = [rad] * len(pts) if isinstance(rad, (int, float)) else rad
    P = [Vector(p) for p in pts]; n = len(P); path = []
    seg = range(n if tutup else n - 1); at = lambda i: P[i % n] if tutup else P[max(0, min(n - 1, i))]; ar = lambda i: rad[i % n] if tutup else rad[max(0, min(n - 1, i))]
    for i in seg:
        for j in range(12):
            t = j / 12; a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
            path.append((.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), ar(i) + (ar(i + 1) - ar(i)) * (t * t * (3 - 2 * t))))
    if not tutup:
        path.append((P[-1], rad[-1]))
        def topi(c, dr, r): return [(c + dr * r * math.sin(a), max(r * math.cos(a), r * .02)) for a in [math.pi / 2 * q / 6 for q in range(1, 7)]]
        path = topi(path[0][0], (path[0][0] - path[1][0]).normalized(), path[0][1])[::-1] + path + topi(path[-1][0], (path[-1][0] - path[-2][0]).normalized(), path[-1][1])
    K = 28; V, F, up = [], [], None; T = len(path)
    for i, (c, r) in enumerate(path):
        d = (path[(i + 1) % T][0] - path[i - 1][0]) if tutup else (path[min(T - 1, i + 1)][0] - path[max(0, i - 1)][0]); d.normalize()
        if up is None: up = d.orthogonal() if abs(d.y) > .9 else Vector((0, 1, 0))
        up = (up - d * up.dot(d)).normalized(); sd = d.cross(up)
        V += [c + (up * math.cos(a) * flat + sd * math.sin(a)) * r for a in [2 * math.pi * q / K for q in range(K)]]
    for i in range(T if tutup else T - 1):
        for q in range(K): a, b, e = i * K, ((i + 1) % T) * K, (q + 1) % K; F.append((a + q, a + e, b + e, b + q))
    if dasar is not None: V = [Vector((v.x, v.y, max(v.z, dasar))) for v in V]
    me = bpy.data.meshes.new('tali'); me.from_pydata(V, [], F); me.update()
    o = bpy.data.objects.new('tali', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    return rapi(o, m, amp)

def cincin(m, c, rx, ry, r, tilt=0, n=16):
    e = Euler((0, math.radians(tilt), 0)); return tali(m, [Vector(c) + (Vector((math.cos(a) * rx, math.sin(a) * ry, 0))).copy() @ e.to_matrix().transposed() for a in [2 * math.pi * i / n for i in range(n)]], r, tutup=True)

mata = []
def bola_mata(loc, r, lihat=(0, 0), pr=.36, atas=None, bawah=None, kulit='kulit'):
    """Mata, dengan kelopak atas/bawah (0 terbuka, 1 tertutup). Manik mata dicatat, bukan dirender."""
    bola('putih', loc, (r, r * .8, r), amp=.002); L = Vector(loc)
    mata.append((L + Vector((lihat[0] * r, -r * .8, lihat[1] * r)), r * pr))
    for tutup, arah in ((atas, 1), (bawah, -1)):
        if not tutup: continue
        val, miring = tutup if isinstance(tutup, tuple) else (tutup, 0)
        o = bola(kulit, loc, (r * 1.13, r * .98, r * 1.13), amp=.002); me = o.data
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); a = math.radians(miring); nrm = Vector((math.sin(a), 0, math.cos(a))) * arah
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=nrm * (r * (1 - 2 * val)), plane_no=nrm, clear_inner=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary]); bm.to_mesh(me); bm.free()

def tangan(m, p, arah, r=.1, kepal=False):
    """Tangan sarung tangan gemuk dengan tiga jari dan jempol. arah: sudut jari dalam derajat di bidang layar."""
    P = Vector(p); bola(m, p, (r, r * .85, r))
    for i, d in enumerate((-38, 0, 38)):
        a = math.radians(arah + d); v = Vector((math.cos(a), 0, math.sin(a)))
        if kepal: bola(m, P + v * r * .62 + Vector((0, -r * .62, 0)), r * .42)
        else: tali(m, [P + v * r * .5, P + v * r * 1.75 + Vector((0, -.02, 0))], [r * .42, r * .36], amp=.004)
def mulut(c, w, h, gigi=True, lidah=True, rot=0, senyum=False):
    x, y, z = c; o = bola('mulut', c, (w, .07, h), (0, rot, 0), amp=.006)
    if senyum:  # atasnya rata, sudutnya naik
        for v in o.data.vertices: v.co.z = min(v.co.z, h * .2) + .75 * h * (v.co.x / w) ** 2
        o.data.update();
        if gigi: tali('putih', [(x + d * w, y - .055 + abs(d) * .03, c[2] + h * (.02 + .75 * d * d)) for d in (-.6, -.3, 0, .3, .6)], h * .15, amp=0)
        bola('lidah', (x, y - .04, c[2] - h * .58), (w * .5, .05, h * .3), amp=.006); return
    if gigi: bola('putih', (x, y - .045, z + h * .62), (w * .5, .045, h * .26), (0, rot, 0), amp=.004)
    if lidah: bola('lidah', (x, y - .04, z - h * .52), (w * .55, .05, h * .34), amp=.006)

# ---------------------------------------------------------------- Kek Gembul
def kakek(mood):
    S = {'biasa': 0, 'kaget': .1, 'marah': 0, 'senang': .1}[mood]
    bola('ungu', (-.27, -.12, .11), (.23, .31, .13)); bola('krem', (-.27, -.38, .2), .075)              # satu sandal saja
    bola('kulit', (.29, -.1, .09), (.17, .27, .1)); [bola('kulit', (.18 + i * .073, -.35 + abs(i - 1.2) * .02, .085), .062 - i * .006) for i in range(4)]
    for x in (-.25, .27): tali('toska', [(x, 0, .5), (x, -.02, .22)], [.2, .19])
    Z, A = .66, (.63, .5, .48); bola('toska', (0, 0, Z), A, amp=.02)
    for dz in (-.27, -.1, .07, .24):
        k = math.sqrt(1 - (dz / A[2]) ** 2); cincin('krem', (0, 0, Z + dz), A[0] * k * .99, A[1] * k * .99, .034)
    H = 1.3 + S; bola('kulit', (0, -.02, H), (.5, .4, .37))
    for x in (-1, 1): bola('kulit', (x * .5, .02, H - .02), (.1, .07, .13)); 
    tali('krem', [(-.4, -.2, .98), (-.15, -.44, .94), (.15, -.44, .94), (.4, -.2, .98)], .075)            # kerah
    # topi tidur
    if mood == 'kaget': pts, rd = [(0, .04, H + .2), (.02, .04, H + .42), (.05, .03, H + .6), (.1, .02, H + .74)], [.4, .27, .14, .06]
    else: pts, rd = [(0, .04, H + .16), (.06, .04, H + .38), (.3, .02, H + .52), (.56, -.02, H + .38), (.66, -.06, H + .14)], [.42, .3, .19, .11, .06]
    tali('ungu', pts, rd); bola('krem', pts[-1], .105, amp=.03); cincin('krem', (0, .0, H + .2), .43, .36, .075)
    E = H + .06
    lid = {'biasa': ((.36, -6), (.3, 8)), 'kaget': (None, None), 'marah': ((.32, 26), (.32, -26)), 'senang': (None, None)}[mood]; g = 1.28 if mood == 'kaget' else 1
    bw = {'marah': .2, 'senang': .36}.get(mood, 0); lz = .28 if mood == 'senang' else 0 if mood == 'kaget' else -.22
    bola_mata((-.17, -.36, E), .145 * g, (.12, lz), .22 if mood == 'kaget' else .36, lid[0], bw)
    bola_mata((.18, -.36, E + .01), .175 * g, (-.12, lz), .2 if mood == 'kaget' else .34, lid[1], bw)
    al = {'biasa': ((.2, .2, .17), (.17, .23, .2)), 'kaget': ((.33, .42, .36), (.37, .46, .39)), 'marah': ((.24, .16, .06), (.06, .17, .27)), 'senang': ((.2, .29, .22), (.23, .31, .22))}[mood]
    for x0, a in ((-.19, al[0]), (.2, al[1])): tali('kumis', [(x0 - .16, -.45, E + a[0]), (x0, -.53, E + a[1]), (x0 + .15, -.48, E + a[2])], [.05, .08, .05], amp=.025)
    N = H - .1; bola('merah', (0, -.52, N), (.14, .13, .125))
    # kumis raksasa: bentuknya mengikuti suasana hati
    q = {'biasa': [(.03, -.46, N - .1), (.24, -.5, N - .15), (.46, -.42, N - .26), (.62, -.36, N - .2)], 'kaget': [(.03, -.46, N - .08), (.28, -.47, N - .06), (.52, -.42, N + .1), (.66, -.38, N + .38)],
         'marah': [(.03, -.46, N - .08), (.28, -.5, N - .13), (.55, -.44, N - .06), (.76, -.4, N + .16)], 'senang': [(.03, -.46, N - .04), (.27, -.5, N - .05), (.52, -.42, N + .02), (.58, -.38, N + .2)]}[mood]
    rk = [.07, .105, .09, .03] if mood in ('senang', 'kaget') else [.09, .135, .1, .03]
    for s in (-1, 1): tali('kumis', [(x * s, y, z) for x, y, z in q], rk, amp=.03)
    if mood == 'kaget': mulut((0, -.49, N - .28), .13, .16)
    if mood == 'senang': mulut((0, -.49, N - .2), .2, .19, senyum=True)
    if mood == 'marah': bola('mulut', (0, -.41, N - .22), (.18, .07, .085)); [bola('putih', (i * .085, -.47, N - .215), (.043, .03, .05), amp=.002) for i in (-1, 0, 1)]
    for s in (-1, 1):
        a = {'biasa': [(.5, 0, .9), (.8, -.05, .74), (.62, -.24, .5)], 'kaget': [(.5, 0, .9), (.72, -.06, .96), (.76, -.1, 1.24)], 'marah': [(.5, 0, .88), (.82, -.12, .72), (.76, -.3, .98)], 'senang': [(.52, 0, .86), (.74, -.22, .66), (.42, -.52, .54)]}[mood]
        a = [(x * s, y, z) for x, y, z in a]; tali('toska', a, [.13, .125, .12]); h = Vector(a[-1]); cincin('krem', h, .115, .115, .035) if mood in ('kaget', 'marah') else None
        d = {'biasa': 250, 'kaget': 80, 'marah': 90, 'senang': 180}[mood]; dr = d if s > 0 else 180 - d
        off = {'biasa': (-.07, -.05, -.06), 'kaget': (.01, 0, .13), 'marah': (0, -.02, .12), 'senang': (-.1, -.06, -.02)}[mood]
        tangan('kulit', h + Vector((off[0] * s, off[1], off[2])), dr, .125 if mood == 'marah' else .1, mood == 'marah')

# ---------------------------------------------------------------- Nek Rolina
def rol(x, y, z, r=0, w=.13, rad=.088):
    a = math.radians(r); d = Vector((math.cos(a), 0, math.sin(a))); P = Vector((x, y, z)); tali('oranye', [P - d * w * .75, P + d * w * .75], rad, amp=.008)
    for t in (-.62, 0, .62):
        u = d.cross(Vector((0, 1, 0))); tali('kuning', [P + d * w * t + (Vector((0, 1, 0)) * math.cos(b) + u * math.sin(b)) * rad for b in [2 * math.pi * i / 10 for i in range(10)]], .02, amp=.002, tutup=True)

def nenek(mood):
    for x in (-.17, .17):                                                                                # sandal monster
        bola('hijau', (x, -.3, .11), (.15, .26, .125)); bola('putih', (x - .05, -.48, .22), .05); bola('putih', (x + .055, -.48, .22), .05)
        for d in (-.05, .055): bola('plum', (x + d, -.528, .222), .017, amp=0)
        for d in (-.06, 0, .06): bola('putih', (x + d, -.545 + abs(d) * .3, .085), (.022, .02, .035), amp=0)
    tali('magenta', [(0, 0, .22), (0, 0, .55), (0, 0, .86), (0, 0, 1.0)], [.4, .28, .2, .19], amp=.02, dasar=.17); cincin('mint', (0, 0, .2), .4, .4, .055); cincin('mint', (0, 0, .68), .245, .245, .045)
    bola('mint', (.06, -.27, .67), .06); tali('mint', [(.06, -.28, .65), (.1, -.33, .48)], [.035, .045]); tali('mint', [(.05, -.28, .65), (0, -.34, .5)], [.035, .045])
    for x, z in ((-.2, .36), (.2, .33), (-.02, .3), (-.17, .55), (.19, .53)):
        r = .4 - (z - .22) * .36; bola('pink', (x, -math.sqrt(max(0, r * r - x * x)), z), (.042, .02, .042), (0, 0, math.degrees(math.asin(x / r))), amp=0)
    H = 1.36 + (.05 if mood == 'kaget' else 0)
    tali('kulit2', [(0, 0, .95), (0, -.01, H - .2)], [.09, .085]); tali('mint', [(-.2, -.02, 1.0), (-.08, -.19, .97), (.08, -.19, .97), (.2, -.02, 1.0), (0, .17, 1.02)], .06, tutup=True)
    bola('kulit2', (0, -.02, H), (.285, .26, .31)); bola('kulit2', (0, -.1, H - .22), (.14, .15, .11))
    for s in (-1, 1): bola('kulit2', (s * .285, 0, H - .02), (.05, .05, .08)); bola('mint', (s * .3, -.03, H - .15), .048)
    # menara rambut penuh rol
    up = 1.16 if mood == 'kaget' else 1; Y = lambda dz: H + .2 + dz * up
    bola('plum', (0, .07, Y(.18)), (.34, .27, .3 * up), amp=.03); bola('plum', (0, .07, Y(.42)), (.22, .2, .24), amp=.03)
    w = 10 if mood == 'kaget' else 0
    for x, dz, r in ((-.27, .1, 32), (0, .13, 0), (.27, .1, -32), (-.15, .33, 12), (.15, .33, -12), (0, .53, 0)): rol(x * (1.12 if w else 1), -.2 + dz * .18 + abs(x) * .3, Y(dz), r + (w if x < 0 else -w) * (1 if x else .8), .125)
    for x in (-.345, .345): rol(x * (1.1 if w else 1), .02, Y(-.09), 80 if x < 0 else 100, .1, .075)
    E = H + .055; k = mood == 'kaget'; r = .125 if k else .1
    li = {'biasa': ((.45, 8), (.4, 4)), 'kaget': (None, None), 'marah': ((.33, 24), (.33, -24)), 'senang': ((.2, -10), (.2, 10))}[mood]; bw = {'senang': .34, 'biasa': .1}.get(mood, 0)
    lk = {'biasa': (.32, -.3), 'kaget': (0, 0), 'marah': (0, -.2), 'senang': (.12, .16)}[mood]
    bola_mata((-.115, -.235, E), r, lk, .26 if k else .38, li[0], bw, 'plum'); bola_mata((.115, -.235, E), r * (1.12 if k else 1), lk, .24 if k else .38, li[1], bw, 'plum')
    b = {'biasa': ((.13, .16, .13), (.17, .23, .18)), 'kaget': ((.19, .25, .22), (.22, .27, .2)), 'marah': ((.17, .14, .06), (.06, .14, .17)), 'senang': ((.12, .18, .15), (.15, .18, .12))}[mood]
    for x0, a in ((-.12, b[0]), (.12, b[1])): tali('plum', [(x0 - .08, -.27, E + a[0]), (x0, -.31, E + a[1]), (x0 + .08, -.28, E + a[2])], [.014, .028, .014], amp=.003)
    tali('kulit2', [(0, -.27, E - .02), (.01, -.36, H - .06)], [.03, .05])                                 # hidung lancip
    for s in (-1, 1): bola('pink', (s * .19, -.215, H - .08), (.05, .025, .035), (0, 0, s * 35), amp=0)
    M = H - .165
    if mood == 'biasa': tali('merah', [(-.1, -.255, M - .005), (0, -.275, M - .025), (.1, -.25, M + .02), (.15, -.21, M + .075)], [.014, .024, .02, .012], amp=.002)
    if mood == 'kaget': mulut((0, -.235, M - .03), .075, .1, gigi=False)
    if mood == 'senang': mulut((0, -.25, M + .005), .135, .12, senyum=True)
    if mood == 'marah': tali('merah', [(-.1, -.24, M - .05), (-.03, -.27, M + .005), (.04, -.27, M - .02), (.11, -.24, M - .045)], [.014, .024, .024, .014], amp=.002)
    for s in (-1, 1):
        a = {'biasa': [(.17, 0, .93), (.4, -.1, .76), (.09, -.36, .84)], 'kaget': [(.17, 0, .93), (.42, -.05, .92), (.5, -.12, 1.2)], 'marah': [(.17, 0, .93), (.46, -.02, .82), (.27, -.16, .66)], 'senang': [(.17, 0, .93), (.4, -.12, .78), (.2, -.36, 1.02)] if s > 0 else [(.17, 0, .93), (.4, -.1, .72), (.16, -.33, .56)]}[mood]
        a = [(x * s, y, z) for x, y, z in a]; tali('magenta', a, [.075, .075, .085]); h = Vector(a[-1]); dg = {'biasa': 105, 'kaget': 75, 'marah': 200, 'senang': 120 if s > 0 else 190}[mood]
        off = {'biasa': (-.03, -.05, .06), 'kaget': (.02, 0, .09), 'marah': (-.02, -.05, -.02), 'senang': (-.03, -.04, .07) if s > 0 else (-.05, -.05, 0)}[mood]
        tangan('kulit2', h + Vector((off[0] * s, off[1], off[2])), dg if s > 0 else 180 - dg, .066)

# ---------------------------------------------------------------- Kiko, kadal penakut
def kadal(mood):
    k = mood == 'kaget'
    for x in (-.2, .2):
        tali('hijau', [(x, 0, .35), (x * 1.25, -.04, .1)], [.13, .1]); [tali('hijau', [(x * 1.25, -.06, .07), (x * 1.25 + d, -.27 + abs(d) * .5, .055)], [.065, .055]) for d in (-.11, 0, .11)]
    bola('hijau', (0, 0, .52), (.32, .28, .38)); bola('perut', (0, -.09, .5), (.235, .22, .3))
    T = {'biasa': [(.05, .22, .26), (.5, .22, .2), (.68, 0, .42), (.5, -.26, .62), (.18, -.42, .6), (-.1, -.42, .7), (-.12, -.42, .86)], 'kaget': [(.05, .22, .26), (.45, .22, .2), (.7, .1, .45), (.62, .05, .85), (.8, 0, 1.08)],
         'marah': [(.05, .22, .26), (.45, .22, .18), (.7, .1, .36), (.6, .05, .64), (.78, 0, .82)], 'senang': [(.05, .22, .26), (.45, .22, .2), (.7, .1, .42), (.62, .02, .72), (.42, 0, .66), (.5, -.02, .5)]}[mood]
    tali('hijau', T, [.17, .14, .12, .11, .095, .08, .05][:len(T) - 1] + [.045])
    for i, t in enumerate(T[1:-1]): bola('ungu', Vector(t) + Vector((.05, -.06, .07)), .05 - i * .005)
    H = 1.12 + (.06 if k else 0); bola('hijau', (0, -.04, H), (.5, .36, .27)); bola('perut', (0, -.14, H - .1), (.4, .29, .16))
    for i, (y, z, r) in enumerate(((-.16, .27, .075), (.0, .3, .095), (.16, .25, .085))): tali('ungu', [(0, y, H + z - .06), (0, y + .04, H + z + (.17 if k else .1))], [r, .022])
    for x, z in ((-.4, .06), (.42, .03), (.36, .12)): bola('ungu', (x, -.2, H + z), (.045, .03, .04), amp=0)
    r = (.235, .26) if k else (.19, .21); E = H + .2
    li = {'biasa': ((.18, -16), (.18, 16)), 'kaget': (None, None), 'marah': ((.34, 25), (.34, -25)), 'senang': (.12, .12)}[mood]; bw = .32 if mood == 'senang' else .12 if mood == 'biasa' else 0
    lk = {'biasa': (.12, -.1), 'kaget': (0, 0), 'marah': (.1, -.22), 'senang': (0, .2)}[mood]
    bola_mata((-.225, -.2, E), r[0], (lk[0], lk[1]), .17 if k else .33, li[0], bw, 'hijau'); bola_mata((.225, -.2, E + .01), r[1], (-lk[0], lk[1]), .17 if k else .32, li[1], bw, 'hijau')
    for s in (-1, 1): bola('mulut', (s * .05, -.415, H + .01), (.014, .01, .018), amp=0)
    M = H - .1
    if mood == 'biasa': tali('mulut', [(-.22, -.38, M), (-.15, -.415, M + .035), (-.07, -.43, M - .025), (.01, -.435, M + .035), (.09, -.43, M - .025), (.16, -.41, M + .035), (.22, -.38, M)], .017, amp=0)
    if k: mulut((0, -.385, M - .03), .17, .125, gigi=False)
    if mood == 'senang': mulut((0, -.4, M - .01), .23, .15, gigi=False, senyum=True); [bola('putih', (s * .1, -.46, M + .02), (.028, .02, .035), amp=0) for s in (-1, 1)]
    if mood == 'marah': bola('mulut', (0, -.39, M - .01), (.2, .06, .06)); [bola('putih', (i * .075, -.44, M), (.034, .02, .036), amp=0) for i in (-2, -1, 0, 1, 2) if abs(i) < 3]
    for s in (-1, 1):
        a = {'biasa': [(.27, -.08, .72), (.4, -.3, .62), (.14 if s > 0 else .2, -.52, .68)], 'kaget': [(.27, -.05, .72), (.48, -.1, .74), (.52, -.16, .96)], 'marah': [(.27, -.05, .72), (.47, -.12, .58), (.34, -.3, .68)], 'senang': [(.27, -.05, .72), (.48, -.12, .7), (.52, -.2, .88)]}[mood]
        a = [(x * s, y, z) for x, y, z in a]; tali('hijau', a, [.075, .068, .06]); d = {'biasa': 150, 'kaget': 75, 'marah': 110, 'senang': 70}[mood]; tangan('hijau', a[-1], d if s > 0 else 180 - d, .068, mood == 'marah')

def cicak(_):
    """Kepala Kiko menghadap kiri, dipakai penunjuk waktu. Ekornya ada di CSS."""
    for z in (.13, .67):
        d = 1 if z > .4 else -1; tali('hijau', [(.2, 0, .4 + d * .16), (.26, 0, .4 + d * .29)], .06); [tali('hijau', [(.26, 0, .4 + d * .29), (.26 + q, 0, .4 + d * .35)], .035, amp=0) for q in (-.07, .02, .09)]
    tali('hijau', [(.05, .1, .4), (.35, .1, .4), (.75, .1, .4)], [.24, .17, .12]); bola('hijau', (-.18, 0, .4), (.38, .26, .29)); bola('perut', (-.36, -.09, .4), (.17, .16, .2))
    for x in (.12, .26, .4): bola('ungu', (x, -.2 + x * .1, .4), .045, amp=0)
    for z in (.27, .55): bola_mata((-.12, -.2, z), .145, (-.25, 0), .36, None, None, 'hijau')

# ---------------------------------------------------------------- studio
UK = {'kakek': (200, 240, 1.98, 1.09), 'nenek': (200, 240, 2.12, 1.17), 'kadal': (160, 180, 1.9, .91), 'cicak': (120, 80, 1.2, .4)}  # lebar, tinggi viewBox, lebar dunia, tengah z
def lampu(loc, e, size, c):
    d = bpy.data.lights.new('l', 'AREA'); d.energy, d.size, d.color = e, size, c; o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
def render(nama, mood):
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.clear(); mata.clear(); cnt[0] = 0
    globals()[nama](mood); W, Ht, lebar, tz = UK[nama]; s = bpy.context.scene
    lampu((-2.6, -3.6, 4), 230, 1.8, (1, .95, .87)); lampu((3.4, -2.6, 1.6), 60, 3, (.8, .87, 1)); lampu((1.6, 3, 3.4), 190, 1.5, (1, .85, .75))
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .78, .9, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = .42
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(cam); s.camera = cam
    dist = 9; cam.location = (0, -dist, tz + .9); cam.rotation_euler = (Vector((0, 0, tz)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cd.sensor_fit = 'HORIZONTAL'; cd.lens = 36 * math.hypot(dist, .9) / lebar
    k = 1.5 if KECIL else 2.5; s.render.resolution_x, s.render.resolution_y = int(W * k), int(Ht * k)
    s.render.engine = 'CYCLES'; s.cycles.samples = 24 if KECIL else 64; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = os.path.abspath(f'{OUT}/{nama}-{mood}.png'); bpy.context.view_layer.update()
    pos = []
    for p, r in mata:
        a, b = world_to_camera_view(s, cam, p), world_to_camera_view(s, cam, p + Vector((r, 0, 0))); pos.append([round(a.x * W, 1), round((1 - a.y) * Ht, 1), round((b.x - a.x) * W, 1)])
    bpy.ops.render.render(write_still=True); return pos

os.makedirs(OUT, exist_ok=True)
for a in ARGS or [f'{n}:{m}' for n in UK for m in (('biasa',) if n == 'cicak' else ('biasa', 'kaget', 'marah', 'senang'))]:
    n, m = a.split(':'); fn = f'{OUT}/mata-{n}.json'; semua = json.load(open(fn)) if os.path.exists(fn) else {}
    semua[m] = render(n, m); json.dump(semua, open(fn, 'w')); print('jadi', a, flush=True)
