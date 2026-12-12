# 집 6단계 방 (디오라마: 바닥 + 뒷벽 + 왼벽, 앞·오른쪽은 열림) + 장식 소품.
# 루트 room_t0..room_t5 → 런타임이 현재 단계만 보인다. 창 밖 풍경(view_tN, EnvNight가 아닌 EnvGlow)은 단계마다 다르다.
# 장식: deco_glove/trophy/belt/medal/photo/plant/clock/bag/frame/bottle — DECO_DEFS kind 이름과 같다.
# 선반 자리: room_data.slots[tier] (최대 12)
# 실행: blender --background --python tools/blender/rooms.py -- <out.glb>
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

def bed(b, x, y, w, l, h, frame, sheet, blanket, E, rot=0):
    b.box((w, l, h), (x, y, h / 2), frame, m=E)
    b.box((w - 0.06, l - 0.06, 0.16), (x, y, h + 0.08), sheet, m=E)
    b.box((w - 0.02, l * 0.62, 0.06), (x, y - l * 0.17, h + 0.17), blanket, m=E)
    b.box((w * 0.7, 0.28, 0.1), (x, y + l / 2 - 0.22, h + 0.2), '#fbf3e2', m=E)

def desk(b, x, y, w, E, col='#a8774e', d=0.55):
    b.box((w, d, 0.05), (x, y, 0.74), col, m=E)
    for dx in (-w / 2 + 0.04, w / 2 - 0.04):
        b.box((0.05, d - 0.04, 0.72), (x + dx, y, 0.36), col, m=E)

def chair(b, x, y, E, col='#7a5236'):
    b.box((0.42, 0.42, 0.05), (x, y, 0.45), col, m=E)
    b.box((0.42, 0.05, 0.45), (x, y + 0.2, 0.7), col, m=E)
    for dx in (-0.18, 0.18):
        for dy in (-0.18, 0.18):
            b.box((0.04, 0.04, 0.44), (x + dx, y + dy, 0.22), col, m=E)

def sofa(b, x, y, w, col, E):
    b.box((w, 0.8, 0.42), (x, y, 0.21), col, m=E)
    b.box((w, 0.22, 0.5), (x, y + 0.32, 0.6), col, m=E)
    for dx in (-w / 2 + 0.1, w / 2 - 0.1):
        b.box((0.2, 0.8, 0.28), (x + dx, y, 0.56), col, m=E)
    for k in range(int(w / 0.7)):
        b.box((0.4, 0.14, 0.36), (x - w / 2 + 0.45 + k * 0.7, y + 0.18, 0.62), '#f4e6c8', rot=(0.25, 0, 0), m=E)

def tv(b, g, x, y, w, E, G, wall=True):
    h = w * 0.58
    b.box((w + 0.06, 0.06, h + 0.06), (x, y, 1.25 if wall else 0.9), '#2a2224', m=E)
    g.box((w, 0.02, h), (x, y - 0.035, 1.25 if wall else 0.9), '#8fb0c8', m=G)

def shelf(b, x, y, w, rows, E, col='#8a6142', z0=0.9, dz=0.42, along='x'):
    for r in range(rows):
        if along == 'x':
            b.box((w, 0.26, 0.04), (x, y, z0 + r * dz), col, m=E)
        else:
            b.box((0.26, w, 0.04), (x, y, z0 + r * dz), col, m=E)

def plant(b, x, y, s, E):
    b.cyl(0.16 * s, 0.12 * s, 0.3 * s, (x, y, 0.15 * s), '#c98552', seg=8, m=E)
    b.ico(0.28 * s, (x, y, 0.5 * s), '#6f9a4c', m=E)
    b.ico(0.18 * s, (x + 0.12 * s, y, 0.72 * s), '#7aa858', m=E)

def window(b, g, x, y, z, w, h, E, G, view, frame='#8a6142', wall='back'):
    if wall == 'back':
        b.box((w + 0.12, 0.1, h + 0.12), (x, y, z), frame, m=E)
        g.box((w, 0.04, h), (x, y - 0.06, z), view, m=G)
        b.box((0.05, 0.05, h), (x, y - 0.09, z), frame, m=E)
        b.box((w, 0.05, 0.05), (x, y - 0.09, z), frame, m=E)
    else:
        b.box((0.1, w + 0.12, h + 0.12), (x, y, z), frame, m=E)
        g.box((0.04, w, h), (x + 0.06, y, z), view, m=G)
        b.box((0.05, 0.05, h), (x + 0.09, y, z), frame, m=E)

