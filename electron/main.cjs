// Electron 메인 — app://game/ 커스텀 스킴으로 www/ 를 연다.
// 왜 file:// 이 아니라 app:// 인가: localStorage 는 origin 별로 저장된다. 출시 후 로드 방식을 바꾸면
// origin 이 바뀌어 세이브가 "사라진 것처럼" 보인다. 그래서 처음부터 app://game 으로 고정한다.
// 함께 고정해야 할 것: package.json 의 name/productName, build.appId (userData 경로가 여기서 정해진다).
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, protocol, shell } = require('electron');

const SCHEME = 'app';
const HOST = 'game';
const START_URL = `${SCHEME}://${HOST}/index.html`;
const WEB_ROOT = path.join(__dirname, '..', 'www');

// 세이브(localStorage)가 들어가는 userData 폴더를 ASCII 이름으로 고정한다.
// productName 이 한글('링 위의 계절')이면 Linux 의 Electron 45 는 userData 를 appData(~/.config) 그 자체로 잡아
// 다른 앱 데이터와 같은 폴더에 섞인다(실행 확인). OS 마다 다르게 정해지지 않도록 명시하고, 출시 후엔 바꾸지 않는다.
const USER_DATA_DIR = 'boxing-life';
if (app && typeof app.setPath === 'function') {
  app.setPath('userData', path.join(app.getPath('appData'), USER_DATA_DIR));
}

// 인라인 onclick 이 365개라 'unsafe-inline' 이 빠지면 게임이 동작하지 않는다.
// 외부 연결은 없다. Firebase 를 붙일 때 connect-src 에 해당 도메인만 추가한다.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'"
].join('; ');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon'
};

// 반드시 app ready 전에: standard + secure 여야 localStorage 가 정상 origin 으로 동작한다.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

/** app://game/<path> → www/<path>. www 밖으로 나가는 경로는 404 */
async function handle(request, root = WEB_ROOT) {
  const url = new URL(request.url);
  if (url.host !== HOST) return new Response('not found', { status: 404 });
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(path.normalize(root + path.sep))) return new Response('forbidden', { status: 403 });
  try {
    const buf = await fs.promises.readFile(file);
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const headers = { 'content-type': type };
    if (type.startsWith('text/html')) headers['content-security-policy'] = CSP;
    return new Response(buf, { status: 200, headers });
  } catch (e) {
    return new Response('not found', { status: 404 });
  }
}

function windowOptions() {
  return {
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0a0f16',
    title: '링 위의 계절',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
      preload: path.join(__dirname, 'preload.cjs')
    }
  };
}

function createWindow() {
  const win = new BrowserWindow(windowOptions());
  // 게임 밖으로 나가는 링크는 기본 브라우저로 (새 창·이동 차단)
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`${SCHEME}://${HOST}/`)) e.preventDefault(); });
  win.loadURL(START_URL);
  return win;
}

if (app && typeof app.whenReady === 'function') {
  app.whenReady().then(() => {
    protocol.handle(SCHEME, (req) => handle(req));
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}

module.exports = { SCHEME, HOST, START_URL, CSP, USER_DATA_DIR, handle, windowOptions };
