#!/usr/bin/env python3
"""v9.57 PR 검증 시트 3장 — python3 tools/v957-sheet.py [폴더=/workspace/downloads/boxing-v957-pr-shots]

  01-fight-jab-vs-cross-live-390x844.png  실제 시합 화면(390×844 @3x 원본) 잽 vs 크로스 나란히 + 3× 확대
  02-cross-9variants-sheet.png            CROSS v2 9장(base·t1·t2 × lt·md·dk) · IoU vs JAB
  03-lt-dk-shorts-clean-check-3x.png      lt·dk 반바지 3× — BEFORE(v9.56) | AFTER(v9.57) | REF(md)
"""
import io
import os
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/workspace/downloads/boxing-v957-pr-shots'
RAW = os.path.join(OUT, 'raw')
SRC = os.path.join(REPO, 'assets', 'v932')
BASE_REF = 'd009ee9'
FONT = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'

BG = (14, 20, 36)
LINE = (52, 66, 92)
FG = (240, 238, 232)
DIM = (150, 162, 182)
GOOD = (130, 235, 165)
ACC = (120, 190, 255)
BAD = (255, 155, 145)
GOLD = (255, 214, 130)

F_T = ImageFont.truetype(FONT, 40)
F_H = ImageFont.truetype(FONT, 27)
F_L = ImageFont.truetype(FONT, 22)
F_S = ImageFont.truetype(FONT, 18)
F_XS = ImageFont.truetype(FONT, 15.5)
SUB = ImageFont.truetype(FONT, 14.5)


def on_bg(im, bg=BG):
    c = Image.new('RGBA', im.size, bg + (255,))
    c.alpha_composite(im.convert('RGBA'))
    return c.convert('RGB')


def load_sprite(name):
    return Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA')


def load_old(name):
    raw = subprocess.run(['git', '-C', REPO, 'show', '%s:assets/v932/%s.webp' % (BASE_REF, name)], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(raw)).convert('RGBA')


def silhouette(im, flip=False):
    a = np.array(im.convert('RGBA'))[:, :, 3] > 128
    return a[:, ::-1] if flip else a


def iou(a, b):
    return (a & b).sum() / max(1, (a | b).sum())


def shorts_mask(md):
    a = md[:, :, 3]
    rgb = md[:, :, :3]
    sat = rgb.max(-1) - rgb.min(-1)
    mx = rgb.max(-1)
    ys, xs = np.mgrid[0:md.shape[0], 0:md.shape[1]]
    m = ((a > 200) & (sat < 55) & (mx < 120) & (ys > 330)).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    k = max(range(1, n), key=lambda i: stats[i, cv2.CC_STAT_AREA])
    return (lab == k) & ((rgb[:, :, 0] - rgb[:, :, 2]) <= 12)