def build(out):
    reset()
    R = random; R.seed(3)
    mm = envmats(); E, G = mm['E'], mm['G']
    slots = {}; info = {}
    # (폭, 깊이, 높이, 바닥색, 벽색, 걸레받이, 창 풍경색)
    T = [
        (4.2, 3.4, 2.5, '#c99a68', '#f2dfc0', '#a8774e', '#9fc4e0'),  # 0 부모님 집 내 방
        (4.0, 3.2, 2.3, '#a88a6a', '#e2d4bc', '#8a7a64', '#b8b0a0'),  # 1 반지하·옥탑
        (4.8, 3.8, 2.5, '#c49a6c', '#efe0c6', '#a8774e', '#c4d4dc'),  # 2 빌라 원룸
        (6.0, 4.4, 2.7, '#d6ae7e', '#f4e8d4', '#b5845a', '#ffcf9a'),  # 3 오피스텔 (도시 노을)
        (7.6, 5.2, 2.8, '#c9925a', '#f6ecdc', '#a8774e', '#ffd9a8'),  # 4 아파트 (높은 층)
        (9.6, 6.4, 3.4, '#b5804e', '#f7eedf', '#8a6142', '#bfe0a8'),  # 5 단독주택 (정원)
    ]
    for t, (W, D, H, fl, wl, base, view) in enumerate(T):
        root = empty('room_t%d' % t)
        b = MB('room_t%d_static' % t); g = MB('room_t%d_glow' % t)
        # 바닥: 나무 판재
        n = int(W / 0.4)
        for i in range(n):
            grid(b, W / n, D, (-W / 2 + (i + 0.5) * W / n, 0, 0), jitter(fl, 0.06, R), nx=1, ny=4, m=E)
        # 벽: 뒤(+y), 왼(-x)
        grid(b, W, H, (0, D / 2, H / 2), wl, nx=6, ny=3, rot=(math.pi / 2, 0, 0), m=E)
        grid(b, D, H, (-W / 2, 0, H / 2), wl, nx=5, ny=3, rot=(math.pi / 2, 0, math.pi / 2), m=E)
        b.box((W, 0.04, 0.1), (0, D / 2 - 0.02, 0.05), base, m=E)
        b.box((0.04, D, 0.1), (-W / 2 + 0.02, 0, 0.05), base, m=E)
        # 바닥 두께 (디오라마 받침)
        b.box((W + 0.1, D + 0.1, 0.2), (0.05, -0.05, -0.1), '#8a6142', m=E)
        if t == 0:
            bed(b, -1.3, 0.6, 1.1, 2.0, 0.35, '#c98a5a', '#fbf3e2', '#8fb0d8', E)
            desk(b, 1.0, 1.35, 1.2, E); chair(b, 1.0, 0.8, E, '#c9473a')
            b.box((0.9, 0.5, 1.9), (1.9 - 0.2, -0.6, 0.95), '#d9b487', m=E)  # 옷장
            window(b, g, 0.6, D / 2, 1.6, 1.2, 0.9, E, G, view)
            shelf(b, -1.3, D / 2 - 0.15, 1.6, 2, E, z0=1.45)
            sign('poster_t0', 0.6, 0.85, (-W / 2 + 0.02, -0.8, 1.5), rot=(math.pi / 2, 0, math.pi / 2), color='#e8c07a', text='챔피언', fg='#3a2a20', parent=root)
            b.box((0.5, 0.3, 0.35), (-0.2, -1.2, 0.17), '#e0a64a', m=E)  # 책가방 박스
            b.cyl(0.6, 0.6, 0.01, (0, -0.4, 0.005), '#e8c0a0', seg=16, m=E)  # 러그
            slots[t] = [t3(-2.0 + k * 0.28, D / 2 - 0.15, 1.47 + r * 0.42) for r in range(2) for k in range(6)]
        elif t == 1:
            b.box((1.0, 2.0, 0.2), (-1.4, 0.4, 0.1), '#e2d4bc', m=E)  # 바닥 매트리스
            b.box((0.98, 1.3, 0.06), (-1.4, 0.2, 0.23), '#8a8a6a', m=E)
            b.box((0.5, 0.5, 0.85), (1.6, 1.2, 0.42), '#efe6d6', m=E)  # 작은 냉장고
            for k in range(3):
                b.box((0.5, 0.4, 0.35), (1.0 + (k % 2) * 0.1, -0.9, 0.17 + k * 0.35), R.choice(['#c9a06a', '#b8905e']), m=E)
            window(b, g, 0.2, D / 2, 2.0, 1.0, 0.36, E, G, view)  # 높은 작은 창(반지하)
            for k in range(5):  # 벽 얼룩(곰팡이 대신 누런 물자국)
                b.box((R.uniform(0.2, 0.5), 0.01, R.uniform(0.1, 0.3)), (R.uniform(-1.6, 1.6), D / 2 - 0.01, R.uniform(0.3, 1.2)), '#d4c4a0', m=E)
            b.box((1.0, 0.4, 0.04), (-0.4, D / 2 - 0.2, 1.3), '#8a7a64', m=E)
            b.cyl(0.02, 0.02, 0.4, (0, 0, H - 0.2), '#3a2a20', seg=4, m=E)  # 알전구
            g.sph(0.08, (0, 0, H - 0.45), '#ffd89a', m=G)
            slots[t] = [t3(-0.85 + k * 0.28, D / 2 - 0.2, 1.33) for k in range(6)] + [t3(1.45 + k * 0.1, 1.2, 0.86) for k in range(2)]
        elif t == 2:
            bed(b, -1.6, 0.7, 1.3, 2.0, 0.4, '#a8774e', '#fbf3e2', '#e0a64a', E)
            b.box((1.8, 0.6, 0.9), (1.2, D / 2 - 0.3, 0.45), '#efe6d6', m=E)  # 주방 라인
            b.box((1.8, 0.6, 0.04), (1.2, D / 2 - 0.3, 0.92), '#c9a06a', m=E)
            b.box((0.6, 0.4, 0.6), (1.6, D / 2 - 0.2, 1.75), '#efe6d6', m=E)
            desk(b, 0.6, -0.6, 0.9, E, d=0.7); chair(b, 0.2, -1.1, E); chair(b, 1.0, -1.1, E)
            window(b, g, -1.4, D / 2, 1.6, 1.3, 1.0, E, G, view)
            shelf(b, -W / 2 + 0.15, -0.6, 1.6, 2, E, z0=1.3, along='y')
            slots[t] = [t3(-W / 2 + 0.15, -1.3 + k * 0.28, 1.32 + r * 0.42) for r in range(2) for k in range(6)]
        elif t == 3:
            bed(b, -2.1, 1.0, 1.4, 2.0, 0.42, '#d9b487', '#fbf3e2', '#c9473a', E)
            sofa(b, 1.2, -0.3, 1.8, '#c98552', E)
            b.box((0.9, 0.5, 0.4), (1.2, -1.3, 0.2), '#8a6142', m=E)  # 테이블
            b.box((1.4, 0.4, 0.5), (1.2, D / 2 - 0.25, 0.25), '#8a6142', m=E)
            tv(b, g, 1.2, D / 2 - 0.08, 1.2, E, G)
            desk(b, -0.3, D / 2 - 0.35, 1.0, E)
            g.box((0.5, 0.03, 0.32), (-0.3, D / 2 - 0.25, 1.0), '#9fc0d0', m=G)  # 모니터
            b.cyl(0.03, 0.03, 1.5, (2.6, 1.6, 0.75), '#3a2a20', seg=5, m=E)  # 플로어 램프
            g.cyl(0.18, 0.12, 0.25, (2.6, 1.6, 1.55), '#ffe0b0', seg=10, m=G)
            window(b, g, -W / 2, -0.2, 1.5, 2.2, 1.6, E, G, view, wall='left')
            plant(b, 2.6, -1.8, 1.4, E)
            shelf(b, -1.6, D / 2 - 0.15, 1.8, 2, E, z0=1.4)
            slots[t] = [t3(-2.4 + k * 0.32, D / 2 - 0.15, 1.42 + r * 0.42) for r in range(2) for k in range(6)]
        elif t == 4:
            sofa(b, 0.4, -0.6, 2.6, '#d9b487', E)
            b.box((1.2, 0.6, 0.38), (0.4, -1.7, 0.19), '#8a6142', m=E)
            b.box((2.6, 0.45, 0.5), (0.4, D / 2 - 0.25, 0.25), '#8a6142', m=E)
            tv(b, g, 0.4, D / 2 - 0.06, 1.9, E, G)
            # 러닝머신
            b.box((0.8, 1.8, 0.2), (-2.8, 0.2, 0.1), '#3a2a26', m=E)
            b.box((0.7, 1.6, 0.03), (-2.8, 0.15, 0.22), '#2a2224', m=E)
            for dx in (-0.35, 0.35): b.box((0.06, 0.06, 1.1), (-2.8 + dx, 1.0, 0.65), '#3a2a26', m=E)
            b.box((0.8, 0.3, 0.2), (-2.8, 1.0, 1.2), '#3a2a26', m=E)
            g.box((0.3, 0.02, 0.12), (-2.8, 0.84, 1.22), '#ffcf7a', m=G)
            # 식탁 + 의자
            desk(b, 2.6, 1.2, 1.4, E, col='#c9a06a', d=0.8)
            for dx in (-0.4, 0.4): chair(b, 2.6 + dx, 0.55, E, '#a8774e')
            window(b, g, -W / 2, -1.0, 1.4, 3.2, 2.0, E, G, view, wall='left')  # 큰 베란다 창
            plant(b, -W / 2 + 0.5, 1.9, 1.8, E); plant(b, 3.4, -2.2, 1.4, E)
            shelf(b, -1.6, D / 2 - 0.15, 1.8, 2, E, z0=1.5)
            b.cyl(0.25, 0.25, 0.04, (2.6, D / 2 - 0.03, 2.1), '#efe2c6', rot=(math.pi / 2, 0, 0), seg=16, m=E)  # 벽시계
            slots[t] = [t3(-2.4 + k * 0.32, D / 2 - 0.15, 1.52 + r * 0.42) for r in range(2) for k in range(6)]
        else:
            # 단독주택: 거실 + 홈짐
            sofa(b, 2.2, -0.8, 3.0, '#c98552', E)
            b.box((1.4, 0.7, 0.38), (2.2, -2.0, 0.19), '#8a6142', m=E)
            # 벽난로
            b.box((1.6, 0.5, 1.2), (2.4, D / 2 - 0.25, 0.6), '#c9a88a', m=E)
            b.box((0.9, 0.1, 0.6), (2.4, D / 2 - 0.5, 0.45), '#3a2224', m=E)
            g.box((0.6, 0.06, 0.3), (2.4, D / 2 - 0.52, 0.35), '#ffa860', m=G)
            # 홈짐: 고무매트 + 샌드백 + 랙 + 거울
            grid(b, 3.6, 3.6, (-2.6, 0.8, 0.01), '#4a3a34', nx=2, ny=2, m=E)
            b.cyl(0.24, 0.24, 1.2, (-3.4, 1.2, 1.25), '#c9473a', seg=10, m=E)
            b.cyl(0.012, 0.012, H - 1.85, (-3.4, 1.2, 1.85 + (H - 1.85) / 2), '#3a2a20', seg=4, m=E)
            for dx in (-0.5, 0.5): b.box((0.08, 0.08, 1.8), (-1.6 + dx, 2.4, 0.9), '#3a2a26', m=E)
            b.cyl(0.02, 0.02, 1.5, (-1.6, 2.4, 1.4), '#5a4a44', rot=(0, math.pi / 2, 0), seg=5, m=E)
            for dx in (-0.7, 0.7): b.cyl(0.2, 0.2, 0.06, (-1.6 + dx, 2.4, 1.4), '#2a2224', rot=(0, math.pi / 2, 0), seg=10, m=E)
            g.box((0.04, 2.4, 1.6), (-W / 2 + 0.03, 0.4, 1.2), '#f6e9d4', m=G)  # 거울
            # 계단
            for k in range(8):
                b.box((1.0, 0.3, 0.2), (4.2, -1.8 + k * 0.3, 0.1 + k * 0.2), '#a8774e', m=E)
            # 트로피 장식장
            b.box((1.4, 0.4, 2.0), (0.2, D / 2 - 0.2, 1.0), '#8a6142', m=E)
            window(b, g, -1.6, D / 2, 1.8, 2.6, 2.0, E, G, view)  # 정원 창
            plant(b, 3.4, 2.6, 2.0, E); plant(b, -0.6, -2.6, 1.6, E)
            shelf(b, 0.2, D / 2 - 0.42, 1.3, 1, E, z0=0.0)
            slots[t] = [t3(-0.3 + (k % 4) * 0.33, D / 2 - 0.25, 0.42 + (k // 4) * 0.55) for k in range(12)]
        # 천장 조명(따뜻한 원형)
        if t != 1:
            g.cyl(0.3 if t < 4 else 0.45, 0.3 if t < 4 else 0.45, 0.04, (0, 0, H - 0.02), '#fff0d0', seg=16, m=G)
        so = b.obj(root); go = g.obj(root)
        bake_ao([so], samples=10, dist=0.8)
        info[t] = dict(size=[W, D, H])
    # ---- 장식 소품 (원점 기준, 높이 0.3 내외)
    droot = empty('deco')
    def deco(name):
        o = empty('deco_' + name, (0, 0, 0), droot); return o
    d = MB('deco_glove_m', smooth=True); d.sph(0.07, (0, 0, 0.07), '#d8412f', scl=(1, 1.2, 1), m=E); d.cyl(0.05, 0.05, 0.05, (0, 0.08, 0.06), '#f4f1e8', rot=(math.pi / 2, 0, 0), m=E); d.obj(deco('glove'))
    d = MB('deco_trophy_m'); d.box((0.12, 0.12, 0.05), (0, 0, 0.025), '#6b4a32', m=E); d.cyl(0.02, 0.02, 0.1, (0, 0, 0.1), '#e0b54a', m=E); d.cyl(0.07, 0.03, 0.1, (0, 0, 0.2), '#e9c15c', seg=10, m=E); d.obj(deco('trophy'))
    d = MB('deco_belt_m'); d.box((0.3, 0.03, 0.08), (0, 0, 0.04), '#5a2a22', m=E); d.cyl(0.07, 0.07, 0.035, (0, -0.02, 0.05), '#e9c15c', rot=(math.pi / 2, 0, 0), seg=12, m=E); d.obj(deco('belt'))
    d = MB('deco_medal_m'); d.box((0.03, 0.01, 0.14), (0, 0, 0.2), '#3b67b0', m=E); d.cyl(0.05, 0.05, 0.015, (0, -0.01, 0.12), '#e9c15c', rot=(math.pi / 2, 0, 0), seg=12, m=E); d.obj(deco('medal'))
    d = MB('deco_photo_m'); d.box((0.18, 0.03, 0.14), (0, 0, 0.08), '#8a6142', rot=(-0.2, 0, 0), m=E); d.box((0.14, 0.01, 0.1), (0, -0.02, 0.08), '#f0d6b0', rot=(-0.2, 0, 0), m=E); d.obj(deco('photo'))
    d = MB('deco_plant_m'); d.cyl(0.06, 0.05, 0.1, (0, 0, 0.05), '#c98552', seg=8, m=E); d.ico(0.09, (0, 0, 0.17), '#6f9a4c', m=E); d.obj(deco('plant'))
    d = MB('deco_clock_m'); d.cyl(0.09, 0.09, 0.03, (0, 0, 0.1), '#efe2c6', rot=(math.pi / 2, 0, 0), seg=14, m=E); d.box((0.01, 0.005, 0.06), (0, -0.02, 0.12), '#3a2a20', m=E); d.obj(deco('clock'))
    d = MB('deco_bag_m'); d.cyl(0.08, 0.08, 0.25, (0, 0, 0.13), '#c9473a', seg=10, m=E); d.obj(deco('bag'))
    d = MB('deco_frame_m'); d.box((0.16, 0.02, 0.22), (0, 0, 0.11), '#6b4a32', m=E); d.box((0.13, 0.01, 0.18), (0, -0.015, 0.11), '#e8c07a', m=E); d.obj(deco('frame'))
    d = MB('deco_bottle_m'); d.cyl(0.035, 0.035, 0.16, (0, 0, 0.08), '#9fc4d6', seg=8, m=E); d.cyl(0.02, 0.02, 0.03, (0, 0, 0.175), '#3b67b0', seg=8, m=E); d.obj(deco('bottle'))
    data_node('room_data', slots=slots, info=info)
    export(out)
    print('ROOMS ok')

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    build(argv[0])
