#!/usr/bin/env python3
"""v9.36 — manifest.json + tools/v936.css + tools/v936.js 를 index.html 의 V936 블록에 끼워 넣는다.

V936 블록은 V935 블록 바로 뒤에 둔다(로드 순서 = 나중이 이김). 스플래시와 웹 매니페스트 링크는
첫 그림보다 먼저 있어야 하므로 tools/v936-head.html 을 <head> 의 V936H 자리에 따로 넣는다.
몇 번을 돌려도 결과가 같다.
"""
import json
import os

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def put(s, a, b, block, marker, before=False):
    if a in s:
        i, j = s.index(a), s.index(b) + len(b)
        return s[:i] + block + s[j:]
    assert s.count(marker) == 1, marker
    return s.replace(marker, block + '\n' + marker if before else marker + '\n\n' + block, 1)


data = json.loads(read(root, 'assets', 'v936', 'manifest.json'))
inline = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
block = ('<!-- V936S -->\n<style id="v936css">\n' + read(base, 'v936.css') + '</style>\n'
         '<script id="v936data">window.V936DATA=' + inline + ';</script>\n'
         '<script id="v936js">\n' + read(base, 'v936.js') + '</script>\n<!-- V936E -->')
head = '<!-- V936H -->\n' + read(base, 'v936-head.html') + '<!-- V936HE -->'
p = os.path.join(root, 'index.html')
s = read(p)
s = put(s, '<!-- V936S -->', '<!-- V936E -->', block, '<!-- V935E -->')
s = put(s, '<!-- V936H -->', '<!-- V936HE -->', head, '<title>링 위의 계절 · 복싱 인생</title>', before=True)
for m in ('<!-- V936S -->', '<!-- V936E -->', '<!-- V936H -->', '<!-- V936HE -->'):
    assert s.count(m) == 1, m
with open(p, 'w', encoding='utf-8') as f:
    f.write(s)
print('embedded v9.36 block:', len(block), 'chars · head:', len(head), 'chars')
