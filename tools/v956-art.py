#!/usr/bin/env python3
"""v9.56 시합 4포즈 헤드 마스크(포즈×의상 12장) + 헤드 오버레이 좌표 생성.

- 기존 v9.32 포즈 원화(415×600)에 구워진 옛 머리(h0/e1)를 마스크로 가리고, 바로 아래층에
  assets/v932-parts/head-{tone}-h{h}-e{e}.webp (241×224) 를 포즈·의상별 변환으로 겹쳐 그린다.
- 레이어 순서: head(아래) → 포즈 스프라이트(위, 마스크로 옛 머리만 가림) → 그래서 앞에 있는
  글러브·맨손은 새 머리 위에 그대로 남는다.
"""
import cv2, numpy as np, json, os, sys
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = REPO + '/assets/v932/'
PARTS = REPO + '/assets/v932-parts/'
OUT = REPO + '/assets/v956/'

ANCHOR = (120.5, 110.0)   # 회전·확대 중심 (헤드 파츠 241×224 좌표)
TONES = ['lt', 'md', 'dk']; OUTFITS = ['base', 't1', 't2']; POSES = ['guard', 'jab', 'cross', 'weave']

# 앞 세션 실측 → 실루엣 매칭 정밀화 결과 (scale, angle, offx, offy): sprite = R·s·(p-A) + A + off
FIT = {
    ('guard', 'base'): (1.000, 0.0, 94, 1), ('guard', 't1'): (1.000, 0.0, 94, 0), ('guard', 't2'): (1.000, -0.4, 94, 1),
    ('jab', 'base'): (1.000, -0.6, 94, 1), ('jab', 't1'): (0.997, -5.4, 110, 3), ('jab', 't2'): (0.986, -4.2, 113, 2),
    ('cross', 'base'): (0.986, -6.6, 96, 1), ('cross', 't1'): (1.006, -5.0, 105, 2), ('cross', 't2'): (0.970, -6.0, 130, 2),
    ('weave', 'base'): (1.004, 8.2, 37, 81), ('weave', 't1'): (1.006, 9.8, 40, 44), ('weave', 't2'): (0.974, -19.2, 166, 61),
}
ZONE = {
    'guard': [(90, 0), (360, 0), (360, 230), (90, 230)],
    'jab': [(85, 0), (360, 0), (360, 235), (85, 235)],
    'cross': [(85, 0), (360, 0), (360, 235), (85, 235)],
    'weave': [(20, 20), (410, 20), (410, 340), (20, 340)],
}

def rgba(path): return np.array(Image.open(path).convert('RGBA'))

_alphas = [rgba(PARTS + 'head-%s-h%d-e%d.webp' % (t, h, e))[:, :, 3] for t in TONES for h in range(5) for e in range(2)]
U_ALPHA = np.max(np.stack(_alphas), axis=0)   # 30조합 합집합 실루엣 (가장 큰 머리 모양 = h0/h2/h4)

def M_of(s, ang, offx, offy):
    M = cv2.getRotationMatrix2D(ANCHOR, ang, s); M[0, 2] += offx; M[1, 2] += offy
    return M

def N_mask(pose, o):
    s, a, x, y = FIT[(pose, o)]
    return cv2.warpAffine(U_ALPHA.astype(np.float32) / 255.0, M_of(s, a, x, y), (415, 600), flags=cv2.INTER_LINEAR) > 0.06

def glove_core(im):
    rgb = im[:, :, :3].astype(int); R, G, B = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    a = im[:, :, 3] > 100
    red = a & (R > 85) & (R - G > 45) & (R - B > 45) & (G < 125) & (B < 125)
    blue = a & (B > 80) & (B - R > 35) & (B - G > 12)
    m = (red | blue).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= 700: keep[lab == i] = 255
    # 작고 바깥과 안 닿는 구멍(글러브 하이라이트)만 메운다
    inv = (keep == 0).astype(np.uint8)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    h, w = keep.shape
    holes = np.zeros_like(keep)
    for i in range(1, n2):
        x, y, ww, hh, area = st2[i]
        if x == 0 or y == 0 or x + ww >= w or y + hh >= h: continue
        if area <= 350: holes[lab2 == i] = 255
    return keep | holes

def hand_core(im, N):
    rgb = im[:, :, :3].astype(int); R, G, B = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    a = im[:, :, 3] > 100
    skin = (a & (R > 185) & (G > 135) & (G < 230) & (B > 90) & (B < 200) & ((R - G) > 15) & ((G - B) > 15)).astype(np.uint8)
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(skin, 8)
    core = np.zeros(im.shape[:2], np.uint8)
    for i in range(1, n):
        area = st[i, cv2.CC_STAT_AREA]
        if area < 300: continue
        ov = ((lab == i) & N).sum()
        if ov < 0.6 * area: core[lab == i] = 255
    return core

def protect(im, N, o):
    a = im[:, :, 3] > 100
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2GRAY)
    dark = ((a) & (g < 140)).astype(np.uint8) * 255
    thick = cv2.dilate(cv2.erode(dark, np.ones((9, 9), np.uint8)), np.ones((9, 9), np.uint8))
    core = glove_core(im) if o in ('t1', 't2') else hand_core(im, N)
    core = cv2.dilate(core, np.ones((2, 2), np.uint8))
    adj = cv2.dilate(core, np.ones((5, 5), np.uint8))
    outline = ((adj > 0) & (dark > 0) & (thick == 0)).astype(np.uint8) * 255
    return core | outline

def hair_blob(im, thr=95):
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2GRAY)
    m = ((im[:, :, 3] > 128) & (g < thr)).astype(np.uint8); m[340:, :] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n < 2: return m
    i = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); return (lab == i).astype(np.uint8)

