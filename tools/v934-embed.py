#!/usr/bin/env python3
"""v9.34 — manifest.json + tools/v934.css + tools/v934.js 를 index.html 의 V934 블록에 끼워 넣는다.

데이터는 손으로 옮기지 않는다. assets/v934/manifest.json 을 그대로 V934DATA 상수로 넣으므로
manifest 를 고쳤으면 이 스크립트만 다시 돌리면 된다(일치 여부는 tests/e2e/v934.test.mjs 가 검사).
"""
import json
import os

base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


data = json.loads(read(root, 'assets', 'v934', 'manifest.json'))
inline = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
block = ('<!-- V934S -->\n<style id="v934css">\n' + read(base, 'v934.css') + '</style>\n'
         '<script id="v934data">window.V934DATA=' + inline + ';</script>\n'
         '<script id="v934js">\n' + read(base, 'v934.js') + '</script>\n<!-- V934E -->')
p = os.path.join(root, 'index.html')
s = read(p)
if '<!-- V934S -->' in s:
    a = s.index('<!-- V934S -->')
    b = s.index('<!-- V934E -->') + len('<!-- V934E -->')
    s = s[:a] + block + s[b:]
else:
    # v9.33 엔진(V933) 위에 화면을 얹으므로 그 블록 바로 뒤에 둔다(로드 순서 = 나중이 이김)
    marker = '<!-- V933E -->'
    assert s.count(marker) == 1
    s = s.replace(marker, marker + '\n\n' + block, 1)
with open(p, 'w', encoding='utf-8') as f:
    f.write(s)
print('embedded v9.34 block:', len(block), 'chars')
