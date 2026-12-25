#!/usr/bin/env python3
"""v9.40 — 시합 포즈 그림 만들기 (저장소에 이미 있는 원화만 쓴다. 외부 그림 0)

재료  assets/v932/{guard,jab,cross,weave}-t2-md.webp (파란 탱크 포즈 원화) · assets/opp-a|rival-a|rival-b.png (상대 원화)
결과  assets/v940/fight/{opp-a,rival-a,rival-b}-{guard,jab,cross,weave}.webp  상대 포즈 (모두 왼쪽 = 플레이어를 본다)
      assets/v940/fight/wear-{t3,t4,t5,s1,s2,s3,s4}-{guard,jab,cross,weave}.webp  포즈 원화가 없던 의상의 링 경기복(옷만, 투명)
      assets/v940/fight/hurt-*.webp  맞았을 때 얼굴(눈 질끈 · 이 악묾, guard 그림 위에 겹친다)
필요  pillow · numpy · scipy   사용  python3 tools/v940-art.py
"""
import json
import os
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import splev, splprep

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'v940', 'fight')
os.makedirs(OUT, exist_ok=True)
W, H = 415, 600
POOL, JOBS = ThreadPoolExecutor(4), []            # webp 압축이 오래 걸려 나눠 저장한다

# 포즈별: 바라보는 쪽 · 글러브가 있는 상자들 · 턱 · 밑단 곡선(y = a + b*(x-x0))
POSE = {
    'guard': dict(face='r', glove=[(130, 185, 224, 302), (262, 176, 338, 290)], chin=(230, 213), hem=[(154.7, 339.0), (170.9, 341.6), (190.3, 344.2), (214.5, 347.0), (242.0, 344.2), (258.1, 340.0)], tilt=0),
    'jab':   dict(face='l', glove=[(0, 185, 120, 262), (232, 183, 322, 300)], chin=(209, 212), hem=[(209.1, 336.2), (224.3, 338.4), (245.3, 340.6), (266.4, 339.0), (295.4, 336.2), (310.0, 333.0)], tilt=0),
    'cross': dict(face='l', glove=[(0, 185, 122, 262), (251, 178, 342, 296)], chin=(231, 215), hem=[(218.8, 336.2), (234.0, 338.4), (255.0, 341.0), (276.0, 339.0), (305.1, 336.2), (319.7, 333.0)], tilt=0),
    'weave': dict(face='r', glove=[(190, 240, 288, 340), (302, 240, 372, 344)], chin=(292, 268), hem=[(132.1, 347.2), (138.6, 351.4), (154.7, 356.8), (180.6, 363.2), (203.2, 365.8), (225.8, 362.6), (240.4, 357.8), (246.8, 351.4)], tilt=-7),
}
# 상대: 원화(assets/<이름>.png)에서 머리 파츠 한 장을 뜨는 선.  새 상대는 여기에 한 줄만 더한다
#   jaw   관자놀이 → 턱 끝 → 귀 밑. 원화의 외곽선 한가운데를 그대로 따라간 점(이 선을 매끈한 곡선으로 잇는다)
#   left/right  귀 · 뒷머리를 살리고 몸은 떼는 바깥 선 (jaw 의 시작 · 끝에서 그림 가장자리까지)
#   patch 글러브가 볼을 가린 자리 — 이 안의 글러브 색만 피부로 메운다
OPP = {
    'opp-a': dict(jaw=[(67, 168), (71, 176), (75, 184), (78.5, 192), (81.5, 200), (85.5, 207), (91, 212.5), (99, 216.8), (106, 219.6), (115, 222.8), (125, 226.5), (132, 227.6), (140, 226), (150, 221.5), (160, 216), (170, 208.5), (178, 201.5), (184, 194), (188, 187), (190.5, 182.5)],
                  left=[(79.5, 198.3), (0, 198.3)], right=[(187, 194), (194, 197), (255, 197)], patch=(80, 197, 104, 222),
                  chin=(125, 226), scale=.9, glove=(28, 128, 104), top=(226, 118, 34), short=(20, 92, 66), shoe=(26, 104, 84), trim=None),
    'rival-a': dict(jaw=[(47, 134.5), (50, 140.5), (56, 151), (61.5, 162.5), (65, 170), (69, 176.5), (75, 181.8), (85, 187.7), (95, 192.8), (104, 196.5), (112, 197.8), (119, 196.3), (129, 191.2), (140, 184.5), (148, 178), (155, 170), (161, 160), (164.7, 153)],
                    left=[(62, 168.5), (0, 168.5)], right=[(166, 156.5), (236, 156.5)], patch=None,
                    chin=(117, 197), scale=1.02, glove=(38, 62, 150), top=(30, 42, 72), short=(40, 40, 48), shoe=(44, 44, 52), trim=None),
    'rival-b': dict(jaw=[(47, 142), (50, 149), (55, 158.5), (60, 170), (64, 180), (67.3, 187.3), (71.5, 193.6), (77, 198.6), (83, 201.8), (90, 205), (100, 209), (110, 212.6), (117, 213.8), (124, 212), (135, 206.7), (147, 200), (158, 193), (166, 185.5), (170.5, 180.5), (174.5, 175), (177.5, 171.5)],
                    left=[(64, 184.3), (0, 184.3)], right=[(172, 184), (177, 183), (183, 175.6), (243, 175.6)], patch=(66, 184, 84, 204),
                    chin=(114, 213), scale=.95, glove=(158, 20, 36), top=(44, 42, 44), short=(52, 48, 48), shoe=(60, 24, 28), trim=(176, 40, 44)),
}
WEAR = {
    't3': dict(glove=(214, 50, 42), top=(212, 52, 46), short=(236, 234, 230), shoe=(214, 60, 52), trim=(244, 240, 232)),
    't4': dict(glove=(206, 154, 58), top=(44, 40, 42), short=(48, 44, 46), shoe=(64, 54, 44), trim=(224, 176, 78)),
    't5': dict(glove=(222, 166, 48), top=(226, 176, 62), short=(222, 168, 54), shoe=(212, 158, 48), trim=(255, 232, 160)),
    's1': dict(glove=(236, 234, 232), top=(240, 238, 236), short=(238, 236, 234), shoe=(232, 230, 230), trim=(48, 58, 112)),
    's2': dict(glove=(52, 58, 86), top=(48, 50, 72), short=(50, 50, 64), shoe=(46, 52, 76), trim=(66, 226, 240)),
    's3': dict(glove=(108, 112, 70), top=(116, 120, 76), short=(84, 82, 62), shoe=(120, 110, 74), trim=(168, 164, 118)),
    's4': dict(glove=(176, 122, 56), top=(104, 40, 44), short=(58, 46, 46), shoe=(96, 66, 44), trim=(222, 172, 84)),
}


