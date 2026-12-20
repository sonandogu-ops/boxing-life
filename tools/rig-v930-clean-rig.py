#!/usr/bin/env python3
"""v9.30 — P4 전신 고정틀 클린 레이어(assets/v930) 생성기.

원칙 (해림 피드백 2026-12-20):
  · 캐릭터의 체형·자세·애니풍 그림체는 main(v9.29) 그대로 지킨다 — 정면 차렷 자세로 새로 그리지 않는다.
  · 원래 SD 파츠(v92 base-*/out-*/glv-*/shoe-*/p2hand-*)를 300×520 리그 좌표 그대로 옮겨
    512×768 표준 캔버스 · (0,0) 공통 원점의 투명 레이어로 굽는다.
    → 모든 레이어가 같은 좌표계라 레이어끼리 어긋나 남던 잔여물·띠가 구조적으로 사라진다.
  · 피부(얼굴 v925 skin0~2 = #FFE5BF / #FFD6B1 / #DCAB84)와 몸·의상·다리 살색을 Δ0으로 통일.
  · 고치는 것(그리고 그것만):
      ① base-* 어깨/목 위로 삐져나오던 살색 띠 → 다른 모든 의상이 덮는 영역 + 목 기둥만 남김
      ② 의상 9종 아래쪽에 남은 옛 신발·양말 잔여물 → 발목 구역의 비(非)피부 잔여물 제거(얇은 피부 외곽선은 유지)
      ③ t3(robe2) 오른팔 안쪽이 옛 글러브 컷으로 파여 보이던 구멍 → 피부로 메움
      ④ glv-t1(glove0) 오른 글러브 위 회색 블록 → 제거
      ⑤ 글러브·신발에 붙어 있던 다른 톤 피부 조각 → 제거(아래 의상/다리 피부가 그 톤으로 보이게)

캔버스 매핑:
  rig 300×520 → canvas 512×768, 1 rig px = 64/45 canvas px, canvas(0,0) = rig(-30,-10).
  index.html `.v930-lay` 상자: left -10% · top -1.923% · width 120% · height 103.846%.

사용: python3 tools/rig-v930-clean-rig.py [루트=.] [--out assets/v930] [--verify 파일.json]
멱등: 입력(v92 자산)을 바꾸지 않고 매번 같은 출력을 새로 쓴다.
"""
import json
import os
import re
import sys
from collections import deque

import numpy as np
from PIL import Image

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
ROOT = ARGS[0] if ARGS else '.'
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(ROOT, 'assets/v930')
VERIFY = sys.argv[sys.argv.index('--verify') + 1] if '--verify' in sys.argv else None

RIG_W, RIG_H = 300, 520
CAN_W, CAN_H = 512, 768
K = CAN_W / 360.0                     # rig → canvas 배율 (64/45)
OFF_X, OFF_Y = 30.0, 10.0             # canvas(0,0) = rig(-30,-10)
MASTER = 1                            # 출력 = canvas 512×768 RGBA (v92 원본 셀 ~220px 상당, 불필요한 업스케일 없음)

TONES = ['lt', 'md', 'dk']
SKIN_IDS = {0: 'lt', 1: 'md', 2: 'dk'}
ARTS = ['t1', 't2', 't3', 't4', 't5', 's1', 's2', 's3', 's4']
HEAD_L = 0.01897 * 300
HEAD_T = -0.05935 * 520
HEAD_W = 0.94549 * 300
HEAD_SC = HEAD_W / 512.0


# ---------------------------------------------------------------- V92 메타 읽기
def read_v92():
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    cells = json.loads(re.search(r'var V92 = \{.*?cells: (\{.*?\}),\n  url:', html, re.S).group(1))
    a_src = re.search(r'var V92_ANCHOR = (\{.*?\});', html, re.S).group(1)
    mid_src = re.search(r'var V92_ANCHOR_MID = (\{[^}]*\});', html).group(1)
    anchor = {'glove': {}, 'shoe': {}}
    for kind in ('glove', 'shoe'):
        blk = re.search(kind + r':\s*\{(.*?)\}', a_src, re.S).group(1)
        for art, x, y in re.findall(r'"(t\d|s\d)":\[([\d.]+),([\d.]+)\]', blk):
            anchor[kind][art] = [float(x), float(y)]
    mid = {}
    for kind in ('glove', 'shoe'):
        m = re.search(r'"?' + kind + r'"?\s*:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]', mid_src)
        mid[kind] = [float(m.group(1)), float(m.group(2))]
    w92 = {}
    for s in ('robe', 'glove', 'shoe'):
        for i, a in enumerate(ARTS):
            w92[s + str(i)] = a
    return cells, anchor, mid, w92


