# 시합 2D 배경 일러스트 (로컬 / 프로 / 월드). 3D 링·선수는 투명 캔버스로 이 위에 올라간다.
# 관중은 2D 실루엣으로만 그린다(3D 관중 메시 없음). 따뜻한 크림·노을·원목 팔레트.
# 실행: python3 tools/art/arena_bg.py assets   → assets/arena-local.webp, arena-pro.webp, arena-world.webp
import sys, os, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops

W, H = 900, 1300
S = 2  # 슈퍼샘플

def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))

def vgrad(w, h, stops):
    im = Image.new('RGB', (w, h))
    px = im.load()
    for y in range(h):
        t = y / (h - 1)
        for k in range(len(stops) - 1):
            if stops[k][0] <= t <= stops[k + 1][0]:
                f = (t - stops[k][0]) / max(1e-6, stops[k + 1][0] - stops[k][0])
                c = lerp(stops[k][1], stops[k + 1][1], f); break
        for x in range(w): px[x, y] = c
    return im

def glow(size, center, radius, color, alpha=200, blur=None):
    lay = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx, cy = center
    rx, ry = radius if isinstance(radius, tuple) else (radius, radius)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=color + (alpha,))
    return lay.filter(ImageFilter.GaussianBlur(blur or max(rx, ry) * 0.5))

def beam(size, top, bottom_l, bottom_r, color, alpha=70, blur=18):
    lay = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.polygon([top, bottom_l, bottom_r], fill=color + (alpha,))
    # 아래로 갈수록 옅게
    mask = Image.new('L', size, 0)
    md = ImageDraw.Draw(mask)
    for y in range(size[1]):
        t = (y - top[1]) / max(1, (bottom_l[1] - top[1]))
        md.line([(0, y), (size[0], y)], fill=int(255 * max(0, min(1, 1 - t * 0.85))))
    lay.putalpha(ImageChops.multiply(lay.getchannel('A'), mask))
    return lay.filter(ImageFilter.GaussianBlur(blur))

def crowd(img, y0, rows, color, rim, density=1.0, seed=1, scale=1.0, flashes=0, signs=None, chairs=False):
    """머리·어깨 실루엣 관중. 위쪽 가장자리에 따뜻한 림라이트."""
    rnd = random.Random(seed)
    w = img.size[0]
    for r in range(rows):
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        rl = Image.new('RGBA', img.size, (0, 0, 0, 0))
        dr = ImageDraw.Draw(rl)
        s = scale * (0.75 + r * 0.16) * S
        y = y0 + r * 46 * S * scale
        x = -20 * S
        col = lerp(color, (0, 0, 0), 0.1 * (rows - r - 1))
        while x < w + 20 * S:
            step = (34 + rnd.uniform(-6, 10)) * s
            if rnd.random() < density:
                hr = (11 + rnd.uniform(-1.5, 2.5)) * s
                hx = x + rnd.uniform(-3, 3) * s
                hy = y + rnd.uniform(-5, 4) * s
                # 어깨
                d.rounded_rectangle([hx - hr * 1.9, hy + hr * 0.8, hx + hr * 1.9, hy + hr * 5], radius=int(hr * 1.2), fill=col + (255,))
                d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=col + (255,))
                dr.arc([hx - hr, hy - hr, hx + hr, hy + hr], 200, 320, fill=rim + (200,), width=int(2.2 * S))
                dr.arc([hx - hr * 1.9, hy + hr * 0.8, hx + hr * 1.9, hy + hr * 3.2], 200, 260, fill=rim + (120,), width=int(2 * S))
                if signs and rnd.random() < 0.08:  # 응원 피켓
                    c2 = rnd.choice(signs)
                    pw, ph = 26 * s, 18 * s
                    d.rectangle([hx - pw / 2, hy - hr - ph - 6 * s, hx + pw / 2, hy - hr - 6 * s], fill=c2 + (255,))
                    d.line([(hx, hy - hr - 6 * s), (hx, hy)], fill=col + (255,), width=int(2 * S))
                if r == rows - 1 and rnd.random() < 0.06:  # 손 든 사람
                    d.rounded_rectangle([hx + hr * 1.2, hy - hr * 3, hx + hr * 1.9, hy + hr], radius=int(hr * 0.35), fill=col + (255,))
            x += step
        if chairs and r == rows - 1:
            for k in range(0, w, int(40 * S)):
                d.rectangle([k, y + 45 * s, k + 30 * S, y + 52 * s], fill=lerp(col, (120, 80, 50), 0.4) + (255,))
        img.alpha_composite(lay)
        img.alpha_composite(rl)
    for _ in range(flashes):  # 카메라 플래시
        fx, fy = rnd.uniform(0, w), rnd.uniform(y0 - 20 * S, y0 + rows * 46 * S * scale)
        img.alpha_composite(glow(img.size, (fx, fy), 7 * S, (255, 248, 230), 230, 4 * S))
        img.alpha_composite(glow(img.size, (fx, fy), 2.5 * S, (255, 255, 255), 255, 1 * S))