def load(p):
    return np.asarray(Image.open(os.path.join(ROOT, p)).convert('RGBA')).astype(np.float32)


def parts(a, P):
    """파란 옷을 글러브 · 상의 · 하의 · 신발로 나눈다"""
    r, g, b, al = [a[..., i] for i in range(4)]
    blue = (al > 40) & (b > r * 1.32) & (b > g * 1.12) & (b - r > 14)
    lum = a[..., :3] @ np.array([.3, .59, .11], np.float32)
    lab, n = nd.label(blue & (lum > 62))
    yy, xx = np.mgrid[0:H, 0:W]
    hem = np.interp(np.arange(W), *zip(*P['hem']))         # 윗옷 밑단 곡선
    kind = np.zeros((H, W), np.uint8)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        m = lab[sl] == i
        cy = nd.center_of_mass(m)
        y, x = cy[0] + sl[0].start, cy[1] + sl[1].start
        hit = any(sl[1].start >= g[0] - 1 and sl[1].stop <= g[2] + 2 and sl[0].start >= g[1] - 1 and sl[0].stop <= g[3] + 2 for g in P['glove'])
        kind[sl][m] = 1 if hit else 4 if y > 490 else 2
    kind[(kind == 2) & (yy > hem)] = 3
    # 외곽선 같은 어두운 파랑은 가장 가까운 조각을 따른다
    idx = nd.distance_transform_edt(kind == 0, return_indices=True)[1]
    near = kind[tuple(idx)]
    near = np.where((near == 2) | (near == 3), np.where(yy > hem, 3, 2), near)
    return np.where(blue, near, 0), lum


