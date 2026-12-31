#!/usr/bin/env python3
"""v9.57 — 내 선수 반바지(검정 천) 점박이 그레인 노이즈 제거: guard·jab·weave × base·t1 × lt·dk = 12장.

(반바지 노이즈가 있던 lt·dk 는 16장이지만, cross 9장은 v9.57 CROSS A안 v2 새 원화로 통째로 교체된다
 — v2 원화는 생성 단계부터 반바지가 깨끗하고 오른쪽(상대 방향)을 본다. 그래서 이 스크립트는 cross 를 건드리지 않는다.)

배경
- v9.56 에서 시합 4포즈(guard·jab·cross·weave) lt·dk 24장의 머리카락 노이즈는 정리했다.
  그런데 base(흰 나시)·t1(회색 후드) 의 검정 반바지에만 lt·dk 그레인(밝고 어두운 얼룩)이 구워져 있고,
  md 반바지와 t2(파란 유니폼)는 깨끗하다.
- 세 톤의 알파(실루엣)는 픽셀 단위로 같고 선화도 같은 그림이다. 깨끗한 영역에서 lt·dk 반바지 톤은 md 와
  중앙값 차이 ±1.3(압축 오차 범위) → md 반바지 픽셀을 그대로 기준(reference)으로 삼는다.

반바지 마스크 (md 스프라이트에서)
- alpha>200 & 저채도(sat<55) & 어둡다(max<120) & y>330 인 픽셀의 가장 큰 연결 덩어리(8-연결).
- 그중 따뜻한 윤곽선(R-B>12)은 빼고 중성 회색 천만 교체한다 → 선화·피부·얼굴·글러브·신발 불변.

인코딩
- WEBP lossless (quality=100, method=4): 마스크 밖 픽셀·알파가 1비트도 바뀌지 않는다.
- t2(파란 유니폼) 8장은 반바지에 노이즈가 없어 손대지 않는다 (교체 0).

사용
  python3 tools/v957-shorts-clean.py write    # 12장 정리해 저장 (lossless)
  python3 tools/v957-shorts-clean.py --check  # 저장된 12장이 md 반바지와 같은지(노이즈 0) · 알파 동일 검사
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(REPO, 'assets', 'v932')
POSES = ['guard', 'jab', 'weave']   # cross 9장은 CROSS v2 새 원화로 교체(v957.test 가 검사)
CLOTH = ['base', 't1']          # 검정 반바지 — 노이즈 있음. t2(파란 유니폼)는 미적용
NOISY = ['lt', 'dk']
QUALITY, METHOD = 100, 4        # lossless: 마스크 밖 픽셀은 1비트도 안 바꾼다
# 저장 후 허용 오차 — lossless 라 사실상 0 (WebP 컨테이너 재저장 오차만 허용)
CHECK_MEAN, CHECK_MAX = 0.05, 1.0
NOISE_DELTA = 12                # |new - md| > 12 인 반바지 픽셀 = 노이즈로 센다


def load(path):
    return np.array(Image.open(path).convert('RGBA')).astype(np.float32)


def shorts_mask(md):
    """md 스프라이트의 검정 반바지 천(중성 회색, 따뜻한 윤곽선 제외)."""
    a = md[:, :, 3]
    rgb = md[:, :, :3]
    sat = rgb.max(-1) - rgb.min(-1)
    mx = rgb.max(-1)
    ys, xs = np.mgrid[0:md.shape[0], 0:md.shape[1]]
    m = ((a > 200) & (sat < 55) & (mx < 120) & (ys > 330)).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    if n <= 1:
        return np.zeros(a.shape, bool)
    k = max(range(1, n), key=lambda i: stats[i, cv2.CC_STAT_AREA])
    M = lab == k
    rb = rgb[:, :, 0] - rgb[:, :, 2]
    return M & (rb <= 12)


def noise_count(arr, md, mask):
    """반바지 마스크 안에서 md 와의 최대 채널 차가 NOISE_DELTA 를 넘는 픽셀 수."""
    d = np.abs(arr[:, :, :3] - md[:, :, :3]).max(-1)
    return int((d[mask] > NOISE_DELTA).sum())


def clean_one(pose, outfit):
    md = load(os.path.join(SRC, '%s-%s-md.webp' % (pose, outfit)))
    mask = shorts_mask(md)
    out = {}
    for tone in NOISY:
        src = load(os.path.join(SRC, '%s-%s-%s.webp' % (pose, outfit, tone)))
        assert np.array_equal(src[:, :, 3], md[:, :, 3]), 'alpha mismatch %s %s %s' % (pose, outfit, tone)
        o = src.copy()
        o[mask, :3] = md[mask, :3]
        out[tone] = np.clip(o, 0, 255).astype(np.uint8)
    return out, mask, md


def write():
    total = 0
    for pose in POSES:
        for outfit in CLOTH:
            res, mask, md = clean_one(pose, outfit)
            for tone, arr in res.items():
                p = os.path.join(SRC, '%s-%s-%s.webp' % (pose, outfit, tone))
                Image.fromarray(arr, 'RGBA').save(p, 'WEBP', lossless=True, quality=QUALITY, method=METHOD)
                total += os.path.getsize(p)
            print('%s-%s: shorts %5d px cleaned (lt·dk)' % (pose, outfit, int(mask.sum())))
    print('12 sprites written (guard·jab·weave × base·t1 × lt·dk), %d bytes total' % total)


def check():
    bad = 0
    for pose in POSES:
        for outfit in CLOTH:
            md = load(os.path.join(SRC, '%s-%s-md.webp' % (pose, outfit)))
            mask = shorts_mask(md)
            for tone in NOISY:
                new = load(os.path.join(SRC, '%s-%s-%s.webp' % (pose, outfit, tone)))
                alpha_ok = np.array_equal(new[:, :, 3], md[:, :, 3])
                d_in = np.abs(new[:, :, :3] - md[:, :, :3])[mask]
                mean_in, mx_in = float(d_in.mean()), float(d_in.max())
                nz = noise_count(new, md, mask)
                ok = alpha_ok and mean_in <= CHECK_MEAN and mx_in <= CHECK_MAX and nz == 0
                if not ok:
                    bad += 1
                print('%-12s %s  mask %5d  noise(>%d) %d  inside-vs-md mean %.3f max %.0f  alpha %s  %s'
                      % ('%s-%s' % (pose, outfit), tone, int(mask.sum()), NOISE_DELTA, nz, mean_in, mx_in,
                         'OK' if alpha_ok else 'DIFF', 'OK' if ok else 'CHECK'))
    # t2(파란 유니폼)는 반바지 노이즈가 없어 손대지 않았다 — 알파만 md 와 동일한지 확인
    for pose in POSES:
        for tone in NOISY:
            md = load(os.path.join(SRC, '%s-t2-md.webp' % pose))
            new = load(os.path.join(SRC, '%s-t2-%s.webp' % (pose, tone)))
            assert np.array_equal(new[:, :, 3], md[:, :, 3]), 't2 alpha mismatch %s %s' % (pose, tone)
    print('checked 12 sprites:', 'OK' if bad == 0 else '%d CHECK' % bad, '· t2(파란 유니폼) 6장 미변경(알파 동일)')
    return 0 if bad == 0 else 1


if __name__ == '__main__':
    if '--check' in sys.argv:
        sys.exit(check())
    if len(sys.argv) > 1 and sys.argv[1] == 'write':
        write()
    else:
        print(__doc__)