def bokeh(img, n, area, colors, seed=5, rmax=16):
    rnd = random.Random(seed)
    x0, y0, x1, y1 = area
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        r = rnd.uniform(4, rmax) * S
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        c = rnd.choice(colors)
        d.ellipse([x - r, y - r, x + r, y + r], fill=c + (rnd.randint(40, 110),))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.5 * S)))

def truss(img, y, color, lamps, lamp_col):
    d = ImageDraw.Draw(img)
    w = img.size[0]
    d.rectangle([0, y, w, y + 10 * S], fill=color + (255,))
    d.rectangle([0, y + 26 * S, w, y + 32 * S], fill=color + (255,))
    for x in range(0, w, int(28 * S)):
        d.line([(x, y + 10 * S), (x + 14 * S, y + 26 * S)], fill=color + (255,), width=int(3 * S))
        d.line([(x + 14 * S, y + 26 * S), (x + 28 * S, y + 10 * S)], fill=color + (255,), width=int(3 * S))
    for lx in lamps:
        d.rounded_rectangle([lx - 14 * S, y + 30 * S, lx + 14 * S, y + 58 * S], radius=6 * S, fill=lerp(color, (0, 0, 0), 0.3) + (255,))
        img.alpha_composite(glow(img.size, (lx, y + 56 * S), 26 * S, lamp_col, 230, 12 * S))
        d.ellipse([lx - 9 * S, y + 48 * S, lx + 9 * S, y + 62 * S], fill=(255, 250, 235, 255))

def banner(img, box, col, edge, emblem=None):
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    d.rectangle(box, fill=col + (255,))
    d.rectangle([x0, y0, x1, y0 + 5 * S], fill=edge + (255,)); d.rectangle([x0, y1 - 5 * S, x1, y1], fill=edge + (255,))
    # 아래 삼각 깃발 끝
    d.polygon([(x0, y1), (x1, y1), ((x0 + x1) / 2, y1 + (x1 - x0) * 0.35)], fill=col + (255,))
    if emblem:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + 4 * S
        r = (x1 - x0) * 0.28
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=edge + (255,), width=int(3 * S))
        d.polygon([(cx, cy - r * 0.6), (cx + r * 0.18, cy - r * 0.15), (cx + r * 0.6, cy - r * 0.12), (cx + r * 0.25, cy + r * 0.15),
                   (cx + r * 0.38, cy + r * 0.6), (cx, cy + r * 0.32), (cx - r * 0.38, cy + r * 0.6), (cx - r * 0.25, cy + r * 0.15),
                   (cx - r * 0.6, cy - r * 0.12), (cx - r * 0.18, cy - r * 0.15)], fill=edge + (255,))

