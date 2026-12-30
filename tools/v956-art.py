#!/usr/bin/env python3
"""v9.56 시합 4포즈 헤드 마스크(포즈×의상 12장) + 헤드 오버레이 좌표 생성.

- 기존 v9.32 포즈 원화(415×600)에 구워진 옛 머리(h0/e1)를 마스크로 가리고, 바로 아래층에
  assets/v932-parts/head-{tone}-h{h}-e{e}.webp (241×224) 를 포즈·의상별 변환으로 겹쳐 그린다.
- 레이어 순서: head(아래) → 포즈 스프라이트(위, 마스크로 옛 머리만 가림) → 그래서 앞에 있는
  글러브·맨손은 새 머리 위에 그대로 남는다.

[2026-12-31 정밀 보정 (PR #53 후속)]
- 좌표(FIT): 옛 머리에 구워진 h0/e1 과 헤드 파츠 head-md-h0-e1 를 ECC(눈·입 등 얼굴 특징)로
  재정합 → 머리가 후드 목깃 위에 정확히 앉는다. **주의: CSS rotate(θ) = cv2 회전(−θ)** (부호 반대).
- 마스크: 헤드 파츠 실루엣 전체(옛 N) · 회색 후드 조각(hood_in) · 피부 덩어리(force)를 통째로 지우던
  방식을 버리고, ① 새 헤드의 머리/얼굴 영역(옷깃 회색 제외) ∪ ② 그 밖에 남는 옛 머리(헤어·얼굴·귀)
  분할만 지운다. → 후드·민소매 팔·맨손이 지워지던 구멍(배경 비침) 제거, 옛 머리카락 잔가시 제거.
- 새 머리가 덮지 못하는 자리 중 몸통에 맞닿은 따뜻한 피부색(옛 목·턱 그림자)은 지우지 않고 목으로 남긴다.
- 글러브 보호: 빨간 글러브 색 규칙을 강화(그림자 진 귀·피부를 글러브로 오인하던 문제 수정).
"""
import cv2, numpy as np, json, os, sys
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = REPO + '/assets/v932/'
PARTS = REPO + '/assets/v932-parts/'
OUT = REPO + '/assets/v956/'

ANCHOR = (120.5, 110.0)   # 회전·확대 중심 (헤드 파츠 241×224 좌표)
TONES = ['lt', 'md', 'dk']; OUTFITS = ['base', 't1', 't2']; POSES = ['guard', 'jab', 'cross', 'weave']

# ECC 재정합 결과 (scale, angle, offx, offy) — cv2 회전 규약(양수 = 반시계), sprite = R·s·(p-A) + A + off
# CSS 에서는 rotate(-angle) 로 쓴다 (tools/v956.css · v956.js FIT 참고).
FIT = {
    ('guard', 'base'): (1.000, 0.00, 93.7, 1.0), ('guard', 't1'): (1.000, 0.00, 93.7, 0.1), ('guard', 't2'): (1.000, 0.00, 93.8, 0.9),
    ('jab', 'base'): (1.000, -0.2, 94.4, 0.3), ('jab', 't1'): (0.997, -8.28, 129.3, -10.2), ('jab', 't2'): (0.986, -7.8, 134.3, -9.6),
    ('cross', 'base'): (0.986, -10.6, 122.7, -15.3), ('cross', 't1'): (1.006, -5.96, 117.6, -7.5), ('cross', 't2'): (0.970, -9.59, 155.9, -8.7),
    ('weave', 'base'): (1.004, 7.55, 28.2, 99.3), ('weave', 't1'): (1.006, 4.71, 41.8, 60.2), ('weave', 't2'): (0.974, -17.04, 207.1, 39.9),
}


def rgba(path): return np.array(Image.open(path).convert('RGBA'))

