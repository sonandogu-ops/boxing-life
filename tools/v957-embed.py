#!/usr/bin/env python3
"""v9.47b — tools/v957.css + tools/v957.js 를 index.html 의 V957 블록에 끼워 넣는다.

V957 블록은 V956 블록 바로 뒤, </body> 바로 앞에 한 번만 둔다(로드 순서가 가장 뒤 = 나중이 이김).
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


A, B, AFTER = '<!-- V957S -->', '<!-- V957E -->', '<!-- V956E -->'
block = (A + '\n<style id="v957css">\n/* 원본: tools/v957.css */\n' + slim(read(base, 'v957.css')) + '</style>\n'
         '<script id="v957js">\n/* v9.47b 원본: tools/v957.js — 고친 뒤 python3 tools/v957-embed.py */\n' + slim(read(base, 'v957.js')) + '</script>\n' + B)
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
assert head.rstrip().endswith(AFTER), 'V957 은 V956 바로 뒤'
# v9.65 — V957 뒤에 V965 블록이 설 수 있다(없으면 예전처럼 바로 </body>)
assert tail.lstrip().startswith('</body>') or tail.lstrip().startswith('<!-- V965S -->'), 'V957 다음은 V965 또는 </body>'
for t in ('script', 'style'):
    n = [len(re.findall(r'<%s[\s>]' % t, x)) - len(re.findall(r'</%s>' % t, x)) for x in (head + tail, out)]
    assert n[0] == n[1], '태그 짝: ' + t
if '--check' in sys.argv:                 # 쓰지 않고, 원본과 index.html 이 같은지만 본다
    sys.exit(0 if out == s else 'index.html 이 tools/v957.* 와 다르다 → python3 tools/v957-embed.py')
if out != s:
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
print('embedded v9.47b block:', len(block.encode()), 'bytes')
