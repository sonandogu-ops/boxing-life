#!/usr/bin/env python3
"""v9.67 — tools/v967.css + tools/v967.js 를 index.html 의 V967 블록에 끼워 넣는다.

V967 블록은 V966 블록 바로 뒤, </body> 바로 앞에 한 번만 둔다(로드 순서가 가장 뒤 = 나중이 이김).
v957.js 는 건드리지 않는다(V957 임베드 블록은 96KB 상한이 가까워 새 소형 레이어로 분리).
몇 번을 돌려도 결과가 같고, 블록 밖은 한 글자도 바꾸지 않는다.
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


A, B, AFTER = '<!-- V967S -->', '<!-- V967E -->', '<!-- V966E -->'
block = (A + '\n<style id="v967css">\n/* 원본: tools/v967.css */\n' + slim(read(base, 'v967.css')) + '</style>\n'
         '<script id="v967js">\n/* v9.67 원본: tools/v967.js — 고친 뒤 python3 tools/v967-embed.py */\n' + slim(read(base, 'v967.js')) + '</script>\n' + B)
bad = re.search(r'https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(', block)
assert not bad, bad and bad.group(0)
p = os.path.join(root, 'index.html')
s = read(p)
if A in s:
    assert s.count(A) == 1 and s.count(B) == 1
    i, j = s.index(A), s.index(B) + len(B)
    head, tail = s[:i], s[j:]
else:
    assert s.count(AFTER) == 1, AFTER
    k = s.index(AFTER) + len(AFTER)
    head, tail = s[:k] + '\n\n', s[k:]
out = head + block + tail
assert head.rstrip().endswith(AFTER), 'V967 은 V966 바로 뒤'
# v9.69 — V967 뒤에 V969 블록이 설 수 있다(없으면 예전처럼 바로 </body>)
assert tail.lstrip().startswith('</body>') or tail.lstrip().startswith('<!-- V969S -->'), 'V967 다음은 V969 또는 </body>'
for t in ('script', 'style'):
    n = [len(re.findall(r'<%s[\s>]' % t, x)) - len(re.findall(r'</%s>' % t, x)) for x in (head + tail, out)]
    assert n[0] == n[1], '태그 짝: ' + t
if '--check' in sys.argv:                 # 쓰지 않고, 원본과 index.html 이 같은지만 본다
    sys.exit(0 if out == s else 'index.html 이 tools/v967.* 와 다르다 → python3 tools/v967-embed.py')
if out != s:
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
print('embedded v9.67 block:', len(block.encode()), 'bytes')