def tint(a, kind, lum, C):
    o = a.copy()
    for k, name in ((1, 'glove'), (2, 'top'), (3, 'short'), (4, 'shoe')):
        m = kind == k
        t = np.array(C[name], np.float32)
        base = 92.0
        v = (lum / base)[..., None]
        lit = np.clip(v, 0, 1.12) * t
        hi = np.clip((v - 1.12) * .75, 0, .8)          # 반짝임은 흰색 쪽으로
        o[..., :3] = np.where(m[..., None], np.clip(lit * (1 - hi) + 255 * hi, 0, 255), o[..., :3])
    return o


def trims(a, kind, C, soft=False):
    """상의 · 하의 옆의 흰 줄"""
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    white = (a[..., 3] > 60) & (mx > (96 if C.get("trim") else 150)) & (mx - mn < 42)
    yy = np.mgrid[0:H, 0:W][0]
    white &= (yy > 212) & (yy < 452)
    lab, n = nd.label(white)
    keep = (np.bincount(lab.ravel()) > 12)[lab] & (lab > 0)
    near = nd.distance_transform_edt(~((kind == 2) | (kind == 3))) < 14
    m = white & keep & near & (kind == 0)
    if soft and C.get('trim'):                         # 줄 가장자리의 흐린 흰 점까지
        m |= nd.binary_dilation(m, iterations=2) & (mn > 90) & (a[..., 2] > a[..., 0] - 14)
    o = a.copy()
    if C.get('trim'):
        v = (mx / 240)[..., None]
        o[..., :3] = np.where(m[..., None], np.clip(v * np.array(C['trim'], np.float32), 0, 255), o[..., :3])
    return o, m


def save(a, name, q=84):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    JOBS.append(POOL.submit(im.save, os.path.join(OUT, name + '.webp'), quality=q, method=6, exact=False))


def flush():
    for j in JOBS:
        j.result()
    JOBS.clear()


def curve(pts, n=240):
    """점들을 지나는 매끈한 곡선"""
    x, y = np.array(pts, float).T
    tck = splprep([x, y], s=len(pts) * .12, k=3)[0]
    return np.array(splev(np.linspace(0, 1, n), tck)).T


def soften(m, cut=.5):
    """계단진 마스크 → 반 픽셀 부드러운 가장자리 (cut 이 클수록 안쪽으로 줄어든다)"""
    return np.clip((nd.gaussian_filter(m.astype(np.float32), 1.1) - cut) * 2.6 + .5, 0, 1) * 255


