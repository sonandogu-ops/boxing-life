// www/ 만들기 — 루트의 index.html + assets/ + platform/ 을 그대로 복사하고,
// www/index.html 에만 platform 스크립트를 붙인다. 루트 index.html(웹/GitHub Pages)은 건드리지 않는다.
// 번들러·트랜스파일 없음: 복사 + 문자열 한 군데 삽입이 전부다.
// 사용: node tools/sync-web.mjs [outDir=www] [--cloud-emulator]
//   --cloud-emulator: 로컬 Firebase 에뮬레이터(Auth 9099 · Firestore 8085)에 붙는 cloud-config.js 를 넣는다 (개발 전용).
//   이 플래그 없이 만든 www/ 에는 클라우드 설정이 없으므로 클라우드 세이브는 꺼진 채로 앱에 들어간다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PLATFORM_SCRIPTS = ['codec.js', 'sync-core.js', 'bridge.js', 'native.js', 'monetize.js', 'firebase-rest.js', 'cloud.js'];
export const CLOUD_CONFIG_FILE = 'cloud-config.js';
export const EMULATOR_CLOUD_CONFIG = {
  projectId: 'demo-boxing-life', apiKey: 'fake-api-key', allowWeb: true,
  emulator: { auth: 'http://127.0.0.1:9099', firestore: 'http://127.0.0.1:8085' }
};
export const MARK = '<!-- PLATFORM (tools/sync-web.mjs 가 www/ 에만 넣음) -->';

export function injectPlatform(html, { cloudConfig = false } = {}) {
  if (html.includes(MARK)) return html;
  const files = cloudConfig ? [CLOUD_CONFIG_FILE, ...PLATFORM_SCRIPTS] : PLATFORM_SCRIPTS;
  const tags = files.map(f => `<script src="platform/${f}"></script>`).join('\n');
  const i = html.lastIndexOf('</body>');
  if (i < 0) throw new Error('</body> 를 찾지 못함');
  return html.slice(0, i) + MARK + '\n' + tags + '\n' + html.slice(i);
}

export function syncWeb(outDir = path.join(ROOT, 'www'), { cloud = null } = {}) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  fs.cpSync(path.join(ROOT, 'assets'), path.join(outDir, 'assets'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'platform'), path.join(outDir, 'platform'), { recursive: true });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (cloud) {
    fs.writeFileSync(path.join(outDir, 'platform', CLOUD_CONFIG_FILE),
      '/* tools/sync-web.mjs 가 만든 개발용 설정 — 커밋·배포하지 않는다 */\nwindow.BOX_CLOUD_CONFIG = ' + JSON.stringify(cloud, null, 2) + ';\n');
  }
  fs.writeFileSync(path.join(outDir, 'index.html'), injectPlatform(html, { cloudConfig: !!cloud }));
  const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
  return { outDir, files: count(outDir) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const emu = args.includes('--cloud-emulator');
  const dir = args.find(a => !a.startsWith('--'));
  const r = syncWeb(dir ? path.resolve(dir) : undefined, { cloud: emu ? EMULATOR_CLOUD_CONFIG : null });
  console.log(`www 동기화: ${r.files}개 파일 → ${path.relative(ROOT, r.outDir) || r.outDir}${emu ? ' (클라우드: 로컬 에뮬레이터)' : ''}`);
}
