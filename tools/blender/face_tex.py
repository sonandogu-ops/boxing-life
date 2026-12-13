# 얼굴 표정 아틀라스 (PIL). 2D SD 증명사진(assets/face-*.jpg)의 얼굴을 기준으로 그린다.
# 열 6 = 표정 [기본, 공격, 피격, KO, 깜빡, 기쁨] / 행 2 = 눈 [동그란, 매서운]. 칸 256px.
# 칸 좌표계: hero.py 얼굴판의 정면 투영과 같다 (칸 가로 = x -0.2..0.2, 세로 = z -0.035..0.365, 머리 관절 기준).
# 실행: python3 tools/blender/face_tex.py <out.png>
import sys, math
from PIL import Image, ImageDraw, ImageFilter

S = 4            # 슈퍼샘플
C = 256 * S      # 칸 크기
COLS, ROWS = 6, 2
EXPR = ['neutral', 'attack', 'hurt', 'ko', 'blink', 'happy']

LINE = (52, 30, 26, 255)      # 진한 갈색 선
IRIS_TOP = (58, 32, 20)
IRIS_BOT = (150, 92, 52)
BROW = (40, 26, 22, 255)
MOUTH = (120, 52, 46, 255)
WHITE = (255, 255, 255, 255)

def W2P(x, z):
    """머리 관절 기준 월드 좌표(x: 캐릭터 왼쪽 +, z: 위 +) → 칸 픽셀"""
    u = (x + 0.2) / 0.4
    v = (z + 0.035) / 0.4
    return u * C, (1 - v) * C

EYE_Z = 0.132
EYE_X = 0.078
EYE_W = 0.078 * C / 0.4 / 2   # 반폭(px)

def ell(d, cx, cy, rx, ry, **kw):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], **kw)

def iris(img, cx, cy, rx, ry, clip_top=None):
    """세로 그라데이션 홍채 + 동공 + 하이라이트. clip_top: 이 y 위로는 눈꺼풀로 가린다."""
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    steps = 24
    for i in range(steps):
        t = i / (steps - 1)
        col = tuple(int(IRIS_TOP[k] + (IRIS_BOT[k] - IRIS_TOP[k]) * t ** 1.4) for k in range(3)) + (255,)
        y0 = cy - ry + 2 * ry * t
        d.rectangle([cx - rx, y0, cx + rx, y0 + 2 * ry / steps + 1], fill=col)
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    if clip_top is not None:
        ImageDraw.Draw(mask).rectangle([0, 0, img.size[0], clip_top], fill=0)
    d2 = ImageDraw.Draw(lay)
    ell(d2, cx, cy + ry * 0.12, rx * 0.46, ry * 0.5, fill=(30, 16, 12, 255))       # 동공
    ell(d2, cx, cy, rx * 0.98, ry * 0.98, outline=(40, 22, 16, 255), width=int(2.2 * S))  # 테두리
    ell(d2, cx, cy + ry * 0.55, rx * 0.55, ry * 0.22, fill=(196, 140, 92, 140))    # 아래 반사광
    lay.putalpha(Image.composite(lay.getchannel('A'), Image.new('L', img.size, 0), mask))
    img.alpha_composite(lay)
    d3 = ImageDraw.Draw(img)
    ell(d3, cx - rx * 0.35, cy - ry * 0.38, rx * 0.34, ry * 0.26, fill=WHITE)      # 큰 하이라이트
    ell(d3, cx + rx * 0.38, cy + ry * 0.36, rx * 0.14, ry * 0.11, fill=WHITE)      # 작은 하이라이트

