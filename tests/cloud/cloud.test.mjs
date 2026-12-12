// 클라우드 세이브 — 실제 게임 화면 + Firebase 에뮬레이터(Auth·Firestore, demo- 프로젝트, 계정 불필요)
// 실행: npm run test:cloud   (firebase emulators:exec 가 에뮬레이터를 띄우고 끝나면 내린다)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { syncWeb, EMULATOR_CLOUD_CONFIG } from '../../tools/sync-web.mjs';
import { openGame, createCharacter, press, visible } from '../e2e/flow.mjs';

const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085';
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const PROJECT = 'demo-boxing-life';
const CFG = { ...EMULATOR_CLOUD_CONFIG, debounceMs: 400,
  emulator: { auth: `http://${AUTH_HOST}`, firestore: `http://${FS_HOST}` } };
const SAVE = 'boxing-life.save.v1';
const SESSION = 'boxing-life.cloud.v1';
const SHOTS = process.env.BL_CLOUD_SHOTS || null;   /* 설정하면 선택 시트 스크린샷을 남긴다 */
const shot = (p, name) => SHOTS ? p.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 80 }) : null;

let www, plain;
const opened = [];
async function open(opts = {}) { const g = await openGame({ root: www, viewport: { width: 1280, height: 800 }, ...opts }); opened.push(g); return g; }

/** 관리자 권한으로 에뮬레이터 문서 읽기 (규칙 우회: Bearer owner) */
async function adminRead(uid) {
  const r = await fetch(`http://${FS_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}/saves/current`,
    { headers: { Authorization: 'Bearer owner' } });
  if (r.status === 404) return null;
  const j = await r.json();
  const f = j.fields;
  return { code: f.code.stringValue, rev: Number(f.rev.integerValue), format: Number(f.format.integerValue),
    device: f.device.stringValue, updatedAt: f.updatedAt.timestampValue };
}
const cloudState = (p) => p.evaluate(() => window.BoxCloud && { mode: BoxCloud.state.mode, uid: BoxCloud.state.uid,
  rev: BoxCloud.state.remote && BoxCloud.state.remote.rev, uploads: BoxCloud.state.uploads, err: BoxCloud.state.lastError });
async function waitFor(p, fn, arg, ms = 15000) { await p.waitForFunction(fn, arg, { timeout: ms }); }
const localCode = (p) => p.evaluate(() => BoxCodec.encode(localStorage).code);
/** 클라우드 코드와 이 기기의 8개 키가 같은 데이터인가 (코드엔 내보낸 시각이 들어 있어 문자열로는 비교 못 함) */
const sameAsLocal = (p, code) => p.evaluate((c) => {
  const r = BoxCodec.decode(c, { strict: true });
  return !r.err && BoxSync.sameData(r.data, BoxCodec.decode(BoxCodec.encode(localStorage).code).data);
}, code);
/** 디바운스가 끝나 클라우드 문서가 이 기기의 8개 키와 같아질 때까지 기다린다 */
async function settled(p, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await cloudState(p);
    const doc = st.uid && await adminRead(st.uid);
    if (doc && await sameAsLocal(p, doc.code)) return doc;
    await p.waitForTimeout(250);
  }
  throw new Error('클라우드가 이 기기와 같아지지 않음: ' + JSON.stringify(await cloudState(p)));
}

before(async () => {
  await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://${AUTH_HOST}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  www = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-cloud-'));
  syncWeb(www, { cloud: CFG });
  plain = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-plain-'));
  syncWeb(plain);
});
after(async () => {
  for (const g of opened) await g.close().catch(() => {});
  fs.rmSync(www, { recursive: true, force: true });
  fs.rmSync(plain, { recursive: true, force: true });
});

let A, B, uid, session;

test('기기 A: 익명 로그인 → 캐릭터 생성 → 세이브가 Firestore 에 rev 1 부터 올라간다', async () => {
  A = await open();
  await A.page.evaluate(() => BoxCloud.ready);
  let st = await cloudState(A.page);
  assert.equal(st.mode, 'sync');
  assert.ok(st.uid, '익명 uid');
  uid = st.uid;
  assert.equal(await adminRead(uid), null, '아직 빈 기기 → 아무것도 올리지 않음');

  await createCharacter(A.page);
  const doc = await settled(A.page);
  assert.ok(doc.rev >= 1);
  assert.equal(doc.rev, (await cloudState(A.page)).uploads, 'rev 는 업로드마다 정확히 1씩 (1부터 시작)');
  assert.equal(doc.format, 96);
  assert.equal(doc.device, 'web');
  assert.match(doc.code, /^BOX96-[0-9A-F]{4}-/);
  assert.ok(Date.parse(doc.updatedAt) > Date.now() - 60000, 'updatedAt = 서버 시각');
  session = await A.page.evaluate((k) => localStorage.getItem(k), SESSION);
  assert.ok(!(await localCode(A.page)).includes('refreshToken') && !Buffer.from((await localCode(A.page)).split('-').slice(2).join('-'), 'base64').toString().includes(SESSION),
    '로그인 정보는 세이브 코드에 안 들어감');
  assert.deepEqual(A.errors, []);
});

