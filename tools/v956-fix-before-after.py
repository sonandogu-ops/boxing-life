#!/usr/bin/env python3
"""v9.56 보정 전/후 비교 시트 — cross·weave 3× 확대 (PR #53 후속 보정용).

사용: python3 tools/v956-fix-before-after.py <BEFORE폴더> <AFTER폴더>
  BEFORE폴더/raw/fight-md-{cross,weave}.png + raw/meta.json  (보정 전 캡처 · @3x)
  AFTER폴더/raw/fight-md-{cross,weave}.png + raw/meta.json   (보정 후 캡처 · @3x)
  → AFTER폴더/05-cross-weave-fix-before-after-3x.png
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

BEFORE = sys.argv[1]; AFTER = sys.argv[2]
OUT = os.path.join(AFTER, '05-cross-weave-fix-before-after-3x.png')
FONT_PATH = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
BG = (18, 22, 28); FG = (240, 232, 216); DIM = (150, 160, 172)
BAD = (255, 170, 150); GOOD = (150, 235, 170)


def font(sz):
    try: return ImageFont.truetype(FONT_PATH, sz)
    except Exception: return ImageFont.load_default()


F_T = font(34); F_L = font(22); F_S = font(17)
_D = ImageDraw.Draw(Image.new('RGB', (1, 1), BG))


def zoom(d, pose):
    meta = json.load(open(os.path.join(d, 'raw', 'meta.json')))
    M = meta['meta']; dpr = meta['dpr']['fight']
    im = Image.open(os.path.join(d, 'raw', 'fight-md-' + pose + '.png')).convert('RGB')
    hd = M[pose]['head']
    cx, cy, cw, ch = hd[0] + hd[2] / 2, hd[1] + hd[3] / 2, hd[2] * 1.5, hd[3] * 1.62
    x, y, w, h = [v * dpr for v in (cx - cw / 2, cy - ch / 2, cw, ch)]
    W, H = im.size
    return im.crop((max(0, int(round(x))), max(0, int(round(y))), min(W, int(round(x + w))), min(H, int(round(y + h)))))


rows = []
for pose in ['cross', 'weave']:
    rows.append((pose, zoom(BEFORE, pose), zoom(AFTER, pose)))
zh = rows[0][1].height; zw = rows[0][1].width
zw = max(z.width for _, b, a in rows for z in (b, a)); zh = max(z.height for _, b, a in rows for z in (b, a))
gap = 18
title = 'v9.56 보정 전/후 — cross · weave 3× 확대 (턱선 검은 선 침범 · 머리 뜸 · 목깃 안착)'
W = max(zw * 2 + gap * 3, int(_D.textlength(title, font=F_T)) + gap * 2)
H = 88 + (zh + 62) * 2 + 12
sheet = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(sheet)
d.text((gap, 18), title, font=F_T, fill=FG)
d.text((gap, 58), 'BEFORE = 보정 전(v956 1차: cross 턱 훅선 · weave 머리 뜸) / AFTER = 이번 보정(ECC 재정합 + 옛 머리 정밀 분할 마스크)', font=F_S, fill=DIM)
y = 88
for pose, b, a in rows:
    d.text((gap, y), pose.upper() + ' · BEFORE', font=F_L, fill=BAD)
    d.text((gap * 2 + zw, y), pose.upper() + ' · AFTER', font=F_L, fill=GOOD)
    sheet.paste(b, (gap, y + 30)); sheet.paste(a, (gap * 2 + zw, y + 30))
    y += zh + 62
sheet.save(OUT)
print(OUT, sheet.size)
