# SD 복서 리그 (H≈1.0). 노드(빈 오브젝트) 계층 = 관절. three.js가 관절 회전으로 포즈/모션을 만든다.
# 정면 = Blender -Y (glTF 변환 후 three +Z).
# 부위 메시 이름 규칙: top_hood/top_tank/top_robe, hair0..4, eyes0/1, fx_* 등 → JS가 커스텀 값으로 켜고 끈다.
# 재질 이름 규칙: Skin, Robe, RobeAcc, Trunk, TrunkBand, Glove, GloveCuff, Shoe, ShoeAcc, Hair0..4 … → JS가 색을 바꾼다.
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

def build_hero(out):
    reset()
    SK = mat('Skin', '#f2c9a5', rough=0.6)
    RB = mat('Robe', '#8d94a0'); RA = mat('RobeAcc', '#c7ccd4')
    TR = mat('Trunk', '#262a33'); TB = mat('TrunkBand', '#d8412f')
    GL = mat('Glove', '#d8412f', rough=0.35); GC = mat('GloveCuff', '#f4f1e8', rough=0.4)
    SH = mat('Shoe', '#f4f1e8'); SA = mat('ShoeAcc', '#d8412f')
    HAIRC = ['#17161a', '#d9dde4', '#8a3a22', '#1b2440', '#e0b44a']
    HM = [mat('Hair%d' % i, c, rough=0.5) for i, c in enumerate(HAIRC)]
    EY = mat('Eye', '#2a1c14', rough=0.2); EW = mat('EyeWhite', '#ffffff', rough=0.3)
    MO = mat('Mouth', '#9a3f37'); BR = mat('Brow', '#1c1714')
    ACC = mat('Acc', '#f8e6c8'); BLK = mat('Black', '#1d1b1c', rough=0.4)
    SC = mat('Scar', '#b4593f'); GOLD = mat('Gold', '#e9c15c', rough=0.5)
    LENS = mat('Lens', '#2a2630', rough=0.4); BAND = mat('Band', '#f4f1e8')
    HG = mat('Headgear', '#c4372d', rough=0.5); MIT = mat('Mitt', '#1d2f52', rough=0.4)
    CAP = mat('Cap', '#1d2f52'); FUR = mat('Fur', '#e8dcc4', rough=1.0)
    SHIRT = mat('Shirt', '#f4f4f4')

    root = empty('hero')
    hips = empty('hips', (0, 0, 0.36), root)
    # 골반·트렁크
    b = MB('trunks', smooth=True)
    b.cyl(0.135, 0.125, 0.13, (0, 0, -0.01), seg=14, m=TR, scl=(1, 0.75, 1))
    b.cyl(0.14, 0.14, 0.035, (0, 0, 0.055), seg=14, m=TB, scl=(1, 0.76, 1))
    b.obj(hips)
    # 다리
    for side, sx in (('L', 1), ('R', -1)):
        leg = empty('leg' + side, (sx * 0.075, 0, -0.04), hips)
        lb = MB('leg' + side + '_m', smooth=True)
        lb.cyl(0.055, 0.045, 0.2, (0, 0, -0.1), seg=10, m=SK)
        lb.cyl(0.07, 0.065, 0.09, (0, 0, -0.035), seg=10, m=TR)  # 트렁크 다리 부분
        lb.obj(leg)
        knee = empty('knee' + side, (0, 0, -0.2), leg)
        kb = MB('shin' + side, smooth=True)
        kb.cyl(0.045, 0.04, 0.1, (0, 0, -0.05), seg=10, m=SK)
        kb.obj(knee)
        sb = MB('shoe' + side)
        sb.box((0.1, 0.17, 0.07), (0, -0.03, -0.115), m=SH)
        sb.box((0.104, 0.175, 0.02), (0, -0.03, -0.145), m=SA)
        sb.box((0.09, 0.02, 0.05), (0, -0.115, -0.1), m=SA)
        sb.obj(knee)
    # 상체
    chest = empty('chest', (0, 0, 0.06), hips)
    tb = MB('torso', smooth=True)
    tb.cyl(0.13, 0.15, 0.22, (0, 0, 0.11), seg=14, m=SK, scl=(1, 0.7, 1))
    tb.sph(0.05, (0, 0, 0.24), m=SK)  # 목
    tb.obj(chest)
    # 상의 3종
    h = MB('top_hood', smooth=True)
    h.cyl(0.142, 0.162, 0.235, (0, 0, 0.11), seg=14, m=RB, scl=(1, 0.74, 1))
    h.cyl(0.165, 0.165, 0.03, (0, 0, 0.0), seg=14, m=RA, scl=(1, 0.75, 1))
    h.sph(0.1, (0, 0.085, 0.22), m=RB, scl=(1.1, 0.7, 0.8))  # 후드
    h.box((0.012, 0.01, 0.2), (0, -0.118, 0.11), m=RA)  # 지퍼
    h.cyl(0.01, 0.01, 0.06, (0.03, -0.11, 0.17), m=RA)  # 끈
    h.cyl(0.01, 0.01, 0.06, (-0.03, -0.11, 0.17), m=RA)
    h.obj(chest)
    t = MB('top_tank', smooth=True)
    t.cyl(0.137, 0.155, 0.2, (0, 0, 0.1), seg=14, m=RB, scl=(1, 0.73, 1))
    t.cyl(0.157, 0.157, 0.025, (0, 0, 0.0), seg=14, m=RA, scl=(1, 0.74, 1))
    t.box((0.05, 0.01, 0.05), (0, -0.112, 0.12), m=RA, rot=(0, 0.785, 0))  # 엠블럼
    t.obj(chest)
    r = MB('top_robe', smooth=True)
    r.cyl(0.15, 0.17, 0.24, (0, 0, 0.11), seg=16, m=RB, scl=(1, 0.76, 1))
    r.cyl(0.2, 0.165, 0.2, (0, 0, -0.11), seg=16, m=RB, scl=(1, 0.8, 1))  # 치마단 → 무릎
    r.box((0.03, 0.012, 0.26), (0.05, -0.125, 0.08), m=RA, rot=(0, -0.3, 0))
    r.box((0.03, 0.012, 0.26), (-0.05, -0.125, 0.08), m=RA, rot=(0, 0.3, 0))
    r.cyl(0.172, 0.172, 0.03, (0, 0, -0.03), seg=16, m=RA, scl=(1, 0.8, 1))  # 벨트
    r.obj(chest)
    f = MB('collar_fur', smooth=True)
    for i in range(10):
        a = i / 10 * math.pi * 2
        f.ico(0.04, (math.cos(a) * 0.12, math.sin(a) * 0.09 + 0.02, 0.23), m=FUR, sub=1)
    f.obj(chest)
    ch = MB('chain'); 
    for i in range(9):
        a = -0.9 + i * 0.225
        ch.ico(0.012, (math.sin(a) * 0.1, -0.1 - math.cos(a) * 0.01, 0.21 - math.cos(a) * 0.08), m=GOLD)
    ch.obj(chest)
    sh = MB('shirt_ref', smooth=True)  # 심판 셔츠
    sh.cyl(0.142, 0.162, 0.235, (0, 0, 0.11), seg=14, m=SHIRT, scl=(1, 0.74, 1))
    sh.box((0.07, 0.02, 0.03), (0, -0.115, 0.22), m=BLK)
    sh.obj(chest)
    # 팔
    for side, sx in (('L', 1), ('R', -1)):
        arm = empty('arm' + side, (sx * 0.175, 0, 0.2), chest)
        ab = MB('arm' + side + '_m', smooth=True)
        ab.sph(0.05, (0, 0, 0), m=SK)
        ab.cyl(0.042, 0.038, 0.12, (0, 0, -0.06), seg=10, m=SK)
        ab.obj(arm)
        sl = MB('sleeve' + side, smooth=True)
        sl.sph(0.057, (0, 0, 0), m=RB)
        sl.cyl(0.05, 0.047, 0.12, (0, 0, -0.06), seg=10, m=RB)
        sl.obj(arm)
        fore = empty('fore' + side, (0, 0, -0.12), arm)
        fb = MB('fore' + side + '_m', smooth=True)
        fb.cyl(0.037, 0.033, 0.1, (0, 0, -0.05), seg=10, m=SK)
        fb.obj(fore)
        fs = MB('fsleeve' + side, smooth=True)
        fs.cyl(0.046, 0.043, 0.09, (0, 0, -0.04), seg=10, m=RB)
        fs.cyl(0.048, 0.048, 0.02, (0, 0, -0.085), seg=10, m=RA)
        fs.obj(fore)
        glove = empty('glove' + side, (0, 0, -0.14), fore)
        gb = MB('glove' + side + '_m', smooth=True)
        gb.sph(0.072, (0, -0.01, -0.02), m=GL, scl=(1, 1.1, 1.15))
        gb.sph(0.035, (sx * -0.05, -0.04, 0.0), m=GL)  # 엄지
        gb.cyl(0.05, 0.05, 0.05, (0, 0, 0.055), seg=12, m=GC)
        gb.obj(glove)
        mb = MB('mitt' + side, smooth=True)
        mb.cyl(0.08, 0.08, 0.04, (0, -0.06, -0.02), rot=(1.57, 0, 0), seg=14, m=MIT)
        mb.cyl(0.04, 0.04, 0.042, (0, -0.07, -0.02), rot=(1.57, 0, 0), seg=12, m=TB)
        mb.obj(glove)
    # 머리
    head = empty('head', (0, 0, 0.27), chest)
    hb = MB('head_m', smooth=True)
    hb.sph(0.19, (0, 0, 0.16), m=SK, scl=(1, 0.95, 0.95), seg=18, rings=12)
    hb.sph(0.04, (0.185, 0, 0.15), m=SK, scl=(0.6, 1, 1))
    hb.sph(0.04, (-0.185, 0, 0.15), m=SK, scl=(0.6, 1, 1))
    hb.sph(0.018, (0, -0.18, 0.13), m=SK)  # 코
    hb.obj(head)
    for i, (rx, ry) in enumerate(((0.034, 0.042), (0.034, 0.026))):  # 동그란 눈 / 매서운 눈
        e = MB('eyes%d' % i, smooth=True)
        for sx in (1, -1):
            e.sph(rx, (sx * 0.072, -0.168, 0.17), m=EW, scl=(1, 0.4, ry / rx), seg=10, rings=6)
            e.sph(rx * 0.72, (sx * 0.072, -0.178, 0.168), m=EY, scl=(1, 0.4, ry / rx), seg=10, rings=6)
            e.sph(0.008, (sx * 0.062, -0.188, 0.182), m=EW, seg=6, rings=4)
            tilt = 0.0 if i == 0 else sx * -0.28
            e.box((0.06, 0.012, 0.014), (sx * 0.072, -0.172, 0.225 + (0 if i == 0 else -0.008)), m=BR, rot=(0, tilt, 0))
        e.obj(head)
    mo = MB('mouth'); mo.box((0.045, 0.01, 0.012), (0, -0.178, 0.085), m=MO); mo.obj(head)
    mo2 = MB('mouth_open', smooth=True); mo2.sph(0.025, (0, -0.172, 0.085), m=MO, scl=(1.2, 0.5, 0.8)); mo2.obj(head)
    # 헤어 5종
    def spikes(bm, mm, n, rad, lift, length, seed):
        rnd = random.Random(seed)
        for i in range(n):
            a = i / n * math.pi * 2 + rnd.random() * 0.3
            el = 0.35 + rnd.random() * 0.75
            d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el) * 0.9 + 0.02, math.sin(el)))
            p = Vector((0, 0, 0.17)) + d * rad
            rot = d.to_track_quat('Z', 'Y').to_euler()
            bm.cyl(0.05, 0.0, length * (0.7 + rnd.random() * 0.6), tuple(p + d * lift), rot=tuple(rot), seg=5, m=mm, smooth=False)
    h0 = MB('hair0', smooth=True); h0.sph(0.198, (0, 0.012, 0.185), m=HM[0], scl=(1.02, 1, 0.92)); spikes(h0, HM[0], 16, 0.17, 0.03, 0.13, 1)
    h0.box((0.2, 0.03, 0.05), (0, -0.17, 0.27), m=HM[0], rot=(0.4, 0, 0)); h0.obj(head)
    h1 = MB('hair1', smooth=True); h1.sph(0.2, (0, 0.01, 0.2), m=HM[1], scl=(0.95, 1, 0.85)); h1.box((0.22, 0.06, 0.06), (0.02, -0.15, 0.3), m=HM[1], rot=(0.5, 0.2, 0)); h1.obj(head)
    h2 = MB('hair2', smooth=True); h2.sph(0.198, (0, 0.012, 0.185), m=HM[2], scl=(1.02, 1, 0.9)); spikes(h2, HM[2], 22, 0.17, 0.04, 0.17, 7); h2.obj(head)
    h3 = MB('hair3', smooth=True); h3.sph(0.2, (0, 0.012, 0.19), m=HM[3], scl=(1.03, 1.02, 0.92))
    h3.sph(0.06, (-0.06, -0.17, 0.26), m=HM[3], scl=(1, 0.5, 1.3)); h3.cyl(0.03, 0.0, 0.12, (-0.07, -0.19, 0.18), rot=(0.2, 0, 0.3), m=HM[3], seg=6); h3.obj(head)
    h4 = MB('hair4', smooth=True); h4.sph(0.2, (0, 0.04, 0.2), m=HM[4], scl=(1, 1.15, 0.88)); h4.sph(0.12, (0, 0.17, 0.19), m=HM[4], scl=(1, 0.8, 0.9)); h4.obj(head)
    hl = MB('hair_long', smooth=True); hl.sph(0.205, (0, 0.02, 0.19), m=HM[2], scl=(1.04, 1.03, 0.94))
    hl.cyl(0.17, 0.12, 0.3, (0, 0.06, 0.02), seg=14, m=HM[2], scl=(1.1, 0.8, 1)); hl.obj(head)
    # 얼굴 포인트·헤드웨어
    f1 = MB('fx_bandage'); f1.box((0.07, 0.012, 0.025), (0.02, -0.19, 0.14), m=ACC, rot=(0, 0.3, 0)); f1.obj(head)
    f2 = MB('fx_eyeblack')
    for sx in (1, -1): f2.box((0.055, 0.01, 0.014), (sx * 0.072, -0.178, 0.125), m=BLK)
    f2.obj(head)
    f3 = MB('fx_scar')
    for k in range(3): f3.box((0.03, 0.008, 0.006), (-0.11, -0.16 + k * 0.004, 0.13 - k * 0.018), m=SC, rot=(0, 0.7, 0))
    f3.obj(head)
    f4 = MB('fx_star'); f4.ico(0.014, (0.08, -0.18, 0.12), m=BLK, sub=1, scl=(1, 0.3, 1)); f4.obj(head)
    f5 = MB('fx_sun', smooth=True)
    for sx in (1, -1): f5.sph(0.05, (sx * 0.072, -0.185, 0.17), m=LENS, scl=(1.15, 0.3, 0.75))
    f5.box((0.3, 0.012, 0.012), (0, -0.186, 0.2), m=GOLD); f5.obj(head)
    hbnd = MB('hb_band', smooth=True); hbnd.cyl(0.198, 0.198, 0.04, (0, 0, 0.25), seg=18, m=BAND); hbnd.obj(head)
    cr = MB('crown')
    cr.cyl(0.11, 0.12, 0.05, (0, 0, 0.36), seg=10, m=GOLD)
    for i in range(5):
        a = i / 5 * math.pi * 2
        cr.cyl(0.025, 0.0, 0.07, (math.cos(a) * 0.1, math.sin(a) * 0.1, 0.41), seg=4, m=GOLD)
    cr.obj(head)
    hg = MB('headgear', smooth=True)
    hg.sph(0.215, (0, 0.03, 0.2), m=HG, scl=(1.02, 1, 0.9))
    hg.cyl(0.05, 0.05, 0.14, (0.19, -0.04, 0.12), m=HG, seg=10, scl=(0.6, 1, 1))
    hg.cyl(0.05, 0.05, 0.14, (-0.19, -0.04, 0.12), m=HG, seg=10, scl=(0.6, 1, 1))
    hg.box((0.2, 0.05, 0.04), (0, -0.16, 0.28), m=HG)
    hg.obj(head)
    cp = MB('cap', smooth=True); cp.sph(0.205, (0, 0.01, 0.2), m=CAP, scl=(1.02, 1.02, 0.72)); cp.box((0.2, 0.14, 0.012), (0, -0.2, 0.23), m=CAP, rot=(-0.15, 0, 0)); cp.obj(head)
    # 소품 (손에 드는 것 / 링 위)
    card = MB('card'); card.box((0.22, 0.01, 0.16), (0, 0, 0), m=mat('CardFace', '#fff6d4', emit=0.4)); card.obj(empty('card_root', (0, -0.25, 0.75), root))
    belt = MB('belt', smooth=True)
    belt.cyl(0.22, 0.22, 0.09, (0, 0, 0), seg=20, m=mat('BeltLeather', '#2a1418'), scl=(1, 0.4, 1))
    belt.cyl(0.1, 0.1, 0.03, (0, -0.09, 0), rot=(1.57, 0, 0), seg=16, m=GOLD)
    belt.obj(empty('belt_root', (0, 0, 1.5), root))
    # 군중/행인 인스턴스 원형 (각각 1메시, 정점색으로 셔츠/피부)
    cpb = MB('crowd_person', smooth=False)
    cpb.cyl(0.13, 0.16, 0.36, (0, 0, 0.18), seg=6, color='#ffffff', m=mat('CrowdMat', '#ffffff', vcol=True))
    cpb.ico(0.11, (0, 0, 0.47), color='#e6c29a', m=mat('CrowdMat', vcol=True), sub=1)
    cpb.ico(0.115, (0, 0.02, 0.51), color='#1c1a1c', m=mat('CrowdMat', vcol=True), sub=1, scl=(1, 1, 0.6))
    cpb.obj()
    export(out)

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    build_hero(argv[0] if argv else 'hero.glb')
