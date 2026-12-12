# 동네 지도: 빌라촌(서) · 상가/역(가운데) · 아파트 단지(동) · 고급 주택가(북쪽 언덕) · 한강(남).
# 정적 배경 + 집 프로토타입(house_t0..t5, 원점) + 차 프로토타입(car) + 부지(lots) / 도로 경로(roads) 데이터.
# 런타임이 또래 9명 + 나의 집 단계(S.house / 추정 재산)에 맞춰 프로토타입을 부지에 복제해 세운다.
# 실행: blender --background --python tools/blender/town.py -- <out.glb>
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from outdoor import building

def build(out):
    reset()
    R = random; R.seed(42)
    mm = envmats(); E, G, N, Wt = mm['E'], mm['G'], mm['N'], mm['W']
    st = MB('town_static'); gl = MB('town_glow'); nt = MB('town_night'); wa = MB('town_water')
    # 지면
    grid(st, 110, 52, (0, 8, 0), '#b9c98e', nx=22, ny=10, m=E)
    grid(wa, 130, 26, (0, -30, -0.4), '#7da0bf', nx=13, ny=3, m=Wt)
    grid(st, 110, 4, (0, -17, -0.2), '#d9c3a0', nx=22, ny=1, rot=(-0.25, 0, 0), m=E)
    # 언덕(고급 주택가)
    st.box((60, 14, 2.0), (0, 29, 1.0), '#a9c47e', m=E)
    for i in range(30):
        st.box((2, 1.0, 1.0), (-29 + i * 2, 21.7, 0.5), '#a9b78a', m=E)  # 축대
    # 도로
    def road(x0, y0, x1, y1, w=3.0, col='#8a7a70'):
        L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0)
        st.box((L, w, 0.04), ((x0 + x1) / 2, (y0 + y1) / 2, 0.02), col, rot=(0, 0, a), m=E)
        n = int(L / 2.5)
        for k in range(n):
            t = (k + 0.5) / n
            st.box((0.9, 0.1, 0.01), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.045), '#f4e6c8', rot=(0, 0, a), m=E)
    road(-55, -10, 55, -10, 4.0)
    road(-10, -10, -10, 22, 3.0)
    road(12, -10, 12, 22, 3.0)
    road(-55, 8, 55, 8, 2.6)
    road(-30, -10, -30, 22, 2.0)
    road(30, -10, 30, 22, 2.0)
    road(-20, 22.5, 20, 22.5, 2.6)  # 언덕길
    roads = [[t3(-55, -10.8, 0.1), t3(55, -10.8, 0.1)], [t3(55, -9.2, 0.1), t3(-55, -9.2, 0.1)],
             [t3(-10.6, -10, 0.1), t3(-10.6, 22, 0.1)], [t3(12.6, 22, 0.1), t3(12.6, -10, 0.1)],
             [t3(-55, 8.4, 0.1), t3(55, 8.4, 0.1)]]
    # 다리
    for i in range(5):
        st.box((1, 1, 3.5), (22, -20 - i * 5, 1.4), '#c9b49a', m=E)
    st.box((4, 30, 0.5), (22, -28, 3.3), '#b8a088', m=E)
    # 상가 거리(가운데) — 1층 불빛·네온
    for side in (1, -1):
        for i in range(4):
            x = -7 + i * 4.6
            if x > 10: continue
            y = -4.5 if side < 0 else 4.5
            h = R.uniform(4, 8)
            building(st, nt, x, y + (0 if side < 0 else 0), 4.0, 4.5, h, R.choice(['#e2cfb2', '#d9c4a8', '#c9a88a', '#e8d6b8']),
                     E=E, N=N, rnd=R, face=-1 if side > 0 else -1)
            gl.box((3.2, 0.1, 0.6), (x, y - 2.3, 3.0), R.choice(['#ff7a5a', '#ffd27a', '#7ad0ff', '#ff9ad0', '#9aff9a']), m=G)
    # 역 입구
    st.box((4, 3, 0.8), (0, 13, 0.4), '#8a6142', m=E)
    sign('sign_station', 3.6, 0.7, (0, 11.45, 1.5), rot=(math.pi / 2, 0, 0), color='#3b67b0', text='한빛역', fg='#fff4e0')
    # 빌라촌 배경(서쪽) — 작은 빌라 촘촘
    for gx in range(6):
        for gy in range(5):
            x = -52 + gx * 3.6 + R.uniform(-0.3, 0.3); y = -6 + gy * 5.0 + R.uniform(-0.3, 0.3)
            if abs(x + 30) < 1.8 or abs(y - 8) < 2.0: continue
            if (gx + gy) % 3 == 0: continue  # 부지 자리 비움
            h = R.uniform(3, 5.5)
            building(st, nt, x, y, 3.0, 3.4, h, R.choice(['#d9b49a', '#c98a6a', '#e2cfb2', '#b8846a']), E=E, N=N, rnd=R, roof=R.choice(['#8a4a3a', '#5f7a5c', '#7a5a4a']))
    # 아파트 단지 배경(동쪽) — 높은 판상형
    for gx in range(3):
        for gy in range(2):
            x = 20 + gx * 9; y = -3 + gy * 14
            if gx == 1 and gy == 0: continue
            building(st, nt, x, y, 7.0, 3.2, R.uniform(16, 22), R.choice(['#f1e4cc', '#e8d6b8', '#efdcc0']), E=E, N=N, rnd=R, roof='#c98552')
            gl.box((2.2, 0.1, 0.6), (x, y - 1.66, 15.5), '#ffcf7a', m=G)
    # 고급 주택가 배경(언덕) — 나무 많이
    for i in range(22):
        tree(st, -28 + i * 2.7 + R.uniform(-0.5, 0.5), 33 + R.uniform(-1.5, 1.5), s=R.uniform(1.6, 2.4),
             col=R.choice(['#6f9a4c', '#7aa858', '#5f8a3c']), m=E, z=2.0)
    # 가로수 · 가로등
    lamps = []
    for i in range(26):
        x = -52 + i * 4.2
        tree(st, x, -12.8, s=1.2, col=R.choice(['#6f9a4c', '#7aa858', '#e0a64a']), m=E)
        if i % 2 == 0:
            st.cyl(0.05, 0.06, 3.0, (x + 2, -7.6, 1.5), '#3d3330', seg=5, m=E)
            gl.sph(0.18, (x + 2, -7.6, 3.05), '#ffd89a', m=G)
            lamps.append(t3(x + 2, -7.6, 3.0))
    # ---- 부지(lots): 구역별 10칸
    lots = {'villa': [], 'apt': [], 'rich': []}
    for k in range(10):
        lots['villa'].append(t3(-50 + (k % 5) * 4.8, -2 + (k // 5) * 13.0, 0))
        lots['apt'].append(t3(18 + (k % 5) * 7.2, 2.5 + (k // 5) * 12.5 - (2 if k % 2 else 0), 0))
        lots['rich'].append(t3(-24 + k * 5.2, 27.5 + (2 if k % 2 else 0), 2.0))
    # ---- 프로토타입 (원점, 정면 -y)
    proto = empty('protos')
    def P(name):
        return empty(name, (0, 0, -100), proto)  # 화면 밖에 숨겨 둠
    # t0 부모님 집: 3층 빌라
    b = MB('house_t0_m'); n = MB('house_t0_n')
    building(b, n, 0, 0, 3.2, 3.2, 4.2, '#e2cfb2', E=E, N=N, rnd=R, roof='#8a4a3a')
    b.box((1.0, 0.1, 1.8), (0.8, -1.62, 0.9), '#7a5236', m=E)
    b.obj(P('house_t0')); n.obj(bpy.data.objects['house_t0'])
    # t1 반지하·옥탑: 낡은 빌라 + 옥탑 창고
    b = MB('house_t1_m'); n = MB('house_t1_n')
    building(b, n, 0, 0, 3.0, 3.0, 3.6, '#c9a88a', E=E, N=N, rnd=R, roof='#5f7a5c')
    b.box((1.4, 1.4, 1.1), (0.6, 0.4, 4.25), '#7f9a8a', m=E)
    b.box((1.6, 1.6, 0.08), (0.6, 0.4, 4.84), '#5f7a5c', m=E)
    b.box((0.8, 0.1, 0.35), (-0.7, -1.52, 0.25), '#ffd89a', m=E)  # 반지하 창
    b.obj(P('house_t1')); n.obj(bpy.data.objects['house_t1'])
    # t2 다세대 빌라
    b = MB('house_t2_m'); n = MB('house_t2_n')
    building(b, n, 0, 0, 3.6, 3.4, 5.0, '#d9b49a', E=E, N=N, rnd=R, roof='#7a5a4a')
    for k in range(3): b.box((1.0, 0.4, 0.06), (0.9, -1.9, 1.3 + k * 1.2), '#efe2c6', m=E)
    b.obj(P('house_t2')); n.obj(bpy.data.objects['house_t2'])
    # t3 오피스텔: 가늘고 높은 유리 타워
    b = MB('house_t3_m'); n = MB('house_t3_n')
    building(b, n, 0, 0, 3.6, 3.6, 12, '#e8d6b8', win='#ffe0a8', E=E, N=N, rnd=R, roof='#c98552')
    b.box((3.8, 3.8, 0.8), (0, 0, 0.4), '#8a6142', m=E)
    b.obj(P('house_t3')); n.obj(bpy.data.objects['house_t3'])
    # t4 신축 아파트: 판상 + 꼭대기 브랜드 사인(EnvGlow)
    b = MB('house_t4_m'); n = MB('house_t4_n'); g4 = MB('house_t4_g')
    building(b, n, 0, 0, 6.2, 3.2, 18, '#f6ecdc', win='#ffe0a8', E=E, N=N, rnd=R, roof='#c9473a')
    g4.box((2.6, 0.1, 0.8), (0, -1.66, 16.8), '#ffcf7a', m=G)
    b.obj(P('house_t4')); n.obj(bpy.data.objects['house_t4']); g4.obj(bpy.data.objects['house_t4'])
    # t5 단독주택: 넓은 정원 + 경사지붕 + 수영장 + 나무
    b = MB('house_t5_m'); n = MB('house_t5_n'); w5 = MB('house_t5_w')
    grid(b, 5.0, 4.2, (0, 0, 0.02), '#8fb26a', nx=2, ny=2, m=E)
    b.box((3.0, 2.2, 2.6), (-0.5, 0.6, 1.3), '#f7eedf', m=E)
    b.box((1.8, 2.0, 1.4), (1.4, 0.7, 0.7), '#efe0c6', m=E)
    for s in (1, -1):
        b.box((3.4, 1.3, 0.12), (-0.5, 0.6 + s * 0.55, 2.85), '#a5553d', rot=(s * 0.55, 0, 0), m=E)
    for k in range(3):
        n.box((0.6, 0.03, 0.7), (-1.4 + k * 0.9, -0.52, 1.6), '#ffe0a8', m=N)
    n.box((1.2, 0.03, 0.9), (1.4, -0.32, 0.6), '#ffe0a8', m=N)
    w5.box((1.6, 1.0, 0.06), (1.2, -1.4, 0.05), '#7ec4d8', m=Wt)
    tree(b, -2.0, -1.4, s=1.1, m=E); tree(b, 2.1, 1.6, s=1.2, m=E)
    for k in range(10):
        b.box((0.45, 0.06, 0.5), (-2.3 + k * 0.5, -2.08, 0.25), '#efe2c6', m=E)  # 담장
    b.obj(P('house_t5')); n.obj(bpy.data.objects['house_t5']); w5.obj(bpy.data.objects['house_t5'])
    # 차 프로토타입
    c = MB('car_m', smooth=False)
    c.box((1.6, 0.75, 0.38), (0, 0, 0.3), '#d8412f', m=E)
    c.box((0.9, 0.7, 0.3), (-0.1, 0, 0.62), '#f4ead6', m=E)
    for dx in (-0.5, 0.5):
        for dy in (-0.38, 0.38):
            c.cyl(0.13, 0.13, 0.1, (dx, dy, 0.13), '#2a2224', rot=(math.pi / 2, 0, 0), seg=8, m=E)
    c.obj(P('car'))
    # 내 집 표시 마커(별 모양 기둥) — 런타임이 색만 바꿈
    mk = MB('marker_m'); mk.cyl(0.0, 0.5, 0.9, (0, 0, 0.45), '#ffcf7a', seg=4, m=G); mk.obj(P('marker'))
    so = st.obj(); go = gl.obj(); no = nt.obj(); wo = wa.obj()
    bake_ao([so], samples=8, dist=2.0)
    data_node('town_data', lots=lots, roads=roads, lamps=lamps,
              zones=dict(villa=t3(-38, 6, 0), apt=t3(28, 6, 0), rich=t3(0, 29, 2), shop=t3(0, 0, 0)))
    export(out)
    print('TOWN ok faces', len(so.data.polygons))

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    build(argv[0])
