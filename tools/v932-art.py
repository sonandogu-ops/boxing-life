#!/usr/bin/env python3
"""v9.32 — 기본 바디·의상·포즈 완성 일러스트 → assets/v932/*.webp 스프라이트 빌드.

원본(864×1152 크림 배경 PNG)을 지우고(테두리 플러드필 + 닫힌 배경 구멍 시드 제거 + 가장자리 디프린지),
고정 캔버스로 잘라 600px 높이 WebP 로 줄인다. 피부톤 lt·dk 는 기본 3종
(gen-base-lt/md/dk)에서 얻은 피부 팔레트 변환으로 md 원화에서 만든다.

닫힌 배경 구멍(겨드랑이~옆구리 팔-몸통 사이, 뻗은 팔 안쪽, 다리 사이, 로브 슬릿, 왕관 틈)은
원화별 좌표 시드(HOLE_SEEDS, 원본 864×1152 좌표)로만 뚫는다 — 시드가 없는 흰 나시·양말·신발·
유니폼·흰 줄무늬·눈 흰자·후드끈은 절대 지워지지 않는다(오탐 0). 시드에서 시작한 영역 성장은
TGROW 색 문턱까지 넓히되, 다른 투명/불투명 구성요소(흰 옷·눈·피부)와 테두리에 닿은 배경은
건드리지 못하게 막아 원화가 바뀌어도 흰 옷으로 번지지 않는다.

사용:
  python3 tools/v932-art.py --raw-lt downloads/boxing-v932-base-body/raw \
                            --raw downloads/boxing-v932-base-body/raw \
                            --raw2 downloads/boxing-v932-pr23/raw \
                            --out assets/v932
  (경로는 저장소 루트 기준 상대경로 또는 절대경로)

입력 파일 이름 (raw / raw2 폴더 안):
  idle : gen-base-{lt,md,dk}-v1.png · gen-outfit-{t1,t2,t3,t4,t5,s1,s2,s3,s4}-v1.png
  pose : gen-pose-guard-v2.png · gen-pose-jab-v1.png · gen-pose-weave-v1.png · gen-pose-cross-v1.png (base)
         gen-pose-{t1,t2}-{guard,jab,cross,weave}-v1.png
출력: idle-<outfit>-<tone>.webp (241×600) · <pose>-<outfit>-<tone>.webp (415×600) 총 66장
"""
import argparse, os
import numpy as np
from collections import deque
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree


def dilate(mask, n=1):
    m = mask.copy()
    for _ in range(n):
        p = np.pad(m, 1, constant_values=False)
        m = (p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
             | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:])
    return m


