// www/ 만들기 — 루트의 index.html + assets/ + platform/ 을 그대로 복사하고,
// www/index.html 에만 platform 스크립트를 붙인다. 루트 index.html(웹/GitHub Pages)은 건드리지 않는다.
// 번들러·트랜스파일 없음: 복사 + 문자열 한 군데 삽입이 전부다.
// 사용: node tools/sync-web.mjs [outDir=www]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PLATFORM_SCRIPTS = ['codec.js', 'sync-core.js', 'bridge.js', 'native.js', 'monetize.js', 'cloud.js'];
export const MARK = '<!-- PLATFORM (tools/sync-web.mjs 가 www/ 에만 넣음) -->';

export function injectPlatform(html) {
  if (html.includes(MARK)) return html;
  const tags = PLATFORM_SCRIPTS.map(f => `<script src="platform/${f}"></script>`).join('\n');
  const i = html.lastIndexOf('</body>');
  if (i < 0) throw new Error('</body> 를 찾지 못함');
  return html.slice(0, i) + MARK + '\n' + tags + '\n' + html.slice(i);
}

export function syncWeb(outDir = path.join(ROOT, 'www')) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  // assets/characters/sample.vrm 은 가공 전 원본(출처 보존용) — 게임은 sample.opt.vrm 을 읽으니 앱에는 넣지 않는다
  const SKIP = new Set([path.join(ROOT, 'assets', 'characters', 'sample.vrm')]);
  fs.cpSync(path.join(ROOT, 'assets'), path.join(outDir, 'assets'), { recursive: true, filter: (f) => !SKIP.has(f) });
  fs.cpSync(path.join(ROOT, 'platform'), path.join(outDir, 'platform'), { recursive: true });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  fs.writeFileSync(path.join(outDir, 'index.html'), injectPlatform(html));
  const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
  return { outDir, files: count(outDir) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = syncWeb(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  console.log(`www 동기화: ${r.files}개 파일 → ${path.relative(ROOT, r.outDir) || r.outDir}`);
}