test('기기 A: 한 달 진행하면 rev 가 오르고, 같은 내용이면 다시 올리지 않는다', async () => {
  const rev0 = (await adminRead(uid)).rev;
  assert.ok(await press(A.page, 'UI.advance()'), '진행 버튼');
  await waitFor(A.page, (r) => BoxCloud.state.remote && BoxCloud.state.remote.rev > r, rev0);
  const doc = await settled(A.page);
  assert.ok(doc.rev > rev0);
  const pushed = await A.page.evaluate(() => BoxCloud.push(false));
  assert.equal(pushed, false, '바뀐 게 없으면 업로드 안 함');
  assert.equal((await adminRead(uid)).rev, doc.rev);
});

test('같은 계정의 빈 기기 B: 자동으로 덮지 않고 "불러오기" 시트 → 불러오면 같은 진행으로 이어진다', async () => {
  B = await open({ init: `localStorage.setItem(${JSON.stringify(SESSION)}, ${JSON.stringify(session)})` });
  await B.page.evaluate(() => BoxCloud.ready);
  let st = await cloudState(B.page);
  assert.equal(st.uid, uid, '같은 계정');
  assert.equal(st.mode, 'offer-download');
  assert.ok((await visible(B.page)).includes('BoxCloud.download()'), '불러오기 버튼');
  await shot(B.page, 'c01-offer-download.jpg');
  const revA = (await adminRead(uid)).rev;
  await B.page.waitForTimeout(800);
  assert.equal((await adminRead(uid)).rev, revA, '빈 기기가 클라우드를 덮지 않음');

  await Promise.all([B.page.waitForEvent('load'), press(B.page, 'BoxCloud.download()')]);
  await B.page.evaluate(() => BoxCloud.ready);
  st = await cloudState(B.page);
  assert.equal(st.mode, 'sync');
  assert.ok(await sameAsLocal(B.page, (await adminRead(uid)).code));
  assert.ok((await visible(B.page)).includes('UI.continueGame()'), '이어하기');
  await press(B.page, 'UI.continueGame()');
  await B.page.waitForTimeout(800);
  assert.equal(await B.page.evaluate(() => G2.view), 'game');
  await B.page.waitForTimeout(800);
  assert.ok(await sameAsLocal(B.page, (await adminRead(uid)).code), '이어하기 후에도 같은 진행');
  assert.deepEqual(B.errors, []);
});

test('충돌: B 가 먼저 올린 뒤 A 가 옛 rev 로 올리면 규칙이 거부 → A 에 선택 시트, "이 기기로 덮기"는 rev+1', async () => {
  const revBefore = (await settled(B.page)).rev;
  assert.ok(await press(B.page, 'UI.advance()'));
  await waitFor(B.page, (r) => BoxCloud.state.remote && BoxCloud.state.remote.rev > r, revBefore);
  const revB = (await settled(B.page)).rev;

  /* A 는 아직 옛 rev 를 알고 있다 → 진행하면 옛 rev+1 로 쓰려다 규칙에 거부된다 */
  A.errors.length = 0;
  await A.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('boxing-life.save.v1')); s.__conflictProbe = 1; storageSet('boxing-life.save.v1', JSON.stringify(s)); BoxCloud.flush(); });
  await waitFor(A.page, () => BoxCloud.state.mode === 'conflict');
  assert.equal((await adminRead(uid)).rev, revB, 'A 가 B 의 진행을 덮지 못함');
  await waitFor(A.page, () => [...document.querySelectorAll('[onclick]')].some(e => e.getAttribute('onclick') === 'BoxCloud.keepLocal()'));
  await A.page.waitForTimeout(300);
  await shot(A.page, 'c02-conflict.jpg');
  assert.ok(A.errors.every(e => /403|Failed to load resource/.test(e)), '거부 응답 외 에러 없음: ' + A.errors.join(' | '));

  await A.page.evaluate(() => BoxCloud.keepLocal());
  const doc = await adminRead(uid);
  assert.equal(doc.rev, revB + 1);
  assert.ok(await sameAsLocal(A.page, doc.code));
  assert.equal((await cloudState(A.page)).mode, 'sync');
});

test('새 인생 시작(빈 세이브)은 클라우드의 인생을 덮지 않는다', async () => {
  const rev = (await adminRead(uid)).rev;
  await A.page.evaluate((k) => { storageSet(k, ''); BoxCloud.flush(); }, SAVE);
  await A.page.waitForTimeout(800);
  assert.equal((await adminRead(uid)).rev, rev);
});

test('설정이 없는 www(일반 빌드)에선 클라우드가 꺼져 있고 에뮬레이터로 요청도 안 간다', async () => {
  const g = await openGame({ root: plain });
  opened.push(g);
  const hits = [];
  g.page.on('request', (r) => { if (/:(9099|8085)\//.test(r.url())) hits.push(r.url()); });
  await g.page.waitForTimeout(800);
  assert.equal(await g.page.evaluate(() => typeof window.BoxCloud), 'undefined');
  assert.equal(await g.page.evaluate(() => typeof window.BoxCloudAdapter), 'undefined');
  assert.deepEqual(hits, []);
  assert.deepEqual(g.errors, []);
});
