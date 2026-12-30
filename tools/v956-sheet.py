#!/usr/bin/env python3
"""v9.56 캡처 시트 합성 — tools/shots-v956.mjs 가 남긴 raw 조각으로 최종 4장을 만든다.

사용: python3 tools/v956-sheet.py /workspace/downloads/boxing-v956-shots
  - 01-dialogue-v933-avatar-390x844.png        (raw/dlg.png 그대로 — 390×844 @2x)
  - 02-fight-4poses-sheet-md-h4-e0.png         (4포즈 나란히 + cross·weave 3× 확대)
  - 03-fight-lt-dk-noise-fixed-3x.png          (lt/dk 노이즈 가림 전/후 3×)
  - 04-lobby-profile-v933-untouched-390x844.png (로비 | 프로필 나란히)
"""
import json, os, shutil, sys
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/downloads/boxing-v956-shots'
RAW = os.path.join(OUT, 'raw')
META = json.load(open(os.path.join(RAW, 'meta.json')))
M = META['meta']
DPR_FIGHT = META['dpr']['fight']
FONT_PATH = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
BG = (18, 22, 28)
FG = (240, 232, 216)
DIM = (150, 160, 172)


def font(sz):
    try: return ImageFont.truetype(FONT_PATH, sz)
    except Exception: return ImageFont.load_default()


F_T = font(34); F_L = font(22); F_S = font(17)
_D = ImageDraw.Draw(Image.new('RGB', (1, 1), BG))


def crop_px(img, rect, dpr, pad=0):
    """css px rect [x,y,w,h] → dpr 곱해 픽셀로 잘라낸다 (pad 도 css px)"""
    x, y, w, h = [v * dpr for v in rect]
    pd = pad * dpr
    W, H = img.size
    box = (max(0, int(round(x - pd))), max(0, int(round(y - pd))), min(W, int(round(x + w + pd))), min(H, int(round(y + h + pd))))
    return img.crop(box)


def label(d, xy, text, f=F_L, fill=FG, anchor='la'):
    d.text(xy, text, font=f, fill=fill, anchor=anchor)


# ------------------------------------------------------------------ 01 대화창
shutil.copyfile(os.path.join(RAW, 'dlg.png'), os.path.join(OUT, '01-dialogue-v933-avatar-390x844.png'))
print('01-dialogue-v933-avatar-390x844.png')

# ------------------------------------------------------------------ 02 4포즈 시트 + 3× 확대
poses = ['guard', 'jab', 'cross', 'weave']
raw = {p: Image.open(os.path.join(RAW, 'fight-md-' + p + '.png')).convert('RGB') for p in poses}
# 패널: 파이터 상자 잘라 높이 420 으로 맞춤
panels = []
# 4포즈 공통 상자(합집합)로 잘라 — 포즈마다 상자가 달라 jab/cross 의 몸통 이동(런지)이 가려지지 않게
fx0 = min(M[p]['fighter'][0] for p in poses); fy0 = min(M[p]['fighter'][1] for p in poses)
fx1 = max(M[p]['fighter'][0] + M[p]['fighter'][2] for p in poses); fy1 = max(M[p]['fighter'][1] + M[p]['fighter'][3] for p in poses)
common = [fx0, fy0, fx1 - fx0, fy1 - fy0]
for p in poses:
    c = crop_px(raw[p], common, DPR_FIGHT, pad=14)
    k = 420 / c.height
    panels.append(c.resize((int(c.width * k), 420), Image.LANCZOS))
gap = 18
W = sum(i.width for i in panels) + gap * (len(panels) + 1)
top_h = 96 + 60 + 420 + 26
# 3× 확대 조각 (cross · weave): 머리 상자 + 여백을 3배로
zooms = []
for p in ['cross', 'weave']:
    hd = M[p]['head']
    cx, cy, cw, ch = hd[0] + hd[2] / 2, hd[1] + hd[3] / 2, hd[2] * 1.5, hd[3] * 1.62
    c = crop_px(raw[p], [cx - cw / 2, cy - ch / 2, cw, ch], DPR_FIGHT)   # @3x 캡처 그대로 = 390px 화면의 3배 확대
    zooms.append((p, c))
