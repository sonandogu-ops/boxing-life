# Blender 4.x 헤드리스용 저폴리 모델링 헬퍼.
# 정점색(Col)에 색을 칠해 씬 하나를 재질 2~4개짜리 메시 몇 개로 합친다 → 폰에서 draw call이 적다.
# 환경 메시는 Cycles AO를 정점색에 구워(bake) 곱한다 → 런타임 그림자 없이도 입체감.
import bpy, bmesh, math, random, json
from mathutils import Matrix, Vector, Euler

def srgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def M(loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1)):
    if isinstance(scl, (int, float)): scl = (scl, scl, scl)
    return Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scl))

_mats = {}
def mat(name, color='#ffffff', emit=0.0, rough=0.8, metal=0.0, alpha=1.0, vcol=False):
    key = name
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    c = srgb(color)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit > 0:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = emit
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
    if vcol:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        if emit > 0: nt.links.new(a.outputs['Color'], b.inputs['Emission Color'])
    _mats[key] = m
    return m

class MB:
    """메시 빌더: 도형을 계속 더하고 마지막에 오브젝트 하나로 만든다."""
    def __init__(s, name, smooth=False):
        s.name = name; s.bm = bmesh.new(); s.smooth = smooth
        s.col = s.bm.loops.layers.color.new('Col')
        s.mi = {}  # 재질 이름 → 슬롯
        s.mats = []

    def _slot(s, m):
        if m is None: return 0
        if m.name not in s.mi:
            s.mi[m.name] = len(s.mats); s.mats.append(m)
        return s.mi[m.name]

    def _fin(s, verts, color, m, smooth=None):
        faces = set()
        for v in verts:
            for f in v.link_faces: faces.add(f)
        c = (*srgb(color), 1.0) if color else (1, 1, 1, 1)
        si = s._slot(m)
        sm = s.smooth if smooth is None else smooth
        for f in faces:
            f.material_index = si; f.smooth = sm
            for l in f.loops: l[s.col] = c
        return faces

    def box(s, size, loc, color=None, rot=(0, 0, 0), m=None):
        r = bmesh.ops.create_cube(s.bm, size=1.0, matrix=M(loc, rot, size))
        return s._fin(r['verts'], color, m, False)

    def cyl(s, r1, r2, h, loc, color=None, rot=(0, 0, 0), seg=10, m=None, smooth=None, scl=(1, 1, 1)):
        mm = M(loc, rot) @ Matrix.Diagonal((*scl, 1))
        r = bmesh.ops.create_cone(s.bm, cap_ends=True, cap_tris=False, segments=seg,
                                  radius1=r1, radius2=r2, depth=h, matrix=mm)
        return s._fin(r['verts'], color, m, smooth)

    def sph(s, rad, loc, color=None, scl=(1, 1, 1), rot=(0, 0, 0), seg=12, rings=8, m=None, smooth=True):
        mm = M(loc, rot) @ Matrix.Diagonal((*scl, 1))
        r = bmesh.ops.create_uvsphere(s.bm, u_segments=seg, v_segments=rings, radius=rad, matrix=mm)
        return s._fin(r['verts'], color, m, smooth)

    def ico(s, rad, loc, color=None, scl=(1, 1, 1), sub=1, m=None, smooth=False):
        mm = M(loc) @ Matrix.Diagonal((*scl, 1))
        r = bmesh.ops.create_icosphere(s.bm, subdivisions=sub, radius=rad, matrix=mm)
        return s._fin(r['verts'], color, m, smooth)

    def plane(s, sx, sy, loc, color=None, rot=(0, 0, 0), m=None):
        r = bmesh.ops.create_grid(s.bm, x_segments=1, y_segments=1, size=0.5, matrix=M(loc, rot, (sx, sy, 1)))
        return s._fin(r['verts'], color, m, False)

    def obj(s, parent=None, loc=(0, 0, 0), coll=None):
        me = bpy.data.meshes.new(s.name)
        s.bm.to_mesh(me); s.bm.free()
        # 정점색 'Col'을 렌더/활성 색으로 지정해야 glTF 내보내기에 COLOR_0 이 들어간다
        try:
            ci = me.color_attributes.find('Col')
            if ci >= 0:
                me.color_attributes.active_color_index = ci
                me.color_attributes.render_color_index = ci
        except Exception: pass
        for m in s.mats: me.materials.append(m)
        o = bpy.data.objects.new(s.name, me)
        o.location = loc
        (coll or bpy.context.scene.collection).objects.link(o)
        if parent: o.parent = parent
        return o

def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    o.location = loc; o.rotation_euler = rot
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o