CELLS, ANCHOR, ANCHOR_MID, W92_ART = read_v92()
_SHEETS = {}


def load_sheet(sheet):
    if sheet not in _SHEETS:
        _SHEETS[sheet] = Image.open(os.path.join(ROOT, 'assets/v92', sheet + '.webp')).convert('RGBA')
    return _SHEETS[sheet]


def cell_image(key):
    sh, x, y, w, h, ox, oy = CELLS[key]
    return load_sheet(sh).crop((x, y, x + w, y + h)).copy(), int(ox), int(oy)


def cell_arr(key):
    im, ox, oy = cell_image(key)
    return np.array(im), ox, oy


# ---------------------------------------------------------------- v925 팔레트
def v925_medians():
    out = {}
    for i in range(3):
        im = np.array(Image.open(os.path.join(ROOT, 'assets/v925', 'skin%d.png' % i)).convert('RGBA'))
        px = im[im[:, :, 3] > 250][:, :3]
        out[SKIN_IDS[i]] = tuple(int(np.median(px[:, j])) for j in range(3))
    return out


TARGET = v925_medians()


def skin_hsv_mask(arr):
    """피부색 마스크 — R>G>B, 주황~살구 hue(8~34°), 적당한 채도(15~58%), 너무 어둡지 않은 픽셀.
    금장(robe4/robe8 체인)·흰 옷·빨간 천·검정 천은 들어오지 않는다."""
    a = arr.astype(np.float32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    df = mx - mn + 1e-6
    hue = np.zeros_like(r)
    isr = (mx == r)
    hue[isr] = ((g - b) / df)[isr] % 6
    isg = (mx == g) & ~isr
    hue[isg] = ((b - r) / df + 2)[isg]
    isb = (mx == b) & ~isr & ~isg
    hue[isb] = ((r - g) / df + 4)[isb]
    hue *= 60.0
    sat = np.where(mx > 0, df / (mx + 1e-6), 0)
    val = mx / 255.0
    m = (al > 12) & (r >= 110) & (r > g) & (g > b) & (hue >= 7) & (hue <= 35) & \
        (sat >= 0.12) & (sat <= 0.82) & (val >= 0.42) & ((r - b) >= 16) & ((g - b) >= 5)
    return m


def src_key_color(tone):
    """그 톤의 '밝은 피부 기본색' — base 셀에서 가장 흔한 살색."""
    arr, _, _ = cell_arr('base-' + tone)
    m = skin_hsv_mask(arr) & (arr[:, :, 3] > 250)
    px = arr[m][:, :3].astype(int)
    lum = px.sum(1)
    px = px[lum >= np.percentile(lum, 40)]
    return tuple(int(np.median(px[:, j])) for j in range(3))


SRC_KEY = {t: src_key_color(t) for t in TONES}


def recolor_skin(arr, tone, ox=0, oy=0, flat=None):
    """피부 픽셀을 v925 팔레트로 — 기본색은 Δ0으로 정확히, 명암은 비율 유지(어두운 쪽은 살짝 압축).
    flat: [(rx0,ry0,rx1,ry1)] 구역은 명암을 거의 평평하게(0.95~1.0) — 목·옷깃 경계의 단차를 없앤다."""
    a = arr.astype(np.float32).copy()
    m = skin_hsv_mask(arr)
    if not m.any():
        return arr
    src = np.array(SRC_KEY[tone], np.float32)
    tgt = np.array(TARGET[tone], np.float32)
    px = a[m][:, :3]
    rel = (px / src).mean(1, keepdims=True)
    rel_c = np.clip(rel, 0.0, 1.0) ** 0.80 + np.maximum(rel - 1.0, 0.0)
    # 그림자 압축: 가장 어두운 명암도 기본색의 80% 이상 → 목·다리 단차 없이 밝은 톤 유지
    fac = 0.80 + 0.20 * rel_c
    if flat:
        yy, xx = np.where(m)
        rx = xx + ox
        ry = yy + oy
        fm = np.zeros(len(rx), bool)
        for (x0, y0, x1, y1) in flat:
            fm |= (rx >= x0) & (rx <= x1) & (ry >= y0) & (ry <= y1)
        if fm.any():
            fac[fm] = 0.95 + 0.05 * rel_c[fm]
    a[m, :3] = np.clip(tgt * fac, 0, 255)
    return np.clip(a, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- 리그 좌표 마스크
def place_mask(arr, ox, oy, dx=0.0, dy=0.0, sc=1.0, ax=0.0, ay=0.0, thr=28):
    m = arr[:, :, 3] > thr
    out = np.zeros((RIG_H, RIG_W), bool)
    yy, xx = np.where(m)
    px = ox + dx + xx
    py = oy + dy + yy
    if sc != 1.0:
        px = ax + sc * (px - ax)
        py = ay + sc * (py - ay)
    rx = np.round(px).astype(int)
    ry = np.round(py).astype(int)
    ok = (rx >= 0) & (rx < RIG_W) & (ry >= 0) & (ry < RIG_H)
    out[ry[ok], rx[ok]] = True
    return out


def head_mask():
    sk = np.array(Image.open(os.path.join(ROOT, 'assets/v925/skin0.png')).convert('RGBA'))
    m = np.zeros((RIG_H, RIG_W), bool)
    ys, xs = np.where(sk[:, :, 3] > 28)
    rx = np.round(HEAD_L + xs * HEAD_SC).astype(int)
    ry = np.round(HEAD_T + ys * HEAD_SC).astype(int)
    ok = (rx >= 0) & (rx < RIG_W) & (ry >= 0) & (ry < RIG_H)
    m[ry[ok], rx[ok]] = True
    return m


HEAD_MASK = head_mask()
HEAD_BOTTOM = {}
for _x in range(RIG_W):
    _ys = np.where(HEAD_MASK[:, _x])[0]
    if len(_ys):
        HEAD_BOTTOM[_x] = int(_ys.max())

COV_CACHE = {}


def outfit_coverage(art):
    if art in COV_CACHE:
        return COV_CACHE[art]
    oarr, oox, ooy = cell_arr('out-%s-md' % art)
    out = place_mask(oarr, oox, ooy)
    garr, gox, goy = cell_arr('glv-t1')
    out |= place_mask(garr, gox, goy, sc=1.03, ax=ANCHOR['glove'][art][0], ay=ANCHOR['glove'][art][1])
    sarr, sox, soy = cell_arr('shoe-t1')
    d = np.array(ANCHOR['shoe'][art]) - np.array(ANCHOR_MID['shoe'])
    out |= place_mask(sarr, sox, soy, dx=d[0], dy=d[1], sc=1.02, ax=ANCHOR['shoe'][art][0], ay=ANCHOR['shoe'][art][1])
    COV_CACHE[art] = out
    return out


# ---------------------------------------------------------------- ① base 정리
def base_keep_mask():
    """모든 의상이 덮는 영역 + 목 기둥(턱 아래)만 남기는 리그 마스크."""
    cov = np.ones((RIG_H, RIG_W), bool)
    for art in ARTS:
        cov &= outfit_coverage(art)
    neck = np.zeros((RIG_H, RIG_W), bool)
    for x in range(134, 210):
        hb = HEAD_BOTTOM.get(x)
        y_top = 185 if hb is None else max(185, hb - 24)
        neck[y_top:236, x] = True
    # 턱 바로 아래 목의 우측(3/4 포즈 목)도 포함
    return cov | neck


def apply_rig_mask(arr, ox, oy, keep):
    a = arr.copy()
    h, w = arr.shape[:2]
    for cy in range(h):
        ry = oy + cy
        if ry < 0 or ry >= RIG_H:
            continue
        for cx in range(w):
            rx = ox + cx
            if rx < 0 or rx >= RIG_W:
                continue
            if not keep[ry, rx]:
                a[cy, cx, 3] = 0
    return a


# ---------------------------------------------------------------- 공용: 연결 성분
def _components(mask, connectivity=4):
    h, w = mask.shape
    vis = np.zeros_like(mask)
    comps = []
    nb = ((1, 0), (-1, 0), (0, 1), (0, -1)) if connectivity == 4 else \
        ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))
    for y, x in zip(*np.where(mask)):
        if vis[y, x]:
            continue
        q = deque([(int(y), int(x))])
        vis[y, x] = True
        pix = []
        while q:
            cy, cx = q.popleft()
            pix.append((cy, cx))
            for dy, dx in nb:
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not vis[ny, nx]:
                    vis[ny, nx] = True
                    q.append((ny, nx))
        comps.append(pix)
    return comps


