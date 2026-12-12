# 경기장 3단계: local(학생·아마추어 체육관 홀) / pro(실내 아레나) / world(스타디움).
# 링 캔버스 윗면 = z 0. 캐릭터 키 H≈1.0 기준. 링 안쪽 한 변: local 5.6 / pro 6.4 / world 7.0
# → 기본 간격 2.8H 가 링 지름의 약 1/2~2/5 가 되게 맞춘다.
# 따뜻한 톤 규칙: 금속 광택 없음, 차가운 회색 없음. 어두운 곳은 따뜻한 갈색·자주로.
# 실행: blender --background --python tools/blender/arena.py -- <tier> <out.glb>
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

def ring(b, E, G, half, rope_cols, post_col, canvas, apron, corner_cols, worn=False, logo='#d9c4a0'):
    # 받침(에이프런 스커트) + 캔버스
    b.box((half * 2 + 1.0, half * 2 + 1.0, 0.55), (0, 0, -0.29), apron, m=E)
    grid(b, half * 2 + 0.9, half * 2 + 0.9, (0, 0, 0.002), canvas, nx=10, ny=10, m=E)
    # 캔버스 가운데 로고 원(조금 진한 색)
    # 가운데 로고: 캔버스보다 살짝 진한 톤의 고리만 (빨간 원판은 시선을 뺏는다)
    b.cyl(half * 0.42, half * 0.42, 0.02, (0, 0, 0.012), logo, seg=28, m=E)
    b.cyl(half * 0.34, half * 0.34, 0.022, (0, 0, 0.014), canvas, seg=28, m=E)
    # 코너 포스트 + 패드
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        x, y = sx * half, sy * half
        b.cyl(0.06, 0.06, 0.95, (x, y, 0.47), post_col, seg=8, m=E)
        b.box((0.16, 0.16, 0.7), (x, y, 0.5), corner_cols[i % len(corner_cols)], m=E)
    # 로프 3단 (+ 낡은 링은 살짝 처짐)
    for k, z in enumerate((0.28, 0.52, 0.76)):
        c = rope_cols[k % len(rope_cols)]
        sag = 0.03 if worn else 0.0
        for s in (1, -1):
            chain_x(b, -half, half, s * half, z - sag, 0.022, c, E)
            chain_y(b, -half, half, s * half, z - sag, 0.022, c, E)
    # 계단
    for k in range(3):
        b.box((0.9, 0.35, 0.18), (half * 0.55, -half - 0.65 - k * 0.3, -0.1 - k * 0.18), apron, m=E)

def chair(b, x, y, rot, col, E):
    c, s = math.cos(rot), math.sin(rot)
    def P(dx, dy, z): return (x + dx * c - dy * s, y + dx * s + dy * c, z)
    b.box((0.36, 0.34, 0.04), P(0, 0, -0.08), col, rot=(0, 0, rot), m=E)
    b.box((0.36, 0.04, 0.34), P(0, 0.17, 0.1), col, rot=(0, 0, rot), m=E)
    for dx in (-0.15, 0.15):
        for dy in (-0.14, 0.14):
            b.box((0.025, 0.025, 0.42), P(dx, dy, -0.3), '#5a4636', rot=(0, 0, rot), m=E)

def seat_ring(seats, cx, cy, half_x, half_y, z, gap, face_center=True, jit=0.0, rnd=None):
    """사각 둘레에 좌석 좌표를 뿌린다. 회전 = 링 중심을 보는 방향."""
    out = []
    nx = max(1, int(half_x * 2 / gap)); ny = max(1, int(half_y * 2 / gap))
    for i in range(nx + 1):
        x = cx - half_x + i * (half_x * 2 / nx)
        out.append((x, cy - half_y, z)); out.append((x, cy + half_y, z))
    for j in range(1, ny):
        y = cy - half_y + j * (half_y * 2 / ny)
        out.append((cx - half_x, y, z)); out.append((cx + half_x, y, z))
    for (x, y, zz) in out:
        if rnd and jit: x += (rnd.random() - 0.5) * jit; y += (rnd.random() - 0.5) * jit
        ang = math.atan2(-y, -x)  # 중심(0,0)을 향함 (Blender 각)
        seats.append([round(v, 3) for v in t3(x, y, zz)] + [round(ang, 3)])