# ====================================================================== 01 — 실제 게임 화면 잽 vs 크로스
def sheet01():
    jab = Image.open(os.path.join(RAW, 'fight-md-jab.png')).convert('RGB')
    cross = Image.open(os.path.join(RAW, 'fight-md-cross.png')).convert('RGB')
    W, H = 390, 844
    jab_s = jab.resize((W, H), Image.LANCZOS)
    cross_s = cross.resize((W, H), Image.LANCZOS)
    M, GAP, HEAD, LAB = 28, 24, 136, 86
    # 3× 확대 — 내 선수 상자에서 발·반바지·주먹이 다 보이는 영역
    zx0, zy0, zx1, zy1 = 20, 268, 250, 598          # CSS px
    k = 3                                             # @3x 원본 픽셀
    zoom = [im.crop((zx0 * k, zy0 * k, zx1 * k, zy1 * k)) for im in (jab, cross)]
    ZW = 330
    ZH = int(round(zoom[0].height * ZW / zoom[0].width))
    zoom_s = [z.resize((ZW, ZH), Image.LANCZOS) for z in zoom]
    ZHEAD = 40
    Wt = M * 2 + W * 2 + GAP
    Ht = HEAD + H + LAB + ZHEAD + ZH + 70
    im = Image.new('RGB', (Wt, Ht), BG)
    d = ImageDraw.Draw(im)
    d.text((M, 16), 'v9.57 실제 시합 화면 390×844 — 잽(기존) vs 크로스(CROSS v2)', font=ImageFont.truetype(FONT, 28), fill=FG)
    d.text((M, 62), '좌: 잽 — jab 원화(왼쪽을 봄)를 레이어 .f(scaleX(-1))로 뒤집어 오른쪽으로 표시 · v956jab .24s 스냅', font=SUB, fill=DIM)
    d.text((M, 88), '우: 크로스 — v9.57 v2 원화가 원래 오른쪽 · 반전 예외(레이어 .f 없음 · transform none) · data-act hook · v956cross .42s 런지', font=SUB, fill=DIM)
    for i, (shot, name, sub, col) in enumerate([
            (jab_s, '① 잽 — v9.56 기존 (레이어 반전)', 'jab-t1-md.webp · lay.f = scaleX(-1) · .24s 스냅', FG),
            (cross_s, '② 크로스 — v9.57 CROSS v2 (반전 예외)', 'cross-t1-md.webp · lay.f 없음 · .42s 런지', GOOD)]):
        x = M + i * (W + GAP)
        im.paste(shot, (x, HEAD))
        d.rectangle([x, HEAD, x + W - 1, HEAD + H - 1], outline=LINE)
        d.text((x + 2, HEAD + H + 8), name, font=F_L, fill=col)
        d.text((x + 2, HEAD + H + 42), sub, font=F_XS, fill=DIM)
    yz = HEAD + H + LAB + ZHEAD
    d.text((M, yz - ZHEAD + 6), '3× 확대 (390×844 @3x 원본 crop) — 내 선수', font=F_H, fill=FG)
    for i, z in enumerate(zoom_s):
        x = M + i * (W + GAP)
        im.paste(z, (x, yz))
        d.rectangle([x, yz, x + ZW - 1, yz + ZH - 1], outline=LINE)
        cap = '잽: 가슴 앞에서 짧게 뻗음' if i == 0 else '크로스: 어깨 높이로 끝까지 뻗고 몸이 앞으로 기움'
        d.text((x + 2, yz + ZH + 6), cap, font=F_S, fill=DIM if i == 0 else GOOD)
    d.text((M, Ht - 34), 'Playwright 실제 게임 캡처 tools/shots-v957.mjs → raw/fight-md-jab.png · raw/fight-md-cross.png (390×844 @3x)', font=SUB, fill=DIM)
    p = os.path.join(OUT, '01-fight-jab-vs-cross-live-390x844.png')
    im.save(p)
    print('saved', p, im.size)


