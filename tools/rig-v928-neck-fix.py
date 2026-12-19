#!/usr/bin/env python3
"""v9.28 — 턱 밑 '가로로 삐죽한 목 경계선' 완전 제거 (고정틀 파츠 이미지 손질).

v9.27(PR #19)에서 옛 턱 '날개'를 지운 뒤에도 compare-02 AFTER 에 남아 있던 것:

 1) assets/v925/skin0~2.png — 턱 외곽선(진한 갈색) **아래**에 크림색 잔여물이 3~6px 남아
    턱 밑에 밝은 띠로 떠 있었다(끝이 톱니처럼 삐죽). 이게 목(주황)과 만나 '가로선'을 만든 주범.
 2) assets/v92/base-*.webp — v9.27의 폴리곤 컷이 목 위쪽을 y≈209 에서 수평으로 잘라 놓아,
    새 턱 밑(204~208)과 컷 사이에 배경 틈이 생기고 컷 끝이 목 위에 계단으로 남았다.
 3) assets/v92/parts0/1.webp 의상 9종×3톤 — 목/가슴 살색 부분의 상단이 계단처럼 잘려 있어
    아래 목(베이스) 색과 만나는 자리에 가로 줄이 생겼다.

수정:
 A. skin*: 턱 외곽선 아래 크림 잔여물을 잘라 낸다(외곽선은 유지). 10px 미만 고립 잔점도 제거.
 B. base-*: 목 상단을 새 턱선 안쪽 1px 까지 올려 이어 붙인다(틈 0). 왼쪽은 기존 목 왼쪽 사선
    윤곽(120,209)→ 을 따라 올라가 턱 왼쪽 끝과 자연스럽게 만난다. 색은 그 열의 기존 목 색을 잇는다.
 C. 의상: 상단이 살색(목/가슴)인 열만, 위 5행 알파를 0.12→1.0 으로 부드럽게 페이드해
    아래 목 색으로 서서히 번지게 한다(옷감 열은 손대지 않음).

멱등: 같은 입력에 두 번 돌려도 결과가 같다(자르기·연장·min(알파)).

사용: python3 tools/rig-v928-neck-fix.py [루트=.] [--out 출력루트] [--dry]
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
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
DRY = '--dry' in sys.argv

# 리그 기하: index.html .v925-head 상자(300×520 리그 위 left 1.897% top -5.935% 94.549%×54.548%)
HEAD_L = 0.01897 * 300
HEAD_T = -0.05935 * 520
HEAD_W = 0.94549 * 300
SCALE = HEAD_W / 512.0        # 512 파츠 → 리그 배율 (0.554)
BASE_OX, BASE_OY = 57, 185    # base-*.webp(195×89) 를 리그에 놓는 위치
TONES = ['lt', 'md', 'dk']
OUTFITS = ['t1', 's1', 't2', 's4', 't5', 't4', 's3', 's2', 't3']
FADE = [0.12, 0.30, 0.55, 0.78, 1.00]


def path(rel):
    return os.path.join(OUT, rel) if OUT else os.path.join(ROOT, rel)


def load(rel):
    return np.array(Image.open(os.path.join(ROOT, rel)).convert('RGBA'))


def save(arr, rel):
    p = path(rel)
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    img = Image.fromarray(arr, 'RGBA')
    if p.endswith('.webp'):
        img.save(p, lossless=True, quality=100, method=5)
    else:
        img.save(p)


# ---------------------------------------------------------------- A. 머리 피부
def is_dark_outline(px):
    return int(px[0]) + int(px[1]) + int(px[2]) < 340


def despeck(arr, y0, y1, x0, x1, min_px):
    """영역 안의 10px 미만 고립 알파 덩어리 제거."""
    reg = arr[y0:y1, x0:x1, 3] > 0
    seen = np.zeros(reg.shape, bool)
    for sy in range(reg.shape[0]):
        for sx in range(reg.shape[1]):
            if not reg[sy, sx] or seen[sy, sx]:
                continue
            q = deque([(sy, sx)])
            seen[sy, sx] = True
            pix = []
            while q:
                cy, cx = q.popleft()
                pix.append((cy, cx))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < reg.shape[0] and 0 <= nx < reg.shape[1] and reg[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            q.append((ny, nx))
            if len(pix) < min_px:
                for cy, cx in pix:
                    arr[y0 + cy, x0 + cx, 3] = 0
    return arr


def clean_skin(arr):
    a = arr.copy()
    ai = a.astype(int)
    for x in range(190, 350):                     # 턱 아래 구간만
        ys = [y for y in range(395, 442)
              if ai[y, x, 3] > 64 and is_dark_outline(ai[y, x])]
        if ys:
            a[max(ys) + 1:, x, 3] = 0             # 마지막 외곽선 아래 전부 제거
    a = despeck(a, 395, 442, 190, 350, 10)
    return drop_detached_outline_bits(a, 415, 442, 190, 350)


def drop_detached_outline_bits(arr, y0, y1, x0, x1):
    """턱 외곽선에 붙지 않은 어두운 잔점(떨어진 점)을 지운다."""
    ai = arr.astype(int)
    reg = np.zeros((y1 - y0, x1 - x0), bool)
    for yy in range(y0, y1):
        for xx in range(x0, x1):
            p = ai[yy, xx]
            if p[3] > 32 and int(p[0]) + int(p[1]) + int(p[2]) < 380:
                reg[yy - y0, xx - x0] = True
    seen = np.zeros(reg.shape, bool)
    comps = []
    for sy in range(reg.shape[0]):
        for sx in range(reg.shape[1]):
            if not reg[sy, sx] or seen[sy, sx]:
                continue
            q = deque([(sy, sx)])
            seen[sy, sx] = True
            pix = []
            while q:
                cy, cx = q.popleft()
                pix.append((cy, cx))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < reg.shape[0] and 0 <= nx < reg.shape[1] and reg[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            q.append((ny, nx))
            comps.append(pix)
    if not comps:
        return arr
    main = max(comps, key=len)
    main_set = set(main)
    for pix in comps:
        if pix is main:
            continue
        for cy, cx in pix:
            if (cy, cx) not in main_set:
                arr[y0 + cy, x0 + cx, 3] = 0
    return arr


skins = [clean_skin(load(f'assets/v925/skin{i}.png')) for i in range(3)]
silhouette = skins[0][:, :, 3] > 16


def chin_bottom(rx):
    """리그 x → 깨끗한 턱 실루엣의 맨 아래(리그 y)."""
    px = int(round((rx - HEAD_L) / SCALE))
    px = max(0, min(511, px))
    ys = np.where(silhouette[:, px])[0]
    return (HEAD_T + ys.max() * SCALE) if len(ys) else None


# ---------------------------------------------------------------- B. 몸통(목)
def fix_base(arr):
    a = arr.astype(np.float32).copy()
    h, w = a.shape[:2]
    # 0) 목 위쪽에 남은 옛 턱선 잔점(작고 어두운 얼룩)을 먼저 지운다 — 길게 이어지는 목 근육 선은 남긴다
    a = despeck_dark(np.clip(a, 0, 255).astype(np.uint8), 200, 218, 116, 192, 16).astype(np.float32)
    # 1) 목 위쪽에 남은 옛 턱선 끝(짧고 어두운 잔점) 정리
    for cx in range(w):
        rx = BASE_OX + cx
        if rx < 118 or rx > 192:
            continue
        ys = np.where(a[:, cx, 3] > 16)[0]
        if len(ys) == 0:
            continue
        top = ys.min()
        for k in range(3):
            cy = top + k
            if cy >= h or a[cy, cx, 3] <= 16:
                break
            if float(a[cy, cx, :3].sum()) < 430:
                a[cy, cx, 3] = 0
            else:
                break
    # 2) 목 상단을 턱선 안쪽까지 연장
    for cx in range(w):
        rx = BASE_OX + cx
        if rx < 118 or rx > 188:
            continue
        cb = chin_bottom(rx)
        if cb is None:
            continue
        target = cb - 4.0                          # 턱 외곽선(3~4px) 뒤까지 올려 이음매를 숨긴다
        if rx <= 132:                              # 왼쪽은 기존 목 왼쪽 사선 윤곽을 따른다
            target = max(target, 209.0 - 0.8 * (rx - 120))
        ys = np.where(a[:, cx, 3] > 16)[0]
        if len(ys) == 0:
            continue
        top_now = BASE_OY + ys.min()
        y0 = int(np.floor(target)) - 1
        if y0 + 1 >= top_now:                      # 이미 턱선까지 닿음
            continue
        seg = a[ys.min():ys.min() + 3, cx, :3]
        seg = seg[seg.sum(1) > 430]
        src = seg.mean(0) if len(seg) else np.array([225., 155., 105.])
        span = max(1e-3, top_now - target)
        for ry in range(y0, min(216, top_now + 16)):   # 위에서 생긴 구멍(투명 행)도 메운다
            cy = ry - BASE_OY
            if cy < 0 or cy >= h or a[cy, cx, 3] > 16:
                continue
            frac = (ry - target) / span
            a[cy, cx, :3] = np.clip(src * (0.94 + 0.06 * min(1.0, frac)), 0, 255)
            a[cy, cx, 3] = 255
    return np.clip(a, 0, 255).astype(np.uint8)


def despeck_dark(arr, ry0, ry1, rx0, rx1, min_px):
    """리그 좌표 창 안에서 '어둡고 알파 있는' 픽셀 덩어리 중 min_px 미만만 지운다."""
    ai = arr.astype(int)
    ay0, ay1 = max(0, ry0 - BASE_OY), min(arr.shape[0], ry1 - BASE_OY)
    ax0, ax1 = max(0, rx0 - BASE_OX), min(arr.shape[1], rx1 - BASE_OX)
    reg = np.zeros((ay1 - ay0, ax1 - ax0), bool)
    for yy in range(ay0, ay1):
        for xx in range(ax0, ax1):
            p = ai[yy, xx]
            if p[3] > 16 and int(p[0]) + int(p[1]) + int(p[2]) < 430:
                reg[yy - ay0, xx - ax0] = True
    seen = np.zeros(reg.shape, bool)
    for sy in range(reg.shape[0]):
        for sx in range(reg.shape[1]):
            if not reg[sy, sx] or seen[sy, sx]:
                continue
            q = deque([(sy, sx)])
            seen[sy, sx] = True
            pix = []
            while q:
                cy, cx = q.popleft()
                pix.append((cy, cx))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < reg.shape[0] and 0 <= nx < reg.shape[1] and reg[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            q.append((ny, nx))
            if len(pix) < min_px:
                for cy, cx in pix:
                    arr[ay0 + cy, ax0 + cx, 3] = 0
    return arr


bases = {t: fix_base(load(f'assets/v92/base-{t}.webp')) for t in TONES}


# ---------------------------------------------------------------- C. 의상
def is_skin_tone(px, th=45):
    r, g, b, a = px
    return a > 128 and (int(r) - int(b)) > th and r > 50


def feather_cell(cell, ox, oy):
    a = cell.astype(np.float32).copy()
    h, w = a.shape[:2]
    for cx in range(w):
        rx = ox + cx
        if rx < 124 or rx > 184:                   # 목 구멍 폭 안쪽만
            continue
        ys = np.where(a[:, cx, 3] > 128)[0]
        if len(ys) == 0:
            continue
        top = ys.min()
        if not is_skin_tone(a[top, cx]):
            continue
        # 이미 페이드된 열이면 다시 건드리지 않는다(두 번 돌려도 결과가 같게)
        if any(0 < a[cy, cx, 3] <= 128 for cy in range(max(0, top - 6), top)):
            continue
        ry0 = oy + top
        cb = chin_bottom(rx)
        if cb is None or ry0 > cb + 14:            # 목 구멍 위쪽 살색만
            continue
        for k, f in enumerate(FADE):
            cy = top + k
            if cy >= h or a[cy, cx, 3] <= 16:
                continue
            a[cy, cx, 3] = min(a[cy, cx, 3], 255 * f)
    return np.clip(a, 0, 255).astype(np.uint8)


html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
CELLS = json.loads(re.search(r'cells:\s*(\{.*?\}),\n', html).group(1))
sheets = {}
for o in OUTFITS:
    for tone in TONES:
        sheet, x, y, w, h, ox, oy = CELLS[f'out-{o}-{tone}']
        if sheet not in sheets:
            sheets[sheet] = load(f'assets/v92/{sheet}.webp')
        cell = sheets[sheet][y:y + h, x:x + w]
        sheets[sheet][y:y + h, x:x + w] = feather_cell(cell, ox, oy)


# ---------------------------------------------------------------- 저장
if DRY:
    print('dry run — nothing written')
else:
    for i in range(3):
        save(skins[i], f'assets/v925/skin{i}.png')
    for t in TONES:
        save(bases[t], f'assets/v92/base-{t}.webp')
    for name, arr in sheets.items():
        save(arr, f'assets/v92/{name}.webp')
    print('v9.28 neck fix written:', ', '.join(sorted(sheets)))
