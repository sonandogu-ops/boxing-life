#!/usr/bin/env python3
"""v9.40 — tools/v940.css + tools/v940.js 를 index.html 의 V940 블록에 끼워 넣는다.

V940 블록은 V938 블록 바로 뒤에 둔다(로드 순서 = 나중이 이김). 몇 번을 돌려도 결과가 같다.
"""
import os
import re

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


A, B, AFTER = '<!-- V940S -->', '<!-- V940E -->', '<!-- V938E -->'
block = (A + '\n<style id="v940css">\n' + read(base, 'v940.css') + '</style>\n'
         '<script id="v940js">\n' + read(base, 'v940.js') + '</script>\n' + B)
bad = re.search(r'https?:|localStorage|sessionStorage|fetch\(|<canvas|data:image', block)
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
with open(p, 'w', encoding='utf-8') as f:
    f.write(s)
print('embedded v9.40 block:', len(block), 'chars')
