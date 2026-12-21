#!/usr/bin/env python3
"""v9.31 — tools/v931.css + tools/v931.js 를 index.html 의 V931 블록에 끼워 넣는다."""
import os
base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)
css = open(os.path.join(base, 'v931.css'), encoding='utf-8').read()
js = open(os.path.join(base, 'v931.js'), encoding='utf-8').read()
block = ('<!-- V931S -->\n<style id="v931css">\n' + css + '\n</style>\n'
         '<script id="v931js">\n' + js + '\n</script>\n<!-- V931E -->\n')
p = os.path.join(root, 'index.html')
s = open(p, encoding='utf-8').read()
if '<!-- V931S -->' in s:
    a = s.index('<!-- V931S -->')
    b = s.index('<!-- V931E -->') + len('<!-- V931E -->')
    s = s[:a] + block.rstrip('\n') + s[b:]
else:
    marker = '<!-- V993DE -->'
    assert marker in s
    s = s.replace(marker, block + '\n' + marker, 1)
open(p, 'w', encoding='utf-8').write(s)
print('embedded v9.31 block:', len(block), 'chars')
