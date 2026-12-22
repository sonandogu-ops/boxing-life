#!/usr/bin/env python3
"""v9.32 — tools/v932.css + tools/v932.js 를 index.html 의 V932 블록에 끼워 넣는다."""
import os
base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)
css = open(os.path.join(base, 'v932.css'), encoding='utf-8').read()
js = open(os.path.join(base, 'v932.js'), encoding='utf-8').read()
block = ('<!-- V932S -->\n<style id="v932css">\n' + css + '\n</style>\n'
         '<script id="v932js">\n' + js + '\n</script>\n<!-- V932E -->\n')
p = os.path.join(root, 'index.html')
s = open(p, encoding='utf-8').read()
if '<!-- V932S -->' in s:
    a = s.index('<!-- V932S -->')
    b = s.index('<!-- V932E -->') + len('<!-- V932E -->')
    s = s[:a] + block.rstrip('\n') + s[b:]
else:
    marker = '<!-- V993DE -->'
    assert marker in s
    s = s.replace(marker, block + '\n' + marker, 1)
open(p, 'w', encoding='utf-8').write(s)
print('embedded v9.32 block:', len(block), 'chars')
