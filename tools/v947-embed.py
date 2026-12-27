#!/usr/bin/env python3
"""v9.47a — tools/v947.css + tools/v947.js 를 index.html 의 V947 블록에 끼워 넣는다.

V947 블록은 V945 블록 바로 뒤, V946 블록 바로 앞에 한 번만 둔다(로드 순서: V947 이 V947DATA 를 깔고 → V946 엔진이 읽는다).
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


A, B, AFTER = '<!-- V947S -->', '<!-- V947E -->', '<!-- V945E -->'
block = (A + '\n<style id="v947css">\n' + '/* 원본: tools/v947.css */\n' + slim(read(base, 'v947.css')) + '</style>\n'
         '<script id="v947js">\n' + '/* v9.47a 원본: tools/v947.js — 고친 뒤 python3 tools/v947-embed.py */\n' + slim(read(base, 'v947.js')) + '</script>\n' + B)
bad = re.search(r'https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image', block)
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
assert head.rstrip().endswith(AFTER), 'V947 은 V945 바로 뒤'
assert tail.lstrip().startswith('<!-- V946S -->') or tail.lstrip().startswith('</body>'), 'V947 다음은 V946'
for t in ('script', 'style'):
    n = [len(re.findall(r'<%s[\s>]' % t, x)) - len(re.findall(r'</%s>' % t, x)) for x in (head + tail, out)]
    assert n[0] == n[1], '태그 짝: ' + t
if '--check' in sys.argv:                 # 쓰지 않고, 원본과 index.html 이 같은지만 본다
    sys.exit(0 if out == s else 'index.html 이 tools/v947.* 와 다르다 → python3 tools/v947-embed.py')
if out != s:
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
print('embedded v9.47a block:', len(block.encode()), 'bytes')
