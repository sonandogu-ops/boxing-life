# 2D 지도 데이터: tools/data/geo.json(Natural Earth 바깥 윤곽) → assets/map2d.js (SVG path 문자열)
# 세계 = 밀러 도법, 대한민국 = 등장방형(위도 보정). 도시·나라 핀 좌표도 같은 투영으로 넣는다.
# 실행: python3 tools/map2d.py   (게임 실행에는 필요 없음, 결과 파일만 커밋)
import json, math, os
HERE = os.path.dirname(os.path.abspath(__file__))
geo = json.load(open(os.path.join(HERE, 'data', 'geo.json')))

CITY_LL = {'서울': (126.98, 37.57), '인천': (126.70, 37.46), '수원': (127.03, 37.26), '춘천': (127.73, 37.88),
           '강릉': (128.88, 37.75), '청주': (127.49, 36.64), '대전': (127.38, 36.35), '전주': (127.15, 35.82),
           '광주': (126.85, 35.16), '목포': (126.39, 34.81), '대구': (128.60, 35.87), '포항': (129.34, 36.02),
           '울산': (129.31, 35.54), '부산': (129.08, 35.18), '제주': (126.53, 33.50),
           # v9.9 — 전남권·수도권 확장(지역 특색 지도). 같은 등장방형 투영.
           '여수': (127.66, 34.76), '순천': (127.49, 34.95), '나주': (126.71, 35.02),
           '무안': (126.47, 34.99), '성남': (127.13, 37.42), '세종': (127.29, 36.48)}
COUNTRY = {'대한민국': ('410', 127.8, 36.3), '일본': ('392', 138.5, 36.5), '중국': ('156', 104.0, 34.5),
           '필리핀': ('608', 122.0, 12.5), '태국': ('764', 101.0, 15.5), '미국': ('840', -99.0, 39.0),
           '멕시코': ('484', -102.0, 23.5), '영국': ('826', -2.0, 53.5), '카자흐스탄': ('398', 67.0, 48.0),
           '브라질': ('076', -52.0, -10.0)}

def dp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9
    i, dm = 0, -1
    for k in range(1, len(pts) - 1):
        p = pts[k]; d = abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / L
        if d > dm: i, dm = k, d
    if dm > eps: return dp(pts[:i + 1], eps)[:-1] + dp(pts[i:], eps)
    return [a, b]

def path(rings, f, eps, minA=0):
    out = []
    for r in rings:
        if max(p[0] for p in r) - min(p[0] for p in r) > 180:   # 날짜변경선을 넘는 고리: 한쪽으로 몰아 붙인다
            pos = sum(1 for p in r if p[0] > 0) * 2 > len(r)
            r = [((179.9 if pos else -179.9) if (p[0] < 0) == pos else p[0], p[1]) for p in r]
        q = [f(*p) for p in r]
        area = abs(sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))) / 2
        if area < minA: continue
        h = len(q) // 2
        q = dp(q[:h + 1], eps)[:-1] + dp(q[h:] + [q[0]], eps)[:-1]
        if len(q) < 3: continue
        out.append('M' + 'L'.join('%g %g' % (round(x, 1), round(y, 1)) for x, y in q) + 'Z')
    return ''.join(out)

# 세계: 1단위 = 1도 → ×2 (뷰박스 720 × ~330)
def wproj(lon, lat):
    y = 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(max(-58, min(80, lat)))))
    return ((lon + 180) * 2, (90 - math.degrees(y)) * 2 - 30)
world = []
for c in geo['countries']:
    d = path(c['rings'], wproj, 0.9, 2)
    if d: world.append([c['id'] if c['id'].isdigit() else '', d])

# 대한민국: 경도 124.5~130.2, 위도 33~38.8 (cos 보정) → 뷰박스 300 × 400
K0, K1 = (124.4, 39.0), 55.0
def kproj(lon, lat):
    return ((lon - K0[0]) * K1 * math.cos(math.radians(36)), (K0[1] - lat) * K1)
kd = {c['id']: c for c in geo['countries']}
korea = path(kd['410']['rings'], kproj, 0.6, 1)
north = path(kd['408']['rings'], kproj, 0.6, 4)
japan = path(kd['392']['rings'], kproj, 0.8, 4)
out = {
    'src': 'Natural Earth (public domain) via world-atlas',
    'world': {'w': 720, 'h': 300, 'paths': world,
              'pins': {k: [round(v, 1) for v in wproj(lo, la)] + [cid] for k, (cid, lo, la) in COUNTRY.items()}},
    'korea': {'w': round(kproj(130.4, 0)[0]), 'h': round(kproj(0, 33.0)[1]), 'kr': korea, 'nk': north, 'jp': japan,
              'pins': {k: [round(v, 1) for v in kproj(*ll)] for k, ll in CITY_LL.items()}},
}
js = '/* 2D 지도 윤곽 — tools/map2d.py 로 생성 (Natural Earth, 퍼블릭 도메인). 손으로 고치지 말 것. */\nwindow.MAP2D=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, '..', 'assets', 'map2d.js'), 'w').write(js)
print('map2d.js', len(js), 'bytes; world paths', len(world), 'korea', len(korea), 'kv', out['korea']['w'], out['korea']['h'])
