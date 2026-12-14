"""Mixamo FBX -> VRM humanoid 키 이름의 애니메이션 GLB.

    blender -b -P tools/mixamo/retarget.py                 # tools/mixamo/fbx/*.fbx -> assets/3d/anim/<클립>.glb
    blender -b -P tools/mixamo/retarget.py -- --demo       # FBX 없이 가짜 Mixamo 리그로 idle·jab 를 만들어 파이프라인 검증
    blender -b -P tools/mixamo/retarget.py -- --only jab   # 한 클립만
    blender -b -P tools/mixamo/retarget.py -- --out DIR    # 출력 폴더(기본 assets/3d/anim, --demo 는 assets/3d/anim/demo)

흐름: FBX 임포트 -> 출력 리그(본 이름 = VRM humanoid 키, 레스트 = 월드 정렬 T 포즈) 생성
      -> 레스트 오프셋 보정: 소스 본마다 월드 정렬 자식 본 rt_<키> -> 출력 본이 그걸 Copy Rotation(월드) -> 베이크
      -> 엉덩이는 위아래(y)만 남기고(제자리) -> 수식으로 검산 -> 아마추어+애니메이션만 GLB 로.

출력 GLB 의 노드 회전은 three-vrm 정규화 본(레스트 = 단위 회전, 정면 +Z, 캐릭터 왼쪽 +X)에 그대로 넣는 값이다.
엉덩이 translation 은 (0, 레스트 높이 + 위아래 변화, 0) — 런타임이 레스트 높이 비율로 VRM 에 맞춘다.
"""
import bpy
import glob
import json
import math
import os
import re
import sys
from mathutils import Matrix, Quaternion, Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FPS = 30

# Mixamo 본 이름(접두사 mixamorig: 제거 후) -> VRM humanoid 키
MAP = {
    'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'chest', 'Spine2': 'upperChest', 'Neck': 'neck', 'Head': 'head',
    'LeftShoulder': 'leftShoulder', 'LeftArm': 'leftUpperArm', 'LeftForeArm': 'leftLowerArm', 'LeftHand': 'leftHand',
    'RightShoulder': 'rightShoulder', 'RightArm': 'rightUpperArm', 'RightForeArm': 'rightLowerArm', 'RightHand': 'rightHand',
    'LeftUpLeg': 'leftUpperLeg', 'LeftLeg': 'leftLowerLeg', 'LeftFoot': 'leftFoot', 'LeftToeBase': 'leftToes',
    'RightUpLeg': 'rightUpperLeg', 'RightLeg': 'rightLowerLeg', 'RightFoot': 'rightFoot', 'RightToeBase': 'rightToes',
}
REQUIRED = ['idle', 'jab', 'hook', 'uppercut', 'guard', 'step', 'hit_light', 'hit_heavy', 'down', 'win']
OPTIONAL = ['cross', 'weave']
LOOP = {'idle', 'guard', 'step', 'weave', 'win'}


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'demo': '--demo' in a, 'only': None, 'out': None}
    if '--only' in a:
        o['only'] = a[a.index('--only') + 1]
    if '--out' in a:
        o['out'] = os.path.abspath(a[a.index('--out') + 1])
    return o


def strip(n):
    return re.sub(r'^.*:', '', n)


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.render.fps_base = 1


def world_rot(obj, bone_name, pose=True):
    """본의 월드 회전(쿼터니언). pose=False 면 레스트."""
    if pose:
        m = obj.matrix_world @ obj.pose.bones[bone_name].matrix
    else:
        m = obj.matrix_world @ obj.data.bones[bone_name].matrix_local
    return m.to_quaternion().normalized()


def mapped_parent(bone, keys):
    p = bone.parent
    while p is not None and strip(p.name) not in keys:
        p = p.parent
    return p


