// 세이브 회귀 테스트 — 게임 코드 그대로, 실제 브라우저에서
//  1) CODE_KEYS 8개 export → 저장소 비우기 → import 왕복
//  2) 빈 세이브(새 인생 직후 포함)
//  3) 옛 세이브 호환 (v9.7 필드가 없는 v9.6 형태 / version 불일치)
//  4) platform/codec.js 가 게임과 같은 코드를 만드는지
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openGame, createCharacter, visible, press } from '../e2e/flow.mjs';

const require = createRequire(import.meta.url);
require('../../platform/codec.js');
require('../../platform/sync-core.js');
const { BoxCodec, BoxSync } = globalThis;

const KEYS = BoxCodec.CODE_KEYS;
const ALL10 = [...KEYS, ...BoxCodec.DEVICE_KEYS];
let g, p, base;

const dump = () => p.evaluate((ks) => Object.fromEntries(ks.map(k => [k, localStorage.getItem(k)])), ALL10);
async function exportFromGame() {
  await p.evaluate(() => UI.v96CodeSheet());
  const code = await p.$eval('#v96out', t => t.value);
  await p.evaluate(() => UI.closeSheet());
  return code;
}
async function importIntoGame(code, { expectReload = true } = {}) {
  await p.evaluate(() => UI.v96CodeSheet());
  await p.fill('#v96in', code);
  await p.click('#v96apply');                 // 1번: 확인 단계
  const nav = expectReload ? p.waitForNavigation({ waitUntil: 'networkidle', timeout: 8000 }) : null;
  await p.click('#v96apply');                 // 2번: 덮어쓰기 → 0.7초 뒤 새로 열림
  if (nav) await nav; else await p.waitForTimeout(400);
}

before(async () => {
  g = await openGame();
  p = g.page;
  await createCharacter(p);
  // 아직 생기지 않은 키는 그럴듯한 값으로 채워 8개를 모두 만든다 (형식은 게임 코드 기준)
  await p.evaluate(() => {
    const put = (k, v) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); };
    put('boxing-life.hall.v1', JSON.stringify([{ run: 0, name: '테스트 선배', wins: 3, losses: 1, kind: 'ending', at: 1 }]));
    put('boxing-life.guide.v1', 's1');
    put('boxing-life.titles.v1', JSON.stringify(['iron']));
    put('boxing-life.legacy.v1', '7');
    put('boxing-life.inherit.v1', JSON.stringify({ perk: 'grit', at: 1 }));
    localStorage.setItem('boxing-life.sound.v1', '0');
    localStorage.setItem('boxing-life.bgm.v1', '0');
  });
  base = await dump();
});
after(async () => { await g.close(); });

test('CODE_KEYS 는 8개이고 sound/bgm 은 빠진다', () => {
  assert.equal(KEYS.length, 8);
  for (const k of KEYS) assert.ok(base[k], '값이 있어야 함: ' + k);
});

test('8개 키 export → 전부 지우고 → import 하면 그대로 돌아온다', async () => {
  const code = await exportFromGame();
  assert.match(code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/);
  const [, sum, body] = /^BOX96-([0-9A-F]{4})-(.+)$/.exec(code);
  assert.equal(BoxCodec._hex4(BoxCodec._sum16(body)), sum, '체크섬');
  const dec = BoxCodec.decode(code, { strict: true });
  assert.equal(dec.keys, 8);
  for (const k of KEYS) assert.equal(dec.data[k], base[k], k);
  assert.ok(!('boxing-life.sound.v1' in dec.data) && !('boxing-life.bgm.v1' in dec.data));

  const name = await p.evaluate(() => S.name);
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle' });
  assert.equal(await p.evaluate(() => localStorage.length), 0);

  await importIntoGame(code);
  const after = await dump();
  for (const k of KEYS) assert.equal(after[k], base[k], '복원: ' + k);
  assert.equal(after['boxing-life.sound.v1'], null, '기기 설정은 옮기지 않음');
  assert.equal(await p.evaluate(() => S && S.name), name, '부트가 복원된 세이브를 읽음');
  assert.ok((await visible(p)).includes('UI.continueGame()'));
});

test('codec.js 가 만든 코드 = 게임이 만든 코드 (내용 동일, 게임이 그대로 받아 줌)', async () => {
  const gameCode = await exportFromGame();
  const store = await dump();
  const mine = BoxCodec.encode({ getItem: k => store[k] });
  assert.deepEqual(BoxCodec.decode(mine.code).data, BoxCodec.decode(gameCode).data);
  // 같은 at 이면 바이트까지 같다
  const at = BoxCodec.decode(gameCode).at;
  assert.equal(BoxCodec.encode({ getItem: k => store[k] }, at).code, gameCode);
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle' });
  await importIntoGame(mine.code);
  const after = await dump();
  for (const k of KEYS) assert.equal(after[k], base[k], k);
});