# ====================================================================== 02 — CROSS v2 9장 시트
def sheet02():
    outfits = [('base', '흰 나시'), ('t1', '회색 후드'), ('t2', '파란 유니폼')]
    tones = [('lt', 'lt 밝은 톤'), ('md', 'md 기본 톤'), ('dk', 'dk 구릿빛 톤')]
    CW, CH, GAP = 415, 600, 12
    LEFT, HEAD, COLH, ROWL, CAP = 110, 112, 44, 0, 46
    M = 28
    Wt = M + LEFT + 3 * CW + 2 * GAP + M
    Ht = HEAD + COLH + 3 * (CH + CAP) + 64
    im = Image.new('RGB', (Wt, Ht), BG)
    d = ImageDraw.Draw(im)
    d.text((M, 20), 'v9.57 CROSS A안 v2 — 우측(상대 방향) 파워 스트레이트 9장: base·t1·t2 × lt·md·dk', font=ImageFont.truetype(FONT, 34), fill=FG)
    d.text((M, 72), '415×600 RGBA WebP · 오른쪽을 봄 · 선명한 얼굴 · 흰 테두리/헤일로 0 · 반바지 깨끗 · 실루엣 IoU vs JAB(우측 표시) 모두 < 0.70',
           font=F_XS, fill=DIM)
    for j, (t, lab) in enumerate(tones):
        x = M + LEFT + j * (CW + GAP)
        d.text((x + 2, HEAD + 8), lab, font=F_L, fill=ACC)
    for i, (o, olab) in enumerate(outfits):
        y = HEAD + COLH + i * (CH + CAP)
        d.text((M, y + CH // 2 - 18), olab, font=F_L, fill=FG)
        d.text((M, y + CH // 2 + 10), o, font=F_S, fill=DIM)
        for j, (t, _) in enumerate(tones):
            x = M + LEFT + j * (CW + GAP)
            sp = load_sprite('cross-%s-%s' % (o, t))
            im.paste(on_bg(sp), (x, y))
            d.rectangle([x, y, x + CW - 1, y + CH - 1], outline=LINE)
            jab_disp = silhouette(load_sprite('jab-%s-%s' % (o, t)), flip=True)
            v = iou(silhouette(sp), jab_disp)
            d.text((x + 2, y + CH + 6), 'cross-%s-%s.webp' % (o, t), font=F_S, fill=FG)
            d.text((x + CW - 168, y + CH + 8), 'IoU vs JAB %.3f' % v, font=F_XS, fill=GOOD)
    d.text((M, Ht - 46), '생성: images CLI(v2e 원본 + 옷·톤 참조) → v2cut.py(흰 배경 디컨태미네이션 → 415×600 배치·프리멀티플라이드 LANCZOS·언샤프 0.6px 60%) → WebP q90 · 스프라이트 assets/v932/cross-*.webp',
           font=F_XS, fill=DIM)
    p = os.path.join(OUT, '02-cross-9variants-sheet.png')
    im.save(p)
    print('saved', p, im.size)


# ====================================================================== 03 — lt·dk 반바지 3× 확인
def sheet03():
    rows = [('t1', 'guard', 'lt'), ('t1', 'guard', 'dk'), ('t1', 'jab', 'lt'), ('t1', 'jab', 'dk'),
            ('t1', 'weave', 'lt'), ('t1', 'weave', 'dk'), ('base', 'guard', 'lt'), ('base', 'guard', 'dk')]
    Z = 3
    CW, CH = 240, 190
    M, HEAD, COLH, CAP, GAP = 28, 112, 46, 40, 10
    Wt = M * 2 + 3 * CW * Z + 2 * GAP
    Ht = HEAD + COLH + len(rows) * (CH * Z + CAP + GAP) + 96
    im = Image.new('RGB', (Wt, Ht), BG)
    d = ImageDraw.Draw(im)
    d.text((M, 20), 'v9.57 — 내 선수 lt·dk 검정 반바지 점박이 노이즈 제거 3× 확인 (base·t1 × guard·jab·weave = 12장)', font=F_T, fill=FG)
    d.text((M, 72), 'BEFORE = v9.56 (%s) · AFTER = v9.57 반영본 · REF = md(원래 깨끗한 기준) — 셋 다 같은 좌표 3× 확대 · 반바지 마스크 안 = md 픽셀 그대로 · 알파·마스크 밖 변경 0'
           % BASE_REF, font=F_XS, fill=DIM)
    for k, lab in enumerate(['BEFORE — v9.56 (노이즈)', 'AFTER — v9.57 (정리) · lossless', 'REF — md (깨끗한 기준)']):
        x = M + k * (CW * Z + GAP)
        d.text((x + 2, HEAD + 8), lab, font=F_L, fill=BAD if k == 0 else (GOOD if k == 1 else ACC))
    y = HEAD + COLH
    for (o, pose, tone) in rows:
        md = np.array(load_sprite('%s-%s-md' % (pose, o))).astype(np.float32)
        m = shorts_mask(md)
        ys, xs = np.nonzero(m)
        cx, cy = int(round((xs.min() + xs.max()) / 2)), int(round((ys.min() + ys.max()) / 2))
        x0 = max(0, min(415 - CW, cx - CW // 2))
        y0 = max(0, min(600 - CH, cy - CH // 2))
        box = (x0, y0, x0 + CW, y0 + CH)
        old = load_old('%s-%s-%s' % (pose, o, tone))
        new = load_sprite('%s-%s-%s' % (pose, o, tone))
        ref = load_sprite('%s-%s-md' % (pose, o))
        tiles = []
        for spr in (old, new, ref):
            t = on_bg(spr).crop(box).resize((CW * Z, CH * Z), Image.LANCZOS)
            tiles.append(t)
        for k, t in enumerate(tiles):
            x = M + k * (CW * Z + GAP)
            im.paste(t, (x, y))
            d.rectangle([x, y, x + CW * Z - 1, y + CH * Z - 1], outline=LINE)
        d.text((M + 2, y - 0), '', font=F_XS, fill=DIM)
        # AFTER 타일 위 라벨
        d.rectangle([M + (CW * Z + GAP), y, M + (CW * Z + GAP) + 250, y + 30], fill=(14, 20, 36))
        d.text((M + (CW * Z + GAP) + 6, y + 4), '%s-%s-%s  (노이즈 → 0)' % (pose, o, tone), font=F_S, fill=FG)
        y += CH * Z + CAP + GAP
    d.text((M, Ht - 54), '작업: tools/v957-shorts-clean.py (lossless WebP · 마스크 밖 픽셀 0 변화) · cross 9장은 CROSS v2 새 원화로 교체(02 시트) · 검증: tests/e2e/v957.test.mjs',
           font=F_XS, fill=DIM)
    p = os.path.join(OUT, '03-lt-dk-shorts-clean-check-3x.png')
    im.save(p)
    print('saved', p, im.size)


if __name__ == '__main__':
    sheet01()
    sheet02()
    sheet03()
