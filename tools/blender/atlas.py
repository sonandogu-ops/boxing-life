# 세계 지도(위치·재력 화면의 맨 위 단계): 나라 판을 살짝 띄운 보드게임 같은 세계 지도.
# 입력: tools/blender/data/geo.json (tools/geo-extract.mjs 가 Natural Earth 에서 뽑은 바깥 윤곽)
# 투영: 밀러 도법(가로=경도, 세로=밀러 위도) → 1단위 ≈ 1도. 한국 모양이 덜 퍼지고 그린란드가 덜 커진다.
# 대한민국은 'korea' 오브젝트로 따로(더 두껍고 따뜻한 색) → 런타임이 강조·확대한다.
# 실행: blender --background --python tools/blender/atlas.py -- <out.glb>
import sys, os, math, json, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

def proj(lon, lat):
    y = 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))
    return (lon, math.degrees(y))

# 게임에서 쓰는 도시(지역 랭킹 CITIES) — 경도·위도
CITY_LL = {'서울': (126.98, 37.57), '인천': (126.70, 37.46), '수원': (127.03, 37.26), '춘천': (127.73, 37.88),
           '강릉': (128.88, 37.75), '청주': (127.49, 36.64), '대전': (127.38, 36.35), '전주': (127.15, 35.82),
           '광주': (126.85, 35.16), '목포': (126.39, 34.81), '대구': (128.60, 35.87), '포항': (129.34, 36.02),
           '울산': (129.31, 35.54), '부산': (129.08, 35.18), '제주': (126.53, 33.50)}
# 세계 단계에서 이름표를 다는 나라(지금은 대한민국만 도전자가 있다)
COUNTRY_LL = {'대한민국': (127.8, 36.3), '일본': (138.5, 36.5), '중국': (104.0, 34.5), '필리핀': (122.0, 12.5),
              '태국': (101.0, 15.5), '미국': (-99.0, 39.0), '멕시코': (-102.0, 23.5), '영국': (-2.0, 53.5),
              '카자흐스탄': (67.0, 48.0), '브라질': (-52.0, -10.0)}
PALETTE = ['#efdcb4', '#e6cf9c', '#d9c08a', '#cfd6a0', '#c3cf93', '#e9c9a0', '#dcc7a8', '#d8d0a4']

def build(out):
    reset()
    R = random; R.seed(7)
    mm = envmats(); E, G, Wt = mm['E'], mm['G'], mm['W']
    geo = json.load(open(os.path.join(os.path.dirname(__file__), 'data', 'geo.json')))
    land = MB('atlas_land'); kr = MB('atlas_korea'); sea = MB('atlas_sea'); deco = MB('atlas_deco')

    def plate(b, ring, h, col, side):
        bm = b.bm
        vs = [bm.verts.new((x, y, 0.0)) for (x, y) in (proj(*p) for p in ring)]
        try: f = bm.faces.new(vs)
        except Exception:
            for v in vs: bm.verts.remove(v)
            return
        r = bmesh.ops.extrude_face_region(bm, geom=[f], use_keep_orig=True)
        top = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
        for v in top: v.co.z = h
        fs = list({fc for v in top + vs for fc in v.link_faces})
        bmesh.ops.recalc_face_normals(bm, faces=fs)              # 닫힌 판으로 만든 뒤 법선을 바깥으로
        for fc in fs:
            flat_top = all(abs(l.vert.co.z - h) < 1e-6 for l in fc.loops)
            flat_bot = all(abs(l.vert.co.z) < 1e-6 for l in fc.loops)
            c = col if flat_top else side
            fc.material_index = b._slot(E); fc.smooth = False
            for l in fc.loops: l[b.col] = (*srgb(c), 1.0)
            if flat_top and fc.normal.z < 0: fc.normal_flip()
            if flat_bot and fc.normal.z > 0: fc.normal_flip()

    for c in geo['countries']:
        col = PALETTE[int(c['id'] or '0') % len(PALETTE)] if c['id'].isdigit() else PALETTE[0]
        if c['id'] == '410':
            for r in c['rings']: plate(kr, r, 0.9, '#ffbe7a', '#d9844a')
        else:
            for r in c['rings']: plate(land, r, 0.35, jitter(col, 0.04, R), '#b89a72')
    # 바다: 따뜻한 청록 + 위경도 점선(살짝 밝은 줄)
    grid(sea, 420, 230, (0, 25, -0.1), '#86b2ac', nx=14, ny=8, m=Wt)
    for lon in range(-180, 181, 30):
        x, _ = proj(lon, 0); deco.box((0.18, 210, 0.02), (x, 25, -0.04), '#a7c7bd', m=E)
    for lat in (-30, 0, 30, 60):
        _, y = proj(0, lat); deco.box((400, 0.18, 0.02), (0, y, -0.04), '#a7c7bd', m=E)
    # 구름 몇 점(보드게임 소품 느낌)
    for i in range(14):
        x = R.uniform(-170, 170); y = R.uniform(-40, 90); s = R.uniform(2.5, 4.5)
        for k in range(3):
            deco.ico(s * (1 - k * 0.2), (x + k * s * 0.9, y + R.uniform(-0.5, 0.5), 9 + k * 0.4), '#fff6e8', scl=(1, 0.8, 0.45), m=E)
    lo = land.obj(); ko = kr.obj(); so = sea.obj(); do = deco.obj()
    ko.name = 'korea'; lo.name = 'land'; so.name = 'sea'
    cities = {k: t3(*proj(*v), 0.9) for k, v in CITY_LL.items()}
    countries = {k: t3(*proj(*v), 0.4) for k, v in COUNTRY_LL.items()}
    data_node('atlas_data', cities=cities, countries=countries, korea=t3(*proj(127.8, 36.0), 0.9))
    export(out)
    print('ATLAS ok land faces', len(lo.data.polygons), 'korea', len(ko.data.polygons))

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    build(argv[0])
