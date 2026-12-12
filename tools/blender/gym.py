# 체육관 2종: old(대성 — 오래된 동네 체육관, 담쟁이·노을 창) / pro(라이즈 — 깨끗한 프로 체육관).
# 구역: 로비(입구·카운터·신발장) / 샌드백 존 / 링 / 락커룸 / 코치석. data_node 'gym_data' 에 구역별 좌표.
# 실행: blender --background --python tools/blender/gym.py -- <old|pro> <out.glb>
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from arena import ring  # 링 빌더 재사용 (arena.py 하단 실행부는 __main__ 가드)

def build(kind, out):
    reset()
    random.seed(7 if kind == 'old' else 8)
    R = random
    mm = envmats(); E, G = mm['E'], mm['G']
    st = MB('gym_static'); gl = MB('gym_glow')
    old = kind == 'old'
    W, D, H = 16, 12, 4.6
    FZ = 0.0
    # 바닥
    if old:
        for i in range(32):
            grid(st, 0.5, D, (-W / 2 + 0.25 + i * 0.5, 0, FZ), jitter('#b07a4c', 0.1, R), nx=1, ny=6, m=E)
    else:
        for i in range(8):
            for j in range(6):
                grid(st, 2, 2, (-W / 2 + 1 + i * 2, -D / 2 + 1 + j * 2, FZ), '#6a4a3c' if (i + j) % 2 else '#704f40', nx=2, ny=2, m=E)
    # 벽: old = 벽돌+크림, pro = 따뜻한 베이지 + 원목 패널
    for sy in (1,):
        if old:
            for r in range(16):
                for c in range(int(W / 0.5)):
                    off = 0.25 if r % 2 else 0
                    st.box((0.48, 0.08, 0.24), (-W / 2 + 0.25 + c * 0.5 + off - 0.12, sy * D / 2, FZ + 0.13 + r * 0.26),
                           jitter('#b8674a', 0.1, R), m=E)
            grid(st, W, H - 4.2, (0, sy * D / 2 - 0.05, FZ + 4.2 + (H - 4.2) / 2), '#efdcbc', nx=6, ny=1, rot=(math.pi / 2, 0, 0), m=E)
        else:
            grid(st, W, H, (0, sy * D / 2, FZ + H / 2), '#efe0c6', nx=12, ny=4, rot=(math.pi / 2, 0, 0), m=E)
            for c in range(16):
                st.box((0.9, 0.06, 1.2), (-W / 2 + 0.5 + c * 1.0, sy * D / 2 - 0.03, FZ + 0.6), '#a8774e' if c % 2 else '#b5845a', m=E)
    for sx in (1, -1):
        grid(st, D, H, (sx * W / 2, 0, FZ + H / 2), '#efdcbc' if old else '#f1e4cc', nx=8, ny=4, rot=(math.pi / 2, 0, math.pi / 2), m=E)
    # 천장 (반쯤만: 카메라가 앞쪽에서 보게)
    grid(st, W, D, (0, 0, FZ + H), '#d9c4a0' if old else '#efe3cc', nx=8, ny=6, rot=(math.pi, 0, 0), m=E)
    # 창(뒤쪽 벽 위) — 노을빛 + 담쟁이
    for i in range(4):
        x = -6 + i * 4
        st.box((2.2, 0.16, 1.5), (x, D / 2 - 0.04, FZ + 2.9), '#6b4a32' if old else '#8a6444', m=E)
        gl.box((2.0, 0.06, 1.3), (x, D / 2 - 0.09, FZ + 2.9), '#ffb877' if old else '#ffd6a0', m=G)
        st.box((0.06, 0.06, 1.3), (x, D / 2 - 0.12, FZ + 2.9), '#6b4a32', m=E)
        if old:
            for k in range(9):
                st.ico(R.uniform(0.12, 0.22), (x + R.uniform(-1.2, 1.2), D / 2 - 0.15, FZ + 3.7 + R.uniform(-0.15, 0.25)),
                       R.choice(['#5f8a3c', '#6f9a4c', '#4f7a34', '#7aa858']), m=E)
            for k in range(4):
                st.ico(R.uniform(0.1, 0.18), (x + R.choice((-1.1, 1.1)), D / 2 - 0.15, FZ + 2.2 + k * 0.4),
                       R.choice(['#5f8a3c', '#6f9a4c', '#4f7a34']), m=E)
    # 조명
    for i in range(4):
        for j in range(2):
            x = -6 + i * 4; y = -2.5 + j * 5
            if old:
                st.cyl(0.03, 0.03, 0.5, (x, y, FZ + H - 0.25), '#4a3a30', seg=4, m=E)
                st.cyl(0.32, 0.12, 0.22, (x, y, FZ + H - 0.6), '#3f5a4a', seg=10, m=E)
                gl.cyl(0.28, 0.28, 0.02, (x, y, FZ + H - 0.72), '#ffe2b0', seg=10, m=G)
            else:
                gl.box((2.4, 0.12, 0.04), (x, y, FZ + H - 0.04), '#fff0d6', m=G)
    if not old:  # 벽 간접 LED 띠(따뜻한 색)
        gl.box((W - 0.4, 0.05, 0.05), (0, D / 2 - 0.08, FZ + H - 0.3), '#ffbf7a', m=G)
    zones = {}
    # ---- 링 (방 가운데, 원점)
    half = 2.3 if old else 2.7
    ring(st, E, G, half, ['#c9604a', '#efe2c6', '#5f7fa6'] if old else ['#d8412f', '#f4ead6', '#3b67b0'],
         '#7a5b44' if old else '#2c2a33', '#e8d9bd' if old else '#f1e5cc', '#8a5a3c' if old else '#2d3e6e',
         ['#c9473a', '#e8dcc0', '#3e64a0', '#e8dcc0'], worn=old)
    zones['ring'] = dict(c=t3(0, 0, 0), cam=t3(0, -7, 3.2))
    # ---- 샌드백 존 (왼쪽)
    nb = 3 if old else 6
    for i in range(nb):
        x = -W / 2 + 1.4 + (i % 3) * 1.5; y = -2.2 + (i // 3) * 1.8 - (0 if old else 0.6)
        col = R.choice(['#a4442f', '#7a4b33', '#8a3a2a']) if old else R.choice(['#c9473a', '#2d3e6e', '#3a2a26'])
        st.cyl(0.24, 0.24, 1.2, (x, y, FZ + 1.15), col, seg=10, m=E)
        if old:
            st.cyl(0.25, 0.25, 0.07, (x, y, FZ + 0.8), '#e8dcc0', seg=10, m=E)
            st.cyl(0.25, 0.25, 0.05, (x, y, FZ + 1.35), '#d9c49a', seg=10, m=E)
        st.cyl(0.012, 0.012, H - 1.75, (x, y, FZ + 1.75 + (H - 1.75) / 2), '#4a3a30', seg=4, m=E)
    st.box((0.9, 0.5, 0.06), (-W / 2 + 0.3, 2.8, FZ + 2.1), '#7a5236', m=E)  # 스피드백 판
    st.sph(0.13, (-W / 2 + 0.45, 2.8, FZ + 1.88), '#c9473a', scl=(1, 1, 1.3), m=E)
    zones['bag'] = dict(c=t3(-W / 2 + 2.9, -2.2, 0), cam=t3(-W / 2 + 4.5, -7, 2.6), bag=t3(-W / 2 + 1.4, -2.2, 1.15))
    # ---- 거울 (pro) / 낡은 거울 (old)
    gl.box((3.6, 0.04, 1.6), (-W / 2 + 2.6, -D / 2 + 0.03, FZ + 1.4), '#f6e9d4' if not old else '#e6d4b4', m=G)
    st.box((3.8, 0.06, 1.8), (-W / 2 + 2.6, -D / 2 + 0.01, FZ + 1.4), '#7a5236', m=E)
    # ---- 락커룸 (오른쪽 뒤, 칸막이)
    lx = W / 2 - 2.0
    st.box((0.12, 4.0, 2.6), (W / 2 - 3.6, D / 2 - 2.0, FZ + 1.3), '#d9c19a' if old else '#e8d6b8', m=E)
    for i in range(6):
        st.box((0.55, 0.5, 1.9), (lx - 1.0 + (i % 3) * 0.6, D / 2 - 0.3, FZ + 0.95),
               R.choice(['#6f8a6a', '#7a9a74', '#5f7a5c']) if old else R.choice(['#c9a06a', '#b8905e']), m=E)
        st.box((0.05, 0.02, 0.18), (lx - 1.0 + (i % 3) * 0.6 + 0.18, D / 2 - 0.56, FZ + 1.1), '#3a2a20', m=E)
        if i >= 2: break
    for i in range(3):
        st.box((0.55, 0.5, 1.9), (W / 2 - 0.3, D / 2 - 1.0 - i * 0.6, FZ + 0.95),
               R.choice(['#6f8a6a', '#7a9a74']) if old else '#c9a06a', m=E)
    st.box((1.6, 0.4, 0.42), (lx, D / 2 - 2.0, FZ + 0.21), '#8a6142', m=E)  # 벤치
    st.box((0.5, 0.3, 0.2), (lx + 0.4, D / 2 - 2.0, FZ + 0.52), '#d8412f', m=E)  # 가방
    zones['locker'] = dict(c=t3(lx, D / 2 - 2.2, 0), cam=t3(lx - 2.5, D / 2 - 6.5, 2.2))
    # ---- 코치석 (오른쪽 앞): 책상·의자·주전자·화이트보드(Sign)
    cx, cy = W / 2 - 2.2, -D / 2 + 2.4
    st.box((1.6, 0.8, 0.06), (cx, cy, FZ + 0.76), '#a8774e', m=E)
    for dx in (-0.7, 0.7):
        for dy in (-0.32, 0.32):
            st.box((0.06, 0.06, 0.74), (cx + dx, cy + dy, FZ + 0.37), '#6b4a32', m=E)
    st.box((0.5, 0.5, 0.06), (cx, cy + 0.85, FZ + 0.46), '#7a5236', m=E)
    st.box((0.5, 0.06, 0.6), (cx, cy + 1.08, FZ + 0.78), '#7a5236', m=E)
    st.cyl(0.08, 0.1, 0.18, (cx + 0.5, cy, FZ + 0.88), '#e9c15c' if old else '#e8dcc0', seg=8, m=E)  # 주전자/텀블러
    st.box((0.36, 0.26, 0.02), (cx - 0.3, cy - 0.05, FZ + 0.8), '#f4ead6', m=E)  # 기록 노트
    st.cyl(0.05, 0.05, 0.1, (cx - 0.6, cy + 0.2, FZ + 0.84), '#c9473a', seg=8, m=E)  # 컵
    sign('whiteboard', 2.0, 1.1, (W / 2 - 0.04, cy, FZ + 1.8), rot=(math.pi / 2, 0, -math.pi / 2), color='#fbf3e2',
         text='오늘의 메뉴', fg='#3a2a20', board=1)
    zones['coach'] = dict(c=t3(cx, cy + 0.85, 0), cam=t3(cx - 3.2, cy - 3.0, 2.0), npc=t3(cx, cy + 0.85, 0), face=round(math.pi, 3))
    # ---- 로비 (왼쪽 앞): 입구·카운터·신발장·트로피 선반
    bx, by = -W / 2 + 2.6, -D / 2 - 0.2
    st.box((2.2, 0.6, 1.0), (bx + 2.6, by + 1.6, FZ + 0.5), '#8a6142' if old else '#b5845a', m=E)
    st.box((2.3, 0.7, 0.05), (bx + 2.6, by + 1.6, FZ + 1.02), '#c9a06a', m=E)
    for i in range(4):
        st.box((1.4, 0.3, 0.04), (-W / 2 + 0.2, -1.0 - 0.0, FZ + 0.3 + i * 0.3), '#7a5236', rot=(0, 0, math.pi / 2), m=E)
    # 트로피 선반(카운터 뒤 벽 대신 왼쪽 벽)
    for i in range(3):
        st.box((0.3, 2.0, 0.04), (-W / 2 + 0.17, 4.0, FZ + 1.3 + i * 0.45), '#7a5236', m=E)
        for k in range(4 if not old else 3):
            yk = 3.2 + k * 0.5
            st.cyl(0.05, 0.07, 0.18, (-W / 2 + 0.17, yk, FZ + 1.42 + i * 0.45), '#e0b54a', seg=8, m=E)
            st.sph(0.06, (-W / 2 + 0.17, yk, FZ + 1.56 + i * 0.45), '#e9c15c', m=E)
    zones['lobby'] = dict(c=t3(bx + 2.6, by + 0.8, 0), cam=t3(bx + 2.0, by - 3.5, 2.0))
    # 포스터·현판·시계
    sign('gym_name', 3.6, 0.8, (0, D / 2 - 0.12, FZ + 3.95),
         rot=(math.pi / 2, 0, math.pi), color='#6b3a26' if old else '#2d3e6e', text='대성 체육관' if old else 'RISE BOXING', fg='#ffe8c2')
    for i in range(3):
        sign('poster_%d' % i, 0.9, 1.25, (W / 2 - 0.04, -0.5 + i * 1.3 + 1.5, FZ + 2.6), rot=(math.pi / 2, 0, -math.pi / 2),
             color=R.choice(['#e8c07a', '#d9905a', '#efe2c6']), text=['기본기', '정신일도', '오늘도 한 라운드'][i], fg='#3a2a20')
    # 소품: old = 선풍기·브라운관 TV·줄넘기 걸이·덤벨 / pro = 랙·덤벨줄·화분·에어컨
    if old:
        st.box((0.6, 0.5, 0.5), (W / 2 - 0.6, -0.6, FZ + 1.6), '#4a3c34', m=E)  # TV
        gl.box((0.46, 0.02, 0.36), (W / 2 - 0.86, -0.6, FZ + 1.62), '#9fc0b0', rot=(0, 0, math.pi / 2), m=G)
        st.box((0.7, 0.4, 0.05), (W / 2 - 0.6, -0.6, FZ + 1.33), '#7a5236', m=E)
        st.cyl(0.03, 0.03, 1.3, (-W / 2 + 0.8, -D / 2 + 0.8, FZ + 0.65), '#5a4636', seg=5, m=E)
        st.cyl(0.32, 0.32, 0.08, (-W / 2 + 0.8, -D / 2 + 0.9, FZ + 1.4), '#d9c49a', rot=(math.pi / 2, 0, 0), seg=12, m=E)
        for k in range(5):
            st.box((0.3, 0.12, 0.12), (-2 + k * 0.4, -D / 2 + 0.5, FZ + 0.06), '#4a3a30', m=E)
    else:
        for k in range(6):
            st.box((0.35, 0.14, 0.14), (-2.5 + k * 0.45, -D / 2 + 0.5, FZ + 0.4), '#3a2a26', m=E)
        st.box((3.0, 0.5, 0.05), (-1.4, -D / 2 + 0.5, FZ + 0.32), '#8a6142', m=E)
        for (x, y) in ((W / 2 - 0.5, -D / 2 + 0.5), (-W / 2 + 0.5, D / 2 - 0.5)):
            st.cyl(0.22, 0.18, 0.4, (x, y, FZ + 0.2), '#c98552', seg=8, m=E)
            st.ico(0.4, (x, y, FZ + 0.75), '#6f9a4c', m=E)
        st.box((1.4, 0.3, 0.4), (0, -D / 2 + 0.2, FZ + 3.9), '#f1e8d8', m=E)
    st_o = st.obj(); gl_o = gl.obj()
    bake_ao([st_o], samples=10, dist=1.2)
    data_node('gym_data', kind=kind, zones=zones, size=[W, D, H], ring_half=half)
    export(out)
    print('GYM', kind, 'faces', len(st_o.data.polygons))

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    build(argv[0], argv[1])
