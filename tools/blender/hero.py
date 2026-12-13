# SD 복서 피규어 (키 ≈ 1.05, 약 2.7등신). 관절 = 빈 오브젝트 계층 → three.js가 관절 회전으로 포즈를 만든다.
# v10 하이브리드: 원기둥·구 조립 대신 회전체(lathe)·스윕(sweep) 곡면으로 어깨·가슴·허리 곡선, 미튼형 글러브,
# 하이톱 운동화, 헤어 카드(4~6겹), 얼굴판(표정 아틀라스 face.png)을 만든다.
# 정면 = Blender -Y (glTF 변환 후 three +Z). 캐릭터 왼쪽 = +X.
# 관절 이름·토글 메시 이름·재질 이름은 assets/3d/r3d-hero.js 규칙과 같다.
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

FACE_PNG = os.path.join(os.path.dirname(__file__), '..', '..', '.cache', '3d-raw', 'face.png')

# ---------------------------------------------------------------- 곡면 헬퍼
def _faces_from_rings(bm, rings, cap0=None, cap1=None):
    """rings: 같은 개수의 BMVert 고리 목록. cap0/cap1: 양 끝을 닫을 중심점(Vector) 또는 None."""
    n = len(rings[0])
    out = []
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            out.append(bm.faces.new((a[i], a[j], b[j], b[i])))
    if cap0 is not None:
        c = bm.verts.new(cap0)
        for i in range(n): out.append(bm.faces.new((c, rings[0][(i + 1) % n], rings[0][i])))
    if cap1 is not None:
        c = bm.verts.new(cap1)
        for i in range(n): out.append(bm.faces.new((c, rings[-1][i], rings[-1][(i + 1) % n])))
    return out

def lathe(b, prof, loc=(0, 0, 0), rot=(0, 0, 0), seg=22, m=None, sy=1.0, wave=None, smooth=True, close=(True, True), zw=None):
    """회전체. prof = [(z, r)] 또는 [(z, rx, ry, yoff)] (위→아래 어느 쪽이든). 단면은 타원.
    wave(theta, t) → 반지름 배율 (옷 주름). zw(theta, t) → z 오프셋 (트렁크 옆 트임처럼 단을 들어 올릴 때)."""
    bm = b.bm
    mtx = M(loc, rot)
    rings = []
    for k, p in enumerate(prof):
        z = p[0]; rx = p[1]; ry = (p[2] if len(p) > 2 else p[1]) * sy; yo = p[3] if len(p) > 3 else 0.0
        t = k / max(1, len(prof) - 1)
        ring = []
        for i in range(seg):
            th = i / seg * math.pi * 2
            w = wave(th, t) if wave else 1.0
            v = Vector((math.cos(th) * rx * w, math.sin(th) * ry * w + yo, z + (zw(th, t) if zw else 0.0)))
            ring.append(bm.verts.new(mtx @ v))
        rings.append(ring)
    z0 = prof[0]; z1 = prof[-1]
    c0 = (mtx @ Vector((0, z0[3] if len(z0) > 3 else 0, z0[0]))) if close[0] and z0[1] > 1e-4 else None
    c1 = (mtx @ Vector((0, z1[3] if len(z1) > 3 else 0, z1[0]))) if close[1] and z1[1] > 1e-4 else None
    fs = _faces_from_rings(bm, rings, c0, c1)
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return b._fin([v for f in fs for v in f.verts], None, m, smooth)

def capsule_prof(r0, r1, L, n=5, z0=0.0):
    """z0에서 아래(-z)로 길이 L, 위 반지름 r0 → 아래 r1 의 캡슐 단면."""
    pr = []
    for i in range(n + 1):  # 위 반구
        a = math.pi / 2 * (1 - i / n)
        pr.append((z0 + math.sin(a) * r0, math.cos(a) * r0 + 1e-5))
    for i in range(1, 4):
        t = i / 4
        pr.append((z0 - L * t, r0 + (r1 - r0) * t))
    for i in range(n + 1):  # 아래 반구
        a = math.pi / 2 * i / n
        pr.append((z0 - L - math.sin(a) * r1, math.cos(a) * r1 + 1e-5))
    return pr

def frame(T, ref):
    T = T.normalized()
    s = T.cross(ref)
    if s.length < 1e-5: s = T.cross(Vector((1, 0, 0)))
    s.normalize()
    n = s.cross(T).normalized()
    return s, n

def sweep(b, pts, widths, thick=1.0, m=None, seg=8, out_ref=None, smooth=True, cap=True):
    """곡선 pts 를 따라가는 납작한 관. widths[i] = 반폭. thick = 두께 비율.
    out_ref(p) → 바깥쪽 방향(헤어: 머리 중심에서 바깥) — 납작한 면이 그 방향을 향한다."""
    bm = b.bm
    rings = []
    tip = None
    N = len(pts)
    for k in range(N):
        p = pts[k]
        T = (pts[min(N - 1, k + 1)] - pts[max(0, k - 1)])
        ref = out_ref(p) if out_ref else Vector((0, 0, 1))
        s, n = frame(T, ref)
        w = widths[k]
        if w < 1e-4 and k == N - 1:
            tip = p; break
        ring = []
        for i in range(seg):
            th = i / seg * math.pi * 2
            ring.append(bm.verts.new(p + s * math.cos(th) * w + n * math.sin(th) * w * thick))
        rings.append(ring)
    fs = _faces_from_rings(bm, rings, pts[0] if cap else None, None)
    if tip is not None:
        c = bm.verts.new(tip); last = rings[-1]
        for i in range(seg): fs.append(bm.faces.new((last[i], last[(i + 1) % seg], c)))
    elif cap:
        c = bm.verts.new(pts[-1]); last = rings[-1]
        for i in range(seg): fs.append(bm.faces.new((last[i], last[(i + 1) % seg], c)))
    bmesh.ops.recalc_face_normals(bm, faces=fs)
    return b._fin([v for f in fs for v in f.verts], None, m, smooth)