test('빈 세이브: 아무것도 없는 기기의 코드는 불러오기에서 거부되고 저장소를 건드리지 않는다', async () => {
  const empty = BoxCodec.encode({ getItem: () => null });
  assert.equal(empty.keys, 0);
  assert.equal(BoxCodec.decode(empty.code).err, 'empty-save');
  const before = await dump();
  await p.evaluate(() => UI.v96CodeSheet());
  await p.fill('#v96in', empty.code);
  await p.click('#v96apply');
  await p.waitForTimeout(300);
  const toastText = await p.evaluate(() => document.body.innerText);
  assert.match(toastText, /코드 안에 세이브가 비어 있어요/);
  await p.evaluate(() => UI.closeSheet());
  assert.deepEqual(await dump(), before);
});

test('빈 세이브: 새 인생 시작(save 키 = "")은 코드에서 빠지고, 클라우드 인생을 자동으로 덮지 않는다', async () => {
  const withLife = BoxCodec.decode(await exportFromGame()).data;
  await p.evaluate(() => storageSet(SAVE_KEY, ''));
  const code = await exportFromGame();
  const d = BoxCodec.decode(code).data;
  assert.ok(!('boxing-life.save.v1' in d), 'save 키 제외');
  assert.equal(d['boxing-life.cards.v1'], base['boxing-life.cards.v1'], '나머지는 유지');
  assert.equal(BoxSync.canAutoUpload(d, { data: withLife, rev: 3 }), false);
  assert.equal(BoxSync.decide({ data: d }, { data: withLife, rev: 3 }), 'offer-download');
  await p.evaluate((v) => localStorage.setItem('boxing-life.save.v1', v), base['boxing-life.save.v1']);
});

test('옛 세이브 호환: v9.7 필드가 없는 v9.6 형태 세이브도 이어하기 → 로비에서 v9.7 필드가 채워진다', async () => {
  const old = JSON.parse(base['boxing-life.save.v1']);
  delete old.v97;
  assert.equal(old.version, 1);
  await p.evaluate((s) => localStorage.setItem('boxing-life.save.v1', s), JSON.stringify(old));
  await p.reload({ waitUntil: 'networkidle' });
  // 부트(15452행)는 v9.7 래핑 전에 돌기 때문에 타이틀 시점엔 아직 비어 있을 수 있다 (게으른 채움)
  assert.equal(await p.evaluate(() => S && S.name), old.name);
  assert.ok(await press(p, 'UI.continueGame()'));
  await p.waitForTimeout(700);
  for (let i = 0; i < 6; i++) { const v = await visible(p); if (v.includes('UI.cineEnd()')) { await press(p, 'UI.cineEnd()'); break; } if (v.includes('UI.cineNext()')) await press(p, 'UI.cineNext()'); else break; await p.waitForTimeout(250); }
  assert.equal(await p.evaluate(() => G2.view), 'game');
  const st = await p.evaluate(() => ({ tl: Array.isArray(S.v97 && S.v97.tl), store: typeof (S.v97 && S.v97.store) }));
  assert.deepEqual(st, { tl: true, store: 'object' });
  // 한 달 진행 후 저장된 세이브에도 v97 이 들어간다
  await press(p, 'UI.advance()');
  await p.waitForTimeout(500);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('boxing-life.save.v1')));
  assert.ok(saved.v97 && Array.isArray(saved.v97.tl), '저장본에 v97');
  assert.deepEqual(g.errors, []);
});

test('옛 세이브 호환: version 이 1이 아니면 읽지 않고 새로 시작한다 (덮어쓰지 않음)', async () => {
  const odd = JSON.stringify({ ...JSON.parse(base['boxing-life.save.v1']), version: 2 });
  await p.evaluate((s) => localStorage.setItem('boxing-life.save.v1', s), odd);
  await p.reload({ waitUntil: 'networkidle' });
  assert.equal(await p.evaluate(() => S), null);
  assert.equal(await p.evaluate(() => localStorage.getItem('boxing-life.save.v1')), odd, '원본은 그대로');
  await p.evaluate((s) => localStorage.setItem('boxing-life.save.v1', s), base['boxing-life.save.v1']);
});

test('[알려진 동작] 게임은 접두사 없는 본문만 넣어도 체크섬 없이 받아 준다 — 클라우드(strict)는 거부', async () => {
  const code = await exportFromGame();
  const bodyOnly = code.replace(/^BOX96-[0-9A-F]{4}-/, '');
  assert.equal(BoxCodec.decode(bodyOnly).keys, 8, '게임과 같은 관대한 판정');
  assert.equal(BoxCodec.decode(bodyOnly, { strict: true }).err, 'no-prefix');
  const tampered = code.slice(0, 6) + (code[6] === 'A' ? 'B' : 'A') + code.slice(7);
  assert.equal(BoxCodec.decode(tampered).err, 'checksum');
});

test('브라우저 콘솔 에러 0, 404 0', () => {
  assert.deepEqual(g.errors, []);
  assert.deepEqual(g.bad, []);
});
