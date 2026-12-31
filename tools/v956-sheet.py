#!/usr/bin/env python3
"""v9.56 캡처 시트 합성 — tools/shots-v956.mjs 가 남긴 raw 조각으로 최종 4장을 만든다.

사용: python3 tools/v956-sheet.py <출력폴더> [BEFORE_SPRITE_DIR]
  - 01-dialogue-v933-avatar-390x844.png          (raw/dlg.png 그대로 — 390×844 @2x)
  - 02-fight-4poses-clean-sheet.png              (4포즈 나란히 + cross·weave 3× 확대 · 원본 일체형)
  - 03-fight-lt-dk-noise-3x.png                  (lt/dk 머리카락 3× 전/후 — 원본 스프라이트 vs 정리된 스프라이트 + 실화면)
  - 04-lobby-profile-v933-untouched-390x844.png  (로비 | 프로필 나란히)
BEFORE_SPRITE_DIR: 노이즈 제거 전 lt·dk 스프라이트 24장이 있는 폴더(선택). 없으면 AFTER 만 그린다.
"""
import json, os, shutil, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/downloads/boxing-v956-shots'
BEFORE_DIR = sys.argv[2] if len(sys.argv) > 2 else None
RAW = os.path.join(OUT, 'raw')
META = json.load(open(os.path.join(RAW, 'meta.json')))
M = META['meta']
DPR_FIGHT = META['dpr']['fight']
FONT_PATH = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
BG = (18, 22, 28); FG = (240, 232, 216); DIM = (150, 160, 172)
BAD = (255, 170, 150); GOOD = (150, 235, 170)


def font(sz):
    try: return ImageFont.truetype(FONT_PATH, sz)
    except Exception: return ImageFont.load_default()


F_T = font(34); F_L = font(22); F_S = font(17)
_D = ImageDraw.Draw(Image.new('RGB', (1, 1), BG))


def crop_px(img, rect, dpr, pad=0):
    x, y, w, h = [v * dpr for v in rect]
    pd = pad * dpr
    W, H = img.size
    return img.crop((max(0, int(round(x - pd))), max(0, int(round(y - pd))), min(W, int(round(x + w + pd))), min(H, int(round(y + h + pd)))))


def label(d, xy, text, f=F_L, fill=FG, anchor='la'):
    d.text(xy, text, font=f, fill=fill, anchor=anchor)


# ------------------------------------------------------------------ 01 대화창
shutil.copyfile(os.path.join(RAW, 'dlg.png'), os.path.join(OUT, '01-dialogue-v933-avatar-390x844.png'))
print('01-dialogue-v933-avatar-390x844.png')

# ------------------------------------------------------------------ 02 4포즈 시트 + 3× 확대
poses = ['guard', 'jab', 'cross', 'weave']
raw = {p: Image.open(os.path.join(RAW, 'fight-md-' + p + '.png')).convert('RGB') for p in poses}
fx0 = min(M[p]['fighter'][0] for p in poses); fy0 = min(M[p]['fighter'][1] for p in poses)
fx1 = max(M[p]['fighter'][0] + M[p]['fighter'][2] for p in poses); fy1 = max(M[p]['fighter'][1] + M[p]['fighter'][3] for p in poses)
common = [fx0, fy0, fx1 - fx0, fy1 - fy0]
panels = []
for p in poses:
    c = crop_px(raw[p], common, DPR_FIGHT, pad=14)
    k = 420 / c.height
    panels.append(c.resize((int(c.width * k), 420), Image.LANCZOS))
gap = 18
W = sum(i.width for i in panels) + gap * (len(panels) + 1)
top_h = 96 + 60 + 420 + 26
# 3× 확대 조각 (cross · weave): 스프라이트 상자 윗부분(머리·어깨·글러브)을 @3x 캡처에서 그대로 잘라 = 390px 화면의 3배
zooms = []
for p in ['cross', 'weave']:
    bs = M[p]['bs']
    rect = [bs[0] - 8, bs[1] - 4, bs[2] + 16, bs[3] * 0.52]
    zooms.append((p, crop_px(raw[p], rect, DPR_FIGHT)))