def cam_rig(b, x, y, z, rot, E):
    c, s = math.cos(rot), math.sin(rot)
    b.cyl(0.03, 0.05, 1.1, (x, y, z + 0.55), '#3a2f2a', seg=6, m=E)
    b.box((0.22, 0.42, 0.22), (x + 0.0, y, z + 1.2), '#2c2a33', rot=(0, 0, rot), m=E)
    b.cyl(0.07, 0.08, 0.18, (x + c * 0.28, y + s * 0.28, z + 1.22), '#1d1b22', rot=(0, math.pi / 2, rot), seg=8, m=E)
    b.box((0.05, 0.05, 0.05), (x, y, z + 1.35), '#e04a3a', m=E)

def build(tier, out):
    reset()
    random.seed({'local': 11, 'pro': 22, 'world': 33}[tier])
    R = random
    mm = envmats(); E, G, N = mm['E'], mm['G'], mm['N']
    st = MB('arena_static'); gl = MB('arena_glow')
    seats = []; spots = []; lasers = []; info = {}
    if tier == 'local':
        half = 2.8
        W, D, H = 22, 18, 6.5
        FZ = -0.55  # 바닥 높이
        # 바닥: 낡은 나무 마루 줄무늬
        for i in range(22):
            grid(st, 1.0, D, (-W / 2 + 0.5 + i, 0, FZ), jitter('#b98a5a', 0.08, R), nx=1, ny=8, m=E)
        # 벽: 아래 크림 페인트, 위 주황빛 함석
        for sy in (1, -1):
            grid(st, W, 2.2, (0, sy * D / 2, FZ + 1.1), '#efdcbc', nx=12, ny=2, rot=(math.pi / 2, 0, 0), m=E)
            for i in range(int(W / 0.5)):
                st.box((0.48, 0.06, H - 2.2), (-W / 2 + 0.25 + i * 0.5, sy * D / 2, FZ + 2.2 + (H - 2.2) / 2),
                       '#c98552' if i % 2 else '#b9774a', m=E)
        for sx in (1, -1):
            grid(st, D, 2.2, (sx * W / 2, 0, FZ + 1.1), '#efdcbc', nx=10, ny=2, rot=(math.pi / 2, 0, math.pi / 2), m=E)
            for i in range(int(D / 0.5)):
                st.box((0.06, 0.48, H - 2.2), (sx * W / 2, -D / 2 + 0.25 + i * 0.5, FZ + 2.2 + (H - 2.2) / 2),
                       '#c98552' if i % 2 else '#b9774a', m=E)
        # 지붕: 경사 함석 + 철골 트러스(따뜻한 녹 슨 주황)
        for sy in (1, -1):
            for i in range(int(W / 0.6)):
                st.box((0.58, D / 2 + 0.4, 0.05), (-W / 2 + 0.3 + i * 0.6, sy * D / 4, FZ + H + 0.9 - 0.0),
                       '#a7653f' if i % 2 else '#95593a', rot=(sy * -0.2, 0, 0), m=E)
        for i in range(5):
            x = -W / 2 + 2 + i * (W - 4) / 4
            st.box((0.12, D, 0.12), (x, 0, FZ + H), '#8a4b30', m=E)
            for k in range(8):
                y = -D / 2 + k * D / 7
                st.box((0.06, 0.06, 0.9), (x, y, FZ + H + 0.45), '#8a4b30', rot=(0.5 if k % 2 else -0.5, 0, 0), m=E)
        # 형광등(따뜻한 흰빛) 줄
        for i in range(4):
            for j in range(3):
                x = -6 + i * 4; y = -4.5 + j * 4.5
                st.box((1.4, 0.18, 0.06), (x, y, FZ + H - 0.35), '#6f5a48', m=E)
                gl.box((1.3, 0.08, 0.05), (x, y, FZ + H - 0.4), '#fff3dc', m=G)
        # 링 (작고 로프가 낡음)
        ring(st, E, G, half, ['#c9604a', '#efe2c6', '#5f7fa6'], '#7a5b44', '#e8d9bd', '#8a5a3c',
             ['#c9473a', '#e8dcc0', '#3e64a0', '#e8dcc0'], worn=True)
        # 접이식 의자 2~3줄 × 세 면
        for row in range(3):
            hx, hy = half + 2.2 + row * 0.9, half + 2.0 + row * 0.9
            n0 = len(seats)
            seat_ring(seats, 0, 0, hx, hy, FZ + 0.0, 0.85, rnd=R, jit=0.12)
            # 뒤쪽(+y) 한 면은 비워 샌드백/입구 자리로 → 좌석 목록에서 제거
            keep = []
            for s in seats[n0:]:
                if s[2] < -(hy - 0.1):  # three z = -y → +y 면
                    continue
                keep.append(s)
            del seats[n0:]; seats.extend(keep)
        for s in seats:
            x, zf, ny = s[0], s[1], s[2]
            chair(st, x, -ny, s[3] + math.pi / 2, R.choice(['#c9a46a', '#b78f5c', '#8f6b4e', '#d0b07c']), E)
        # 샌드백(뒤쪽 벽) + 체인
        for i in range(4):
            x = -5 + i * 3.2
            st.cyl(0.24, 0.24, 1.25, (x, D / 2 - 1.4, FZ + 1.25), R.choice(['#a4442f', '#7a4b33', '#3e5a7a']), seg=10, m=E)
            st.cyl(0.25, 0.25, 0.06, (x, D / 2 - 1.4, FZ + 0.66), '#e8dcc0', seg=10, m=E)  # 테이프
            st.cyl(0.015, 0.015, H - 2.0, (x, D / 2 - 1.4, FZ + 1.9 + (H - 2.0) / 2), '#5a4636', seg=4, m=E)
        # 벽 포스터(Sign) + 대회 현수막
        sign('banner_main', 8.0, 1.2, (0, -D / 2 + 0.05, FZ + 3.4), rot=(math.pi / 2, 0, 0), color='#c9473a',
             text='전국 학생 신인전', fg='#fff4e0')
        for i, (x, t) in enumerate(((-8, '체력은 국력'), (-4.5, '투지'), (4.5, 'BOXING'), (8, '정신일도'))):
            sign('poster_%d' % i, 1.4, 1.9, (x, -D / 2 + 0.05, FZ + 1.7), rot=(math.pi / 2, 0, 0),
                 color=R.choice(['#e8c07a', '#d9905a', '#8fae7e', '#efe2c6']), text=t, fg='#3a2a20')
        for i, y in enumerate((-4, 0, 4)):
            sign('wallposter_%d' % i, 1.2, 1.7, (W / 2 - 0.05, y, FZ + 1.6), rot=(math.pi / 2, 0, math.pi / 2),
                 color=R.choice(['#e8c07a', '#d9905a', '#efe2c6']), text=['링 위의 계절', '하루 3라운드', '기본기'][i], fg='#3a2a20')
        # 심판석·타임키퍼 테이블·종
        st.box((2.4, 0.7, 0.75), (0, -half - 1.9, FZ + 0.37), '#8a6142', m=E)
        st.box((2.5, 0.75, 0.05), (0, -half - 1.9, FZ + 0.77), '#c9a06a', m=E)
        st.cyl(0.1, 0.12, 0.1, (0.9, -half - 1.9, FZ + 0.85), '#e0b54a', seg=10, m=E)
        sign('scoreboard', 1.6, 0.6, (0, -half - 1.55, FZ + 0.4), rot=(math.pi / 2, 0, 0), color='#3a2a22', text='1R', fg='#ffd27a')
        # 정수기·선풍기·벽시계
        st.box((0.4, 0.4, 1.1), (-W / 2 + 0.6, D / 2 - 0.6, FZ + 0.55), '#efe6d6', m=E)
        st.cyl(0.18, 0.18, 0.4, (-W / 2 + 0.6, D / 2 - 0.6, FZ + 1.3), '#9fc4d6', seg=10, m=E)
        st.cyl(0.32, 0.32, 0.06, (W / 2 - 0.1, -4, FZ + 3.0), '#efe2c6', rot=(0, math.pi / 2, 0), seg=16, m=E)
        for x in (-W / 2 + 1.0, W / 2 - 1.0):
            st.cyl(0.03, 0.03, 1.4, (x, -D / 2 + 1.0, FZ + 0.7), '#5a4636', seg=5, m=E)
            st.cyl(0.35, 0.35, 0.08, (x, -D / 2 + 1.1, FZ + 1.5), '#d9c49a', rot=(math.pi / 2, 0, 0), seg=12, m=E)
        # 입구 문(뒤) + 햇빛 들어오는 높은 창(노을빛)
        st.box((1.6, 0.1, 2.3), (7, D / 2 - 0.02, FZ + 1.15), '#7a5236', m=E)
        for i in range(6):
            gl.box((1.6, 0.06, 0.7), (-W / 2 + 2 + i * 3.6, -D / 2 + 0.02, FZ + 4.6), '#ffc98a', m=G)
            gl.box((1.6, 0.06, 0.7), (-W / 2 + 2 + i * 3.6, D / 2 - 0.02, FZ + 4.6), '#ffc98a', m=G)
        info = dict(floor=FZ, half=half, crowd='sparse', w=W, d=D, h=H)
        spots = []
    elif tier == 'pro':
        half = 3.2
        W, D, H = 40, 34, 13
        FZ = -0.6
        # 바닥: 짙은 따뜻한 카펫 + 링 주변 무대
        grid(st, W, D, (0, 0, FZ), '#4a2f2b', nx=16, ny=14, m=E)
        grid(st, half * 2 + 6, half * 2 + 6, (0, 0, FZ + 0.01), '#6b3a2e', nx=6, ny=6, m=E)
        # 링사이드 펜스
        for sx, sy, rx, ry, L in ((0, 1, 1, 0, half * 2 + 6), (0, -1, 1, 0, half * 2 + 6), (1, 0, 0, 1, half * 2 + 6), (-1, 0, 0, 1, half * 2 + 6)):
            x, y = sx * (half + 3), sy * (half + 3)
            st.box((L if rx else 0.08, L if ry else 0.08, 0.8), (x, y, FZ + 0.4), '#2f2230', m=E)
        for i, (x, y, r) in enumerate(((0, -(half + 3) - 0.05, 0), (0, half + 3 + 0.05, math.pi))):
            sign('fence_%d' % i, half * 2 + 5, 0.6, (x, y, FZ + 0.45), rot=(math.pi / 2, 0, r), color='#c9473a',
                 text='KOREA PRO BOXING' if i == 0 else '한국 프로복싱 선수권', fg='#fff0d8')
        # 계단식 관중석 4면 (6단)
        for side in range(4):
            for k in range(7):
                dist = half + 5 + k * 1.1
                z = FZ + 0.35 + k * 0.55
                L = (half + 5) * 2 + k * 2.2
                if side < 2:
                    y = (1 if side == 0 else -1) * dist
                    st.box((L, 1.1, 0.55), (0, y, z - 0.27), '#5b3a33' if k % 2 else '#68443a', m=E)
                else:
                    x = (1 if side == 2 else -1) * dist
                    st.box((1.1, L, 0.55), (x, 0, z - 0.27), '#5b3a33' if k % 2 else '#68443a', m=E)
        for k in range(7):
            dist = half + 5 + k * 1.1
            seat_ring(seats, 0, 0, dist - 0.3, dist - 0.3, FZ + 0.35 + k * 0.55, 0.62, rnd=R, jit=0.08)
        # 링 (선명한 파랑·흰·빨강 로프)
        ring(st, E, G, half, ['#d8412f', '#f4ead6', '#3b67b0'], '#2c2a33', '#f1e5cc', '#2d3e6e',
             ['#d8412f', '#f4ead6', '#3b67b0', '#f4ead6'])
        for i, r in enumerate((0, math.pi / 2, math.pi, -math.pi / 2)):
            c, s = math.cos(r), math.sin(r)
            sign('apron_%d' % i, half * 2, 0.4, (s * (half + 0.51), -c * (half + 0.51), -0.28),
                 rot=(math.pi / 2, 0, r), color='#2d3e6e', text='PRO BOXING', fg='#ffe1a8')
        # 트러스 사각 + 스폿 6개
        TZ = 8.5; th = half + 1.6
        for s in (1, -1):
            for dz in (0, 0.5):
                chain_x(st, -th, th, s * th, TZ + dz, 0.05, '#3a2f38', E)
                chain_y(st, -th, th, s * th, TZ + dz, 0.05, '#3a2f38', E)
        for sx in (1, -1):
            for sy in (1, -1):
                st.cyl(0.04, 0.04, H - TZ, (sx * th, sy * th, TZ + (H - TZ) / 2), '#3a2f38', seg=4, m=E)
        for i in range(6):
            a = i / 6 * math.pi * 2 + math.pi / 6
            x, y = math.cos(a) * th, math.sin(a) * th
            x = max(-th, min(th, x * 1.3)); y = max(-th, min(th, y * 1.3))
            st.cyl(0.18, 0.24, 0.45, (x, y, TZ - 0.3), '#2a2329', seg=10, m=E)
            gl.cyl(0.17, 0.17, 0.02, (x, y, TZ - 0.53), '#fff0c8', seg=10, m=G)
            spots.append(dict(p=t3(x, y, TZ - 0.5), t=t3(0, 0, 0), c='#ffe2b0'))
        # 센터 행 LED 큐브(4면 Sign: led_0..3)
        CZ = TZ + 2.0
        st.box((3.2, 3.2, 1.8), (0, 0, CZ), '#221a22', m=E)
        for i, r in enumerate((0, math.pi / 2, math.pi, -math.pi / 2)):
            c, s = math.cos(r), math.sin(r)
            sign('led_%d' % i, 3.0, 1.6, (s * 1.61, -c * 1.61, CZ), rot=(math.pi / 2, 0, r), color='#120c14', text='ROUND 1', fg='#ffd27a', led=1)
        # 뒤 벽 대형 LED + 현수막
        st.box((W, 0.4, H), (0, D / 2 + 0.2, FZ + H / 2), '#2a1d24', m=E)
        st.box((W, 0.4, H), (0, -D / 2 - 0.2, FZ + H / 2), '#2a1d24', m=E)
        st.box((0.4, D, H), (W / 2 + 0.2, 0, FZ + H / 2), '#2a1d24', m=E)
        st.box((0.4, D, H), (-W / 2 - 0.2, 0, FZ + H / 2), '#2a1d24', m=E)
        sign('led_wall', 12, 4.5, (0, D / 2 - 0.02, FZ + 7.5), rot=(math.pi / 2, 0, math.pi), color='#120c14', text='CHAMPIONSHIP', fg='#ffcf7a', led=1)
        for i in range(6):
            x = -15 + i * 6
            sign('banner_%d' % i, 2.2, 4.0, (x, -D / 2 + 0.05, FZ + 7.0), rot=(math.pi / 2, 0, 0),
                 color=['#c9473a', '#3b67b0', '#e0a64a'][i % 3], text=['투혼', 'FIGHT', '승리', '응원', 'KO', '열정'][i], fg='#fff4e0')
        # 지붕 조명 줄(따뜻한 점등)
        for i in range(10):
            for j in range(8):
                gl.box((0.3, 0.3, 0.05), (-W / 2 + 2 + i * 4, -D / 2 + 2 + j * 4.3, FZ + H - 0.2), '#ffcf96', m=G)
        # 중계 카메라 3대 + 기자석
        for (x, y, r) in ((0, -(half + 2.2), math.pi / 2), (half + 2.2, 0, math.pi), (-(half + 2.2), half + 1.5, -0.6)):
            cam_rig(st, x, y, FZ, r, E)
        st.box((5, 0.6, 0.75), (-4, -(half + 2.6), FZ + 0.37), '#3a2a26', m=E)
        st.box((5.1, 0.65, 0.04), (-4, -(half + 2.6), FZ + 0.76), '#c9a06a', m=E)
        info = dict(floor=FZ, half=half, crowd='full', w=W, d=D, h=H)
    else:
        half = 3.5
        RB = 52  # 볼 반지름
        FZ = -0.6
        grid(st, 40, 40, (0, 0, FZ), '#3d2a2a', nx=12, ny=12, m=E)
        # 링 둘레 무대(원형)
        st.cyl(half + 3.2, half + 3.4, 0.25, (0, 0, FZ + 0.12), '#5a2f2a', seg=40, m=E)
        st.cyl(half + 3.3, half + 3.3, 0.04, (0, 0, FZ + 0.26), '#e0a64a', seg=40, m=E)
        # 스타디움 볼: 3층 링, 각 층 계단
        SEG = 48
        tiers = [(12, 0.0, 10), (24, 7.5, 9), (33, 14.5, 8)]
        for (r0, z0, nstep) in tiers:
            for k in range(nstep):
                r = r0 + k * 1.0; z = FZ + z0 + k * 0.62
                for s in range(SEG):
                    a0 = s / SEG * math.pi * 2; a1 = (s + 1) / SEG * math.pi * 2
                    am = (a0 + a1) / 2
                    L = 2 * r * math.sin(math.pi / SEG) + 0.05
                    col = '#5e3c38' if (k + s) % 2 else '#6a4440'
                    if s % 12 == 0: col = '#7a2f2a'  # 통로 색
                    st.box((1.0, L, 0.62), (math.cos(am) * r, math.sin(am) * r, z - 0.31), col, rot=(0, 0, am), m=E)
                # 좌석 좌표: 둘레를 따라 0.9 간격
                n = int(2 * math.pi * r / 0.95)
                for s in range(n):
                    a = s / n * math.pi * 2
                    if (s * 12 // n) != ((s + 1) * 12 // n):  # 통로 비우기
                        continue
                    x, y = math.cos(a) * r, math.sin(a) * r
                    seats.append([round(v, 3) for v in t3(x, y, z)] + [round(math.atan2(-y, -x), 3)])
            # 층 앞 난간 + 광고 띠(정점색 따뜻한 빛)
            for s in range(SEG):
                am = (s + 0.5) / SEG * math.pi * 2
                L = 2 * (r0 - 0.6) * math.sin(math.pi / SEG) + 0.05
                gl.box((0.08, L, 0.5), (math.cos(am) * (r0 - 0.6), math.sin(am) * (r0 - 0.6), FZ + z0 + 0.25),
                       ['#ffb45e', '#ff7a5a', '#ffd27a', '#ff9a6a'][s % 4], rot=(0, 0, am), m=G)
        # 지붕 링 + 조명 도넛
        for s in range(SEG):
            am = (s + 0.5) / SEG * math.pi * 2
            L = 2 * 44 * math.sin(math.pi / SEG) + 0.2
            st.box((10, L, 0.6), (math.cos(am) * 44, math.sin(am) * 44, FZ + 27), '#2c2026', rot=(0, 0, am), m=E)
            gl.box((0.5, L * 0.6, 0.1), (math.cos(am) * 40, math.sin(am) * 40, FZ + 26.6), '#ffe0b0', rot=(0, 0, am), m=G)
        # 링(금빛 크림 로프 — 광택 없는 노랑)
        ring(st, E, G, half, ['#f0c060', '#fff1d6', '#f0c060'], '#2b222a', '#f6ebd4', '#5a1f2a',
             ['#d8412f', '#f0c060', '#3b67b0', '#f0c060'])
        for i, r in enumerate((0, math.pi / 2, math.pi, -math.pi / 2)):
            c, s = math.cos(r), math.sin(r)
            sign('apron_%d' % i, half * 2, 0.4, (s * (half + 0.51), -c * (half + 0.51), -0.28),
                 rot=(math.pi / 2, 0, r), color='#5a1f2a', text='WORLD TITLE', fg='#ffd98a')
        # 센터 행 대형 스크린 큐브
        CZ = 14
        st.box((6.4, 6.4, 3.6), (0, 0, CZ), '#1d151b', m=E)
        st.box((7.0, 7.0, 0.5), (0, 0, CZ - 2.0), '#2a1f26', m=E)
        gl.box((7.05, 7.05, 0.12), (0, 0, CZ - 2.3), '#ffcf7a', m=G)
        for i, r in enumerate((0, math.pi / 2, math.pi, -math.pi / 2)):
            c, s = math.cos(r), math.sin(r)
            sign('bigscreen_%d' % i, 6.0, 3.3, (s * 3.21, -c * 3.21, CZ), rot=(math.pi / 2, 0, r), color='#120c14', text='WORLD CHAMPIONSHIP', fg='#ffd27a', led=1)
        # 트러스 + 스폿 8 + 레이저 발사점 8
        TZ = 9.5; th = half + 2.0
        for s in (1, -1):
            chain_x(st, -th, th, s * th, TZ, 0.07, '#2c2026', E)
            chain_y(st, -th, th, s * th, TZ, 0.07, '#2c2026', E)
        for i in range(8):
            a = i / 8 * math.pi * 2
            x, y = math.cos(a) * th * 1.2, math.sin(a) * th * 1.2
            x = max(-th, min(th, x)); y = max(-th, min(th, y))
            st.cyl(0.2, 0.26, 0.5, (x, y, TZ - 0.3), '#241c22', seg=10, m=E)
            gl.cyl(0.19, 0.19, 0.02, (x, y, TZ - 0.56), '#fff0c8', seg=10, m=G)
            spots.append(dict(p=t3(x, y, TZ - 0.5), t=t3(0, 0, 0), c=['#ffe2b0', '#ffb8a0', '#ffd27a', '#ffc4e0'][i % 4]))
        for i in range(8):
            a = i / 8 * math.pi * 2 + 0.2
            x, y = math.cos(a) * 30, math.sin(a) * 30
            lasers.append(dict(p=t3(x, y, FZ + 22), c=['#ff6a8a', '#7ad0ff', '#ffd27a', '#b48aff'][i % 4]))
            gl.sph(0.4, (x, y, FZ + 22), '#ffe8c8', m=G)
        # 입장 램프 + 아치
        st.box((3.0, 18, 0.5), (0, -(half + 3.3 + 9), FZ + 0.25), '#3a2228', m=E)
        gl.box((0.08, 18, 0.06), (1.5, -(half + 3.3 + 9), FZ + 0.52), '#ffcf7a', m=G)
        gl.box((0.08, 18, 0.06), (-1.5, -(half + 3.3 + 9), FZ + 0.52), '#ffcf7a', m=G)
        for x in (-2.4, 2.4):
            st.box((0.8, 0.8, 6), (x, -(half + 21), FZ + 3), '#2a1d24', m=E)
        st.box((5.6, 0.8, 1.2), (0, -(half + 21), FZ + 6.4), '#2a1d24', m=E)
        sign('arch', 5.2, 1.0, (0, -(half + 21) - 0.41, FZ + 6.4), rot=(math.pi / 2, 0, 0), color='#5a1f2a', text='CHAMPION ROAD', fg='#ffd98a', led=1)
        # 벨트 단상(벨트 메쉬는 hero.glb belt를 런타임이 올림)
        st.cyl(0.5, 0.6, 1.0, (half + 2.4, -(half + 2.4), FZ + 0.5), '#5a1f2a', seg=16, m=E)
        gl.cyl(0.52, 0.52, 0.05, (half + 2.4, -(half + 2.4), FZ + 1.02), '#ffcf7a', seg=16, m=G)
        empty('belt_stand', (half + 2.4, -(half + 2.4), FZ + 1.1))
        for (x, y, r) in ((0, -(half + 3.0), math.pi / 2), (half + 3.0, 0, math.pi), (-(half + 3.0), 0, 0), (-3, half + 3.0, -math.pi / 2)):
            cam_rig(st, x, y, FZ + 0.25, r, E)
        info = dict(floor=FZ, half=half, crowd='stadium', r=RB)
    st_o = st.obj(); gl_o = gl.obj()
    # 정점 AO 베이크는 정적 메시만
    bake_ao([st_o], samples=10, dist=1.6 if tier != 'world' else 2.5)
    data_node('arena_data', tier=tier, seats=seats, spots=spots, lasers=lasers, info=info)
    export(out)
    print('ARENA', tier, 'seats', len(seats), 'faces', len(st_o.data.polygons) + len(gl_o.data.polygons))

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    build(argv[0], argv[1])
