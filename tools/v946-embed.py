#!/usr/bin/env python3
"""v9.46a — tools/v946.css + tools/v946.js 를 index.html 의 V946 블록에 끼워 넣는다.

V946 블록은 V945 블록 바로 뒤에 한 번만 둔다. 몇 번을 돌려도 결과가 같고, 블록 밖은 한 글자도 바꾸지 않는다.
(v931~v942 레이어는 원본 파일과 어긋난 곳이 있으니 옛 embed 스크립트는 다시 돌리지 않는다)
"""
import os
import re
import sys

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8', newline='') as f:
        return f.read()


def slim(t):
    """원본의 주석 줄과 들여쓰기만 걷어 낸다(번들 용량). 코드는 그대로 — 고칠 때는 tools/ 의 원본을 고친다"""
    t = re.sub(r'(?m)^[ \t]*/\*(?:(?!\*/).)*\*/[ \t]*\n', '', t, flags=re.S)
    t = re.sub(r'[ \t]+/\*(?:(?!\*/)[^\n\'"`])*\*/[ \t]*(?=\n)', '', t)
    return re.sub(r'(?m)^[ \t]+|[ \t]+$', '', t).replace('\n\n', '\n')


A, B = '<!-- V946S -->', '<!-- V946E -->'
block = (A + '\n<style id="v946css">\n' + '/* 원본: tools/v946.css */\n' + slim(read(base, 'v946.css')) + '</style>\n'
         '<script id="v946js">\n' + '/* v9.46a 원본: tools/v946.js — 고친 뒤 python3 tools/v946-embed.py */\n' + slim(read(base, 'v946.js')) + '</script>\n' + B)
bad = re.search(r'https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image', block)
assert not bad, bad and bad.group(0)
p = os.path.join(root, 'index.html')
s = read(p)
# v9.47a — V947 블록이 생기면 V946 은 V947 바로 뒤에 선다(없으면 예전처럼 V945 바로 뒤)
AFTER = '<!-- V947E -->' if '<!-- V947E -->' in s else '<!-- V945E -->'
if A in s:
    assert s.count(A) == 1 and s.count(B) == 1
    i, j = s.index(A), s.index(B) + len(B)
    head, tail = s[:i], s[j:]
else:
    assert s.count(AFTER) == 1, AFTER
    k = s.index(AFTER) + len(AFTER)
    head, tail = s[:k] + '\n\n', s[k:]
out = head + block + tail
assert head.rstrip().endswith(AFTER), 'V946 은 V945(또는 V947) 바로 뒤'
for t in ('script', 'style'):
    n = [len(re.findall(r'<%s[\s>]' % t, x)) - len(re.findall(r'</%s>' % t, x)) for x in (head + tail, out)]
    assert n[0] == n[1], '태그 짝: ' + t
if '--check' in sys.argv:                 # 쓰지 않고, 원본과 index.html 이 같은지만 본다
    sys.exit(0 if out == s else 'index.html 이 tools/v946.* 와 다르다 → python3 tools/v946-embed.py')
if out != s:
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
print('embedded v9.46a block:', len(block.encode()), 'bytes')