def open_eye(img, cx, cy, side, sharp, narrow=0.0, wide=0.0):
    """side: +1 = 캐릭터 왼눈(화면 오른쪽). sharp=매서운 눈. narrow: 위 눈꺼풀을 내린다(0~1)."""
    d = ImageDraw.Draw(img)
    rx = EYE_W
    ry = rx * (1.18 if not sharp else 0.86) * (1 + wide * 0.15)
    top = cy - ry + ry * 2 * narrow * 0.55
    # 흰자
    sc = Image.new('L', img.size, 0)
    ImageDraw.Draw(sc).ellipse([cx - rx * 1.02, cy - ry, cx + rx * 1.02, cy + ry], fill=255)
    ImageDraw.Draw(sc).rectangle([0, 0, img.size[0], top], fill=0)
    if sharp:  # 바깥쪽이 올라간 윗눈꺼풀 → 안쪽 위를 깎는다
        ImageDraw.Draw(sc).polygon([(cx - side * rx * 1.2, cy - ry * 1.2), (cx - side * rx * 1.2, cy - ry * 0.15), (cx + side * rx * 0.2, cy - ry * 1.2)], fill=0)
    white = Image.new('RGBA', img.size, (250, 246, 242, 255))
    img.paste(white, (0, 0), sc)
    iris(img, cx + side * rx * 0.08, cy + ry * 0.08, rx * 0.74, ry * 0.86, clip_top=top)
    # 홍채도 흰자 마스크 밖은 지운다
    # 윗속눈썹(굵은 선) — 바깥쪽 끝이 살짝 길다
    pts = []
    for i in range(25):
        t = i / 24
        a = math.pi * (1 - t)
        x = cx + math.cos(a) * rx * 1.08
        y = max(top, cy - math.sin(a) * ry * 1.02)
        if sharp:
            y += (1 - t if side > 0 else t) * ry * 0.5 - ry * 0.1
        pts.append((x, y))
    d.line(pts, fill=LINE, width=int(5.5 * S), joint='curve')
    ox = cx + side * rx * 1.08
    d.line([(ox, pts[-1 if side > 0 else 0][1]), (ox + side * rx * 0.3, pts[-1 if side > 0 else 0][1] - ry * 0.18)], fill=LINE, width=int(4.5 * S))
    # 아랫선
    d.arc([cx - rx * 0.8, cy - ry * 0.9, cx + rx * 0.8, cy + ry * 1.02], 40, 140, fill=(110, 64, 50, 200), width=int(1.6 * S))

def closed_eye(img, cx, cy, kind='blink', side=1):
    d = ImageDraw.Draw(img)
    rx = EYE_W
    if kind == 'blink':   # 아래로 휜 감은 눈
        d.arc([cx - rx, cy - rx * 0.5, cx + rx, cy + rx * 0.7], 20, 160, fill=LINE, width=int(5 * S))
    elif kind == 'happy':  # ^ 모양
        d.arc([cx - rx * 0.9, cy - rx * 0.35, cx + rx * 0.9, cy + rx * 1.1], 200, 340, fill=LINE, width=int(5.5 * S))
    elif kind == 'squeeze':  # > < 모양
        d.line([(cx - side * rx * 0.8, cy - rx * 0.5), (cx + side * rx * 0.5, cy), (cx - side * rx * 0.8, cy + rx * 0.5)], fill=LINE, width=int(5.5 * S), joint='curve')
    elif kind == 'x':
        r = rx * 0.62
        d.line([(cx - r, cy - r), (cx + r, cy + r)], fill=LINE, width=int(6 * S))
        d.line([(cx - r, cy + r), (cx + r, cy - r)], fill=LINE, width=int(6 * S))