# 닫힌 배경 구멍 시드 (원본 864×1152 좌표). 각 점이 속한 '테두리와 안 닿은 배경색 연결요소'만 뚫는다.
# 절대 시드하지 말 것: 흰 민소매 나시(몸통·어깨끈), 흰 양말, 흰 신발·끈, 흰 반바지·유니폼(t3·s1),
#   흰 줄무늬(t2·s1·t3 몸판·반바지 옆선), 눈 흰자, 후드 끈.
HOLE_SEEDS = {
    # 기본 바디(흰 나시 + 반바지) — 좌우 팔-몸통 사이
    'gen-base-lt-v1.png': [(333, 663), (548, 708)],
    'gen-base-md-v1.png': [(333, 663), (548, 708)],
    'gen-base-dk-v1.png': [(333, 663), (548, 708)],
    # 회색 후드 t1 — 왼쪽 겨드랑이(위 가는 틈 + 아래 구멍), 오른쪽 팔-몸통
    'gen-outfit-t1-v1.png': [(335, 630), (330, 690), (551, 710)],
    # 네이비 탱크 t2 — 왼쪽 겨드랑이, 오른쪽 팔-몸통(위·아래)
    'gen-outfit-t2-v1.png': [(338, 649), (536, 664), (549, 715)],
    # 아마추어 유니폼 t3 — 좌우 팔-몸통
    'gen-outfit-t3-v1.png': [(337, 651), (545, 698)],
    # 블랙 로브 t4 — 닫힌 틈 없음
    'gen-outfit-t4-v1.png': [],
    # 챔피언 골드 로브 t5 — 좌우 팔-몸통 + 왕관 왼쪽 뾰족이와 머리 사이 틈
    'gen-outfit-t5-v1.png': [(334, 652), (550, 704), (372, 112)],
    # 태극 국가대표 s1 — 좌우 팔-몸통(위·아래)
    'gen-outfit-s1-v1.png': [(337, 651), (536, 664), (549, 715)],
    # 네온 사이버 s2 — 왼쪽 겨드랑이(위 틈 + 아래 구멍), 오른쪽 팔-몸통
    'gen-outfit-s2-v1.png': [(334, 688), (340, 625), (548, 714)],
    # 스트릿 카모 s3 — 왼쪽 겨드랑이(위 틈 + 아래 구멍), 오른쪽 팔-몸통
    'gen-outfit-s3-v1.png': [(328, 696), (338, 624), (552, 723)],
    # 다크 레전드 s4 — 로브 소매와 몸판 사이 슬릿(위·아래) + 왼쪽 머리카락·모피 깃 사이 틈
    'gen-outfit-s4-v1.png': [(324, 680), (337, 636), (357, 398)],
    # 포즈 base — 가드(주먹-머리 사이), 잽(다리 사이), 크로스(뻗은 팔 아래 겨드랑이)
    'gen-pose-guard-v2.png': [(525, 451)],
    'gen-pose-jab-v1.png': [(420, 945)],
    'gen-pose-weave-v1.png': [],
    'gen-pose-cross-v1.png': [(334, 502)],
    # 포즈 t1 — 위빙 왼쪽 글러브와 얼굴·옷깃 사이
    'gen-pose-t1-guard-v1.png': [],
    'gen-pose-t1-jab-v1.png': [],
    'gen-pose-t1-cross-v1.png': [],
    'gen-pose-t1-weave-v1.png': [(296, 545)],
    # 포즈 t2 — 위빙 턱·오른쪽 글러브 사이
    'gen-pose-t2-guard-v1.png': [],
    'gen-pose-t2-jab-v1.png': [],
    'gen-pose-t2-cross-v1.png': [],
    'gen-pose-t2-weave-v1.png': [(588, 562)],
}


# 포즈 jab 은 발밑에 그림자를 그린 원화라, 다리 사이 배경을 뚫을 때 그 그림자(연회색 그라데이션)까지
# 같이 걷어낸다(다른 포즈·로비에는 그림자가 없어 같은 규칙으로는 안 넓힌다).
TGROW_BY_IMAGE = {
    'gen-pose-jab-v1.png': 180,
}


