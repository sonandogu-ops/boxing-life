#!/usr/bin/env python3
"""v9.33 — manifest.json + tools/v933.css + tools/v933.js 를 index.html 의 V933 블록에 끼워 넣는다.

데이터는 손으로 옮기지 않는다. assets/v933/manifest.json 을 그대로 V933DATA 상수로 넣으므로
manifest 를 고쳤으면 이 스크립트만 다시 돌리면 된다(일치 여부는 tests/e2e/v933.test.mjs 가 검사).
"""
import json
import os

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


data = json.loads(read(root, 'assets', 'v933', 'manifest.json'))
inline = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
block = ('<!-- V933S -->\n<style id="v933css">\n' + read(base, 'v933.css') + '</style>\n'
         '<script id="v933data">window.V933DATA=' + inline + ';</script>\n'
         '<script id="v933js">\n' + read(base, 'v933.js') + '</script>\n<!-- V933E -->')
p = os.path.join(root, 'index.html')
s = read(p)
if '<!-- V933S -->' in s:
    a = s.index('<!-- V933S -->')
    b = s.index('<!-- V933E -->') + len('<!-- V933E -->')
    s = s[:a] + block + s[b:]
else:
    # v9.32 로비 레이어보다 뒤에 와야 한다(로드 순서 = 나중이 이김)
    marker = '<!-- V932LE -->'
    assert s.count(marker) == 1
    s = s.replace(marker, marker + '\n\n' + block, 1)
with open(p, 'w', encoding='utf-8') as f:
    f.write(s)
print('embedded v9.33 block:', len(block), 'chars')
