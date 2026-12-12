// Electron 실제 실행 확인: app:// 로드, 보안 설정, 한 판 플레이, 재시작 후 세이브 유지
// 사용법: npm run sync && xvfb-run -a node tools/electron-check.mjs [스크린샷폴더]   (PC 에선 xvfb-run 없이)
//   패키징 결과 확인: npm run electron:pack && BL_ELECTRON_EXE=dist-electron/linux-unpacked/boxing-life node tools/electron-check.mjs
// 1회차 errors 의 404·CSP 3건은 일부러 넣은 보안 탐침(경로 탈출, 다른 호스트) 결과다.
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(REPO + '/tests/e2e/flow.mjs');
const { _electron } = require('playwright');
const flow = await import(REPO + '/tests/e2e/flow.mjs');
const OUT = process.argv[2] || path.join(REPO, 'docs/shots/electron');
fs.mkdirSync(OUT, { recursive: true });
// 실제 사용자 세이브를 건드리지 않도록 임시 HOME 에서 실행한다
const TMP_HOME = !process.argv[3];
const HOME = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'bl-electron-'));

const PACKED = process.env.BL_ELECTRON_EXE ? path.resolve(process.env.BL_ELECTRON_EXE) : null;

async function launch(tag) {
  const app = await _electron.launch({
    // BL_ELECTRON_EXE 를 주면 패키징된 앱 실행 파일(dist-electron/...)을 직접 띄운다. 없으면 개발용 electron + 저장소
    executablePath: PACKED || createRequire(REPO + '/package.json')('electron'),
    args: [...(process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : []), ...(PACKED ? [] : [REPO])],   // root 컨테이너라 Chromium 프로세스 샌드박스만 끔 (렌더러 sandbox:true 설정은 그대로)
    cwd: REPO,
    env: { ...process.env, HOME, XDG_CONFIG_HOME: HOME + '/.config' },
  });
  const page = await app.firstWindow();
  const errors = [], bad = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await page.waitForLoadState('load');
  await page.waitForTimeout(1500);
  return { app, page, errors, bad, tag };
}

const r = {};
// ── 1회차 실행 ──
let A = await launch('run1');
r.main = await A.app.evaluate(async ({ app, BrowserWindow }) => {
  const w = BrowserWindow.getAllWindows()[0];
  const wp = w.webContents.getLastWebPreferences ? w.webContents.getLastWebPreferences() : null;
  return { packaged: app.isPackaged, exe: process.execPath, name: app.getName(), userData: app.getPath('userData'), url: w.webContents.getURL(),
    size: w.getSize(), title: w.getTitle(),
    prefs: wp && { contextIsolation: wp.contextIsolation, nodeIntegration: wp.nodeIntegration, sandbox: wp.sandbox } };
});
r.renderer = await A.page.evaluate(async () => {
  const res = await fetch('app://game/index.html');
  return { origin: location.origin, hasRequire: typeof window.require, hasProcess: typeof window.process,
    desktop: window.BoxDesktop ? { ...window.BoxDesktop } : null,
    csp: res.headers.get('content-security-policy'),
    traversal: (await fetch('app://game/../package.json')).status,
    otherHost: await fetch('app://evil/index.html').then(x => x.status).catch(e => 'blocked'),
    v98: window.V98 && V98.quality };
});
await A.page.screenshot({ path: path.join(OUT, 'e01-title.jpg'), quality: 80 });
await flow.createCharacter(A.page);
await A.page.screenshot({ path: path.join(OUT, 'e02-lobby.jpg'), quality: 80 });
await flow.goToLiveMatch(A.page);
await A.page.waitForTimeout(1200);
await flow.landPunch(A.page, 'j'); await A.page.waitForTimeout(120);
await A.page.screenshot({ path: path.join(OUT, 'e03-match.jpg'), quality: 80 });
r.match = await flow.finishMatch(A.page);
await A.page.waitForTimeout(1500);
await A.page.screenshot({ path: path.join(OUT, 'e04-result.jpg'), quality: 80 });
r.saved1 = await A.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('boxing-life.save.v1') || 'null');
  return s && { name: s.name, month: s.month, fights: (s.fights || []).length, len: localStorage.getItem('boxing-life.save.v1').length }; });
r.run1 = { errors: A.errors, bad: A.bad };
await A.app.close();

// ── 2회차 실행 (같은 userData) ──
let B = await launch('run2');
r.saved2 = await B.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('boxing-life.save.v1') || 'null');
  return s && { name: s.name, month: s.month, fights: (s.fights || []).length, len: localStorage.getItem('boxing-life.save.v1').length }; });
r.continueVisible = (await flow.visible(B.page)).filter(o => /continue/i.test(o));
await B.page.screenshot({ path: path.join(OUT, 'e05-restart-title.jpg'), quality: 80 });
if (r.continueVisible[0]) { await flow.press(B.page, r.continueVisible[0]); await B.page.waitForTimeout(1200); }
r.view2 = await B.page.evaluate(() => G2.view);
await B.page.screenshot({ path: path.join(OUT, 'e06-restart-continue.jpg'), quality: 80 });
r.run2 = { errors: [...B.errors], bad: [...B.bad] };
// 외부 이동 차단
await B.page.evaluate(() => { location.href = 'https://example.com/'; });
await B.page.waitForTimeout(800);
r.afterNavigate = B.page.url();
const winsBefore = B.app.windows().length;
await B.page.evaluate(() => window.open('https://example.com/'));
await B.page.waitForTimeout(800);
r.windowOpenBlocked = B.app.windows().length === winsBefore;


await B.app.close();
console.log(JSON.stringify(r, null, 1));
if (TMP_HOME) fs.rmSync(HOME, { recursive: true, force: true });