# ---------------------------------------------------------------- ② 의상 아래쪽 옛 신발 잔여물 (계획)
# 로브 3종(t4·t5·s4)은 자락이 발목 밑까지 내려와 '위로 이어진 덩어리' 규칙만으로는
# 옛 신발(부츠)이 자락과 붙어 남는다 → 라벨 실측으로 확인한 부츠 잔여 구역을 함께 지운다 (rig 좌표).
ROBE_BOTTOM_ZONES = {
    't4': [(96, 428, 118, 460), (188, 464, 262, 520), (242, 438, 262, 464)],
    't5': [(96, 432, 120, 482), (185, 464, 246, 520), (222, 450, 240, 470)],
    's4': [],
}


def outfit_bottom_plan(arr, art, ox, oy):
    """발목·신발 구역(rig y ≥ 405)에 남은 옛 신발·양말 잔여물 제거 계획.
    반환: (remove_mask, fill_rows) — remove_mask: 불리언(h×w), fill_rows: [(cy,cx,t)]"""
    h, w = arr.shape[:2]
    skin = skin_hsv_mask(arr) & (arr[:, :, 3] > 40)
    opaque = arr[:, :, 3] > 24
    nonskin = opaque & ~skin
    comps = _components(nonskin, connectivity=4)
    remove = np.zeros((h, w), bool)
    yy, xx = np.mgrid[0:h, 0:w]
    ry = yy + oy
    rx = xx + ox
    for pix in comps:
        py = [p[0] + oy for p in pix]
        below = [p for p, y in zip(pix, py) if y >= 405]
        if len(below) < 4:
            continue
        above_n = len(pix) - len(below)
        # 위쪽(옷 본체)과 거의 이어지지 않은 아래쪽 덩어리 = 옛 신발·양말 잔여물.
        # 로브 자락처럼 위로 길게 이어진 덩어리(above_n 큼)는 옷이므로 건드리지 않는다.
        if above_n <= 40:
            for cy, cx in below:
                remove[cy, cx] = True
    # 로브 3종: 부츠 잔여 구역(비피부 픽셀만)
    for (x0, y0, x1, y1) in ROBE_BOTTOM_ZONES.get(art, []):
        zone = (rx >= x0) & (rx <= x1) & (ry >= y0) & (ry <= y1) & nonskin
        remove |= zone
    # 잔여물이 다리 피부 열을 덮고 있으면(양말 등) 위쪽 피부색으로 채울 행을 기록
    fill_rows = []
    if remove.any():
        for cx in range(w):
            ys = np.where(remove[:, cx])[0]
            if not len(ys):
                continue
            segs = []
            s = p = ys[0]
            for y in ys[1:]:
                if y > p + 1:
                    segs.append((int(s), int(p)))
                    s = y
                p = y
            segs.append((int(s), int(p)))
            for y0, y1 in segs:
                up = skin[max(0, y0 - 3):y0, cx]
                if up.any():
                    for y in range(y0, y1 + 1):
                        t = (y - y0) / max(1, (y1 - y0))
                        fill_rows.append((y, cx, t))
                        remove[y, cx] = False
    return remove, fill_rows


