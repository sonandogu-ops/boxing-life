# 일상·훈련 배경: river(한강 로드워크 — 다리·자전거길·가로등) / street(학교·알바 골목 — 편의점·치킨집·버스정류장)
#                 / track(학교 운동장 트랙 — 새벽 러닝).
# 시간대(아침·낮·저녁·밤)와 비는 런타임 프리셋이 하늘색·안개·EnvNight 밝기·빗줄기로 바꾼다.
# 실행: blender --background --python tools/blender/outdoor.py -- <river|street|track> <out.glb>
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

def lamp(b, g, x, y, h=3.2, side=1, E=None, G=None):
    b.cyl(0.05, 0.07, h, (x, y, h / 2), '#3d3330', seg=6, m=E)
    b.box((0.6, 0.06, 0.06), (x + side * 0.28, y, h), '#3d3330', m=E)
    b.box((0.3, 0.18, 0.1), (x + side * 0.55, y, h - 0.05), '#3d3330', m=E)
    g.box((0.24, 0.14, 0.03), (x + side * 0.55, y, h - 0.11), '#ffd89a', m=G)
    return t3(x + side * 0.55, y, h - 0.2)

def building(b, n, x, y, w, d, h, col, win='#ffd38a', E=None, N=None, rnd=random, face=-1, roof='#7a4a3a'):
    b.box((w, d, h), (x, y, h / 2), col, m=E)
    b.box((w + 0.1, d + 0.1, 0.12), (x, y, h + 0.06), roof, m=E)
    # 창: 정면(-y) 쪽 — EnvNight (밤에 켜짐)
    fl = max(1, int(h / 1.0))
    cols = max(1, int(w / 0.8))
    for f in range(fl):
        for c in range(cols):
            if rnd.random() < 0.25: continue
            wx = x - w / 2 + (c + 0.5) * (w / cols)
            n.box((0.42, 0.03, 0.5), (wx, y + face * (d / 2 + 0.01), 0.6 + f * 1.0), win if rnd.random() < 0.8 else '#ffe9c8', m=N)