# ---------------------------------------------------------------- 출력 리그
def build_out(src):
    """소스 관절 위치에 본을 놓되 방향은 전부 월드 +Y(Blender) = 단위 회전 레스트."""
    keys = {strip(b.name): b for b in src.data.bones if strip(b.name) in MAP}
    if 'Hips' not in keys:
        raise SystemExit('[retarget] Hips 본이 없다 — Mixamo 리그가 아님: ' + ', '.join(b.name for b in src.data.bones[:8]))
    arm = bpy.data.armatures.new('vrm_anim')
    out = bpy.data.objects.new('vrm_anim', arm)
    bpy.context.scene.collection.objects.link(out)
    bpy.context.view_layer.objects.active = out
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for mx, b in keys.items():
        e = arm.edit_bones.new(MAP[mx])
        h = src.matrix_world @ b.head_local
        e.head = h
        e.tail = h + Vector((0, 0.05, 0))
        e.roll = 0
        eb[mx] = e
    for mx, b in keys.items():
        p = mapped_parent(b, keys)
        if p is not None:
            eb[mx].parent = eb[strip(p.name)]
            eb[mx].use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in out.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return out, keys


def add_offsets(src, keys):
    """레스트 오프셋 보정: 소스 본마다 자식 본 rt_<키> 를 붙인다. 이 본의 레스트는 월드에서 단위 회전(출력 본과 같은 방향)이라
    월드 회전 = 소스 월드 회전 · 소스 레스트^-1 = 출력 본이 가져야 할 델타."""
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = src
    bpy.ops.object.mode_set(mode='EDIT')
    ro = src.matrix_world.to_quaternion().inverted().to_matrix().to_4x4()   # 월드 단위 회전 = 아마추어 공간에선 오브젝트 회전의 역
    for mx, b in keys.items():
        e = src.data.edit_bones.new('rt_' + MAP[mx])
        par = src.data.edit_bones[b.name]
        e.head = par.head
        e.tail = par.head + Vector((0, 0, 5))
        e.matrix = Matrix.Translation(par.head) @ ro
        e.parent = par
        e.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')


def constrain(out, src, keys):
    names = {mx: b.name for mx, b in keys.items()}
    add_offsets(src, keys)
    keys = {mx: src.data.bones[n] for mx, n in names.items()}   # 편집 모드를 거치면 본 참조가 새로 만들어진다
    for mx, b in keys.items():
        pb = out.pose.bones[MAP[mx]]
        c = pb.constraints.new('COPY_ROTATION')
        c.target = src
        c.subtarget = 'rt_' + MAP[mx]        # 오프셋 본(레스트 보정된 쪽)을 월드 공간에서 그대로 따른다
        c.target_space = 'WORLD'
        c.owner_space = 'WORLD'
        c.mix_mode = 'REPLACE'
        if mx == 'Hips':
            cl = pb.constraints.new('COPY_LOCATION')
            cl.target = src
            cl.subtarget = b.name
            cl.target_space = 'WORLD'
            cl.owner_space = 'WORLD'
    return keys


def bake(out, f0, f1):
    bpy.ops.object.select_all(action='DESELECT')
    out.select_set(True)
    bpy.context.view_layer.objects.active = out
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.select_all(action='SELECT')
    bpy.ops.nla.bake(frame_start=f0, frame_end=f1, step=1, only_selected=True, visual_keying=True,
                     clear_constraints=True, use_current_action=False, bake_types={'POSE'})
    bpy.ops.object.mode_set(mode='OBJECT')


def in_place(out):
    """엉덩이 위치: 앞뒤·좌우(Blender x, y)는 0, 위아래(z)만 남긴다."""
    act = out.animation_data.action
    for fc in list(act.fcurves):
        if fc.data_path == 'pose.bones["hips"].location' and fc.array_index in (0, 1):
            for k in fc.keyframe_points:
                k.co[1] = 0
                k.handle_left[1] = 0
                k.handle_right[1] = 0
        elif fc.data_path.endswith('.location') and 'hips' not in fc.data_path:
            act.fcurves.remove(fc)          # 엉덩이 외 본의 이동은 쓰지 않는다
        elif fc.data_path.endswith('.scale'):
            act.fcurves.remove(fc)