def build(pose, o, tone='md'):
    f = FIT[(pose, o)]; s, ang, offx, offy = f
    im = rgba(SRC + '%s-%s-%s.webp' % (pose, o, tone))
    N = N_mask(pose, o)
    G = protect(im, N, o) > 0
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2GRAY)
    dt = cv2.distanceTransform((~N).astype(np.uint8), cv2.DIST_L2, 5)
    Pm = G
    yy0 = np.arange(im.shape[0])[:, None]
    HAIRY = {'guard': 190, 'jab': 200, 'cross': 200, 'weave': 248}[pose]   # 이 높이 위에만 옛 머리카락 잔가시가 있다 — 턱 아래 후드 주름은 건드리지 않는다
    under = yy0 < HAIRY
    cand = under & (im[:, :, 3] > 40) & (g < 100) & (~N) & (~Pm) & (dt <= 14)
    grow = cv2.dilate(cand.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    fringe = cand | (under & grow & (im[:, :, 3] > 40) & (g < 175) & (~N) & (~Pm) & (dt <= 16))
    # 옛 얼굴 피부(귀·턱 끝)가 새 머리 실루엣 밖으로 남는 부분 — 피부 성분 중 머리와 겹치는 것만 지운다
    rgb = im[:, :, :3].astype(int); R, Gc, B = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    skin = ((im[:, :, 3] > 60) & (R > 150) & (Gc > 85) & (Gc < 240) & (B > 55) & (B < 225) & ((R - Gc) > 6) & ((Gc - B) > 4)).astype(np.uint8)
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    ns, labs, sts, _ = cv2.connectedComponentsWithStats(skin, 8)
    if ns > 1:
        ov = [int(((labs == i) & N).sum()) for i in range(1, ns)]
        fi = 1 + int(np.argmax(ov))
        sel = np.zeros(im.shape[:2], bool)
        for i in range(1, ns):
            if sts[i, cv2.CC_STAT_AREA] < 30: continue
            if i == fi or (o in ('t1', 't2') and ov[i - 1] > 0): sel |= (labs == i)
            elif o == 'base' and sts[i, cv2.CC_STAT_AREA] < 700 and ov[i - 1] > 0: sel |= (labs == i)
        gcore = (glove_core(im) > 0) if o in ('t1', 't2') else (G if False else np.zeros(im.shape[:2], bool))
        sk_ok = ~N & ~gcore
        sk_out = sel & sk_ok
        grow2 = cv2.dilate(sk_out.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        force = sk_out | (grow2 & (skin > 0) & sk_ok)
    # 후드 안쪽 그림자(회색 조각)가 새 머리 옆에 ragged 로 남는 것 정리 — 머리 실루엣 10px 안의 중간 회색만
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    yy = np.arange(im.shape[0])[:, None]
    hood_in = (yy < HAIRY) & (im[:, :, 3] > 60) & (~N) & (~G) & (dt <= 17) & (sat <= 26) & (g >= 95) & (g <= 178)   # 머리 높이에서만 — 가슴·후드 주름은 건드리지 않는다
    fringe = fringe | hood_in | force
    erase = (((N | fringe) & ~G) | force | hood_in)
    keep = (~erase).astype(np.uint8) * 255
    return {'im': im, 'N': N, 'G': G, 'fringe': fringe, 'erase': erase, 'keep': keep, 'f': f}

def decode_mask(buf, shape):
    a = np.frombuffer(buf, np.uint8); return cv2.imdecode(a, cv2.IMREAD_UNCHANGED)

def composite(pose, o, tone, h, e, d=None):
    d = d or build(pose, o, tone)
    im = d['im']; s, ang, offx, offy = d['f']
    head = rgba(PARTS + 'head-%s-h%d-e%d.webp' % (tone, h, e))
    pf = head.astype(np.float32) / 255.0; pm = pf.copy(); pm[:, :, :3] *= pm[:, :, 3:4]
    wh = cv2.warpAffine(pm, M_of(s, ang, offx, offy), (415, 600), flags=cv2.INTER_LANCZOS4, borderValue=(0, 0, 0, 0))
    wh = np.clip(wh, 0, 1)
    sp = im.astype(np.float32) / 255.0
    sa = (sp[:, :, 3] * (d['keep'] > 0))[:, :, None]
    ha = wh[:, :, 3:4]
    rgb = sp[:, :, :3] * sa + wh[:, :, :3] * (1 - sa)
    alpha = sa + ha * (1 - sa)
    out = (np.clip(np.concatenate([rgb, alpha], axis=2), 0, 1) * 255).astype(np.uint8)
    return out

if __name__ == '__main__':
    # 사용: python3 tools/v956-art.py write  → assets/v956/mask-{pose}-{base}.webp 12장 생성
    if len(sys.argv) > 1 and sys.argv[1] == 'write':
        os.makedirs(OUT, exist_ok=True)
        meta = {}
        tot = 0
        for pose in POSES:
            for o in OUTFITS:
                d = build(pose, o, 'md')
                m = np.zeros((600, 415, 4), np.uint8); m[:, :, :3] = 255; m[:, :, 3] = d['keep']
                p = OUT + 'mask-%s-%s.webp' % (pose, o)
                Image.fromarray(m, 'RGBA').save(p, 'WEBP', lossless=True, method=6)
                sz = os.path.getsize(p); tot += sz
                s, ang, offx, offy = d['f']
                meta['%s|%s' % (pose, o)] = {'scale': s, 'angle': ang, 'offx': offx, 'offy': offy, 'bytes': sz}
        print(json.dumps(meta, indent=1)); print('total', tot)