zh = max(z.height for _, z in zooms)
zw = sum(z.width for _, z in zooms) + gap
W = max(W, zw + gap * 2, int(_D.textlength('v9.56 시합 4포즈 — v9.32 헤드 파츠(h4 · e0 · md · 후드 t1) + v9.56 포즈별 헤드 마스크', font=F_T)) + gap * 2)
H = top_h + 70 + zh + 30
sheet = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(sheet)
label(d, (gap, 22), 'v9.56 시합 4포즈 — v9.32 헤드 파츠(h4 · e0 · md · 후드 t1) + v9.56 포즈별 헤드 마스크', F_T)
label(d, (gap, 66), 'guard / jab / cross / weave · 실제 v940 시합 화면(#fme) 캡처 · 포즈마다 마스크로 옛 머리(h0·e1)를 가리고 헤드를 겹침', F_S, DIM)
x = gap
for p, im in zip(poses, panels):
    sheet.paste(im, (x, 96 + 34))
    label(d, (x + im.width // 2, 96 + 6), p.upper(), F_L, FG, 'mm')
    x += im.width + gap
label(d, (gap, top_h + 6), '3× 확대 — cross · weave (머리·어깨·글러브 경계)', F_L)
x = gap
zy = top_h + 44
for p, z in zooms:
    sheet.paste(z, (x, zy))
    label(d, (x + 10, zy + 8), p + ' 3×', F_S, FG)
    x += z.width + gap
sheet.save(os.path.join(OUT, '02-fight-4poses-sheet-md-h4-e0.png'))
print('02-fight-4poses-sheet-md-h4-e0.png', sheet.size)

# ------------------------------------------------------------------ 03 lt/dk 노이즈 전/후 3×
rows = []
for tone, nm in [('lt', '밝은 피부(lt)'), ('dk', '구릿빛 피부(dk)')]:
    b = Image.open(os.path.join(RAW, 'noise-' + tone + '-before.png')).convert('RGB')
    a = Image.open(os.path.join(RAW, 'noise-' + tone + '-after.png')).convert('RGB')
    hd = M['noise-' + tone]['head']
    cx, cy, cw, ch = hd[0] + hd[2] / 2, hd[1] + hd[3] / 2 - 6, hd[2] * 1.5, hd[3] * 1.5
    rect = [cx - cw / 2, cy - ch / 2, cw, ch]
    cb = crop_px(b, rect, DPR_FIGHT); ca = crop_px(a, rect, DPR_FIGHT)   # @3x 캡처 = 3배 확대
    rows.append((nm, cb, ca))
zh = rows[0][1].height; zw = rows[0][1].width
W = max(zw * 2 + gap * 3, int(_D.textlength('v9.56 lt · dk 머리카락 점박이 노이즈 제거 — 3× 확대 전/후 (guard · h0 · e1 · 후드 t1)', font=F_T)) + gap * 2)
H = 92 + (zh + 54) * 2 + 20
sheet = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(sheet)
label(d, (gap, 20), 'v9.56 lt · dk 머리카락 점박이 노이즈 제거 — 3× 확대 전/후 (guard · h0 · e1 · 후드 t1)', F_T)
label(d, (gap, 62), 'BEFORE = v9.56 장식을 떼고 구워진 옛 머리를 그대로 · AFTER = 마스크로 옛 머리 가림 + v9.32 헤드 파츠(h0·e1)', F_S, DIM)
y = 92
for nm, cb, ca in rows:
    label(d, (gap, y), nm + ' · BEFORE (노이즈)', F_L, (255, 170, 150))
    label(d, (gap * 2 + zw, y), nm + ' · AFTER (v9.56)', F_L, (150, 235, 170))
    sheet.paste(cb, (gap, y + 30)); sheet.paste(ca, (gap * 2 + zw, y + 30))
    y += zh + 54
sheet.save(os.path.join(OUT, '03-fight-lt-dk-noise-fixed-3x.png'))
print('03-fight-lt-dk-noise-fixed-3x.png', sheet.size)

# ------------------------------------------------------------------ 04 로비 | 프로필
lob = Image.open(os.path.join(RAW, 'lobby.png')).convert('RGB')
pro = Image.open(os.path.join(RAW, 'profile.png')).convert('RGB')
W = max(lob.width + pro.width + gap * 3, int(_D.textlength('v9.56 — 로비 좌상단 아바타 · 프로필 탭(v9.33) 변경 0 (그대로 유지)', font=F_T)) + gap * 2)
H = 92 + max(lob.height, pro.height) + 24
sheet = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(sheet)
label(d, (gap, 20), 'v9.56 — 로비 좌상단 아바타 · 프로필 탭(v9.33) 변경 0 (그대로 유지)', F_T)
label(d, (gap, 62), '390×844 · @2x — 왼쪽: 로비(좌상단 v9.33 아바타·프레임) / 오른쪽: 프로필 > 아바타 탭', F_S, DIM)
sheet.paste(lob, (gap, 92)); sheet.paste(pro, (gap * 2 + lob.width, 92))
sheet.save(os.path.join(OUT, '04-lobby-profile-v933-untouched-390x844.png'))
print('04-lobby-profile-v933-untouched-390x844.png', sheet.size)

# ------------------------------------------------------------------ 06 4포즈 턱선 교차 검증 3× (md·lt·dk × h4e0 + md h0e1)
chin_tags = [('md-h4e0', 'MD · h4 · e0'), ('lt-h4e0', 'LT · h4 · e0'), ('dk-h4e0', 'DK · h4 · e0'), ('md-h0e1', 'MD · h0 · e1')]
chin_poses = ['guard', 'jab', 'cross', 'weave']
cell_crop = {}
for tag, _ in chin_tags:
    for pz in chin_poses:
        k = 'chin|' + tag + '|' + pz
        if k not in M: cell_crop[(tag, pz)] = None; continue
        im = Image.open(os.path.join(RAW, 'chin-' + tag + '-' + pz + '.png')).convert('RGB')
        hd = M[k]['head']
        cx, cy = hd[0] + hd[2] / 2, hd[1] + hd[3] / 2
        cw, ch = hd[2] * 1.15, hd[3] * 1.45
        cell_crop[(tag, pz)] = crop_px(im, [cx - cw / 2, cy - ch / 2, cw, ch], DPR_FIGHT)
cw = max(c.width for c in cell_crop.values() if c); chh = max(c.height for c in cell_crop.values() if c)
lab_w = 118; gap2 = 10
W6 = lab_w + gap2 + (cw + gap2) * 4 + gap2
title6 = 'v9.56 보정 후 — 시합 4포즈 턱선·목깃 3× 확대 (md·lt·dk × h4·e0 + md h0·e1 · 후드 t1)'
H6 = 92 + 30 + (chh + gap2) * len(chin_tags) + 14
W6 = max(W6, int(_D.textlength(title6, font=F_T)) + gap2 * 2)
sheet6 = Image.new('RGB', (W6, H6), BG); d6 = ImageDraw.Draw(sheet6)
label(d6, (gap2, 18), title6, F_T)
label(d6, (gap2, 60), 'cross·weave 는 아래턱이 후드 목깃 위에 앉고(검은 선 침범 0) · weave 는 머리가 글러브 사이 목깃에 안착 · guard·jab 도 턱선 침범/머리 뜸 없음', F_S, DIM)
x0 = lab_w
for j, pz in enumerate(chin_poses):
    label(d6, (x0 + j * (cw + gap2) + cw // 2, 92), pz.upper(), F_L, FG, 'mm')
y6 = 92 + 26
for tag, lab in chin_tags:
    label(d6, (gap2, y6 + chh // 2), lab, F_S, FG, 'lm')
    for j, pz in enumerate(chin_poses):
        c = cell_crop.get((tag, pz))
        if c: sheet6.paste(c, (x0 + j * (cw + gap2), y6))
    y6 += chh + gap2
sheet6.save(os.path.join(OUT, '06-all-4poses-chin-3x-md-lt-dk.png'))
print('06-all-4poses-chin-3x-md-lt-dk.png', sheet6.size)
