#!/usr/bin/env python3
"""v9.38 — tools/v938.css + tools/v938.js 를 index.html 의 V938 블록에 끼워 넣는다.

V938 블록은 V937 블록 바로 뒤에 둔다(로드 순서 = 나중이 이김). 몇 번을 돌려도 결과가 같다.
"""
import os
import re
import sys

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


A, B, AFTER = '<!-- V938S -->', '<!-- V938E -->', '<!-- V937E -->'
block = (A + '\n<style id="v938css">\n' + read(base, 'v938.css') + '</style>\n'
         '<script id="v938js">\n' + read(base, 'v938.js') + '</script>\n' + B)
bad = re.search(r'https?://|localStorage|sessionStorage|fetch\(|<canvas', block)
assert not bad, bad and bad.group(0)
p = os.path.join(root, 'index.html')
s = read(p)
if A in s:
    i, j = s.index(A), s.index(B) + len(B)
    s = s[:i] + block + s[j:]
else:
    assert s.count(AFTER) == 1, AFTER
    s = s.replace(AFTER, AFTER + '\n\n' + block, 1)
for m in (A, B):
    assert s.count(m) == 1, m
if '--check' in sys.argv:                 # 쓰지 않고, 원본과 index.html 이 같은지만 본다
    orig = read(p)
    sys.exit(0 if s == orig else 'index.html 이 tools/v938.* 와 다르다 → python3 tools/v938-embed.py')
with open(p, 'w', encoding='utf-8') as f:
    f.write(s)
print('embedded v9.38 block:', len(block), 'chars')