def blob(b, r, loc, scl=(1, 1, 1), m=None, seg=20, rings=14, deform=None, rot=(0, 0, 0)):
    """변형 가능한 구. deform(v: Vector 단위구 위 점) → Vector 배율 적용 전 위치"""
    bm = b.bm
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    mtx = M(loc, rot)
    for v in res['verts']:
        p = v.co.copy()
        if deform: p = deform(p)
        v.co = mtx @ Vector((p.x * r * scl[0], p.y * r * scl[1], p.z * r * scl[2]))
    return b._fin(res['verts'], None, m, True)

def bez(p0, p1, p2, n=8):
    return [p0 * (1 - t) ** 2 + p1 * 2 * (1 - t) * t + p2 * t * t for t in (i / (n - 1) for i in range(n))]

# ---------------------------------------------------------------- 머리 모양
HC = Vector((0, 0, 0.172))     # 머리 중심 (머리 관절 기준)
HR = 0.205                     # 머리 반지름
def head_deform(p):
    x, y, z = p.x, p.y, p.z
    # 볼: 아래 앞쪽을 통통하게, 턱은 작게
    low = max(0.0, -z)
    x *= 1.0 + 0.07 * math.sin(min(1.0, low * 1.6) * math.pi) - 0.1 * low ** 3
    y *= 0.93 - 0.05 * low ** 2
    if y < 0: y *= 1.0 + 0.05 * low  # 볼이 앞으로
    z *= 0.92
    if y > 0 and z > -0.3: y *= 1.04  # 뒤통수
    return Vector((x, y, z))

def on_head(az, el, rf=1.0):
    """머리 구면 위 점(정면 = az 0, 캐릭터 왼쪽 = +az). 변형된 머리 겉면을 대략 따른다."""
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    q = head_deform(d)
    return HC + q * HR * rf

def hair_out(p):
    return (p - HC).normalized()

def lock(b, keys, w0, m, thick=0.42, n=9, seg=7, wprof=None):
    """헤어 카드 한 가닥. keys = [(az, el, rf)…] 구면 경로(최소 2개). 뿌리에서 끝으로 가늘어진다."""
    ctrl = [on_head(*k) for k in keys]
    pts = []
    for i in range(n):
        t = i / (n - 1) * (len(ctrl) - 1)
        k = min(len(ctrl) - 2, int(t)); f = t - k
        # Catmull-Rom 보간
        p0 = ctrl[max(0, k - 1)]; p1 = ctrl[k]; p2 = ctrl[k + 1]; p3 = ctrl[min(len(ctrl) - 1, k + 2)]
        f2, f3 = f * f, f * f * f
        p = 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (-p0 + 3 * p1 - 3 * p2 + p3) * f3)
        pts.append(p)
    ws = []
    for i in range(n):
        t = i / (n - 1)
        w = wprof(t) if wprof else (0.75 + 0.5 * math.sin(math.pi * min(1, t * 1.6)) * 0.5) * (1 - t) ** 0.85
        ws.append(w0 * w)
    ws[-1] = 0.0
    return sweep(b, pts, ws, thick=thick, m=m, seg=seg, out_ref=hair_out, cap=True)

def hair_cap(b, m, front=0.42, side=-0.05, back=-0.62, rf=1.035, part=None):
    """두피를 덮는 바탕 껍데기. 정면/옆/뒤 이마선 높이(단위구 z)."""
    bm = b.bm
    res = bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=16, radius=1.0)
    kill = []
    for v in res['verts']:
        d = v.co.copy()
        ay = -d.y  # 정면 +1
        lim = side + (front - side) * max(0.0, ay) ** 1.3 + (back - side) * max(0.0, -ay) ** 1.2
        if d.z < lim: kill.append(v)
        q = head_deform(d)
        v.co = HC + q * HR * rf
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    left = [v for v in res['verts'] if v.is_valid]
    return b._fin(left, None, m, True)

# ---------------------------------------------------------------- 헤어 5종 + 긴머리
def hair_messy(b, m, seed=1):
    """0 기본 흑발: 푸석한 미디엄. 앞머리 6, 옆 3x2, 뒤 7, 정수리 뻗침 5 (5겹)"""
    rnd = random.Random(seed)
    hair_cap(b, m, front=0.5, side=0.0, back=-0.55, rf=1.05)
    for i in range(7):  # 앞머리
        az = -0.62 + i * 0.205 + rnd.uniform(-0.04, 0.04)
        tilt = (0.16 if i % 2 else -0.12)
        lock(b, [(az * 0.6, 1.15, 1.02), (az * 0.9, 0.62, 1.1), (az + tilt, 0.2 + rnd.uniform(-0.04, 0.05), 1.09)], 0.075 + rnd.uniform(0, 0.012), m)
    for sx in (1, -1):  # 옆머리
        for k in range(3):
            az = sx * (1.0 + k * 0.32)
            lock(b, [(az * 0.8, 1.0, 1.03), (az, 0.35, 1.1), (az + sx * 0.12, -0.18 - k * 0.06, 1.16)], 0.08, m)
    for k in range(8):  # 뒷머리
        az = 2.0 + k * (2.28 / 7)
        lock(b, [(az, 1.05, 1.04), (az, 0.15, 1.12), (az + rnd.uniform(-0.15, 0.15), -0.62, 1.16)], 0.095, m)
    for k in range(7):  # 정수리 뻗침(짧고 굵게)
        az = k / 7 * math.pi * 2 + rnd.uniform(-0.2, 0.2)
        lock(b, [(az, 1.5, 1.0), (az + 0.15, 1.15, 1.14), (az + 0.3, 0.85, 1.2)], 0.065, m, thick=0.55)
    lock(b, [(0.3, 1.4, 1.02), (0.7, 1.25, 1.18), (1.0, 1.1, 1.26)], 0.05, m, thick=0.55)  # 삐친 가닥 하나