def head(o):
    """상대의 머리 파츠 한 장 — 얼굴은 깎지 않는다. 원화 외곽선을 따라 떼고, 그 선을 한 번에 이어 긋는다"""
    D, K = OPP[o], 4
    im = Image.open(os.path.join(ROOT, 'assets', o + '.png')).convert('RGBA')
    a = np.asarray(im).astype(np.float32).copy()
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    jaw = curve(D['jaw'])
    # 1) 글러브가 가렸던 볼만 피부색으로
    if D['patch']:
        x0, y0, x1, y1 = D['patch']
        cheek = np.median(a[y0 - 6:y1 - 14, x1 + 4:x1 + 16, :3].reshape(-1, 3), 0)
        box = (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)
        odd = nd.binary_dilation(box & ((np.abs(a[..., :3] - cheek).max(-1) > 34) | (a[..., 3] < 250)), iterations=2) & box
        a[odd] = np.append(cheek, 255)
    # 2) 원화 가장자리에 남은 흰 테두리는 바로 안쪽 색으로
    rgb, solid = a[..., :3], a[..., 3] > 250
    pale = (rgb.min(-1) > 120) & (rgb.max(-1) - rgb.min(-1) < 34) & (yy < D['jaw'][0][1])
    lab, n = nd.label(pale & (yy < 40))
    a[..., 3] = np.where((np.bincount(lab.ravel()) > 6)[lab] & (lab > 0), 0, a[..., 3])      # 머리칼 사이에 갇힌 흰 배경
    hole = nd.binary_fill_holes(solid) & (a[..., 3] < 250) & (yy > 60)                       # 볼 안쪽에 비쳐 보이는 틈
    skin = np.median(a[int(jaw[90][1]) - 26:int(jaw[90][1]) - 16, int(jaw[90][0]) + 24:int(jaw[90][0]) + 40, :3].reshape(-1, 3), 0)
    a[hole] = np.append(skin, 255)
    dist = nd.distance_transform_edt(a[..., 3] > 128)
    dark = np.stack([nd.gaussian_filter(nd.minimum_filter(np.where(a[..., 3] > 200, a[..., i], 255), 5), .7) for i in range(3)], -1)
    edge = np.clip((3.4 - dist) / 1.2, 0, 1)[..., None]                                      # 바깥 2~3px 는 고르게 외곽선 색
    a[..., :3] = a[..., :3] * (1 - edge) + np.minimum(a[..., :3], dark) * edge
    a[..., 3] = soften(a[..., 3] > 128, .55)
    inner = Image.new('L', (w, h), 0)                                                       # 볼 선 안쪽의 흰 반사선
    ImageDraw.Draw(inner).line([tuple(q) for q in jaw], fill=255, width=11)
    a[(np.asarray(inner) > 0) & (a[..., :3].min(-1) > 184)] = np.append(skin, 255)
    # 3) 머리 모양대로 뗀다 (곡선 바깥 1px 까지 = 외곽선 두께의 절반)
    t = np.gradient(jaw, axis=0)
    out = jaw + np.stack([-t[:, 1], t[:, 0]], 1) / np.hypot(*t.T)[:, None] * 1.0
    m = Image.new('L', (w * K, h * K), 0)
    ring = [(0, 0), (w, 0)] + D['right'][::-1] + [tuple(q) for q in out[::-1]] + D['left']
    ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in ring], fill=255)
    a[..., 3] *= np.asarray(m.resize((w, h), Image.LANCZOS)) / 255.0
    lab, n = nd.label(a[..., 3] > 12)                                                       # 떨어져 나온 티끌
    a[..., 3] = np.where(lab == np.bincount(lab.ravel())[1:].argmax() + 1, a[..., 3], 0)
    # 4) 턱선 한 줄 — 원화 선 위에 같은 굵기 · 색으로 겹쳐 그려 끊긴 데가 없게 한다
    line = Image.new('L', (w * K, h * K), 0)
    d, c = ImageDraw.Draw(line), curve(D['jaw'], 900) * K
    for k, (x, y) in enumerate(c):
        q = 1.15 * K * min(1, .35 + k / 90, .35 + (len(c) - 1 - k) / 90)
        d.ellipse((x - q, y - q, x + q, y + q), fill=255)
    v = np.asarray(line.resize((w, h), Image.LANCZOS)).astype(np.float32)[..., None] / 255
    a[..., :3] = a[..., :3] * (1 - v) + np.array([62, 28, 20], np.float32) * v
    a[..., 3] = np.maximum(a[..., 3], v[..., 0] * 255)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'), jaw


# 피격 표정(눈 질끈 · 이 악묾) — guard 그림 좌표
# wipe = 피부로 메울 자리(눈 · 입). 눈썹은 원화 그대로 두려고 눈썹 아래 선을 따라 자른다
# eye = (중심x, 중심y, 반폭, 반높이), 첫째가 화면 왼쪽 눈 · mouth = 같은 순서
FACE = {
    'me': dict(eye=[(199, 153, 15, 10), (262, 153, 11, 9)], mouth=(231, 190, 13, 5.5), wipe=[
        [(178, 152), (184, 143), (192, 137.5), (204, 135.5), (214, 139.5), (219, 146), (218, 160), (210, 170), (196, 170), (183, 162)],
        [(245, 158), (246, 148), (252, 140), (262, 135.5), (270, 137.5), (275.5, 146), (275, 158), (270, 167), (258, 169), (249, 165)],
        [(219, 187), (245, 187), (245, 196), (219, 196)]]),
    # t1 · t2 원화는 눈썹이 조금 더 높고 쌍꺼풀 선이 있다
    'me2': dict(eye=[(199, 152, 15, 10), (261, 152, 11, 9)], mouth=(231, 188, 13, 5.5), wipe=[
        [(178.5, 152), (184, 141), (192, 135), (203, 132.5), (211, 131.5), (218, 134.5), (221, 141), (219, 160), (210, 170), (196, 170), (183, 162)],
        [(248, 160), (247, 146), (249, 138), (255, 134.5), (263, 132.5), (271, 135), (276, 146), (274, 159), (267, 168), (258, 169), (250, 166)],
        [(213, 183), (247, 183), (247, 194), (213, 194)]]),
    'opp-a': dict(eye=[(156, 167, 14, 9), (216, 158, 15, 9.5)], mouth=(188, 198, 12, 5), wipe=[
        [(138, 165), (139, 157), (144, 152), (151, 151.5), (160, 157), (170, 162.5), (173, 170), (170, 180), (160, 183), (148, 178)],
        [(195, 160), (202, 153), (210, 146), (220, 141), (230, 142), (237, 149), (237, 162), (228, 172), (215, 174), (203, 168)],
        [(177, 194), (201, 194), (201, 203), (177, 203)]]),
    'rival-a': dict(eye=[(138, 166, 14, 7.5), (201, 154, 15, 8.5)], mouth=(177, 194, 14, 5.5), wipe=[
        [(117, 157), (122, 154.5), (131, 154.5), (141, 157.5), (152, 161), (155, 166), (150, 175), (138, 176), (125, 167)],
        [(176, 161), (184, 152), (195, 145), (206, 140), (219, 138.5), (220, 146), (214, 157), (204, 165), (190, 167), (180, 165)],
        [(157, 191), (180, 185), (196, 181), (198, 190), (189, 202), (172, 203), (160, 198)]]),
    'rival-b': dict(eye=[(148, 169, 14, 8), (213, 160, 16, 9)], mouth=(183, 200, 12, 5), wipe=[
        [(127, 158), (133, 157), (143, 158.5), (157, 161.5), (165, 165), (164, 176), (155, 180), (143, 177), (133, 166)],
        [(190, 163), (194, 157.5), (205, 152), (216, 147.5), (235, 145), (236, 151), (229, 162), (218, 173), (204, 174), (193, 168)],
        [(172, 196), (195, 196), (195, 204), (172, 204)]]),
}