zh = max(z.height for _, z in zooms); zw = sum(z.width for _, z in zooms) + gap
title2 = 'v9.56 시합 4포즈 — v9.32 원본 일체형 스프라이트(md · h4 · e0 · 후드 t1) · 덧씌우기·마스크 없음'
W = max(W, zw + gap * 2, int(_D.textlength(title2, font=F_T)) + gap * 2)
H = top_h + 70 + zh + 30
sheet = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(sheet)
label(d, (gap, 22), title2, F_T)
label(d, (gap, 66), 'guard / jab / cross / weave · 실제 v940 시합 화면(#fme) 캡처 · 잽=v956jab 스냅 / 크로스=v956cross 런지', F_S, DIM)
x = gap
for p, im in zip(poses, panels):
    sheet.paste(im, (x, 96 + 34))
    label(d, (x + im.width // 2, 96 + 6), p.upper(), F_L, FG, 'mm')
    x += im.width + gap
label(d, (gap, top_h + 6), '3× 확대 — cross · weave (머리·어깨·글러브 경계 · 이음매/머리 뜸 0)', F_L)
x = gap; zy = top_h + 44
for p, z in zooms:
    sheet.paste(z, (x, zy)); label(d, (x + 10, zy + 8), p + ' 3×', F_S, FG); x += z.width + gap
sheet.save(os.path.join(OUT, '02-fight-4poses-clean-sheet.png'))
print('02-fight-4poses-clean-sheet.png', sheet.size)

# ------------------------------------------------------------------ 03 lt/dk 노이즈 전/후 3×
rows = []
for tone, nm in [('lt', '밝은 피부(lt)'), ('dk', '구릿빛 피부(dk)')]:
    after = Image.open(os.path.join(REPO, 'assets/v932/guard-t1-' + tone + '.webp')).convert('RGBA')
    after = Image.alpha_composite(Image.new('RGBA', after.size, (255, 255, 255, 255)), after).convert('RGB')
    box = (95, 0, 340, 180)                               # 머리 덩어리(415×600 좌표)
    cells = []
    if BEFORE_DIR:
        before = Image.open(os.path.join(BEFORE_DIR, 'guard-t1-' + tone + '.webp')).convert('RGBA')
        before = Image.alpha_composite(Image.new('RGBA', before.size, (255, 255, 255, 255)), before).convert('RGB')
        cells.append(('BEFORE (원본 · 점박이 노이즈)', before.crop(box).resize(((box[2] - box[0]) * 3, (box[3] - box[1]) * 3), Image.NEAREST), BAD))
    cells.append(('AFTER (md 머리카락으로 정리)', after.crop(box).resize(((box[2] - box[0]) * 3, (box[3] - box[1]) * 3), Image.NEAREST), GOOD))
    md = Image.open(os.path.join(REPO, 'assets/v932/guard-t1-md.webp')).convert('RGBA')
    md = Image.alpha_composite(Image.new('RGBA', md.size, (255, 255, 255, 255)), md).convert('RGB')
    cells.append(('기준 md (원래 깨끗)', md.crop(box).resize(((box[2] - box[0]) * 3, (box[3] - box[1]) * 3), Image.NEAREST), DIM))
    rows.append((nm, cells))
zh = rows[0][1][0][1].height; zw = rows[0][1][0][1].width
cols = max(len(c) for _, c in rows)
title3 = 'v9.56 lt · dk 머리카락 점박이 노이즈 제거 — 3× 확대 (guard · 후드 t1)'
W = max(zw * cols + gap * (cols + 1), int(_D.textlength(title3, font=F_T)) + gap * 2)
H = 92 + (zh + 58) * len(rows) + 16
sheet = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(sheet)
label(d, (gap, 20), title3, F_T)
label(d, (gap, 62), 'BEFORE = 원본 스프라이트 / AFTER = 머리 덩어리만 md 머리카락으로 교체(피부·얼굴·글러브·윤곽선은 그대로)', F_S, DIM)
y = 92
for nm, cells in rows:
    label(d, (gap, y), nm, F_L, FG)
    for j, (cap, im, col) in enumerate(cells):
        x = gap + j * (zw + gap)
        label(d, (x, y + 26), cap, F_S, col)
        sheet.paste(im, (x, y + 50))
    y += zh + 58
sheet.save(os.path.join(OUT, '03-fight-lt-dk-noise-3x.png'))
print('03-fight-lt-dk-noise-3x.png', sheet.size)

# ------------------------------------------------------------------ 04 로비 | 프로필
lob = Image.open(os.path.join(RAW, 'lobby.png')).convert('RGB')
pro = Image.open(os.path.join(RAW, 'profile.png')).convert('RGB')
title4 = 'v9.56 — 로비 좌상단 아바타 · 프로필 탭(v9.33) 변경 0 (그대로 유지)'
W = max(lob.width + pro.width + gap * 3, int(_D.textlength(title4, font=F_T)) + gap * 2)
H = 92 + max(lob.height, pro.height) + 24
sheet = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(sheet)
label(d, (gap, 20), title4, F_T)
label(d, (gap, 62), '390×844 · @2x — 왼쪽: 로비(좌상단 v9.33 아바타·프레임) / 오른쪽: 프로필 > 아바타 탭', F_S, DIM)
sheet.paste(lob, (gap, 92)); sheet.paste(pro, (gap * 2 + lob.width, 92))
sheet.save(os.path.join(OUT, '04-lobby-profile-v933-untouched-390x844.png'))
print('04-lobby-profile-v933-untouched-390x844.png', sheet.size)