def apply_outfit_plan(rec, plan, tone_colors=None):
    """정리 계획을 리컬러된 셀에 적용.
    tone_colors: 채움용 기준색 (base_skin_rgb) — None 이면 위쪽 피부에서 샘플."""
    remove, fill_rows = plan
    a = rec.copy()
    h, w = a.shape[:2]
    skin = skin_hsv_mask(a) & (a[:, :, 3] > 40)
    # 채움 행: 위쪽 피부색 이어 칠하기
    by_col = {}
    for y, cx, t in fill_rows:
        by_col.setdefault(cx, []).append((y, t))
    for cx, rows in by_col.items():
        y0 = rows[0][0]
        up = skin[max(0, y0 - 4):y0, cx]
        if up.any():
            src = np.median(a[max(0, y0 - 4):y0, cx][up][:, :3].astype(np.float32), axis=0)
        elif tone_colors is not None:
            src = np.array(tone_colors, np.float32)
        else:
            src = np.array([250, 210, 172], np.float32)
        for y, t in rows:
            a[y, cx, :3] = np.clip(src * (0.98 - 0.06 * t), 0, 255).astype(np.uint8)
            a[y, cx, 3] = 255
    a[remove, 3] = 0
    return a


# ---------------------------------------------------------------- ③ t3 오른팔 구멍 (계획)
T3_ARM_POLY = [(215, 209), (221, 226), (231, 246), (241, 263), (248, 278), (251, 285),
               (253, 273), (262, 268), (262, 256), (250, 254), (240, 245), (232, 235), (228, 225), (220, 214)]


