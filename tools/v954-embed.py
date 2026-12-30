#!/usr/bin/env python3
"""v9.54 — tools/v954.js 를 index.html 의 V954 블록에 끼워 넣는다.

V954 블록은 맨 마지막 레이어(V953E) 바로 뒤, </body> 앞에 한 번만 둔다(로드 순서 = 마지막에 덮는다).
몇 번을 돌려도 결과가 같고, 블록 밖은 한 글자도 바꾸지 않는다. 외부 라이브러리·CDN 호출 0.
"""
import os
import re
import sys

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8', newline='') as f:
        return f.read()


A, B, AFTER = '<!-- V954S -->', '<!-- V954E -->', '<!-- V953E -->'
block = (A + '\n<style id="v954css">\n/* v9.54 은 JS 레이어만 있다 */\n</style>\n'
         '<script id="v954js">\n' + read(base, 'v954.js') + '</script>\n' + B)
bad = re.search(r'https?://|localStorage|sessionStorage|fetch\(|<canvas', block)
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
assert head.rstrip().endswith(AFTER), 'V954 은 V953 바로 뒤'
_tail = tail.lstrip()
assert _tail.startswith('</body>') or _tail.startswith('<!-- V955S -->'), 'V954 다음은 V955 또는 </body>'
for t in ('script', 'style'):
    n = [len(re.findall(r'<%s[\s>]' % t, x)) - len(re.findall(r'</%s>' % t, x)) for x in (head + tail, out)]
    assert n[0] == n[1], '태그 짝: ' + t
if '--check' in sys.argv:                 # 쓰지 않고, 원본과 index.html 이 같은지만 본다
    sys.exit(0 if out == s else 'index.html 이 tools/v954.* 와 다르다 → python3 tools/v954-embed.py')
if out != s:
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
print('embedded v9.54 block:', len(block.encode()), 'bytes')