_alphas = [rgba(PARTS + 'head-%s-h%d-e%d.webp' % (t, h, e))[:, :, 3] for t in TONES for h in range(5) for e in range(2)]
U_ALPHA = np.max(np.stack(_alphas), axis=0).astype(np.float32) / 255.0   # 30조합 합집합 실루엣


def M_of(s, ang, offx, offy):
    M = cv2.getRotationMatrix2D(ANCHOR, ang, s); M[0, 2] += offx; M[1, 2] += offy
    return M


# --------------------------------------------------------------------------- 글러브·맨손 보호
def glove_core(im):
    """빨간/파란 글러브 코어. 그림자 진 피부(귀 등)를 빨간 글러브로 오인하지 않게 채도 비율로 판정."""
    rgb = im[:, :, :3].astype(int); R, G, B = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    a = im[:, :, 3] > 100
    red = a & (R > 95) & ((R - G) > 0.42 * R) & ((R - B) > 0.42 * R) & (G < 120) & (B < 120)
    blue = a & (B > 85) & ((B - R) > 0.35 * B) & ((B - G) > 0.10 * B) & (R < 120)
    m = (red | blue).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= 700: keep[lab == i] = 255
    inv = (keep == 0).astype(np.uint8)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    h, w = keep.shape
    holes = np.zeros_like(keep)
    for i in range(1, n2):
        x, y, ww, hh, area = st2[i]
        if x == 0 or y == 0 or x + ww >= w or y + hh >= h: continue
        if area <= 350: holes[lab2 == i] = 255
    return keep | holes


def hand_core(im, core):
    rgb = im[:, :, :3].astype(int); R, G, B = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    a = im[:, :, 3] > 100
    skin = (a & (R > 185) & (G > 135) & (G < 230) & (B > 90) & (B < 200) & ((R - G) > 15) & ((G - B) > 15)).astype(np.uint8)
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(skin, 8)
    corem = np.zeros(im.shape[:2], np.uint8)
    for i in range(1, n):
        area = st[i, cv2.CC_STAT_AREA]
        if area < 300: continue
        ov = ((lab == i) & core).sum()
        if ov < 0.5 * area: corem[lab == i] = 255
    return corem


def protect(im, core, o):
    """스프라이트 위에 남겨야 하는 앞의 글러브/맨손 + 그 얇은 검은 테두리."""
    a = im[:, :, 3] > 100
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2GRAY)
    dark = (a & (g < 140)).astype(np.uint8) * 255
    corem = glove_core(im) if o in ('t1', 't2') else hand_core(im, core)
    corem = cv2.dilate(corem, np.ones((3, 3), np.uint8))
    adj = cv2.dilate(corem, np.ones((5, 5), np.uint8))
    thick = cv2.dilate(cv2.erode(dark, np.ones((9, 9), np.uint8)), np.ones((9, 9), np.uint8))
    outline = ((adj > 0) & (dark > 0) & (thick == 0)).astype(np.uint8) * 255
    return (corem | outline) > 0


def classify(im):
    rgb = im[:, :, :3].astype(int); R, Gc, B = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    a = im[:, :, 3] > 60
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2GRAY).astype(int)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    skin = a & (R > 140) & (Gc > 80) & (Gc < 240) & (B > 50) & (B < 225) & ((R - Gc) > 8) & ((Gc - B) > 5)
    hair = a & (g < 120) & (sat < 75)
    return skin, hair