def hair_undercut(b, m, seed=2):
    """1 은발 언더컷: 옆·뒤 짧게, 윗머리 볼륨을 한쪽으로 넘긴다"""
    rnd = random.Random(seed)
    hair_cap(b, m, front=0.55, side=0.35, back=-0.2, rf=1.03)
    hair_cap(b, m, front=0.6, side=-0.25, back=-0.6, rf=1.012)  # 짧게 민 옆·뒤 (얇은 층)
    for i in range(8):  # 윗머리: 오른쪽(-x)으로 넘김
        az = -0.9 + i * 0.27
        lock(b, [(az * 0.3 + 0.5, 1.35, 1.02), (az * 0.6 - 0.1, 0.95, 1.22), (az - 0.45, 0.48 + rnd.uniform(-0.05, 0.05), 1.18)], 0.07, m)
    for k in range(5):  # 앞으로 떨어지는 앞머리
        az = -0.55 + k * 0.17
        lock(b, [(az + 0.3, 1.05, 1.08), (az, 0.55, 1.14), (az - 0.28, 0.18, 1.1)], 0.055, m)
    for k in range(6):  # 뒤로 누운 윗머리
        az = 2.1 + k * 0.42
        lock(b, [(az, 1.4, 1.02), (az, 0.9, 1.15), (az, 0.4, 1.1)], 0.07, m)

def hair_spiky(b, m, seed=7):
    """2 레드 브라운 스파이키: 위·뒤로 뻗는 뾰족 가닥"""
    rnd = random.Random(seed)
    hair_cap(b, m, front=0.48, side=0.0, back=-0.5)
    for k in range(16):
        az = k / 16 * math.pi * 2 + rnd.uniform(-0.12, 0.12)
        el = 0.9 + rnd.uniform(-0.1, 0.35)
        back = 0.35 if math.cos(az) < 0 else 0.0
        lock(b, [(az, el + 0.3, 1.0), (az, el, 1.25), (az + rnd.uniform(-0.2, 0.2), el - 0.35 - back, 1.62 + rnd.uniform(0, 0.18))], 0.075, m, thick=0.55)
    for i in range(5):  # 앞 뾰족 앞머리
        az = -0.5 + i * 0.25
        lock(b, [(az, 0.95, 1.05), (az, 0.55, 1.14), (az + (0.12 if i % 2 else -0.12), 0.28, 1.2)], 0.06, m, thick=0.5)
    for sx in (1, -1):
        for k in range(2):
            az = sx * (1.15 + k * 0.4)
            lock(b, [(az, 0.8, 1.05), (az, 0.2, 1.14), (az + sx * 0.25, -0.15, 1.25)], 0.06, m)

def hair_comma(b, m, seed=3):
    """3 블루 블랙 쉼표머리: 단정한 머리 + 이마 위로 말린 쉼표 앞머리"""
    rnd = random.Random(seed)
    hair_cap(b, m, front=0.55, side=-0.1, back=-0.55)
    for i in range(6):  # 옆으로 빗은 앞머리
        az = 0.55 - i * 0.2
        lock(b, [(az + 0.2, 1.2, 1.03), (az, 0.75, 1.1), (az - 0.25, 0.45, 1.08)], 0.06, m)
    # 쉼표 가닥: 내려오다 안쪽으로 말려 올라간다
    lock(b, [(-0.05, 1.0, 1.05), (-0.2, 0.55, 1.14), (-0.32, 0.22, 1.12), (-0.22, 0.12, 1.06), (-0.12, 0.2, 1.06)], 0.06, m, thick=0.5, n=12)
    for sx in (1, -1):
        for k in range(3):
            az = sx * (1.05 + k * 0.33)
            lock(b, [(az, 0.9, 1.04), (az, 0.2, 1.08), (az + sx * 0.05, -0.15, 1.08)], 0.06, m)
    for k in range(7):
        az = 2.05 + k * 0.36
        lock(b, [(az, 1.1, 1.04), (az, 0.2, 1.1), (az, -0.45, 1.08)], 0.07, m)

