#!/usr/bin/env python3
"""v9.56 — 시합 4포즈 lt·dk 스프라이트(24장)의 머리카락 검은 점박이 노이즈 제거.

배경
- assets/v932/{guard,jab,cross,weave}-{base,t1,t2}-{lt,dk}.webp 의 머리카락에만 검은 점박이(그레인) 노이즈가
  구워져 있다. md 스프라이트와 v9.49 헤드 파츠(assets/v932-parts/head-*.webp)의 머리카락은 깨끗하다.
- 세 톤은 알파(실루엣)가 픽셀 단위로 같고 선화도 같다 — 머리카락 색도 v9.49 헤드 파츠에서 세 톤이
  같은 값(중앙값 [61,58,55])이다. 그래서 **md 스프라이트의 머리카락을 그대로 기준(reference)** 으로 삼아,
  lt·dk 의 머리카락 영역(머리 덩어리)만 md 픽셀로 바꾼다.
- 건드리지 않는 것: 피부·얼굴(눈·눈썹·입)·귀·글러브·옷·윤곽선 — 머리 덩어리 바깥 픽셀은 한 값도 바꾸지 않는다.

머리 마스크
- md 스프라이트에서 alpha>200 & 저채도(sat<30) & 어둡거나 중간 밝기(max<185) 인 픽셀 중,
  맨 꼭대기(머리끝) 픽셀과 이어진 덩어리(8-연결) 하나만. → 눈썹·옷 회색·글러브는 이어지지 않아 빠진다.
  내부의 작은 구멍(하이라이트 등)은 채운다.

사용
  python3 tools/v956-hair-clean.py write    # 24장 정리해 저장 (WEBP quality=90, method=6)
  python3 tools/v956-hair-clean.py --check  # 저장된 24장이 md 머리카락과 같은지(노이즈 없음) 검사
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(REPO, 'assets', 'v932')
POSES = ['guard', 'jab', 'cross', 'weave']
OUTFITS = ['base', 't1', 't2']
NOISY = ['lt', 'dk']
QUALITY, METHOD = 90, 6
# 저장 후 허용 오차(유손실 재압축 — 평균 절대차 / 최대차)
CHECK_MEAN, CHECK_P99 = 3.0, 24.0


def load(path):
    return np.array(Image.open(path).convert('RGBA')).astype(np.float32)


def hair_mask(md):
    """md 스프라이트의 머리카락 덩어리(맨 꼭대기와 이어진 저채도 어두운 픽셀 + 내부 구멍)."""
    alpha = md[:, :, 3]
    sat = md[:, :, :3].max(-1) - md[:, :, :3].min(-1)
    m = ((alpha > 200) & (sat < 30) & (md[:, :, :3].max(-1) < 185)).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    ys, xs = np.nonzero(alpha > 200)
    ty = ys.min()
    seeds = np.unique(lab[ty][alpha[ty] > 200])
    seeds = seeds[seeds > 0]
    k = max(seeds, key=lambda i: stats[i, cv2.CC_STAT_AREA])
    hm = (lab == k).astype(np.uint8)
    # 내부 구멍(테두리와 닿지 않은 빈 영역)은 채운다
    inv = (1 - hm).astype(np.uint8)
    n2, lab2, _, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    border = set(np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]])))
    for i in range(1, n2):
        if i not in border:
            hm[lab2 == i] = 1
    return hm.astype(bool)


def clean_one(pose, outfit):
    """(lt, dk) → md 머리카락으로 정리한 RGBA 배열 dict."""
    md = load(os.path.join(SRC, '%s-%s-md.webp' % (pose, outfit)))
    mask = hair_mask(md)
    out = {}
    for tone in NOISY:
        src = load(os.path.join(SRC, '%s-%s-%s.webp' % (pose, outfit, tone)))
        assert np.array_equal(src[:, :, 3], md[:, :, 3]), 'alpha mismatch %s %s %s' % (pose, outfit, tone)
        o = src.copy()
        o[mask, :3] = md[mask, :3]
        out[tone] = np.clip(o, 0, 255).astype(np.uint8)
    return out, mask


def write():
    total = 0
    for pose in POSES:
        for outfit in OUTFITS:
            res, mask = clean_one(pose, outfit)
            for tone, arr in res.items():
                p = os.path.join(SRC, '%s-%s-%s.webp' % (pose, outfit, tone))
                Image.fromarray(arr, 'RGBA').save(p, 'WEBP', quality=QUALITY, method=METHOD)
                total += os.path.getsize(p)
            print('%s-%s: hair %d px cleaned' % (pose, outfit, int(mask.sum())))
    print('24 sprites written, %d bytes total' % total)


def check():
    bad = 0
    for pose in POSES:
        for outfit in OUTFITS:
            md = load(os.path.join(SRC, '%s-%s-md.webp' % (pose, outfit)))
            mask = hair_mask(md)
            for tone in NOISY:
                src = load(os.path.join(SRC, '%s-%s-%s.webp' % (pose, outfit, tone)))
                assert np.array_equal(src[:, :, 3], md[:, :, 3].astype(np.float32)), 'alpha mismatch %s %s %s' % (pose, outfit, tone)
                d = np.abs(src[:, :, :3] - md[:, :, :3])[mask]
                mean, p99, mx = float(d.mean()), float(np.percentile(d, 99)), float(d.max())
                ok = mean <= CHECK_MEAN and p99 <= CHECK_P99
                if not ok:
                    bad += 1
                print('%-14s %s  mean %.2f  p99 %.1f  max %.0f  %s' % ('%s-%s' % (pose, outfit), tone, mean, p99, mx, 'OK' if ok else 'NOISY'))
    print('checked 24 sprites:', 'OK' if bad == 0 else '%d NOISY' % bad)
    return 0 if bad == 0 else 1


if __name__ == '__main__':
    if '--check' in sys.argv:
        sys.exit(check())
    if len(sys.argv) > 1 and sys.argv[1] == 'write':
        write()
    else:
        print(__doc__)