def bake_ao(objs, samples=12, dist=1.2):
    """환경 메시의 Col(색)에 Cycles AO를 곱해 굽는다."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.render.bake.target = 'VERTEX_COLORS'
    try: sc.world or setattr(sc, 'world', bpy.data.worlds.new('W'))
    except Exception: pass
    for o in objs:
        me = o.data
        if len(me.polygons) == 0: continue
        if 'AO' not in me.color_attributes:
            me.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER')
        me.color_attributes.active_color = me.color_attributes['AO']
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True); bpy.context.view_layer.objects.active = o
        sc.world.light_settings.distance = dist
        bpy.ops.object.bake(type='AO')
        col = me.color_attributes['Col'].data; ao = me.color_attributes['AO'].data
        for i in range(len(col)):
            a = ao[i].color[0]
            a = 0.35 + 0.65 * a  # 너무 어둡지 않게
            c = col[i].color
            col[i].color = (c[0] * a, c[1] * a, c[2] * a, 1)
        me.color_attributes.remove(me.color_attributes['AO'])
        me.color_attributes.active_color = me.color_attributes['Col']
        try: me.color_attributes.render_color_index = me.color_attributes.find('Col')
        except Exception: pass

def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_extras=True,
                              export_apply=True, export_yup=True, export_cameras=False, export_lights=False)

def data_node(name, **kw):
    o = empty(name)
    for k, v in kw.items(): o[k] = json.dumps(v) if not isinstance(v, (int, float, str)) else v
    return o

def t3(x, y, z):
    """Blender(x,y,z, Z-up) → three.js(x, z, -y)"""
    return [round(x, 3), round(z, 3), round(-y, 3)]

# ---------------- v10 환경용 추가 헬퍼 ----------------
# 재질 규칙(런타임 r3d.js가 이름으로 처리):
#   Env       : 정점색 + AO 베이크 → MeshToonMaterial
#   EnvGlow   : 정점색 그대로 빛나는 면(형광등·간판·스크린) → MeshBasicMaterial
#   EnvNight  : 밤에만 켜지는 창문 불빛 → 낮엔 어둡게, 밤엔 Basic
#   Water     : 강물 → 런타임이 색을 흘린다
#   Sign      : UV가 있는 판 → 런타임이 캔버스 글자 텍스처를 붙인다(한글 현수막·간판)
def envmats():
    return dict(E=mat('Env', '#ffffff', rough=1.0, vcol=True),
                G=mat('EnvGlow', '#ffffff', emit=1.0, vcol=True),
                N=mat('EnvNight', '#ffffff', emit=0.6, vcol=True),
                W=mat('Water', '#ffffff', rough=0.4, vcol=True))

def grid(b, sx, sy, loc, color=None, nx=8, ny=8, rot=(0, 0, 0), m=None):
    r = bmesh.ops.create_grid(b.bm, x_segments=nx, y_segments=ny, size=0.5, matrix=M(loc, rot, (sx, sy, 1)))
    return b._fin(r['verts'], color, m, False)

def sign(name, w, h, loc, rot=(0, 0, 0), color='#f4e6c8', parent=None, **extra):
    """UV 있는 판. 기본 법선 +Z → rot로 세운다. 런타임이 extras.text 글자를 그려 붙인다."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    r = bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, matrix=Matrix.Diagonal((w, h, 1, 1)))
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for l in f.loops:
            co = l.vert.co
            l[uv].uv = (co.x / w + 0.5, co.y / h + 0.5)
    bm.to_mesh(me); bm.free()
    sm = mat('Sign', '#ffffff', rough=1.0)
    me.materials.append(sm)
    o = bpy.data.objects.new(name, me)
    o.location = loc; o.rotation_euler = rot
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent = parent
    o['bg'] = color
    for k, v in extra.items(): o[k] = v
    return o

def chain_x(b, x0, x1, y, z, r, color, m, seg=6):
    """x축 방향 막대(로프·트러스)."""
    L = abs(x1 - x0)
    b.cyl(r, r, L, ((x0 + x1) / 2, y, z), color, rot=(0, math.pi / 2, 0), seg=seg, m=m)

def chain_y(b, y0, y1, x, z, r, color, m, seg=6):
    L = abs(y1 - y0)
    b.cyl(r, r, L, (x, (y0 + y1) / 2, z), color, rot=(math.pi / 2, 0, 0), seg=seg, m=m)

def tree(b, x, y, s=1.0, col='#6f9a4c', trunk='#7a5236', m=None, z=0.0):
    b.cyl(0.08 * s, 0.11 * s, 0.9 * s, (x, y, z + 0.45 * s), trunk, seg=6, m=m)
    b.ico(0.55 * s, (x, y, z + 1.15 * s), col, scl=(1, 1, 0.85), m=m)
    b.ico(0.38 * s, (x + 0.25 * s, y - 0.1 * s, z + 1.45 * s), col, m=m)

def jitter(hexc, amt=0.06, rnd=random):
    c = srgb(hexc)
    k = 1 + (rnd.random() * 2 - 1) * amt
    return '#%02x%02x%02x' % tuple(int(max(0, min(1, v * k)) * 255) for v in c)