def hair_slick(b, m, seed=4):
    """4 골드 블론드 올백: 이마선에서 뒤로 넘긴 가닥, 뒤에서 살짝 뻗친다"""
    hair_cap(b, m, front=0.55, side=-0.05, back=-0.55, rf=1.04)
    for i in range(9):
        az = -0.8 + i * 0.2
        lock(b, [(az, 0.62, 1.06), (az * 0.8, 1.15, 1.16), (az * 0.6 + math.pi * (0.5 if az >= 0 else -0.5), 1.45, 1.14 if abs(az) > 0.1 else 1.18),
                 (math.pi + az * 0.5, 0.75, 1.15), (math.pi + az * 0.7, 0.2, 1.24)], 0.065, m, n=12)
    for sx in (1, -1):
        for k in range(3):
            az = sx * (1.0 + k * 0.35)
            lock(b, [(az, 0.7, 1.05), (az + sx * 0.4, 0.4, 1.1), (az + sx * 0.75, 0.0, 1.12)], 0.055, m)
    for k in range(5):  # 뒤 뻗침
        az = math.pi + (k - 2) * 0.35
        lock(b, [(az, 0.4, 1.08), (az, -0.3, 1.14), (az + (k - 2) * 0.1, -0.55, 1.3)], 0.06, m)

def hair_long(b, m, seed=9):
    hair_messy(b, m, seed)
    for k in range(9):
        az = 1.6 + k * (3.08 / 8)
        lock(b, [(az, 0.8, 1.05), (az, -0.3, 1.14), (az, -1.2, 1.2), (az, -1.45, 1.55)], 0.08, m, n=11)