def grain(img, amt=10, seed=3):
    rnd = random.Random(seed)
    n = Image.effect_noise(img.size, amt).convert('L')
    n = n.point(lambda v: 128 + (v - 128) // 2)
    rgb = img.convert('RGB')
    return Image.blend(rgb, ImageChops.overlay(rgb, Image.merge('RGB', (n, n, n))), 0.35)

def vignette(img, k=0.55, col=(20, 10, 8)):
    w, h = img.size
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    d.ellipse([-w * 0.25, -h * 0.15, w * 1.25, h * 1.1], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(w * 0.18))
    dark = Image.new('RGBA', (w, h), col + (255,))
    inv = Image.eval(m, lambda v: int((255 - v) * k))
    img.paste(dark, (0, 0), inv)

def local():
    w, h = W * S, H * S
    img = vgrad(w, h, [(0, (110, 70, 48)), (0.25, (150, 98, 62)), (0.42, (122, 78, 50)), (0.6, (70, 44, 32)), (1, (40, 26, 20))]).convert('RGBA')
    d = ImageDraw.Draw(img)
    # 높은 창문 (노을빛)
    for i in range(4):
        x = 60 * S + i * 210 * S
        img.alpha_composite(glow((w, h), (x + 70 * S, 150 * S), (110 * S, 110 * S), (255, 196, 120), 90, 40 * S))
        d.rounded_rectangle([x, 50 * S, x + 140 * S, 250 * S], radius=8 * S, fill=(255, 214, 150, 255), outline=(92, 58, 38, 255), width=int(10 * S))
        d.line([(x + 70 * S, 50 * S), (x + 70 * S, 250 * S)], fill=(92, 58, 38, 255), width=int(8 * S))
        d.line([(x, 150 * S), (x + 140 * S, 150 * S)], fill=(92, 58, 38, 255), width=int(8 * S))
        img.alpha_composite(beam((w, h), (x + 70 * S, 160 * S), (x - 90 * S, 800 * S), (x + 120 * S, 800 * S), (255, 200, 130), 45, 26 * S))
    # 나무 벽판
    for y in range(270 * S, 440 * S, 22 * S):
        d.line([(0, y), (w, y)], fill=(110, 70, 44, 255), width=int(2 * S))
    # 현수막(글자 없이 띠 + 엠블럼)
    banner(img, (330 * S, 268 * S, 570 * S, 340 * S), (190, 62, 48), (246, 214, 160), emblem=True)
    for bx, bc in ((90 * S, (52, 82, 140)), (690 * S, (52, 82, 140))):
        banner(img, (bx, 275 * S, bx + 110 * S, 335 * S), bc, (246, 214, 160))
    # 접이식 의자 관중(성기게)
    crowd(img, 400 * S, 3, (74, 46, 36), (255, 196, 130), density=0.7, seed=11, scale=1.0, chairs=True)
    img = img.filter(ImageFilter.GaussianBlur(0.6 * S))
    vignette(img, 0.5, (40, 22, 14))
    return img

def pro():
    w, h = W * S, H * S
    img = vgrad(w, h, [(0, (40, 22, 26)), (0.22, (84, 38, 38)), (0.45, (58, 28, 30)), (1, (22, 12, 14))]).convert('RGBA')
    truss(img, 30 * S, (40, 30, 32), [150 * S, 330 * S, 570 * S, 750 * S], (255, 214, 150))
    for lx, tx in ((150, 330), (330, 420), (570, 480), (750, 570)):
        img.alpha_composite(beam((w, h), (lx * S, 90 * S), ((tx - 160) * S, 800 * S), ((tx + 160) * S, 800 * S), (255, 214, 160), 55, 22 * S))
    # 뒤 벽 LED 띠(글자 없음, 은은한 그라데이션)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([60 * S, 250 * S, 840 * S, 300 * S], radius=10 * S, fill=(120, 34, 34, 255))
    img.alpha_composite(glow((w, h), (450 * S, 275 * S), (380 * S, 40 * S), (255, 140, 90), 120, 22 * S))
    for i in range(3):
        banner(img, ((120 + i * 270) * S, 140 * S, (220 + i * 270) * S, 220 * S), (150, 32, 36), (233, 193, 92), emblem=(i == 1))
    crowd(img, 330 * S, 5, (40, 22, 24), (255, 190, 130), density=0.92, seed=21, scale=1.0, flashes=14, signs=[(246, 226, 180), (233, 193, 92)])
    bokeh(img, 40, (0, 300 * S, w, 560 * S), [(255, 214, 150), (255, 170, 120)], seed=8)
    vignette(img, 0.6, (14, 6, 8))
    return img

def world():
    w, h = W * S, H * S
    img = vgrad(w, h, [(0, (40, 18, 40)), (0.2, (96, 34, 58)), (0.45, (70, 26, 40)), (1, (20, 10, 16))]).convert('RGBA')
    truss(img, 20 * S, (36, 24, 36), [120 * S, 280 * S, 450 * S, 620 * S, 780 * S], (255, 222, 150))
    for lx, tx, c in ((120, 300, (255, 206, 120)), (280, 400, (255, 236, 190)), (450, 450, (255, 220, 150)), (620, 500, (255, 236, 190)), (780, 600, (255, 206, 120))):
        img.alpha_composite(beam((w, h), (lx * S, 80 * S), ((tx - 150) * S, 800 * S), ((tx + 150) * S, 800 * S), c, 60, 20 * S))
    d = ImageDraw.Draw(img)
    # 대형 스크린 2개 (금색 테두리, 글로우)
    for x0 in (70, 560):
        d.rounded_rectangle([x0 * S, 110 * S, (x0 + 270) * S, 220 * S], radius=12 * S, fill=(52, 18, 34, 255), outline=(233, 193, 92, 255), width=int(5 * S))
        img.alpha_composite(glow((w, h), ((x0 + 135) * S, 165 * S), (120 * S, 60 * S), (255, 120, 110), 110, 26 * S))
    # 가운데 벨트 엠블럼(금)
    banner(img, (380 * S, 110 * S, 520 * S, 220 * S), (110, 22, 40), (240, 202, 102), emblem=True)
    crowd(img, 280 * S, 7, (36, 16, 28), (255, 200, 150), density=0.97, seed=31, scale=0.9, flashes=40, signs=[(240, 202, 102), (246, 226, 200), (220, 70, 70)])
    bokeh(img, 90, (0, 250 * S, w, 600 * S), [(255, 222, 150), (255, 160, 140), (240, 202, 102)], seed=9, rmax=12)
    # 금 꽃가루
    rnd = random.Random(4)
    for _ in range(70):
        x, y = rnd.uniform(0, w), rnd.uniform(0, 600 * S)
        r = rnd.uniform(2, 5) * S
        d.polygon([(x, y - r), (x + r * 0.5, y), (x, y + r), (x - r * 0.5, y)], fill=(250, 214, 120, 200))
    vignette(img, 0.6, (12, 4, 10))
    return img

def main(outdir):
    for name, fn in (('local', local), ('pro', pro), ('world', world)):
        im = fn()
        im = im.resize((W, H), Image.LANCZOS)
        im = grain(im, 14)
        p = os.path.join(outdir, 'arena-%s.webp' % name)
        im.save(p, 'WEBP', quality=82, method=6)
        print(p, os.path.getsize(p))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'assets')