def verify(out, src, keys, f0, f1, demo_truth=None):
    """베이크 결과 = 수식 q = D(부모)^-1 · D(본),  D = 월드 회전 · 월드 레스트^-1 인지 프레임마다 검산."""
    sc = bpy.context.scene
    worst = 0.0
    for f in range(f0, f1 + 1, max(1, (f1 - f0) // 12 or 1)):
        sc.frame_set(f)
        for mx, b in keys.items():
            d = world_rot(src, b.name) @ world_rot(src, b.name, False).inverted()
            p = mapped_parent(b, keys)
            if p is not None:
                dp = world_rot(src, p.name) @ world_rot(src, p.name, False).inverted()
                d = dp.inverted() @ d
            got = out.pose.bones[MAP[mx]].rotation_quaternion
            err = math.degrees(d.rotation_difference(got).angle)
            err = min(err, 360 - err)
            worst = max(worst, err)
            if demo_truth is not None and MAP[mx] in demo_truth.get(f, {}):
                e2 = math.degrees(demo_truth[f][MAP[mx]].rotation_difference(got).angle)
                worst = max(worst, min(e2, 360 - e2))
    return worst


def export(out, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in list(bpy.context.scene.objects):
        if o is not out:
            bpy.data.objects.remove(o, do_unlink=True)
    out.select_set(True)
    bpy.context.view_layer.objects.active = out
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_animations=True, export_force_sampling=True, export_frame_step=1,
                              export_anim_single_armature=True, export_def_bones=False, export_skins=False,
                              export_materials='NONE', export_cameras=False, export_lights=False)


def run_clip(name, src, out_dir, demo_truth=None):
    act = src.animation_data.action if src.animation_data else None
    if act is None:
        print('[retarget] %s: 애니메이션 없음 — 건너뜀' % name)
        return None
    f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
    out, keys = build_out(src)
    keys = constrain(out, src, keys)
    bake(out, f0, f1)
    out.animation_data.action.name = name
    in_place(out)
    err = verify(out, src, keys, f0, f1, demo_truth)
    if err > 0.5:
        raise SystemExit('[retarget] %s: 검산 실패 — 최대 오차 %.3f°' % (name, err))
    path = os.path.join(out_dir, name + '.glb')
    export(out, path)
    info = {'name': name, 'file': name + '.glb', 'frames': f1 - f0 + 1, 'fps': FPS,
            'dur': round((f1 - f0) / FPS, 4), 'loop': name in LOOP, 'bones': sorted(MAP[k] for k in keys), 'maxErrDeg': round(err, 4)}
    print('[retarget] %-10s %3d프레임 %5.2f초 본 %d개 검산 오차 %.4f° -> %s' % (
        name, info['frames'], info['dur'], len(keys), err, os.path.relpath(path, ROOT)))
    return info


def import_fbx(path):
    bpy.ops.import_scene.fbx(filepath=path, automatic_bone_orientation=False, ignore_leaf_bones=True, use_anim=True)
    arms = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)   # 'Without Skin' 이 아니어도 메시는 버린다
    if not arms:
        raise SystemExit('[retarget] 아마추어 없음: ' + path)
    return arms[0]


# ---------------------------------------------------------------- 데모(가짜 Mixamo 리그)
# Mixamo FBX 를 Blender 로 가져온 것과 같은 꼴: 아마추어 오브젝트 X+90°·0.01배, cm 단위 Y-up 좌표, 본은 팔다리 방향을 따라 눕는다
SKEL = [  # 이름, 부모, 머리(cm, x=캐릭터 왼쪽 y=위 z=앞), 꼬리
    ('Hips', None, (0, 98, 0), (0, 108, 0)), ('Spine', 'Hips', (0, 108, 0), (0, 120, 0)),
    ('Spine1', 'Spine', (0, 120, 0), (0, 132, 0)), ('Spine2', 'Spine1', (0, 132, 0), (0, 145, 0)),
    ('Neck', 'Spine2', (0, 145, 0), (0, 155, 0)), ('Head', 'Neck', (0, 155, 0), (0, 175, 0)),
    ('LeftShoulder', 'Spine2', (4, 142, 0), (16, 142, 0)), ('LeftArm', 'LeftShoulder', (16, 142, 0), (44, 142, 0)),
    ('LeftForeArm', 'LeftArm', (44, 142, 0), (70, 142, 0)), ('LeftHand', 'LeftForeArm', (70, 142, 0), (80, 142, 0)),
    ('RightShoulder', 'Spine2', (-4, 142, 0), (-16, 142, 0)), ('RightArm', 'RightShoulder', (-16, 142, 0), (-44, 142, 0)),
    ('RightForeArm', 'RightArm', (-44, 142, 0), (-70, 142, 0)), ('RightHand', 'RightForeArm', (-70, 142, 0), (-80, 142, 0)),
    ('LeftUpLeg', 'Hips', (9, 94, 0), (9, 52, 0)), ('LeftLeg', 'LeftUpLeg', (9, 52, 0), (9, 9, 0)),
    ('LeftFoot', 'LeftLeg', (9, 9, 0), (9, 2, 12)), ('LeftToeBase', 'LeftFoot', (9, 2, 12), (9, 2, 18)),
    ('RightUpLeg', 'Hips', (-9, 94, 0), (-9, 52, 0)), ('RightLeg', 'RightUpLeg', (-9, 52, 0), (-9, 9, 0)),
    ('RightFoot', 'RightLeg', (-9, 9, 0), (-9, 2, 12)), ('RightToeBase', 'RightFoot', (-9, 2, 12), (-9, 2, 18)),
]


def fake_mixamo():
    arm = bpy.data.armatures.new('mixamo')
    obj = bpy.data.objects.new('Armature', arm)
    bpy.context.scene.collection.objects.link(obj)
    obj.rotation_euler = (math.radians(90), 0, 0)
    obj.scale = (0.01, 0.01, 0.01)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for i, (n, p, h, t) in enumerate(SKEL):
        e = arm.edit_bones.new('mixamorig:' + n)
        e.head = h
        e.tail = t
        e.roll = 0.3 * (i % 3)      # 일부러 제각각인 롤 — 레스트 오프셋 보정이 실제로 일하게
        if p:
            e.parent = eb[p]
        eb[n] = e
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in obj.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return obj


def E(x=0.0, y=0.0, z=0.0):
    """정규화 공간(Blender 축: 캐릭터 정면 -Y, 왼쪽 +X, 위 +Z)의 회전. X·Y·Z 순."""
    return (Quaternion((0, 0, 1), z) @ Quaternion((0, 1, 0), y) @ Quaternion((1, 0, 0), x))


def lerpq(a, b, t):
    return a.slerp(b, t)


def demo_pose(name, f, n):
    """프레임 f 의 VRM 키별 정규화 국소 회전(=리타깃이 되찾아야 할 정답)."""
    u = f / float(n - 1)
    q = {}
    # 가드 자세(공통): 팔을 내리고(Y축) 앞으로(Z축) 모으고, 팔꿈치를 굽혀 주먹을 턱 앞에
    gL = E(y=1.05, z=-0.55)
    gR = E(y=-1.05, z=0.55)
    fL = E(z=-2.0)
    fR = E(z=2.0)
    if name == 'idle':
        b = math.sin(u * 2 * math.pi)
        q['spine'] = E(x=0.02 * b)
        q['chest'] = E(x=0.035 * b)
        q['upperChest'] = E(x=0.02 * b)
        q['neck'] = E(x=-0.03 * b)
        q['leftUpperArm'] = lerpq(gL, E(y=1.2, z=-0.45), 0.5 + 0.5 * b)
        q['rightUpperArm'] = lerpq(gR, E(y=-1.2, z=0.45), 0.5 + 0.5 * b)
        q['leftLowerArm'] = fL
        q['rightLowerArm'] = fR
        q['leftUpperLeg'] = E(x=0.1)
        q['rightUpperLeg'] = E(x=-0.1)
        q['leftLowerLeg'] = E(x=-0.18)
        q['rightLowerLeg'] = E(x=-0.18)
        dz = -1.2 * (0.5 - 0.5 * b)     # cm
    else:   # jab: 왼손을 정면(-Y)으로 뻗었다 돌아온다
        k = math.sin(min(1.0, u / 0.45) * math.pi / 2) if u < 0.45 else max(0.0, 1 - (u - 0.45) / 0.55)
        k = k * k * (3 - 2 * k)
        q['hips'] = E(z=-0.25 * k)
        q['chest'] = E(z=-0.2 * k)
        q['head'] = E(z=0.3 * k)
        q['leftUpperArm'] = lerpq(gL, E(z=-1.5), k)
        q['leftLowerArm'] = lerpq(fL, E(z=-0.05), k)
        q['rightUpperArm'] = gR
        q['rightLowerArm'] = fR
        q['leftUpperLeg'] = E(x=0.1)
        q['rightUpperLeg'] = E(x=-0.15)
        q['leftLowerLeg'] = E(x=-0.18)
        q['rightLowerLeg'] = E(x=-0.22)
        dz = -2.0 * k
    return q, dz


def demo_clip(name, frames):
    clean()
    src = fake_mixamo()
    bones = {strip(b.name): b for b in src.data.bones}
    inv = {v: k for k, v in MAP.items()}
    truth = {}
    src.animation_data_create()
    src.animation_data.action = bpy.data.actions.new(name + '_src')
    # 레스트 월드 회전(아마추어 오브젝트 회전 포함)
    W = {n: world_rot(src, b.name, False) for n, b in bones.items()}
    for f in range(frames):
        q, dz = demo_pose(name, f, frames)
        truth[f + 1] = q
        # 정규화 국소 q -> 월드 델타 D(본) = D(부모)·q -> 소스 본 국소 δ = W_rest^-1 · D(부모)^-1 · D(본) · W_rest
        D = {}
        for n, p, _h, _t in SKEL:
            k = MAP[n]
            qn = q.get(k, Quaternion())
            D[n] = (D[p] @ qn) if p else qn
        for n, p, _h, _t in SKEL:
            Dp = D[p] if p else Quaternion()
            Wr = W[n]
            d = Wr.inverted() @ Dp.inverted() @ D[n] @ Wr
            pb = src.pose.bones['mixamorig:' + n]
            pb.rotation_quaternion = d
            pb.keyframe_insert('rotation_quaternion', frame=f + 1)
        hp = src.pose.bones['mixamorig:Hips']
        # 엉덩이 위아래: 월드 +Z(위)로 dz cm — 본 국소 축으로 옮긴다(오브젝트 0.01배라 cm 그대로)
        Wr = W['Hips']
        hp.location = Wr.inverted() @ (Vector((0, 0, dz)))
        hp.keyframe_insert('location', frame=f + 1)
        # 앞뒤로 미끄러지는 이동도 섞는다 — in_place 가 지우는지 보려고
        hp.location += Wr.inverted() @ Vector((0, -3.0 * math.sin(f * 0.3), 0))
        hp.keyframe_insert('location', frame=f + 1)
    src.animation_data.action.frame_range = (1, frames)
    return src, truth


def write_manifest(out_dir, infos):
    path = os.path.join(out_dir, 'clips.json')
    cur = {'version': 1, 'clips': []}
    if os.path.exists(path):
        with open(path) as fh:
            cur = json.load(fh)
    by = {c['name']: c for c in cur.get('clips', [])}
    for i in infos:
        by[i['name']] = i
    order = REQUIRED + OPTIONAL
    cur['clips'] = sorted(by.values(), key=lambda c: (order.index(c['name']) if c['name'] in order else 99, c['name']))
    cur['version'] = 1
    with open(path, 'w') as fh:
        json.dump(cur, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    missing = [c for c in REQUIRED if c not in by]
    print('[retarget] clips.json: %d개 (%s)' % (len(by), ', '.join(sorted(by))))
    if missing:
        print('[retarget] 아직 없는 필수 클립(절차 포즈로 대체됨): ' + ', '.join(missing))


def main():
    o = args()
    infos = []
    if o['demo']:
        out_dir = o['out'] or os.path.join(ROOT, 'assets', '3d', 'anim', 'demo')
        for name, n in (('idle', 61), ('jab', 19)):
            if o['only'] and o['only'] != name:
                continue
            src, truth = demo_clip(name, n)
            infos.append(run_clip(name, src, out_dir, truth))
    else:
        out_dir = o['out'] or os.path.join(ROOT, 'assets', '3d', 'anim')
        files = sorted(glob.glob(os.path.join(ROOT, 'tools', 'mixamo', 'fbx', '*.fbx')))
        if not files:
            print('[retarget] tools/mixamo/fbx/*.fbx 가 없다 — 게임은 절차 포즈로 돈다. 파이프라인 확인은 --demo')
        for f in files:
            name = os.path.splitext(os.path.basename(f))[0].lower().replace(' ', '_').replace('-', '_')
            if o['only'] and o['only'] != name:
                continue
            if name not in REQUIRED + OPTIONAL:
                print('[retarget] 경고: %s 는 게임이 쓰는 클립 이름이 아니다(%s)' % (name, ', '.join(REQUIRED + OPTIONAL)))
            clean()
            src = import_fbx(f)
            bpy.context.scene.render.fps = FPS
            infos.append(run_clip(name, src, out_dir))
    infos = [i for i in infos if i]
    if infos:
        write_manifest(out_dir, infos)


main()