def key_bg(path, T=22, FEATHER=2, TGROW=44, apply_holes=True):
    """크림 배경 → 투명 RGBA. 테두리에서 플러드필(닫힌 흰 나시·양말은 안 들어간다),
    원화별 HOLE_SEEDS 가 있으면 그 연결요소(닫힌 배경 구멍)만 뚫는다.
    가장자리 띠는 가까운 '핵심' 픽셀 색과의 비율로 알파를 정하고 배경색을 빼서 디프린지."""
    TGROW = TGROW_BY_IMAGE.get(os.path.basename(path), TGROW)
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    h, w, _ = a.shape
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    bg = np.median(border, 0)
    dist = np.abs(a - bg).sum(2)
    passable = dist < T
    bgmask = np.zeros((h, w), bool)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if passable[y, x] and not bgmask[y, x]:
                bgmask[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if passable[y, x] and not bgmask[y, x]:
                bgmask[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        if y > 0 and passable[y - 1, x] and not bgmask[y - 1, x]: bgmask[y - 1, x] = True; dq.append((y - 1, x))
        if y < h - 1 and passable[y + 1, x] and not bgmask[y + 1, x]: bgmask[y + 1, x] = True; dq.append((y + 1, x))
        if x > 0 and passable[y, x - 1] and not bgmask[y, x - 1]: bgmask[y, x - 1] = True; dq.append((y, x - 1))
        if x < w - 1 and passable[y, x + 1] and not bgmask[y, x + 1]: bgmask[y, x + 1] = True; dq.append((y, x + 1))
    # 닫힌 배경 구멍: 시드가 속한 '테두리와 안 닿은 배경색 연결요소'만 TGROW 문턱까지 넓혀 뚫는다.
    # 번짐 방지: 테두리 배경과 시드하지 않은 구성요소(흰 옷·눈·피부 등) 픽셀은 통과 금지.
    seeds = HOLE_SEEDS.get(os.path.basename(path), []) if apply_holes else []
    if seeds:
        lbl, n = ndi.label(passable, np.ones((3, 3)))
        border_labels = set(np.unique(lbl[bgmask]).tolist()) - {0}
        seed_labels = set()
        for sx, sy in seeds:
            l = int(lbl[sy, sx])
            if l == 0 or l in border_labels:
                raise RuntimeError('hole seed %s(%d,%d) must sit inside an enclosed bg-colored component' % (os.path.basename(path), sx, sy))
            seed_labels.add(l)
        pass_lbl = lbl > 0
        forbidden = pass_lbl & ~np.isin(lbl, list(seed_labels))
        allowed = (dist < TGROW) & ~forbidden
        dq = deque()
        for sx, sy in seeds:
            if allowed[sy, sx] and not bgmask[sy, sx]:
                bgmask[sy, sx] = True; dq.append((sy, sx))
        while dq:
            y, x = dq.popleft()
            if y > 0 and allowed[y - 1, x] and not bgmask[y - 1, x]: bgmask[y - 1, x] = True; dq.append((y - 1, x))
            if y < h - 1 and allowed[y + 1, x] and not bgmask[y + 1, x]: bgmask[y + 1, x] = True; dq.append((y + 1, x))
            if x > 0 and allowed[y, x - 1] and not bgmask[y, x - 1]: bgmask[y, x - 1] = True; dq.append((y, x - 1))
            if x < w - 1 and allowed[y, x + 1] and not bgmask[y, x + 1]: bgmask[y, x + 1] = True; dq.append((y, x + 1))
    band = dilate(bgmask, FEATHER) & ~bgmask
    core = ~bgmask & ~band
    ind = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    core_rgb = a[ind[0], ind[1]]
    core_dist = np.abs(core_rgb - bg).sum(2)
    ratio = dist / np.maximum(core_dist, 1.0)
    alpha = np.where(bgmask, 0.0, np.where(band, np.clip(ratio, 0, 1), 1.0)).astype(np.float32)
    rgb = a.copy()
    m = band & (alpha > 0.02)
    for c in range(3):
        unm = (a[..., c] - (1 - alpha) * bg[c]) / np.maximum(alpha, 0.02)
        rgb[..., c] = np.where(m, np.clip(unm, 0, 255), a[..., c])
    keep = band & (core_dist < 26)          # 흰 옷 가장자리는 원래 색 유지
    alpha = np.where(keep, 1.0, alpha)
    rgb = np.where(keep[..., None], a, rgb)
    alpha = np.where(alpha < 0.05, 0.0, alpha)
    return np.dstack([rgb, alpha * 255.0]).round().clip(0, 255).astype(np.float32)


IDLE_NAMES = ['base', 't1', 't2', 't3', 't4', 't5', 's1', 's2', 's3', 's4']
POSE_NAMES = ['guard', 'jab', 'cross', 'weave']
POSE_OUTFITS = ['base', 't1', 't2']
IDLE_CROP = (224, 52, 650, 1111)    # 426×1059 — idle 공통 캔버스
POSE_CROP = (59, 52, 791, 1111)     # 732×1059 — 포즈 공통 캔버스(잽·크로스 팔 뻗음 포함)
TARGET_H = 600


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--raw', required=True, help='기본 바디·t1·t2·base 포즈 원본 폴더')
    ap.add_argument('--raw2', required=True, help='추가 생성 의상·t1/t2 포즈·크로스 폴더')
    ap.add_argument('--out', required=True)
    args = ap.parse_args()
    raw, raw2, out = args.raw, args.raw2, args.out
    os.makedirs(out, exist_ok=True)

    cache = {}
    def load(p):
        if p not in cache:
            cache[p] = key_bg(p)
        return cache[p]

    base_md = load(os.path.join(raw, 'gen-base-md-v1.png'))
    base_lt = load(os.path.join(raw, 'gen-base-lt-v1.png'))
    base_dk = load(os.path.join(raw, 'gen-base-dk-v1.png'))

    # 피부 마스크 = lt 편집본에서 색이 바뀐 픽셀 (기본 3종은 실루엣·프레임 동일)
    # 팔레트/마스크는 '닫힌 구멍을 뚫기 전' 키잉에서 뽑는다 — 승인된 기존 lt·dk 톤 변환과 픽셀 단위로 같게 유지.
    p_md = os.path.join(raw, 'gen-base-md-v1.png')
    p_lt = os.path.join(raw, 'gen-base-lt-v1.png')
    p_dk = os.path.join(raw, 'gen-base-dk-v1.png')
    nh_md = key_bg(p_md, apply_holes=False)
    nh_lt = key_bg(p_lt, apply_holes=False)
    nh_dk = key_bg(p_dk, apply_holes=False)
    diff = np.abs(nh_md[..., :3] - nh_lt[..., :3]).sum(2)
    skin_geo = (nh_md[..., 3] > 128) & (diff > 18)

    # 피부 팔레트(md→lt / md→dk 색 델타) — KD-tree 최근접
    col = nh_md[skin_geo][:, :3].round().astype(np.int32)
    dl = nh_lt[skin_geo][:, :3] - nh_md[skin_geo][:, :3]
    dd = nh_dk[skin_geo][:, :3] - nh_md[skin_geo][:, :3]
    key = (col[:, 0] // 2) * 65536 + (col[:, 1] // 2) * 256 + (col[:, 2] // 2)
    uniq, inv = np.unique(key, return_inverse=True)
    n = len(uniq)
    pal = np.zeros((n, 3), np.float32); dlt = np.zeros((n, 3), np.float32); ddk = np.zeros((n, 3), np.float32); cnt = np.zeros(n, np.float32)
    np.add.at(pal, inv, col); np.add.at(dlt, inv, dl); np.add.at(ddk, inv, dd); np.add.at(cnt, inv, 1)
    pal /= cnt[:, None]; dlt /= cnt[:, None]; ddk /= cnt[:, None]
    tree = cKDTree(pal)

    def tone_shift(rgba, tone, geom_mask=None, max_dist=55.0):
        if tone == 'md':
            return rgba
        delta = dlt if tone == 'lt' else ddk
        rgb = rgba[..., :3]; h, w = rgb.shape[:2]
        flat = rgb.reshape(-1, 3)
        dm, idx = tree.query(flat, distance_upper_bound=max_dist)
        ok = np.isfinite(dm) & (dm < max_dist)
        if geom_mask is not None:
            ok &= geom_mask.reshape(-1)
        f = flat.copy()
        f[ok] = np.clip(flat[ok] + delta[idx[ok]], 0, 255)
        o = rgba.copy(); o[..., :3] = f.reshape(h, w, 3)
        return o

    def crop_resize(rgba, box):
        x0, y0, x1, y1 = box
        im = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA').crop(box)
        w, h = im.size; nh = TARGET_H; nw = round(w * TARGET_H / h)
        return im.resize((nw, nh), Image.LANCZOS)

    idle_paths = {'t1': os.path.join(raw, 'gen-outfit-t1-v1.png'), 't2': os.path.join(raw, 'gen-outfit-t2-v1.png')}
    for o in IDLE_NAMES[3:]:
        idle_paths[o] = os.path.join(raw2, 'gen-outfit-%s-v1.png' % o)
    count = 0
    for o in IDLE_NAMES:
        for tone in ('lt', 'md', 'dk'):
            if o == 'base':
                rgba = {'lt': base_lt, 'md': base_md, 'dk': base_dk}[tone]
            else:
                rgba = tone_shift(load(idle_paths[o]), tone, geom_mask=skin_geo, max_dist=55.0)
            crop_resize(rgba, IDLE_CROP).save(os.path.join(out, 'idle-%s-%s.webp' % (o, tone)), 'WEBP', quality=86, method=6)
            count += 1
    pose_paths = {
        ('base', 'guard'): os.path.join(raw, 'gen-pose-guard-v2.png'),
        ('base', 'jab'): os.path.join(raw, 'gen-pose-jab-v1.png'),
        ('base', 'weave'): os.path.join(raw, 'gen-pose-weave-v1.png'),
        ('base', 'cross'): os.path.join(raw2, 'gen-pose-cross-v1.png'),
    }
    for o in ('t1', 't2'):
        for p in POSE_NAMES:
            pose_paths[(o, p)] = os.path.join(raw2, 'gen-pose-%s-%s-v1.png' % (o, p))
    for (o, p), path in pose_paths.items():
        md = load(path)
        for tone in ('lt', 'md', 'dk'):
            rgba = tone_shift(md, tone, geom_mask=None, max_dist=42.0)
            crop_resize(rgba, POSE_CROP).save(os.path.join(out, '%s-%s-%s.webp' % (p, o, tone)), 'WEBP', quality=86, method=6)
            count += 1
    print('built', count, 'sprites ->', out)


if __name__ == '__main__':
    main()
