#!/usr/bin/env python3
"""v9.37 — manifest.json + tools/v937.css + tools/v937.js 를 index.html 의 V937 블록에 끼워 넣는다.

V937 블록은 V936 블록 바로 뒤에 둔다(로드 순서 = 나중이 이김). 몇 번을 돌려도 결과가 같다.
"""
import json
import os

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


A, B, AFTER = '<!-- V937S -->', '<!-- V937E -->', '<!-- V936E -->'
data = json.loads(read(root, 'assets', 'v937', 'manifest.json'))
inline = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
block = (A + '\n<style id="v937css">\n' + read(base, 'v937.css') + '</style>\n'
         '<script id="v937data">window.V937DATA=' + inline + ';</script>\n'
         '<script id="v937js">\n' + read(base, 'v937.js') + '</script>\n' + B)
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
print('embedded v9.37 block:', len(block), 'chars')
