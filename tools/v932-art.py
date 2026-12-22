#!/usr/bin/env python3
"""v9.32 — 기본 바디·의상·포즈 완성 일러스트 → assets/v932/*.webp 스프라이트 빌드.

원본(864×1152 크림 배경 PNG)을 지우고(테두리 플러드필 + 가장자리 디프린지),
고정 캔버스로 잘라 600px 높이 WebP 로 줄인다. 피부톤 lt·dk 는 기본 3종
(gen-base-lt/md/dk)에서 얻은 피부 팔레트 변환으로 md 원화에서 만든다.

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


def key_bg(path, T=22, FEATHER=2):
    """크림 배경 → 투명 RGBA. 테두리에서 플러드필(닫힌 흰 나시·양말은 안 들어간다),
    가장자리 띠는 가까운 '핵심' 픽셀 색과의 비율로 알파를 정하고 배경색을 빼서 디프린지."""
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
    diff = np.abs(base_md[..., :3] - base_lt[..., :3]).sum(2)
    skin_geo = (base_md[..., 3] > 128) & (diff > 18)

    # 피부 팔레트(md→lt / md→dk 색 델타) — KD-tree 최근접
    col = base_md[skin_geo][:, :3].round().astype(np.int32)
    dl = base_lt[skin_geo][:, :3] - base_md[skin_geo][:, :3]
    dd = base_dk[skin_geo][:, :3] - base_md[skin_geo][:, :3]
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