def _in_poly(px, py, poly):
    n = len(poly)
    c = False
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > py) != (yj > py)) and (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi):
            c = not c
        j = i
    return c


def t3_arm_plan(arr, ox, oy):
    h, w = arr.shape[:2]
    region = np.zeros((h, w), bool)
    for cy in range(h):
        ry = oy + cy
        if ry < 205 or ry > 290:
            continue
        for cx in range(w):
            rx = ox + cx
            if rx < 208 or rx > 266:
                continue
            if arr[cy, cx, 3] < 200 and _in_poly(rx, ry, T3_ARM_POLY):
                region[cy, cx] = True
    return region


def apply_t3_fill(rec, region):
    a = rec.copy()
    h, w = a.shape[:2]
    if not region.any():
        return a
    ys, xs = np.where(region)
    y_min, y_max = int(ys.min()), int(ys.max())
    skin = skin_hsv_mask(rec) & (rec[:, :, 3] > 200)
    # region 근처 14px 창 안 피부만
    rim = np.zeros((h, w), bool)
    for cy, cx in zip(ys, xs):
        y0, y1 = max(0, cy - 14), min(h, cy + 15)
        x0, x1 = max(0, cx - 14), min(w, cx + 15)
        rim[y0:y1, x0:x1] |= skin[y0:y1, x0:x1]
    px = rec[rim][:, :3].astype(np.float32)
    if len(px) == 0:
        return a
    base_c = np.median(px, axis=0)
    dark_c = np.percentile(px, 20, axis=0)
    for cy, cx in zip(ys, xs):
        t = (cy - y_min) / max(1, (y_max - y_min))
        colr = base_c * (1 - 0.10 * t) + dark_c * (0.08 * t)
        a[cy, cx, :3] = np.clip(colr, 0, 255).astype(np.uint8)
        a[cy, cx, 3] = 255
    return a


# ---------------------------------------------------------------- ④⑤ 글러브·신발 정리
def glove_plan(arr, art):
    """피부 조각 제거 마스크 + (t1) 회색 블록 제거 마스크."""
    h, w = arr.shape[:2]
    skin = skin_hsv_mask(arr) & (arr[:, :, 3] > 24)
    grey = np.zeros((h, w), bool)
    if art == 't1':
        af = arr.astype(np.float32)
        r, g, b, al = af[..., 0], af[..., 1], af[..., 2], af[..., 3]
        mx = np.maximum(np.maximum(r, g), b)
        mn = np.minimum(np.minimum(r, g), b)
        sat = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
        val = mx / 255.0
        yy, xx = np.mgrid[0:h, 0:w]
        cand = (al > 8) & (sat < 0.14) & (val > 0.50) & (val < 0.93) & (xx > w * 0.55) & (yy < h * 0.36)
        for pix in _components(cand, connectivity=8):
            if len(pix) >= 18:
                for cy, cx in pix:
                    grey[cy, cx] = True
    return skin, grey


def shoe_skin(arr):
    return skin_hsv_mask(arr) & (arr[:, :, 3] > 24)


# ---------------------------------------------------------------- 굽기
def bake(arr, ox, oy):
    im = Image.fromarray(arr, 'RGBA')
    s = K * MASTER
    mw = int(round(im.size[0] * s))
    mh = int(round(im.size[1] * s))
    im = im.resize((mw, mh), Image.LANCZOS)
    canvas = Image.new('RGBA', (CAN_W * MASTER, CAN_H * MASTER), (0, 0, 0, 0))
    px = int(round((ox + OFF_X) * s))
    py = int(round((oy + OFF_Y) * s))
    canvas.alpha_composite(im, (px, py))
    return canvas