def brow(img, cx, cy, side, angle=0.0, lift=0.0, thick=1.0):
    """angle>0: 안쪽이 내려간 화난 눈썹, <0: 안쪽이 올라간 걱정 눈썹"""
    d = ImageDraw.Draw(img)
    rx = EYE_W * 1.05
    y = cy - lift
    inner = (cx - side * rx * 0.85, y + angle * rx * 0.55)
    outer = (cx + side * rx * 0.95, y - angle * rx * 0.1 + rx * 0.08)
    mid = ((inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - rx * 0.12)
    w0, w1 = 13 * S * thick, 6 * S * thick
    poly = []
    for i in range(11):
        t = i / 10
        x = (1 - t) ** 2 * inner[0] + 2 * (1 - t) * t * mid[0] + t * t * outer[0]
        yy = (1 - t) ** 2 * inner[1] + 2 * (1 - t) * t * mid[1] + t * t * outer[1]
        poly.append((x, yy, w0 + (w1 - w0) * t))
    top = [(x, yy - w / 2) for x, yy, w in poly]
    bot = [(x, yy + w / 2) for x, yy, w in poly][::-1]
    d.polygon(top + bot, fill=BROW)

def blush(img, strength=1.0):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for sx in (1, -1):
        cx, cy = W2P(sx * 0.118, 0.078)
        ell(d, cx, cy, 20 * S, 11 * S, fill=(236, 112, 112, int(120 * strength)))
        for k in range(3):  # 빗금
            x = cx - 9 * S + k * 8 * S
            d.line([(x + 4 * S, cy - 5 * S), (x - 2 * S, cy + 5 * S)], fill=(214, 86, 90, int(150 * strength)), width=int(1.6 * S))
    lay = lay.filter(ImageFilter.GaussianBlur(2.2 * S))
    img.alpha_composite(lay)

def mouth(img, kind):
    d = ImageDraw.Draw(img)
    cx, cy = W2P(0, 0.052)
    if kind == 'smile':
        d.arc([cx - 13 * S, cy - 10 * S, cx + 13 * S, cy + 5 * S], 25, 155, fill=MOUTH, width=int(3.4 * S))
    elif kind == 'grit':  # 이 악문 입
        d.rounded_rectangle([cx - 15 * S, cy - 5 * S, cx + 15 * S, cy + 7 * S], radius=4 * S, fill=(250, 246, 240, 255), outline=LINE, width=int(2.6 * S))
        d.line([(cx - 13 * S, cy + 1 * S), (cx + 13 * S, cy + 1 * S)], fill=(140, 110, 100, 255), width=int(1.4 * S))
    elif kind == 'ouch':  # 물결 입
        pts = [(cx - 14 * S + i * 2 * S, cy + math.sin(i * 0.9) * 3 * S) for i in range(15)]
        d.line(pts, fill=MOUTH, width=int(3.2 * S), joint='curve')
    elif kind == 'open':
        ell(d, cx, cy + 2 * S, 9 * S, 10 * S, fill=(120, 42, 40, 255), outline=LINE, width=int(2.4 * S))
        ell(d, cx, cy + 7 * S, 6 * S, 4 * S, fill=(222, 112, 106, 255))
    elif kind == 'grin':
        d.chord([cx - 16 * S, cy - 9 * S, cx + 16 * S, cy + 14 * S], 0, 180, fill=(130, 46, 42, 255), outline=LINE, width=int(2.6 * S))
        d.chord([cx - 13 * S, cy - 6 * S, cx + 13 * S, cy + 4 * S], 0, 180, fill=(250, 246, 240, 255))
        ell(d, cx, cy + 9 * S, 7 * S, 3 * S, fill=(222, 112, 106, 255))

def nose(img):
    d = ImageDraw.Draw(img)
    cx, cy = W2P(-0.004, 0.096)
    d.arc([cx - 3 * S, cy - 3 * S, cx + 3 * S, cy + 3 * S], 200, 320, fill=(190, 120, 96, 200), width=int(2 * S))

def cell(expr, sharp):
    img = Image.new('RGBA', (C, C), (0, 0, 0, 0))
    blush(img, 1.25 if expr == 'hurt' else (0.7 if expr == 'ko' else 1.0))
    nose(img)
    for side in (1, -1):
        cx, cy = W2P(side * EYE_X, EYE_Z)
        by = cy - EYE_W * 1.62
        if expr == 'neutral':
            open_eye(img, cx, cy, side, sharp)
            brow(img, cx, by, side, angle=0.18 if not sharp else 0.42)
        elif expr == 'attack':
            open_eye(img, cx, cy, side, sharp, narrow=0.72)   # 작은 화면에서도 눈동자가 보이게(실눈 X)
            brow(img, cx, by + EYE_W * 0.32, side, angle=0.95, thick=1.15)
        elif expr == 'hurt':
            open_eye(img, cx, cy, side, sharp, narrow=0.5 if side > 0 else 0.62)   # 찡그려도 두 눈은 뜬 채(시합 중 얼굴이 읽히게)
            brow(img, cx, by - EYE_W * 0.1, side, angle=-0.7)
        elif expr == 'ko':
            closed_eye(img, cx, cy, 'x')
            brow(img, cx, by - EYE_W * 0.2, side, angle=-0.55)
        elif expr == 'blink':
            closed_eye(img, cx, cy, 'blink')
            brow(img, cx, by, side, angle=0.18 if not sharp else 0.42)
        elif expr == 'happy':
            closed_eye(img, cx, cy, 'happy')
            brow(img, cx, by - EYE_W * 0.18, side, angle=-0.15)
    mouth(img, {'neutral': 'smile', 'attack': 'grit', 'hurt': 'ouch', 'ko': 'open', 'blink': 'smile', 'happy': 'grin'}[expr])
    return img

def main(out):
    atlas = Image.new('RGBA', (C * COLS, C * ROWS), (0, 0, 0, 0))
    for r, sharp in enumerate((False, True)):
        for c, e in enumerate(EXPR):
            atlas.alpha_composite(cell(e, sharp), (c * C, r * C))
    atlas = atlas.resize((256 * COLS, 256 * ROWS), Image.LANCZOS)
    atlas.save(out, optimize=True)
    print('face atlas →', out, atlas.size)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'face.png')
