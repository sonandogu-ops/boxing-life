// Electron 메인 프로세스 설정 테스트 — 진짜 Electron 없이 'electron' 모듈만 가짜로 바꿔 끼워 검사한다.
// 실제 창 실행 확인은 PC 에서 npm run electron:dev (또는 Xvfb + Playwright _electron)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const seen = { schemes: null, windows: [], handled: null, loaded: [], paths: {} };
const fakeElectron = {
  app: {
    whenReady: () => ({ then: (fn) => { fn(); return Promise.resolve(); } }),
    on: () => {}, quit: () => {},
    getPath: (k) => (k === 'appData' ? '/appdata' : seen.paths[k]),
    setPath: (k, v) => { seen.paths[k] = v; }
  },
  protocol: {
    registerSchemesAsPrivileged: (s) => { seen.schemes = s; },
    handle: (scheme, fn) => { seen.handled = { scheme, fn }; }
  },
  shell: { openExternal: () => {} },
  BrowserWindow: class {
    constructor(opts) { this.opts = opts; seen.windows.push(opts); this.webContents = { setWindowOpenHandler: () => {}, on: () => {} }; }
    loadURL(u) { seen.loaded.push(u); }
    static getAllWindows() { return seen.windows; }
  }
};
const origLoad = Module._load;
Module._load = function (req, parent, isMain) { return req === 'electron' ? fakeElectron : origLoad.apply(this, arguments); };
const require = Module.createRequire(import.meta.url);
const main = require('../../electron/main.cjs');
Module._load = origLoad;

test('app:// 스킴을 standard + secure 로 ready 전에 등록 (localStorage origin 고정)', () => {
  assert.equal(seen.schemes.length, 1);
  assert.equal(seen.schemes[0].scheme, 'app');
  assert.equal(seen.schemes[0].privileges.standard, true);
  assert.equal(seen.schemes[0].privileges.secure, true);
  assert.equal(seen.handled.scheme, 'app');
  assert.deepEqual(seen.loaded, ['app://game/index.html']);
});

test('창 보안 설정: contextIsolation:true · nodeIntegration:false · sandbox:true', () => {
  const w = seen.windows[0].webPreferences;
  assert.equal(w.contextIsolation, true);
  assert.equal(w.nodeIntegration, false);
  assert.equal(w.sandbox, true);
  assert.ok(seen.windows[0].width >= 1280 && seen.windows[0].height >= 800);
});

test("CSP 에 'unsafe-inline' (인라인 onclick 365개) 과 외부 연결 차단", async () => {
  assert.match(main.CSP, /script-src 'self' 'unsafe-inline'/);
  assert.match(main.CSP, /connect-src 'self'/);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-el-'));
  fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><p>ok');
  fs.mkdirSync(path.join(root, 'assets'));
  fs.writeFileSync(path.join(root, 'assets', 'a.png'), 'x');
  const html = await main.handle(new Request('app://game/index.html'), root);
  assert.equal(html.status, 200);
  assert.equal(html.headers.get('content-security-policy'), main.CSP);
  const png = await main.handle(new Request('app://game/assets/a.png'), root);
  assert.equal(png.headers.get('content-type'), 'image/png');
  assert.equal(png.headers.get('content-security-policy'), null);
  const trav = await main.handle(new Request('app://game/..%2F..%2Fetc%2Fpasswd'), root);
  assert.ok([403, 404].includes(trav.status), 'www 밖으로 못 나감');
  const other = await main.handle(new Request('app://evil/index.html'), root);
  assert.equal(other.status, 404);
  fs.rmSync(root, { recursive: true, force: true });
});

test('appId / productName 이 Capacitor·electron-builder 와 같은 값으로 고정', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url)));
  const cap = JSON.parse(fs.readFileSync(new URL('../../capacitor.config.json', import.meta.url)));
  assert.equal(pkg.build.appId, 'com.sonandogu.boxinglife');
  assert.equal(cap.appId, pkg.build.appId);
  assert.equal(cap.webDir, 'www');
  assert.equal(pkg.productName, pkg.build.productName);
});

test('userData 를 ASCII 폴더(appData/boxing-life)로 고정 — 한글 productName 이 경로를 흔들지 않게', () => {
  assert.equal(main.USER_DATA_DIR, 'boxing-life');
  assert.equal(seen.paths.userData, path.join('/appdata', 'boxing-life'));
});

test('패키징 설정: node_modules 를 앱에 넣지 않고(Capacitor·TypeScript 74MB 차단), 자동 배포 설정 없음', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url)));
  assert.ok(pkg.build.files.includes('!**/node_modules/**'));
  assert.ok(pkg.build.files.includes('www/**') && pkg.build.files.includes('electron/**'));
  assert.equal(pkg.build.publish, null);
});
