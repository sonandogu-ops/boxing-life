#!/usr/bin/env python3
"""v9.35 — tools/v935.css + tools/v935.js 를 index.html 의 V935 블록에 끼워 넣는다.

v9.34 블록(V934E) 바로 뒤에 둔다(로드 순서 = 나중이 이김).
새 저장값은 없다(S.v933 · S.love 를 읽기만 한다).
"""
import os

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


block = ('<!-- V935S -->\n<style id="v935css">\n' + read(base, 'v935.css') + '</style>\n'
         '<script id="v935js">\n' + read(base, 'v935.js') + '</script>\n<!-- V935E -->')
p = os.path.join(root, 'index.html')
s = read(p)
if '<!-- V935S -->' in s:
    a = s.index('<!-- V935S -->')
    b = s.index('<!-- V935E -->') + len('<!-- V935E -->')
    s = s[:a] + block + s[b:]
else:
    marker = '<!-- V934E -->'
    assert s.count(marker) == 1
    s = s.replace(marker, marker + '\n\n' + block, 1)
with open(p, 'w', encoding='utf-8') as f:
    f.write(s)
print('embedded v9.35 block:', len(block), 'chars')
