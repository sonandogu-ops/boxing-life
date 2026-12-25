#!/usr/bin/env python3
"""v9.40 — 시합 포즈 그림 만들기 (저장소에 이미 있는 원화만 쓴다. 외부 그림 0)

재료  assets/v932/{guard,jab,cross,weave}-t2-md.webp (파란 탱크 포즈 원화) · assets/opp-a|rival-a|rival-b.png (상대 원화)
결과  assets/v940/fight/{opp-a,rival-a,rival-b}-{guard,jab,cross,weave}.webp  상대 포즈 (모두 왼쪽 = 플레이어를 본다)
      assets/v940/fight/wear-{t3,t4,t5,s1,s2,s3,s4}-{guard,jab,cross,weave}.webp  포즈 원화가 없던 의상의 링 경기복(옷만, 투명)
      assets/v940/fight/hurt-*.webp  맞았을 때 얼굴(눈 질끈 · 이 악묾, guard 그림 위에 겹친다)
필요  pillow · numpy · scipy   사용  python3 tools/v940-art.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'v940', 'fight')
os.makedirs(OUT, exist_ok=True)
W, H = 415, 600

# 포즈별: 바라보는 쪽 · 글러브가 있는 상자들 · 턱 · 머리를 지우는 높이 · 허리선(y = a + b*(x-x0))
POSE = {
    'guard': dict(face='r', glove=[(130, 185, 224, 302), (262, 176, 338, 290)], chin=(230, 213), cut=206, waist=(338, 0, 0), tilt=0),
    'jab':   dict(face='l', glove=[(0, 185, 120, 262), (232, 183, 322, 300)], chin=(209, 212), cut=200, waist=(338, 0, 0), tilt=0),
    'cross': dict(face='l', glove=[(0, 185, 122, 262), (251, 178, 342, 296)], chin=(231, 215), cut=202, waist=(338, 0, 0), tilt=0),
    'weave': dict(face='r', glove=[(190, 240, 288, 340), (302, 240, 372, 344)], chin=(292, 268), cut=224, waist=(330, 138, .3), tilt=-7),
}
# 상대: 얼굴 오려내는 선 · 턱 · 크기 · 색(글러브/상의/하의/신발/흰 줄)
OPP = {
    'opp-a': dict(jaw=[(0, 0), (255, 0), (255, 120), (222, 150), (206, 184), (190, 197), (178, 194), (156, 215), (127, 228), (101, 214), (99, 206), (62, 193), (54, 172), (22, 165), (0, 120)],
                  chin=(125, 226), scale=.9, glove=(28, 128, 104), top=(226, 118, 34), short=(20, 92, 66), shoe=(26, 104, 84), trim=None),
    'rival-a': dict(jaw=[(0, 0), (236, 0), (236, 110), (197, 118), (190, 152), (166, 157), (156, 180), (140, 191), (118, 198), (94, 193), (66, 172), (46, 140), (0, 118)],
                    chin=(117, 197), scale=1.02, glove=(38, 62, 150), top=(30, 42, 72), short=(40, 40, 48), shoe=(44, 44, 52), trim=None),
    'rival-b': dict(jaw=[(0, 0), (243, 0), (243, 120), (214, 130), (206, 168), (186, 174), (182, 186), (172, 190), (152, 203), (124, 214), (104, 211), (92, 201), (77, 186), (56, 178), (44, 142), (0, 130)],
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
    waist = P['waist'][0] + P['waist'][2] * (xx - P['waist'][1])
    kind = np.zeros((H, W), np.uint8)
    for i, sl in enumerate(nd.find_objects(lab), 1):
        m = lab[sl] == i
        cy = nd.center_of_mass(m)
        y, x = cy[0] + sl[0].start, cy[1] + sl[1].start
        hit = any(sl[1].start >= g[0] - 1 and sl[1].stop <= g[2] + 2 and sl[0].start >= g[1] - 1 and sl[0].stop <= g[3] + 2 for g in P['glove'])
        kind[sl][m] = 1 if hit else 4 if y > 490 else 3 if y > waist[int(y), int(x)] else 2
    # 외곽선 같은 어두운 파랑은 가장 가까운 조각을 따른다
    idx = nd.distance_transform_edt(kind == 0, return_indices=True)[1]
    near = kind[tuple(idx)]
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


def trims(a, kind, C):
    """상의 · 하의 옆의 흰 줄"""
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    white = (a[..., 3] > 60) & (mx > (96 if C.get("trim") else 150)) & (mx - mn < 42)
    yy = np.mgrid[0:H, 0:W][0]
    white &= (yy > 212) & (yy < 452)
    lab, n = nd.label(white)
    keep = np.isin(lab, [i for i in range(1, n + 1) if (lab == i).sum() > 12])
    near = nd.distance_transform_edt(~((kind == 2) | (kind == 3))) < 14
    m = white & keep & near & (kind == 0)
    o = a.copy()
    if C.get('trim'):
        v = (mx / 240)[..., None]
        o[..., :3] = np.where(m[..., None], np.clip(v * np.array(C['trim'], np.float32), 0, 255), o[..., :3])
    return o, m


def save(a, name, q=84):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6, exact=False)


def head(o):
    D = OPP[o]
    im = Image.open(os.path.join(ROOT, 'assets', o + '.png')).convert('RGBA')
    m = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in D['jaw']], fill=255)
    m = m.resize(im.size, Image.LANCZOS)
    a = np.asarray(im).astype(np.float32).copy()
    k = np.asarray(m) / 255.0
    # 글러브에 가려 있던 턱 자리는 원화에 선이 없다 → 잘린 가장자리에만 외곽선을 긋는다
    solid = nd.binary_erosion(a[..., 3] > 200, iterations=3)
    edge = nd.distance_transform_edt(k > .5)
    line = np.clip(3.2 - edge, 0, 1) * (k > .02) * solid
    yy = np.mgrid[0:a.shape[0], 0:a.shape[1]][0]
    line = nd.gaussian_filter((line * (yy > 120)).astype(np.float32), .5)[..., None]
    a[..., :3] = a[..., :3] * (1 - line) + np.array([66, 34, 24], np.float32) * line
    a[..., 3] *= k
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


# 피격 표정(눈 질끈 · 이 악묾) — guard 그림 좌표. eye = (중심x, 중심y, 반폭, 반높이), 첫째가 화면 왼쪽 눈
FACE = {
    'me': dict(eye=[(202, 151, 24, 19), (262, 151, 18, 18)], mouth=(231, 187, 16, 6), brow=[]),
    'opp-a': dict(eye=[(157, 163, 21, 17), (215, 157, 20, 17)], mouth=(188, 197, 15, 6), brow=[]),
    'rival-a': dict(eye=[(141, 163, 19, 12), (201, 154, 21, 14)], mouth=(180, 194, 19, 7), brow=[((116, 142), (152, 160)), ((165, 153), (211, 129))]),
    'rival-b': dict(eye=[(150, 164, 21, 13), (212, 159, 23, 14)], mouth=(183, 199, 14, 5), brow=[((124, 148), (160, 162)), ((177, 159), (226, 137))]),
}


def hurt_face(img, F):
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    out = np.zeros_like(a)
    for cx, cy, rx, ry in F['eye'] + [F['mouth'][:2] + (F['mouth'][2] + 6, F['mouth'][3] + 3)]:
        d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
        around = (d > 1.0) & (d < 1.9) & (yy > cy)
        px = a[around][:, :3]
        px = px[px.sum(1) > np.percentile(px.sum(1), 45)]
        m = np.clip((1.18 - np.sqrt(d)) * 7, 0, 1)
        out[..., :3] = np.where(m[..., None] > 0, np.median(px, 0), out[..., :3])
        out[..., 3] = np.maximum(out[..., 3], m * 255)
    K = 4
    lay = Image.fromarray(out.astype(np.uint8), 'RGBA').resize((W * K, H * K), Image.BICUBIC)
    d = ImageDraw.Draw(lay)

    def stroke(pts, w, c=(46, 26, 22, 255)):
        pts = [(x * K, y * K) for x, y in pts]
        d.line(pts, fill=c, width=int(w * K), joint='curve')
        for x, y in pts:
            r = w * K / 2
            d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    for i, (cx, cy, rx, ry) in enumerate(F['eye']):
        s = 1 if i == 0 else -1                        # 왼눈 '>' · 오른눈 '<'
        w = rx * .72
        stroke([(cx - s * w, cy - ry * .42), (cx + s * w * .8, cy + ry * .12), (cx - s * w, cy + ry * .62)], 4.4)
    for p, q in F['brow']:
        stroke([p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 1), q], 6)
    cx, cy, rx, ry = F['mouth']
    box = [(cx - rx) * K, (cy - ry) * K, (cx + rx) * K, (cy + ry) * K]
    d.rounded_rectangle(box, radius=ry * K, fill=(255, 252, 246, 255), outline=(58, 28, 24, 255), width=int(2.4 * K))
    d.line([(box[0] + 8, cy * K), (box[2] - 8, cy * K)], fill=(120, 92, 88, 255), width=int(1.2 * K))
    for t in (-.45, 0, .45):
        d.line([((cx + t * rx) * K, box[1] + 8), ((cx + t * rx) * K, box[3] - 8)], fill=(150, 124, 118, 255), width=int(1 * K))
    return lay.resize((W, H), Image.LANCZOS)


def main():
    for pose, P in POSE.items():
        src = load('assets/v932/%s-t2-md.webp' % pose)
        kind, lum = parts(src, P)
        for w, C in WEAR.items():
            o, tm = trims(tint(src, kind, lum, C), kind, C)
            o[..., 3] = np.where((kind > 0) | tm, o[..., 3], 0)
            save(o, 'wear-%s-%s' % (w, pose), 80)
        glove = nd.binary_dilation(kind == 1, iterations=3) & (src[..., 3] > 0)
        for name, C in OPP.items():
            o, _ = trims(tint(src, kind, lum, C), kind, C)
            body = o.copy()
            yy, xx = np.mgrid[0:H, 0:W]
            gone = (yy < P['cut'])
            if pose == 'weave':
                gone |= (yy < 252) & (xx > 214)
                gone |= (yy < 246) & (xx > 330)
            body[..., 3] = np.where(gone & ~glove, 0, body[..., 3])
            front = o.copy()
            front[..., 3] = np.where(glove, front[..., 3], 0)
            body, front = [Image.fromarray(np.clip(z, 0, 255).astype(np.uint8), 'RGBA') for z in (body, front)]
            chin = P['chin']
            if P['face'] == 'r':                       # 상대 얼굴은 왼쪽을 본다 → 몸을 뒤집어 맞춘다
                body, front = body.transpose(Image.FLIP_LEFT_RIGHT), front.transpose(Image.FLIP_LEFT_RIGHT)
                chin = (W - 1 - chin[0], chin[1])
            hd, s = head(name), C['scale']
            hd = hd.resize((round(hd.width * s), round(hd.height * s)), Image.LANCZOS)
            cx, cy = C['chin'][0] * s, C['chin'][1] * s
            lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            lay.paste(hd, (round(chin[0] - cx), round(chin[1] - cy)))
            if P['tilt']:
                lay = lay.rotate(-P['tilt'], Image.BICUBIC, center=chin)
            out = Image.alpha_composite(Image.alpha_composite(body, lay), front)
            save(np.asarray(out).astype(np.float32), '%s-%s' % (name, pose))
    for name in OPP:
        save(np.asarray(hurt_face(Image.open(os.path.join(OUT, name + '-guard.webp')), FACE[name])).astype(np.float32), 'hurt-' + name, 86)
    for w in ('base', 't1', 't2'):
        for t in ('lt', 'md', 'dk'):
            save(np.asarray(hurt_face(Image.open(os.path.join(ROOT, 'assets/v932/guard-%s-%s.webp' % (w, t))), FACE['me'])).astype(np.float32), 'hurt-%s-%s' % (w, t), 86)
    n = sorted(os.listdir(OUT))
    print(len(n), 'files', sum(os.path.getsize(os.path.join(OUT, f)) for f in n), 'bytes')


if __name__ == '__main__':
    main()