# ---------------------------------------------------------------- 메인
def main():
    parts = os.path.join(OUT, 'parts')
    os.makedirs(parts, exist_ok=True)
    stats = {'removed_bottom': {}, 'filled_skin': {}, 't3_arm_filled': 0, 'glove_grey_removed': 0,
             'skin_removed_glove': {}, 'skin_removed_shoe': {}, 'base_trimmed': 0}

    # ① base 3톤
    keep = base_keep_mask()
    for tone in TONES:
        arr, ox, oy = cell_arr('base-' + tone)
        rec = recolor_skin(arr, tone, ox, oy, flat=[(118, 180, 222, 246)])
        cl = apply_rig_mask(rec, ox, oy, keep)
        stats['base_trimmed'] = int(((rec[:, :, 3] > 0) & (cl[:, :, 3] == 0)).sum())
        bake(cl, ox, oy).save(os.path.join(parts, 'body-%s.png' % tone))
    for tone in TONES:
        arr, ox, oy = cell_arr('p2hand-' + tone)
        rec = recolor_skin(arr, tone)
        bake(rec, ox, oy).save(os.path.join(parts, 'hand-%s.png' % tone))

    # ②③ 의상 9 × 3톤 — 정리 계획은 md 기하에서 한 번만 계산
    for art in ARTS:
        md_raw, ox, oy = cell_arr('out-%s-md' % art)
        plan = outfit_bottom_plan(md_raw, art, ox, oy)
        arm_region = t3_arm_plan(md_raw, ox, oy) if art == 't3' else None
        stats['removed_bottom'][art] = int(plan[0].sum())
        stats['filled_skin'][art] = len(plan[1])
        if arm_region is not None:
            stats['t3_arm_filled'] = int(arm_region.sum())
        for tone in TONES:
            arr, ox2, oy2 = cell_arr('out-%s-%s' % (art, tone))
            flat = None if art in ('t4', 't5', 's4') else [(108, 176, 236, 240)]
            rec = recolor_skin(arr, tone, ox2, oy2, flat=flat)
            cl = apply_outfit_plan(rec, plan, tone_colors=TARGET[tone])
            if arm_region is not None:
                cl = apply_t3_fill(cl, arm_region)
            bake(cl, ox2, oy2).save(os.path.join(parts, 'outfit-%s-%s.png' % (art, tone)))

    # ④⑤ 글러브 9 · 신발 9 (단일 톤)
    for art in ARTS:
        arr, ox, oy = cell_arr('glv-' + art)
        skin, grey = glove_plan(arr, art)
        stats['skin_removed_glove'][art] = int(skin.sum())
        if art == 't1':
            stats['glove_grey_removed'] = int(grey.sum())
        cl = arr.copy()
        cl[skin | grey, 3] = 0
        bake(cl, ox, oy).save(os.path.join(parts, 'glove-%s.png' % art))
    for art in ARTS:
        arr, ox, oy = cell_arr('shoe-' + art)
        skin = shoe_skin(arr)
        stats['skin_removed_shoe'][art] = int(skin.sum())
        cl = arr.copy()
        cl[skin, 3] = 0
        bake(cl, ox, oy).save(os.path.join(parts, 'shoe-%s.png' % art))

    meta = {
        'canvas': [CAN_W, CAN_H], 'canvas_master': [CAN_W * MASTER, CAN_H * MASTER],
        'origin': '(0,0) 공통 · 512×768 RGBA',
        'rig_to_canvas': {'k': round(K, 6), 'offset': [OFF_X, OFF_Y], 'rig': [RIG_W, RIG_H]},
        'css_box': {'left': '-10%', 'top': '-1.92308%', 'width': '120%', 'height': '103.84615%'},
        'head_reuse': {'source': 'assets/v925/*.png (512×512 그대로)', 'box': '기존 .v925-head 상자 그대로'},
        'palette': {SKIN_IDS[i]: {'target': TARGET[SKIN_IDS[i]], 'src_key': SRC_KEY[SKIN_IDS[i]]} for i in range(3)},
        'anchors': ANCHOR, 'anchor_mid': ANCHOR_MID, 'w92': W92_ART,
        'glove_scale': 1.03, 'shoe_scale': 1.02,
        'layers': {
            'body': ['body-lt', 'body-md', 'body-dk'],
            'outfit': ['outfit-%s-%s' % (a, t) for a in ARTS for t in TONES],
            'glove': ['glove-' + a for a in ARTS],
            'shoe': ['shoe-' + a for a in ARTS],
            'hand': ['hand-lt', 'hand-md', 'hand-dk'],
        },
        'clean': stats,
    }
    with open(os.path.join(OUT, 'rig.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print(json.dumps(stats, ensure_ascii=False, indent=1))
    print('palette target', TARGET)
    print('palette src_key', SRC_KEY)


if __name__ == '__main__':
    main()