def hurt_face(img, F, dy=0):
    F = {k: [[(x, y + dy) for x, y in q] for q in v] if k == 'wipe' else [(q[0], q[1] + dy) + q[2:] for q in v] if k == 'eye' else (v[0], v[1] + dy) + v[2:] for k, v in F.items()}
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    K = 4
    m = Image.new('L', (W * K, H * K), 0)
    for poly in F['wipe']:
        ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in poly], fill=255)
    m = np.asarray(m.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    # 둘레의 피부색을 부드럽게 번지게 해서 메운다 (선 · 눈동자 색은 섞지 않는다)
    near = (nd.maximum_filter(m, 17) > .02) & (nd.maximum_filter(m, 5) < .02) & (a[..., 3] > 250)
    tone = np.median(a[near][:, :3], 0)                # 피부 톤 셋 모두에서 통하게, 둘레에서 가장 흔한 색을 기준으로 삼는다
    skin = (a[..., 3] > 250) & (np.abs(a[..., :3] - tone).max(-1) < 32) & (nd.maximum_filter(m, 5) < .02)
    w = nd.gaussian_filter(skin.astype(np.float32), 7)
    fill = np.stack([nd.gaussian_filter(a[..., i] * skin, 7) / np.maximum(w, 1e-5) for i in range(3)], -1)
    out = np.dstack([fill, np.clip(nd.gaussian_filter(m, .6) * 255, 0, 255)])
    lay = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').resize((W * K, H * K), Image.BICUBIC)
    d = ImageDraw.Draw(lay)

    def stroke(pts, w, c=(46, 26, 22, 255)):
        pts = [(x * K, y * K) for x, y in pts]
        d.line(pts, fill=c, width=int(w * K), joint='curve')
        for x, y in pts:
            r = w * K / 2
            d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    for i, (cx, cy, rx, ry) in enumerate(F['eye']):
        s = 1 if i == 0 else -1                        # 왼눈 '>' · 오른눈 '<'
        stroke([(cx - s * rx, cy - ry * .8), (cx + s * rx * .8, cy), (cx - s * rx, cy + ry * .8)], 4)
    cx, cy, rx, ry = F['mouth']
    box = [(cx - rx) * K, (cy - ry) * K, (cx + rx) * K, (cy + ry) * K]
    d.rounded_rectangle(box, radius=ry * K, fill=(255, 252, 246, 255), outline=(58, 28, 24, 255), width=int(2.2 * K))
    d.line([(box[0] + 8, cy * K), (box[2] - 8, cy * K)], fill=(150, 124, 118, 255), width=K)
    for t in (-.42, 0, .42):
        d.line([((cx + t * rx) * K, box[1] + 8), ((cx + t * rx) * K, box[3] - 8)], fill=(170, 146, 140, 255), width=K)
    return lay.resize((W, H), Image.LANCZOS)


def front_glove(src, kind):
    """얼굴 앞에 오는 글러브 = 글러브 색 덩어리 + 두께가 고른 외곽선"""
    lum = src[..., :3] @ np.array([.3, .59, .11], np.float32)
    lab, n = nd.label(nd.binary_opening((kind == 1) & (lum > 62), iterations=1))
    big = (np.bincount(lab.ravel()) > 300)[lab] & (lab > 0)
    core = nd.binary_fill_holes(nd.binary_closing(np.pad(big, 8), iterations=5)[8:-8, 8:-8] & (kind == 1) | big)
    ring = nd.binary_dilation(core, iterations=3) & (src[..., 3] > 0)
    return ring, nd.binary_dilation(ring, iterations=3) & ~nd.binary_dilation(core) & ((src[..., :3].max(-1) > 58) | ~ring)          # 둘째는 외곽선이어야 하는데 머리칼 · 볼 색이 묻은 자리


def stack(o, glove, hd, jaw, C, P, pose):
    """상대 한 장 = 몸 → 머리 파츠 → 앞 글러브. 머리 파츠에는 손대지 않는다"""
    chin = P['chin']
    body, front = o.copy(), o.copy()
    body[..., 3] = body[..., 3] * (1 - poly(OLD_HEAD[pose]))      # 원래 있던 머리는 턱선까지 통째로 비운다
    if pose == 'weave':                                # 어깨에서 목으로 내려가는 선
        k = Image.new('L', (W * 4, H * 4), 0)
        ImageDraw.Draw(k).line([(x * 4, y * 4) for x, y in [(209, 227.5), (213, 229.5), (228, 241), (246, 252)]], fill=255, width=9, joint='curve')
        k = np.asarray(k.resize((W, H), Image.LANCZOS)).astype(np.float32)[..., None] / 255
        body[..., :3] = body[..., :3] * (1 - k) + np.array([74, 34, 24], np.float32) * k
        body[..., 3] = np.maximum(body[..., 3], k[..., 0] * 255)
    if pose in SHOULDER:                               # 새 턱이 더 갸름해도 어깨가 비어 보이지 않게 턱 뒤까지 잇는다
        q = SHOULDER[pose]
        k = Image.new('RGBA', (W * 4, H * 4), (0, 0, 0, 0))
        d = ImageDraw.Draw(k)
        tone = tuple(int(v) for v in np.median(o[212:222, 160:178, :3].reshape(-1, 3), 0)) + (255,)
        d.polygon([(x * 4, y * 4) for x, y in q], fill=tone)
        d.line([(x * 4, y * 4) for x, y in q[1:5]], fill=(74, 34, 24, 255), width=8, joint='curve')
        k = np.asarray(k.resize((W, H), Image.LANCZOS)).astype(np.float32)
        v = body[..., 3:] / 255
        body[..., :3] = body[..., :3] * v + k[..., :3] * (1 - v)
        body[..., 3] = np.maximum(body[..., 3], k[..., 3])
    front[..., 3] = np.minimum(soften(glove), np.where(nd.binary_dilation(glove, iterations=2), 255, 0))
    front[..., 3] = np.where(poly(OLD_HEAD[pose]) > .02, front[..., 3], np.minimum(front[..., 3], o[..., 3]))
    body, front = [Image.fromarray(np.clip(z, 0, 255).astype(np.uint8), 'RGBA') for z in (body, front)]
    hide = glove
    if P['face'] == 'r':                               # 상대 얼굴은 왼쪽을 본다 → 몸을 뒤집어 맞춘다
        body, front, hide = body.transpose(Image.FLIP_LEFT_RIGHT), front.transpose(Image.FLIP_LEFT_RIGHT), glove[:, ::-1]
        chin = (W - 1 - chin[0], chin[1])
    s = C['scale']
    hd = hd.resize((round(hd.width * s), round(hd.height * s)), Image.LANCZOS)
    at = (round(chin[0] - C['chin'][0] * s), round(chin[1] - C['chin'][1] * s) + DROP)
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    lay.paste(hd, at)
    pts = jaw * s + np.array(at)
    if P['tilt']:
        lay = lay.rotate(-P['tilt'], Image.BICUBIC, center=chin)
        q = np.radians(P['tilt'])
        d = pts - np.array(chin)
        pts = np.stack([d[:, 0] * np.cos(q) - d[:, 1] * np.sin(q), d[:, 0] * np.sin(q) + d[:, 1] * np.cos(q)], 1) + np.array(chin)
    veil = nd.binary_dilation(hide, iterations=4)
    line = [[round(float(x), 1), round(float(y), 1)] for x, y in pts[::3] if not veil[int(round(y)), int(round(x))]]
    return Image.alpha_composite(Image.alpha_composite(body, lay), front), line


# 몸 원화에 있던 머리 자리(턱선까지) · 턱 뒤로 이어지는 어깨 — 포즈 원화 좌표
OLD_HEAD = {
    'guard': [(0, 0), (W, 0), (W, 178), (283, 178), (276, 181), (275, 193), (262, 204), (245, 212), (232, 215.5), (220, 213), (212, 208), (150, 205), (0, 205)],
    'jab': [(0, 0), (W, 0), (W, 192), (291, 193), (283, 193), (250, 200), (243, 206), (232, 213), (220, 215.5), (210, 213), (200, 209.5), (190, 205), (183, 200), (0, 200)],
    'cross': [(0, 0), (W, 0), (W, 181), (304, 187), (290, 184), (258, 200), (252, 210), (240, 214.5), (233, 215.5), (222, 212), (208, 205.5), (195, 201.5), (0, 201)],
    'weave': [(0, 0), (W, 0), (W, 240), (345, 240), (338, 232), (326, 250), (314, 262), (300, 269), (284, 272), (270, 262), (243, 250), (228, 241), (213, 229.5), (205, 227), (200, 222), (0, 222)],
}
SHOULDER = {'jab': [(180, 212), (188, 204.6), (199, 202), (212, 200), (240, 200), (240, 218), (200, 218)],
            'cross': [(192, 212), (201, 203.4), (212, 201), (225, 199), (254, 199), (254, 218), (212, 218)]}
DROP = 3                                               # 머리를 3px 내려 앉혀 목과의 이음매를 덮는다
JAW = {}


def poly(pts):
    m = Image.new('L', (W * 4, H * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
    return np.asarray(m.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255


def main():
    HEAD = {o: head(o) for o in OPP}
    for pose, P in POSE.items():
        src = load('assets/v932/%s-t2-md.webp' % pose)
        kind, lum = parts(src, P)
        for w, C in WEAR.items():
            o, tm = trims(tint(src, kind, lum, C), kind, C)
            o[..., 3] = np.where((kind > 0) | tm, o[..., 3], 0)
            save(o, 'wear-%s-%s' % (w, pose), 80)
        glove, smudge = front_glove(src, kind)
        for name, C in OPP.items():
            o, _ = trims(tint(src, kind, lum, C), kind, C, True)
            o[..., :3] = np.where((smudge & (poly(OLD_HEAD[pose]) > .5))[..., None], np.array(C['glove'], np.float32) * .16, o[..., :3])
            out, line = stack(o, glove, *HEAD[name], C, P, pose)
            save(np.asarray(out).astype(np.float32), '%s-%s' % (name, pose))
            JAW['%s-%s' % (name, pose)] = line
    flush()
    for name in OPP:
        h = np.asarray(hurt_face(Image.open(os.path.join(OUT, name + '-guard.webp')), FACE[name], DROP)).astype(np.float32)
        keep = np.ones((H, W), bool)                   # 턱선 둘레 2px 는 표정이 덮지 않는다
        for x, y in JAW[name + '-guard']:
            keep[int(round(y)), int(round(x))] = False
        h[..., 3] = np.where(nd.distance_transform_edt(keep) < 2.6, 0, h[..., 3])
        save(h, 'hurt-' + name, 86)
    for w in ('base', 't1', 't2'):
        for t in ('lt', 'md', 'dk'):
            save(np.asarray(hurt_face(Image.open(os.path.join(ROOT, 'assets/v932/guard-%s-%s.webp' % (w, t))), FACE['me' if w == 'base' else 'me2'])).astype(np.float32), 'hurt-%s-%s' % (w, t), 86)
    flush()
    json.dump(JAW, open(os.path.join(ROOT, 'tests', 'e2e', 'v940-jaw.json'), 'w'))      # v940.test.mjs 가 턱선이 이어졌는지 본다
    n = sorted(os.listdir(OUT))
    print(len(n), 'files', sum(os.path.getsize(os.path.join(OUT, f)) for f in n), 'bytes')


if __name__ == '__main__':
    main()