# ---------------------------------------------------------------- 본체
def build_hero(out):
    reset()
    SK = mat('Skin', '#ffe0c8', rough=0.6)
    RB = mat('Robe', '#8d94a0'); RA = mat('RobeAcc', '#c7ccd4')
    TR = mat('Trunk', '#262a33'); TB = mat('TrunkBand', '#d8412f')
    GL = mat('Glove', '#d8412f', rough=0.35); GC = mat('GloveCuff', '#f4f1e8', rough=0.4)
    SH = mat('Shoe', '#f4f1e8'); SA = mat('ShoeAcc', '#d8412f')
    SOLE = mat('Sole', '#efe6d6'); SOCK = mat('Sock', '#f7f3ea'); LACE = mat('Lace', '#fbf7ee')
    HAIRC = ['#0e0c12', '#d9dde4', '#8a3a22', '#1b2440', '#e0b44a']
    HM = [mat('Hair%d' % i, c, rough=0.5) for i, c in enumerate(HAIRC)]
    ACC = mat('Acc', '#f8e6c8'); BLK = mat('Black', '#1d1b1c', rough=0.4)
    SC = mat('Scar', '#b4593f'); GOLD = mat('Gold', '#e9c15c', rough=0.3, metal=0.8)
    LENS = mat('Lens', '#2a2630', rough=0.2); BAND = mat('Band', '#f4f1e8')
    HG = mat('Headgear', '#c4372d', rough=0.5); MIT = mat('Mitt', '#1d2f52', rough=0.4)
    CAP = mat('Cap', '#1d2f52'); FUR = mat('Fur', '#e8dcc4', rough=1.0)
    SHIRT = mat('Shirt', '#f4f4f4'); EAR = SK
    # 얼굴판 재질: 표정 아틀라스 이미지
    FACE = bpy.data.materials.new('Face'); FACE.use_nodes = True
    nt = FACE.node_tree; bs = nt.nodes.get('Principled BSDF')
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(FACE_PNG))
    im.interpolation = 'Linear'
    nt.links.new(im.outputs['Color'], bs.inputs['Base Color']); nt.links.new(im.outputs['Alpha'], bs.inputs['Alpha'])
    FACE.blend_method = 'BLEND'

    root = empty('hero')
    hips = empty('hips', (0, 0, 0.335), root)
    # ---- 골반·트렁크 (주름진 단)
    def fold(n, amp, start=0.6):
        return lambda th, t: 1.0 + amp * max(0.0, (t - start) / (1 - start)) * math.sin(th * n)
    b = MB('trunks', smooth=True)
    lathe(b, [(0.095, 0.0, 0.0), (0.094, 0.128), (0.075, 0.137), (0.04, 0.136), (0.0, 0.142), (-0.05, 0.146), (-0.085, 0.13), (-0.1, 0.0)], m=TR, sy=0.8, seg=24)
    # 허리 밴드: 상의 밑단 바로 아래에 보이도록 낮게, 몸통보다 살짝 두껍게(복싱 트렁크의 넓은 고무 밴드)
    lathe(b, [(0.034, 0.138), (0.034, 0.152), (0.028, 0.157), (0.0, 0.157), (-0.006, 0.152), (-0.006, 0.14)], m=TB, sy=0.8, seg=28, close=(False, False))
    # 옆 스트라이프(밴드 아래 → 다리 통으로 이어짐)
    for sx in (1, -1):
        blob(b, 0.03, (sx * 0.146, 0, -0.05), (0.3, 0.55, 1.25), m=TB, seg=10, rings=8)
    b.obj(hips)
    # ---- 다리
    for side, sx in (('L', 1), ('R', -1)):
        leg = empty('leg' + side, (sx * 0.072, 0, -0.04), hips)
        lb = MB('leg' + side + '_m', smooth=True)
        lathe(lb, capsule_prof(0.066, 0.056, 0.165), m=SK, sy=0.95, seg=16)
        # 트렁크 다리 통: 치마처럼 퍼지지 않게 거의 곧게, 짧게. 바깥쪽 단은 옆 트임(뒤집힌 V)으로 들어 올린다.
        tho = 0.0 if sx > 0 else math.pi
        def slit(th, t, tho=tho, k=0.042):
            d = math.cos(th - tho)
            return k * max(0.0, d) ** 10 * max(0.0, (t - 0.55) / 0.45)
        lathe(lb, [(0.04, 0.08), (0.0, 0.083), (-0.04, 0.085), (-0.075, 0.086), (-0.083, 0.08)], m=TR, sy=0.92, seg=28, wave=fold(6, 0.012, 0.5), zw=slit, close=(False, False))
        lathe(lb, [(-0.066, 0.0868), (-0.0835, 0.0872), (-0.0835, 0.08), (-0.066, 0.08)], m=TB, sy=0.92, seg=28, zw=lambda th, t, f=slit: f(th, 1.0), close=(False, False))  # 단 테두리(트임을 따라감)
        # 옆 스트라이프: 다리 통 바깥 옆면, 트임 꼭대기까지
        blob(lb, 0.03, (sx * 0.087, 0, -0.005), (0.3, 0.55, 1.25), m=TB, seg=10, rings=8)
        lb.obj(leg)
        knee = empty('knee' + side, (0, 0, -0.175), leg)
        kb = MB('shin' + side, smooth=True)
        lathe(kb, capsule_prof(0.056, 0.046, 0.085), m=SK, sy=0.95, seg=16)
        lathe(kb, [(-0.06, 0.055), (-0.075, 0.057), (-0.1, 0.056), (-0.1, 0.03)], m=SOCK, seg=16, close=(False, False))  # 양말 목
        kb.obj(knee)
        # 하이톱 운동화
        sb = MB('shoe' + side, smooth=True)
        def shoe_def(p):
            x, y, z = p.x, p.y, p.z
            if z < -0.35: z = -0.35 - (z + 0.35) * 0.25  # 바닥 평평
            if y < 0: z *= 1.0 - 0.25 * (-y)   # 앞코가 낮다
            return Vector((x, y, z))
        blob(sb, 0.066, (0, -0.032, -0.116), (0.95, 1.55, 0.74), m=SH, deform=shoe_def)
        lathe(sb, [(-0.065, 0.054), (-0.075, 0.06), (-0.11, 0.064), (-0.12, 0.056)], m=SH, seg=18, close=(False, False))  # 발목 칼라
        lathe(sb, [(-0.062, 0.055), (-0.066, 0.057), (-0.072, 0.056)], m=SA, seg=18, close=(False, False))
        # 밑창(살짝 큰 납작 타원) + 앞코 캡 + 옆 스트라이프
        lathe(sb, [(-0.128, 0.058), (-0.14, 0.065), (-0.152, 0.064), (-0.156, 0.0)], m=SOLE, sy=1.6, seg=24, loc=(0, -0.03, 0))
        blob(sb, 0.04, (0, -0.105, -0.133), (1.25, 0.9, 0.45), m=SA)
        lathe(sb, [(-0.112, 0.0645), (-0.118, 0.0665), (-0.126, 0.0665), (-0.13, 0.0645)], m=SA, sy=1.5, seg=24, loc=(0, -0.03, 0), close=(False, False))  # 옆 띠
        for k in range(4):  # 끈
            sb.cyl(0.006, 0.006, 0.05, (0, -0.045 - k * 0.012, -0.088 - k * 0.006), rot=(0, math.pi / 2, 0), seg=6, m=LACE)
        sb.obj(knee)
    # ---- 상체 (어깨·가슴·허리 곡선)
    chest = empty('chest', (0, 0, 0.06), hips)
    TORSO = [(-0.07, 0.118), (-0.02, 0.12), (0.05, 0.13), (0.12, 0.146), (0.18, 0.152), (0.215, 0.14), (0.24, 0.11), (0.258, 0.06), (0.262, 0.0)]
    tb = MB('torso', smooth=True)
    lathe(tb, TORSO, m=SK, sy=0.72, seg=24)
    lathe(tb, [(0.29, 0.046), (0.24, 0.05), (0.2, 0.054)], m=SK, seg=14, close=(True, False))  # 목
    tb.obj(chest)
    def grow(pr, d, sy=1.0):
        return [(z, r + d) for z, r in pr]
    # 후드티: 주름진 밑단 + 후드 + 주머니 + 끈 (밑단은 트렁크 허리 밴드가 보이게 허리선에서 끝난다)
    h = MB('top_hood', smooth=True)
    lathe(h, [(-0.05, 0.126), (-0.038, 0.136)] + grow(TORSO[1:-2], 0.014) + [(0.245, 0.11), (0.262, 0.075)], m=RB, sy=0.74, seg=26, wave=lambda th, t: 1.0 + 0.035 * max(0, 0.35 - t) * 3 * math.sin(th * 9), close=(True, False))
    lathe(h, [(-0.055, 0.124), (-0.06, 0.132), (-0.035, 0.138), (-0.03, 0.13)], m=RB, sy=0.75, seg=26, close=(False, False))  # 밑단 시보리
    # 후드(목 뒤 두툼한 덩어리 + 목둘레 고리)
    blob(h, 0.1, (0, 0.075, 0.235), (1.15, 0.62, 0.62), m=RB)
    ring = [Vector((math.cos(a) * 0.092, math.sin(a) * 0.078 + 0.008, 0.232 + 0.035 * max(0, math.sin(a)) - 0.012 * max(0, -math.sin(a)))) for a in (i / 18 * math.pi * 2 for i in range(19))]
    sweep(h, ring, [0.034] * 19, thick=1.0, m=RB, seg=8, out_ref=lambda p: Vector((p.x, p.y, 0)).normalized() if Vector((p.x, p.y, 0)).length > 1e-4 else Vector((1, 0, 0)), cap=False)
    blob(h, 0.085, (0, -0.103, 0.045), (1.0, 0.14, 0.38), m=RB)   # 캥거루 주머니
    for sx in (1, -1):  # 끈 + 쇠 마개
        pts = bez(Vector((sx * 0.03, -0.088, 0.25)), Vector((sx * 0.034, -0.112, 0.18)), Vector((sx * 0.028, -0.112, 0.11)), 6)
        sweep(h, pts, [0.0065] * 6, m=RA, seg=6)
        h.cyl(0.009, 0.008, 0.02, (sx * 0.028, -0.112, 0.1), seg=8, m=GOLD)
    h.obj(chest)
    # 민소매(탱크톱): 어깨끈
    t = MB('top_tank', smooth=True)
    lathe(t, [(-0.045, 0.126), (-0.02, 0.129), (0.05, 0.139), (0.12, 0.155), (0.175, 0.159), (0.19, 0.152)], m=RB, sy=0.735, seg=26, close=(False, False))
    for sx in (1, -1):
        pts = bez(Vector((sx * 0.1, -0.1, 0.185)), Vector((sx * 0.095, -0.02, 0.27)), Vector((sx * 0.1, 0.09, 0.185)), 7)
        sweep(t, pts, [0.022] * 7, thick=0.35, m=RB, seg=8, out_ref=lambda p: Vector((0, 0, 1)))
    lathe(t, [(-0.05, 0.124), (-0.055, 0.131), (-0.03, 0.133), (-0.025, 0.127)], m=RA, sy=0.75, seg=26, close=(False, False))
    blob(t, 0.03, (0, -0.116, 0.12), (1, 0.15, 1), m=RA, rot=(0, 0.785, 0))  # 엠블럼
    t.obj(chest)
    # 가운(로브): 무릎까지, 깃·허리끈, 굵은 주름
    r = MB('top_robe', smooth=True)
    lathe(r, [(-0.29, 0.2), (-0.2, 0.19), (-0.08, 0.17), (-0.02, 0.152)] + grow(TORSO[2:-2], 0.02) + [(0.245, 0.12), (0.262, 0.08)], m=RB, sy=0.78, seg=28,
          wave=lambda th, t: 1.0 + 0.06 * max(0, 0.45 - t) * 2.2 * math.sin(th * 7 + 0.5), close=(False, False))
    for sx in (1, -1):  # 숄 칼라(깃)
        pts = bez(Vector((sx * 0.07, 0.07, 0.25)), Vector((sx * 0.1, -0.12, 0.22)), Vector((sx * 0.005, -0.135, 0.04)), 8)
        sweep(r, pts, [0.03, 0.034, 0.034, 0.032, 0.028, 0.022, 0.016, 0.0], thick=0.32, m=RA, seg=8, out_ref=lambda p: Vector((p.x, p.y, 0)).normalized())
    lathe(r, [(-0.01, 0.166), (-0.01, 0.172), (-0.045, 0.172), (-0.045, 0.166)], m=RA, sy=0.8, seg=28, close=(False, False))  # 허리끈
    for sx in (1, -1):
        sweep(r, bez(Vector((sx * 0.03, -0.14, -0.03)), Vector((sx * 0.06, -0.15, -0.08)), Vector((sx * 0.05, -0.14, -0.15)), 6), [0.014] * 5 + [0.008], thick=0.4, m=RA, seg=6)
    r.obj(chest)
    f = MB('collar_fur', smooth=True)
    for i in range(12):
        a = i / 12 * math.pi * 2
        blob(f, 0.042, (math.cos(a) * 0.12, math.sin(a) * 0.09 + 0.02, 0.24), m=FUR, seg=10, rings=7)
    f.obj(chest)
    ch = MB('chain', smooth=True)
    for i in range(11):
        a = -1.0 + i * 0.2
        blob(ch, 0.012, (math.sin(a) * 0.1, -0.105 - math.cos(a) * 0.012, 0.215 - math.cos(a) * 0.085), m=GOLD, seg=8, rings=6)
    ch.obj(chest)
    sh = MB('shirt_ref', smooth=True)  # 심판 셔츠 + 나비넥타이
    lathe(sh, [(-0.08, 0.13)] + grow(TORSO[1:-2], 0.012) + [(0.245, 0.11), (0.262, 0.07)], m=SHIRT, sy=0.74, seg=24, close=(True, False))
    for sx in (1, -1): blob(sh, 0.024, (sx * 0.024, -0.108, 0.235), (1, 0.5, 0.7), m=BLK)
    blob(sh, 0.011, (0, -0.11, 0.235), m=BLK)
    sh.obj(chest)
    # ---- 팔 (통통한 캡슐) + 소매
    for side, sx in (('L', 1), ('R', -1)):
        arm = empty('arm' + side, (sx * 0.172, 0, 0.2), chest)
        ab = MB('arm' + side + '_m', smooth=True)
        blob(ab, 0.064, (0, 0, -0.005), (1, 0.95, 1), m=SK, seg=14, rings=10)
        lathe(ab, capsule_prof(0.058, 0.05, 0.11), m=SK, seg=14)
        ab.obj(arm)
        sl = MB('sleeve' + side, smooth=True)
        blob(sl, 0.073, (0, 0, -0.005), (1, 0.95, 1), m=RB, seg=14, rings=10)
        lathe(sl, [(0.0, 0.07), (-0.05, 0.067), (-0.1, 0.063), (-0.125, 0.058)], m=RB, seg=16, close=(False, True), wave=lambda th, t: 1 + 0.03 * math.sin(th * 5 + t * 6))
        sl.obj(arm)
        fore = empty('fore' + side, (0, 0, -0.12), arm)
        fb = MB('fore' + side + '_m', smooth=True)
        lathe(fb, capsule_prof(0.051, 0.045, 0.09), m=SK, seg=14)
        fb.obj(fore)
        fs = MB('fsleeve' + side, smooth=True)
        lathe(fs, [(0.03, 0.062), (-0.02, 0.061), (-0.07, 0.058), (-0.08, 0.056)], m=RB, seg=16, close=(False, False), wave=lambda th, t: 1 + 0.035 * math.sin(th * 6 + t * 5))
        lathe(fs, [(-0.075, 0.059), (-0.075, 0.062), (-0.1, 0.06), (-0.1, 0.05)], m=RB, seg=16, close=(False, False))  # 소매 시보리
        fs.obj(fore)
        # 미튼형 곡면 글러브: 주먹 덩어리 + 엄지 + 커프
        glove = empty('glove' + side, (0, 0, -0.14), fore)
        gb = MB('glove' + side + '_m', smooth=True)
        def gdef(p, s=sx):
            x, y, z = p.x, p.y, p.z
            if z < 0: y -= 0.18 * z * z     # 주먹 끝이 앞으로 둥글게 말린다
            if y < 0: x *= 1.0 + 0.08 * (-y)   # 손등쪽 너비
            return Vector((x, y, z))
        blob(gb, 0.08, (0, -0.012, -0.035), (0.86, 1.0, 1.08), m=GL, deform=gdef)
        pts = bez(Vector((-sx * 0.048, -0.04, 0.03)), Vector((-sx * 0.075, -0.07, -0.02)), Vector((-sx * 0.05, -0.08, -0.06)), 6)
        sweep(gb, pts, [0.028, 0.03, 0.03, 0.027, 0.022, 0.012], thick=0.85, m=GL, seg=10)   # 엄지
        lathe(gb, [(0.035, 0.05), (0.04, 0.056), (0.08, 0.054), (0.11, 0.05), (0.112, 0.0)], m=GC, sy=0.92, seg=18)  # 커프
        lathe(gb, [(0.05, 0.0575), (0.06, 0.0585), (0.072, 0.058), (0.08, 0.0565)], m=GL, sy=0.92, seg=18, close=(False, False))  # 커프 띠
        gb.obj(glove)
        mb = MB('mitt' + side, smooth=True)
        lathe(mb, [(0.025, 0.0), (0.024, 0.07), (0.015, 0.088), (-0.015, 0.088), (-0.025, 0.07), (-0.026, 0.0)], m=MIT, seg=22, rot=(math.pi / 2, 0, 0), loc=(0, -0.065, -0.02))
        lathe(mb, [(0.027, 0.0), (0.027, 0.036), (0.025, 0.04)], m=TB, seg=18, rot=(math.pi / 2, 0, 0), loc=(0, -0.065, -0.02), close=(True, False))
        mb.obj(glove)
    # ---- 머리
    head = empty('head', (0, 0, 0.27), chest)
    hb = MB('head_m', smooth=True)
    blob(hb, HR, tuple(HC), m=SK, seg=28, rings=20, deform=head_deform)
    for sx in (1, -1):  # 귀
        blob(hb, 0.04, (sx * 0.196, 0.005, 0.15), (0.45, 0.8, 1.0), m=EAR, seg=10, rings=8, rot=(0, sx * -0.25, 0))
    hb.obj(head)
    # 얼굴판: 머리 앞면을 1% 키운 껍데기 + 정면 투영 UV (아틀라스 0행 0열 칸)
    fb = MB('face', smooth=True)
    res = bmesh.ops.create_uvsphere(fb.bm, u_segments=28, v_segments=20, radius=1.0)
    kill = []
    for v in res['verts']:
        if v.co.y > -0.25 or v.co.z > 0.75 or v.co.z < -0.85: kill.append(v)
        v.co = HC + head_deform(v.co) * HR * 1.012
    bmesh.ops.delete(fb.bm, geom=kill, context='VERTS')
    uvl = fb.bm.loops.layers.uv.new('UVMap')
    for fc in fb.bm.faces:
        fc.smooth = True
        for l in fc.loops:
            co = l.vert.co
            u = (co.x + 0.2) / 0.4; vv = (co.z + 0.035) / 0.4
            l[uvl].uv = (max(0.0, min(1.0, u)) / 6.0, 0.5 + max(0.0, min(1.0, vv)) * 0.5)
    fb.mats.append(FACE); fb.mi['Face'] = 0
    fo = fb.obj(head); fo['noOutline'] = 1; fo['face'] = 1
    # 헤어 5종 + 긴머리
    for i, fn in enumerate((hair_messy, hair_undercut, hair_spiky, hair_comma, hair_slick)):
        hm = MB('hair%d' % i, smooth=True); fn(hm, HM[i]); hm.obj(head)
    hl = MB('hair_long', smooth=True); hair_long(hl, HM[2]); hl.obj(head)
    # 얼굴 포인트(코스튬): 머리 겉면 바로 위
    def fpos(x, z, out=1.03):
        d = Vector((x / HR, -1, (z - HC.z) / HR)); d.normalize()
        # 겉면을 찾는다(정면 방향으로 투사)
        best = HC + head_deform(d) * HR * out
        return best
    f1 = MB('fx_bandage', smooth=True); p = fpos(0.11, 0.08); blob(f1, 0.03, tuple(p), (1.3, 0.25, 0.6), m=ACC, rot=(0, 0.35, -0.5)); f1.obj(head)
    f2 = MB('fx_eyeblack', smooth=True)
    for sx in (1, -1): p = fpos(sx * 0.078, 0.096); blob(f2, 0.026, tuple(p), (1.2, 0.2, 0.32), m=BLK, rot=(0, 0, sx * 0.35))
    f2.obj(head)
    f3 = MB('fx_scar', smooth=True)
    for k in range(3): p = fpos(-0.12 + k * 0.004, 0.17 - k * 0.022); blob(f3, 0.016, tuple(p), (1.3, 0.2, 0.28), m=SC, rot=(0, 0.7, 0.6))
    f3.obj(head)
    f4 = MB('fx_star', smooth=True); p = fpos(0.1, 0.07); f4.ico(0.014, tuple(p), m=BLK, sub=1, scl=(1, 0.3, 1)); f4.obj(head)
    f5 = MB('fx_sun', smooth=True)
    for sx in (1, -1): p = fpos(sx * 0.078, 0.14, 1.06); blob(f5, 0.05, tuple(p), (1.1, 0.3, 0.78), m=LENS)
    sweep(f5, bez(fpos(-0.2, 0.16, 1.03), fpos(0, 0.17, 1.08), fpos(0.2, 0.16, 1.03), 9), [0.006] * 9, m=GOLD, seg=6)
    f5.obj(head)
    hbnd = MB('hb_band', smooth=True)
    lathe(hbnd, [(0.27, 0.19), (0.27, 0.202), (0.225, 0.206), (0.225, 0.196)], m=BAND, sy=0.94, seg=28, close=(False, False), loc=(0, 0.005, 0))
    hbnd.obj(head)
    cr = MB('crown', smooth=True)
    lathe(cr, [(0.33, 0.1), (0.33, 0.115), (0.385, 0.122), (0.385, 0.108)], m=GOLD, seg=20, close=(False, False))
    for i in range(5):
        a = i / 5 * math.pi * 2
        sweep(cr, [Vector((math.cos(a) * 0.113, math.sin(a) * 0.113, 0.38)), Vector((math.cos(a) * 0.12, math.sin(a) * 0.12, 0.42)), Vector((math.cos(a) * 0.125, math.sin(a) * 0.125, 0.45))], [0.022, 0.014, 0.0], m=GOLD, seg=6)
        blob(cr, 0.012, (math.cos(a) * 0.126, math.sin(a) * 0.126, 0.455), m=GOLD, seg=8, rings=6)
    cr.obj(head)
    hg = MB('headgear', smooth=True)
    def hgdef(p):
        q = head_deform(p)
        return q
    hgs = bmesh.ops.create_uvsphere(hg.bm, u_segments=26, v_segments=16, radius=1.0)
    kill = []
    for v in hgs['verts']:
        d = v.co.copy()
        if d.y < -0.55 and -0.55 < d.z < 0.45: kill.append(v)   # 얼굴 구멍
        elif d.z < -0.62: kill.append(v)
        v.co = HC + head_deform(d) * HR * 1.1
    bmesh.ops.delete(hg.bm, geom=kill, context='VERTS')
    hg._fin([v for v in hgs['verts'] if v.is_valid], None, HG, True)
    hg.obj(head)
    cp = MB('cap', smooth=True)
    blob(cp, HR * 1.06, tuple(HC + Vector((0, 0.005, 0.02))), (1.0, 1.0, 0.8), m=CAP, deform=lambda p: Vector((p.x, p.y, max(p.z, -0.05))))
    lathe(cp, [(0.006, 0.0), (0.006, 0.13), (-0.004, 0.13), (-0.004, 0.0)], m=CAP, sy=0.7, seg=20, loc=(0, -0.2, 0.235), rot=(-0.15, 0, 0))
    cp.obj(head)
    # ---- 소품
    card = MB('card'); card.box((0.22, 0.01, 0.16), (0, 0, 0), m=mat('CardFace', '#fff6d4', emit=0.4)); card.obj(empty('card_root', (0, -0.25, 0.75), root))
    belt = MB('belt', smooth=True)
    lathe(belt, [(0.045, 0.21), (0.045, 0.225), (-0.045, 0.225), (-0.045, 0.21)], m=mat('BeltLeather', '#2a1418'), sy=0.42, seg=28, close=(False, False))
    lathe(belt, [(0.012, 0.0), (0.012, 0.1), (-0.012, 0.1), (-0.012, 0.0)], m=GOLD, seg=24, rot=(math.pi / 2, 0, 0), loc=(0, -0.1, 0))
    lathe(belt, [(0.02, 0.0), (0.02, 0.05), (0.014, 0.06)], m=TB, seg=18, rot=(math.pi / 2, 0, 0), loc=(0, -0.112, 0), close=(True, False))
    for sx in (1, -1): lathe(belt, [(0.01, 0.0), (0.01, 0.05), (-0.01, 0.05), (-0.01, 0.0)], m=GOLD, seg=16, rot=(math.pi / 2, 0, 0), loc=(sx * 0.14, -0.075, 0))
    belt.obj(empty('belt_root', (0, 0, 1.5), root))
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_extras=True, export_apply=True, export_yup=True,
                              export_cameras=False, export_lights=False, export_colors=False)

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    build_hero(argv[0] if argv else 'hero.glb')