def warp_head(pose_o):
    s, ang, ox, oy = pose_o
    ref = rgba(PARTS + 'head-md-h0-e1.webp').astype(np.float32) / 255.0
    hd = cv2.warpAffine(ref, M_of(s, ang, ox, oy), (415, 600), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    hda = hd[:, :, 3]
    prem = hd[:, :, :3] * hda[:, :, None]
    rgbh = np.where(hda[:, :, None] > 0.05, prem / np.maximum(hda[:, :, None], 1e-3), 0)
    return hda, rgbh


def seg_old_head(im, pose_o, o):
    """스프라이트에 구워진 옛 머리(헤어·얼굴·귀) 영역 — 헤드 파츠 실루엣을 시드로 연결된 덩어리만."""
    h, w = im.shape[:2]; s, ang, ox, oy = pose_o
    hda, _ = warp_head(pose_o)
    core = hda > 0.5
    G = protect(im, core, o)
    skin, hair = classify(im)
    seed = core & (skin | hair) & (~G)
    dark = (hair & ~G).astype(np.uint8)
    dark_op = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))   # 얇은 후드 윤곽선 번짐 방지
    cand = ((skin & ~G) | (dark_op > 0)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(cand, 8)
    keep = np.zeros((h, w), bool)
    for i in range(1, n):
        if int(((lab == i) & seed).sum()) >= 40: keep |= (lab == i)
    m = (keep | seed).astype(np.uint8)
    if m.any():
        ys0, xs0 = np.where(m > 0)
        bx0, bx1, by0, by1 = xs0.min() - 10, xs0.max() + 10, ys0.min() - 6, ys0.max() + 14
        zone = np.zeros((h, w), bool); zone[max(0, by0):by1, max(0, bx0):bx1] = True
        grow = skin & (~G) & zone
        for _ in range(6):   # 얼굴 가장자리·귀·턱끝 피부 잇기
            m2 = m | (grow & (cv2.dilate(m, np.ones((7, 7), np.uint8)) > 0)).astype(np.uint8)
            if (m2 == m).all(): break
            m = m2
        n3, lab3, st3, _ = cv2.connectedComponentsWithStats(m, 8)
        if n3 > 2:
            best = 1 + int(np.argmax(st3[1:, cv2.CC_STAT_AREA])); m = (lab3 == best).astype(np.uint8)
    # 옛 머리카락 잔가시: 주 덩어리 12px 이내의 어두운 머리카락 조각도 함께
    main_d = cv2.dilate(m, np.ones((7, 7), np.uint8)) > 0
    near_m = cv2.dilate(m, np.ones((25, 25), np.uint8)) > 0
    fr = (hair & (~G) & near_m & (im[:, :, 3] > 40)).astype(np.uint8)
    nf, labf, stf, _ = cv2.connectedComponentsWithStats(fr, 8)
    add = np.zeros_like(m)
    for i in range(1, nf):
        comp = labf == i
        if (comp & main_d).any() or stf[i, cv2.CC_STAT_AREA] >= 40: add |= comp.astype(np.uint8)
    m = (m | add).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # 헤어 내부의 작은 구멍(눈 흰자·하이라이트)만 채운다 — 회색 옷 조각은 채우지 않는다
    inv = (m == 0).astype(np.uint8)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    rgb_int = im[:, :, :3].astype(int)
    g_int = rgb_int.mean(axis=2)
    for i in range(1, n2):
        x, y, ww, hh, area = st2[i]
        if x == 0 or y == 0 or x + ww >= w or y + hh >= h: continue
        comp = lab2 == i
        mr = rgb_int[comp]
        bright = g_int[comp].mean() > 190
        warmish = (mr[:, 0] - mr[:, 2]).mean() >= 12
        if area <= 160 and (bright or warmish): m[comp] = 1
    sel = (m > 0) & (~G)
    # 지운 머리 테두리의 반투명 어두운 안티앨리어싱 잔여를 마저 쓸어 낸다
    a_all = im[:, :, 3]
    near = cv2.dilate(sel.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    g_all = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2GRAY).astype(int)
    sat_all = im[:, :, :3].astype(int).max(axis=2) - im[:, :, :3].astype(int).min(axis=2)
    sel = sel | (near & (~sel) & (~G) & (a_all > 0) & (a_all < 250) & (g_all < 150) & (sat_all < 80))
    # 새 머리가 덮지 못하는 자리 중 몸통에 맞닿은 따뜻한 피부(옛 목·턱 그림자)는 목으로 남긴다
    cov = cv2.warpAffine(U_ALPHA, M_of(s, ang, ox, oy), (w, h), flags=cv2.INTER_LINEAR) > 0.08
    body = (im[:, :, 3] > 60) & (~sel)
    near_body = cv2.dilate(body.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    rgb_int = im[:, :, :3].astype(int)
    warm = ((rgb_int[:, :, 0] - rgb_int[:, :, 2]) >= 12) & (rgb_int[:, :, 0] > rgb_int[:, :, 1]) & (rgb_int[:, :, 1] >= rgb_int[:, :, 2])
    sel = sel & (~(sel & (~cov) & near_body & warm))
    return sel, G


def build(pose, o, tone='md'):
    s, ang, ox, oy = FIT[(pose, o)]
    im = rgba(SRC + '%s-%s-%s.webp' % (pose, o, tone))
    h, w = im.shape[:2]
    M = M_of(s, ang, ox, oy)
    # ① 새 헤드 파츠가 덮는 '머리/얼굴' 영역 (옷깃 쪽 회색 조각은 빼고 — 스프라이트가 그린 옷을 남긴다)
    hda, rgbh = warp_head((s, ang, ox, oy))
    sat_h = rgbh.max(axis=2) - rgbh.min(axis=2); g_h = rgbh.mean(axis=2)
    cloth_h = (hda > 0.05) & (sat_h < 22) & (g_h > 88)
    noncloth = (hda > 0.04) & (~cloth_h)
    G = protect(im, hda > 0.5, o)
    erase = noncloth & (~G)
    # ② 그 밖에 남는 옛 머리(헤어·얼굴·귀)
    sel_old, _ = seg_old_head(im, (s, ang, ox, oy), o)
    rem = sel_old & (~erase) & (~G)
    body = (im[:, :, 3] > 60) & (~(erase | rem))
    near_body = cv2.dilate(body.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    rgb_int = im[:, :, :3].astype(int)
    warm = ((rgb_int[:, :, 0] - rgb_int[:, :, 2]) >= 12) & (rgb_int[:, :, 0] > rgb_int[:, :, 1]) & (rgb_int[:, :, 1] >= rgb_int[:, :, 2])
    # 새 머리가 못 덮는 자리 중 몸통에 맞닿은 따뜻한 피부(옛 목·턱 그림자)는 목으로 남긴다
    hole_keep = rem & near_body & warm
    erase = erase | (rem & (~hole_keep))
    keep = (~erase).astype(np.uint8) * 255
    return {'im': im, 'keep': keep, 'erase': erase, 'f': (s, ang, ox, oy), 'G': G}


def composite(d, tone, h, e):
    im = d['im']; s, ang, ox, oy = d['f']
    head = rgba(PARTS + 'head-%s-h%d-e%d.webp' % (tone, h, e)).astype(np.float32) / 255.0
    pm = head.copy(); pm[:, :, :3] *= pm[:, :, 3:4]
    wh = cv2.warpAffine(pm, M_of(s, ang, ox, oy), (415, 600), flags=cv2.INTER_LANCZOS4, borderValue=(0, 0, 0, 0))
    wh = np.clip(wh, 0, 1)
    sp = im.astype(np.float32) / 255.0
    sa = (sp[:, :, 3] * (d['keep'] > 0))[:, :, None]
    ha = wh[:, :, 3:4]
    rgb = sp[:, :, :3] * sa + wh[:, :, :3] * (1 - sa)
    alpha = sa + ha * (1 - sa)
    return (np.clip(np.concatenate([rgb, alpha], axis=2), 0, 1) * 255).astype(np.uint8)


if __name__ == '__main__':
    # 사용: python3 tools/v956-art.py write  → assets/v956/mask-{pose}-{outfit}.webp 12장 생성
    if len(sys.argv) > 1 and sys.argv[1] == 'write':
        os.makedirs(OUT, exist_ok=True)
        meta = {}; tot = 0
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