def build(kind, out):
    reset()
    random.seed({'river': 5, 'street': 6, 'track': 9}[kind])
    R = random
    mm = envmats(); E, G, N, Wt = mm['E'], mm['G'], mm['N'], mm['W']
    st = MB('out_static'); gl = MB('out_glow'); nt = MB('out_night'); wa = MB('water')
    lamps = []; path = []
    if kind == 'river':
        # 앞(-y)=둔치(길), 뒤(+y)=강 → 건너편 도시 스카이라인
        grid(st, 120, 14, (0, -3, -0.02), '#8fb26a', nx=24, ny=4, m=E)            # 잔디
        grid(st, 120, 2.2, (0, -2.0, 0.0), '#c67b5a', nx=24, ny=1, m=E)          # 자전거길(붉은 아스팔트)
        for i in range(60):
            st.box((0.9, 0.08, 0.01), (-59 + i * 2, -2.0, 0.012), '#f4e6c8', m=E)  # 가운데 점선
        grid(st, 120, 1.6, (0, -4.0, 0.0), '#d9c3a0', nx=24, ny=1, m=E)          # 보행로
        grid(st, 120, 3, (0, 0.5, -0.3), '#9c8a6a', nx=24, ny=1, rot=(-0.3, 0, 0), m=E)  # 호안 경사
        grid(wa, 160, 60, (0, 32, -0.7), '#6b8fb0', nx=24, ny=10, m=Wt)           # 강
        grid(st, 160, 30, (0, 75, -0.6), '#7a8f6a', nx=10, ny=4, m=E)             # 건너편 둔치
        for i in range(40):
            x = -78 + i * 4 + R.uniform(-1, 1)
            h = R.uniform(4, 16)
            building(st, nt, x, 66 + R.uniform(0, 6), R.uniform(2.5, 4), 3, h,
                     R.choice(['#d9c4a8', '#c9b49a', '#e2cfb2', '#bfa58a', '#d4b896']), E=E, N=N, rnd=R, face=-1)
        # 다리: 교각 + 상판 + 아치
        for i in range(9):
            x = 18; y = 6 + i * 7
            st.box((1.2, 1.2, 6), (x, y, 2.3), '#c9b49a', m=E)
        st.box((5, 62, 0.6), (18, 33, 5.6), '#b8a088', m=E)
        st.box((5.2, 62, 0.25), (18, 33, 6.0), '#8a6f5a', m=E)
        for i in range(8):
            y0 = 6 + i * 7 + 3.5
            for k in range(7):
                a = k / 6 * math.pi
                st.box((0.25, 1.1, 0.25), (15.6, y0 + math.cos(a) * 3.2, 6.1 + math.sin(a) * 1.4), '#e0a64a', m=E)
                st.box((0.25, 1.1, 0.25), (20.4, y0 + math.cos(a) * 3.2, 6.1 + math.sin(a) * 1.4), '#e0a64a', m=E)
        for i in range(16):
            gl.box((0.12, 0.12, 0.12), (15.6, 4 + i * 4, 6.4), '#ffd89a', m=G)
            gl.box((0.12, 0.12, 0.12), (20.4, 4 + i * 4, 6.4), '#ffd89a', m=G)
        # 가로등 · 벤치 · 나무 · 운동기구
        for i in range(14):
            x = -52 + i * 8
            lamps.append(lamp(st, gl, x, -5.0, side=1, E=E, G=G))
            if i % 2 == 0:
                st.box((1.4, 0.45, 0.06), (x + 3, -5.4, 0.42), '#a8774e', m=E)
                st.box((1.4, 0.06, 0.4), (x + 3, -5.62, 0.65), '#a8774e', m=E)
                for dx in (-0.6, 0.6): st.box((0.06, 0.4, 0.42), (x + 3 + dx, -5.4, 0.21), '#3d3330', m=E)
            tree(st, x + 4.5, -7.5 + R.uniform(-0.5, 0.5), s=R.uniform(1.3, 1.9), col=R.choice(['#6f9a4c', '#7aa858', '#5f8a3c']), m=E)
        for i in range(3):
            x = -8 + i * 2.2
            st.cyl(0.05, 0.05, 1.8, (x, -7.2, 0.9), '#e0a64a', seg=6, m=E)
            st.cyl(0.05, 0.05, 1.8, (x + 1.2, -7.2, 0.9), '#e0a64a', seg=6, m=E)
            st.cyl(0.04, 0.04, 1.2, (x + 0.6, -7.2, 1.8), '#c9473a', rot=(0, math.pi / 2, 0), seg=6, m=E)
        sign('sign_river', 1.6, 0.6, (-14, -5.6, 1.4), rot=(math.pi / 2, 0, 0), color='#3d6a4a', text='한강 자전거길', fg='#fff4e0')
        path = [t3(-40 + i * 4, -4.0, 0) for i in range(21)]
        info = dict(ground='#8fb26a', far='#e7b98a')
    elif kind == 'street':
        # 골목: x축으로 길, 양쪽 상가. 카메라는 길 따라.
        grid(st, 80, 6, (0, 0, 0), '#7a6a62', nx=20, ny=2, m=E)       # 차도
        for i in range(20):
            st.box((1.2, 0.12, 0.01), (-38 + i * 4, 0, 0.01), '#f4e6c8', m=E)
        for sy in (1, -1):
            grid(st, 80, 2.4, (0, sy * 4.2, 0.12), '#c9b49a', nx=20, ny=1, m=E)  # 인도
            st.box((80, 0.2, 0.14), (0, sy * 3.05, 0.07), '#b8a088', m=E)
        # 횡단보도
        for k in range(7):
            st.box((0.5, 5.8, 0.012), (6 + k * 0.9, 0, 0.012), '#f4ead6', m=E)
        shops = [
            ('편의점', '#4a8a6a', '#f6f1e4', 'store'), ('치킨', '#d8412f', '#fff1d6', 'chicken'), ('분식', '#e0a64a', '#3a2a20', 'snack'),
            ('PC방', '#3b67b0', '#fff1d6', 'pc'), ('세탁소', '#8fae7e', '#3a2a20', 'laundry'), ('미용실', '#c98aa0', '#fff1d6', 'salon'),
            ('약국', '#4a8a6a', '#fff1d6', 'pharm'), ('카페', '#8a6142', '#fff1d6', 'cafe'), ('학원', '#e8c07a', '#3a2a20', 'academy'),
        ]
        x = -34
        k = 0
        while x < 36:
            for sy in (1, -1):
                w = R.uniform(4.2, 6.0); h = R.uniform(4.5, 9)
                col = R.choice(['#e2cfb2', '#d9c4a8', '#c9a88a', '#e8d6b8', '#d4b896', '#c98a6a'])
                building(st, nt, x + w / 2, sy * 7.8, w, 5, h, col, E=E, N=N, rnd=R, face=-sy)
                nm, sc, fg, key = shops[k % len(shops)]; k += 1
                # 1층 유리(EnvNight) + 차양 + 간판(Sign)
                nt.box((w - 0.8, 0.04, 1.6), (x + w / 2, sy * 5.28, 1.1), '#ffe2b0', m=N)
                st.box((w - 0.4, 0.9, 0.08), (x + w / 2, sy * 5.0, 2.15), sc, rot=(sy * 0.25, 0, 0), m=E)
                sign('sign_%s_%d' % (key, k), min(3.2, w - 0.8), 0.7, (x + w / 2, sy * 5.27, 2.75),
                     rot=(math.pi / 2, 0, 0 if sy > 0 else math.pi), color=sc, text=nm, fg=fg, neon=1)
                # 세로 돌출 간판
                if R.random() < 0.6:
                    sign('vsign_%d' % k, 0.5, 1.6, (x + 0.4, sy * 4.7, 4.2), rot=(math.pi / 2, 0, math.pi / 2),
                         color=R.choice(['#d8412f', '#3b67b0', '#e0a64a', '#4a8a6a']), text=R.choice(['노래방', '당구', '호프', '태권도', '독서실']), fg='#fff4e0', neon=1, vertical=1)
            x += w + 0.3
        # 버스정류장
        bx = 14
        st.box((3.2, 1.0, 0.08), (bx, -4.6, 2.4), '#4a6a5a', m=E)
        for dx in (-1.5, 1.5): st.box((0.08, 0.08, 2.4), (bx + dx, -4.2, 1.2), '#3d3330', m=E)
        st.box((3.0, 0.05, 1.6), (bx, -5.05, 1.3), '#d9e6d6', m=E)
        st.box((2.4, 0.4, 0.06), (bx, -4.85, 0.5), '#a8774e', m=E)
        sign('sign_bus', 0.8, 0.5, (bx + 1.9, -3.4, 2.4), rot=(math.pi / 2, 0, 0), color='#3b67b0', text='버스', fg='#fff4e0')
        st.cyl(0.03, 0.03, 2.4, (bx + 1.9, -3.38, 1.2), '#3d3330', seg=5, m=E)
        # 전봇대 + 전선
        for i in range(9):
            px = -32 + i * 8
            st.cyl(0.1, 0.12, 6.5, (px, -3.4, 3.25), '#8a7a6a', seg=6, m=E)
            st.box((1.4, 0.08, 0.08), (px, -3.4, 6.0), '#6a5a4a', m=E)
            if i < 8:
                for dz in (5.9, 5.6):
                    chain_x(st, px, px + 8, -3.4, dz - 0.15, 0.012, '#2a2224', E, seg=4)
            lamps.append(lamp(st, gl, px + 4, 3.4, h=3.6, side=-1, E=E, G=G))
        # 주차된 스쿠터·화분·쓰레기봉투
        for i in range(6):
            x0 = R.uniform(-30, 30)
            st.box((0.3, 1.1, 0.5), (x0, -4.4 + R.choice((0, 8.8)), 0.4), R.choice(['#d8412f', '#efe2c6', '#3b67b0']), m=E)
        for i in range(10):
            x0 = R.uniform(-34, 34); y0 = R.choice((-5.2, 5.2))
            st.cyl(0.25, 0.2, 0.4, (x0, y0, 0.32), '#c98552', seg=8, m=E)
            st.ico(0.35, (x0, y0, 0.75), '#6f9a4c', m=E)
        path = [t3(-30 + i * 3, -4.2, 0.12) for i in range(21)]
        info = dict(ground='#7a6a62', far='#e7c49a')
    else:  # track
        grid(st, 90, 70, (0, 0, -0.02), '#8fb26a', nx=12, ny=10, m=E)
        # 트랙 타원: 직선 2 + 반원 2 (붉은 우레탄)
        RAD, L, Wd = 9.0, 22.0, 3.6
        for sx in (1, -1):
            st.box((L, Wd, 0.04), (0, sx * (RAD + Wd / 2), 0.02), '#c67b5a', m=E)
            for k in range(5):
                st.box((L, 0.05, 0.012), (0, sx * (RAD + k * Wd / 4), 0.045), '#f4ead6', m=E)
        for side in (1, -1):
            for s in range(24):
                a0 = -math.pi / 2 + s / 24 * math.pi; a1 = -math.pi / 2 + (s + 1) / 24 * math.pi
                am = (a0 + a1) / 2
                rm = RAD + Wd / 2
                Ls = 2 * rm * math.sin(math.pi / 48) + 0.06
                cx = side * L / 2 + side * math.cos(am) * rm; cy = math.sin(am) * rm
                st.box((Wd, Ls, 0.04), (cx, cy, 0.02), '#c67b5a', rot=(0, 0, side * am if side > 0 else math.pi - am), m=E)
        grid(st, L, RAD * 2, (0, 0, 0.005), '#86ab62', nx=4, ny=4, m=E)
        for sx in (1, -1):  # 골대
            x = sx * (L / 2 + 2)
            for dy in (-1.5, 1.5): st.cyl(0.05, 0.05, 2.0, (x, dy, 1.0), '#f4ead6', seg=6, m=E)
            chain_y(st, -1.5, 1.5, x, 2.0, 0.05, '#f4ead6', E)
        # 학교 건물(뒤) + 시계 + 국기봉
        building(st, nt, 0, 30, 44, 8, 11, '#efdcc0', E=E, N=N, rnd=R, face=-1, roof='#a5553d')
        st.box((5, 1, 13), (0, 25.6, 6.5), '#e8d0b0', m=E)
        st.cyl(0.9, 0.9, 0.12, (0, 25.05, 11.0), '#fbf3e2', rot=(math.pi / 2, 0, 0), seg=20, m=E)
        st.box((0.08, 0.04, 0.6), (0, 24.98, 11.2), '#3a2a20', m=E)
        st.box((0.45, 0.04, 0.08), (0.2, 24.98, 11.0), '#3a2a20', m=E)
        sign('school_name', 6, 1.0, (0, 25.08, 9.3), rot=(math.pi / 2, 0, 0), color='#3d6a4a', text='한빛고등학교', fg='#fff4e0')
        st.cyl(0.05, 0.05, 8, (-12, 22, 4), '#efe2c6', seg=6, m=E)
        st.box((1.4, 0.03, 0.9), (-11.3, 22, 7.4), '#f4ead6', m=E)
        # 스탠드 + 울타리 + 나무
        for k in range(4):
            st.box((26, 1.0, 0.45), (0, -RAD - Wd - 3 - k * 1.0, 0.22 + k * 0.45), '#c9b49a' if k % 2 else '#d9c4a8', m=E)
        for i in range(45):
            x = -44 + i * 2
            st.cyl(0.03, 0.03, 2, (x, -34, 1), '#6a8a6a', seg=4, m=E)
        chain_x(st, -44, 44, -34, 1.9, 0.02, '#6a8a6a', E, seg=4)
        chain_x(st, -44, 44, -34, 1.0, 0.02, '#6a8a6a', E, seg=4)
        for i in range(8):
            for sx in (1, -1):
                tree(st, sx * (26 + i * 2.4), 24 + R.uniform(-1, 1), s=R.uniform(1.4, 2.0),
                     col=R.choice(['#6f9a4c', '#7aa858', '#e0a64a', '#d98a4a']), m=E)
        for j in range(7):
            for sx in (1, -1):
                tree(st, sx * 38 + R.uniform(-1, 1), -20 + j * 6, s=R.uniform(1.4, 2.0),
                     col=R.choice(['#6f9a4c', '#7aa858', '#5f8a3c']), m=E)
        for i in range(6):
            lamps.append(lamp(st, gl, -20 + i * 8, -RAD - Wd - 1.0, h=5, side=1, E=E, G=G))
        # 러닝 경로 = 트랙 2레인 타원
        for s in range(40):
            a = s / 40 * math.pi * 2
            rm = RAD + Wd * 0.4
            path.append(t3(math.cos(a) * (L / 2 + rm), math.sin(a) * rm, 0.04))
        info = dict(ground='#8fb26a', far='#f0c8a0')
    st_o = st.obj(); gl_o = gl.obj(); nt_o = nt.obj(); wa_o = wa.obj()
    bake_ao([st_o], samples=8, dist=1.5)
    data_node('out_data', kind=kind, lamps=lamps, path=path, info=info)
    export(out)
    print('OUT', kind, 'faces', len(st_o.data.polygons))

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    build(argv[0], argv[1])
