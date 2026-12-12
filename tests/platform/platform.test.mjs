// platform/ 테스트
//  · 웹(루트 index.html): platform 스크립트가 아예 없다
//  · www/index.html + Capacitor 없음: 스크립트는 로드되지만 아무것도 바꾸지 않는다
//  · www/index.html + 가짜 Capacitor: 수익화 슬롯·뒤로가기·미러가 원본을 감싸서 동작한다
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { syncWeb, PLATFORM_SCRIPTS, MARK } from '../../tools/sync-web.mjs';
import { openGame, createCharacter } from '../e2e/flow.mjs';

const require = createRequire(import.meta.url);
let www;
before(() => { www = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-www-')); syncWeb(www); });
after(() => { fs.rmSync(www, { recursive: true, force: true }); });

const ROOT_HTML = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('sync-web: 루트 index.html 은 그대로, www/index.html 에만 platform 스크립트', () => {
  assert.ok(!ROOT_HTML.includes(MARK) && !ROOT_HTML.includes('platform/'), '루트에는 platform 참조가 없어야 함');
  const w = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
  for (const f of PLATFORM_SCRIPTS) assert.ok(w.includes(`<script src="platform/${f}"></script>`), f);
  assert.equal(w.replace(/<!-- PLATFORM[^\n]*\n(<script src="platform\/[^"]+"><\/script>\n)+/, ''), ROOT_HTML, '삽입 외에는 바이트 단위로 동일');
  assert.equal(fs.readdirSync(path.join(www, 'assets')).length, fs.readdirSync(new URL('../../assets', import.meta.url)).length);
});

test('웹 + Capacitor 없음: 전역·함수가 하나도 바뀌지 않는다', async () => {
  const g = await openGame({ root: www });
  const r = await g.page.evaluate(() => ({
    platform: typeof window.Platform, monetize: typeof window.Monetize, cloud: typeof window.BoxCloud,
    storeWrapped: !!UI.v97Store.__platformWrapped, copyWrapped: !!UI.v96Copy.__platformWrapped,
    storageSetSrc: storageSet.toString().includes('localStorage.setItem'),
    buzzSrc: buzz.toString().includes('navigator.vibrate')
  }));
  assert.deepEqual(r, { platform: 'undefined', monetize: 'undefined', cloud: 'undefined', storeWrapped: false, copyWrapped: false, storageSetSrc: true, buzzSrc: true });
  assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []);
  await g.close();
});

// 가짜 Capacitor: 플러그인 호출을 기록만 한다 (실제 광고·결제·네트워크 없음)
const FAKE_CAP = () => {
  const calls = window.__calls = [];
  const rec = (name) => new Proxy({}, { get: (_, m) => (...a) => { calls.push([name, m, a[0]]); if (m === 'showRewardVideoAd') return Promise.resolve({ type: 'coin', amount: 1 }); if (m === 'get') return Promise.resolve({ value: null }); return Promise.resolve(); } });
  const listeners = window.__listeners = {};
  window.Capacitor = {
    isNativePlatform: () => true, getPlatform: () => 'android',
    Plugins: {
      AdMob: rec('AdMob'), Clipboard: rec('Clipboard'), Haptics: rec('Haptics'), Preferences: rec('Preferences'),
      App: { addListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); }, minimizeApp: () => calls.push(['App', 'minimizeApp']) }
    }
  };
};

test('가짜 네이티브: 보상형 광고는 테스트 ID 로만 요청하고, 본 뒤에 원본 슬롯이 회복을 준다', async () => {
  const g = await openGame({ root: www, init: FAKE_CAP });
  const p = g.page;
  await createCharacter(p);
  const r = await p.evaluate(async () => {
    const wrapped = !!UI.v97Store.__platformWrapped;
    S.fatigue = 50;
    await UI.v97Store('heal');
    const ad = window.__calls.filter(c => c[0] === 'AdMob');
    let realRejected = false;
    try { Monetize.assertTestId('ca-app-pub-1234567890123456/1111111111'); } catch (e) { realRejected = true; }
    return { wrapped, fatigue: S.fatigue, used: S.v97.store.heal, season: S.seasonNo || 0, adIds: ad.filter(c => c[1] === 'prepareRewardVideoAd').map(c => c[2].adId), realRejected };
  });
  assert.equal(r.wrapped, true);
  assert.deepEqual(r.adIds, ['ca-app-pub-3940256099942544/5224354917']);
  assert.equal(r.fatigue, 32, '피로 -18 (원본 do: 그대로)');
  assert.equal(r.used, r.season, '시즌당 1회 기록 (원본 storeUsed 규칙)');
  assert.equal(r.realRejected, true, '실제 광고단위 ID 는 거부');
  // 이미 쓴 슬롯은 광고를 다시 띄우지 않는다
  const again = await p.evaluate(async () => { const n = window.__calls.length; await UI.v97Store('heal'); return window.__calls.slice(n).filter(c => c[0] === 'AdMob').length; });
  assert.equal(again, 0);
  assert.deepEqual(g.errors, []);
  await g.close();
});

test('가짜 네이티브: 스페셜 팩은 가짜 결제 승인 후에만 지급, 취소하면 지급 없음', async () => {
  const g = await openGame({ root: www, init: FAKE_CAP });
  const p = g.page;
  await createCharacter(p);
  const pow0 = await p.evaluate(() => S.stats.pow);
  await p.evaluate(() => { UI.v97Store('pack'); });
  await p.waitForTimeout(200);
  assert.match(await p.evaluate(() => document.body.innerText), /테스트 결제/);
  await p.click('text=취소');
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => !!S.v97.store.pack), false);
  assert.equal(await p.evaluate(() => S.stats.pow), pow0);
  await p.evaluate(() => { UI.v97Store('pack'); });
  await p.waitForTimeout(200);
  await p.click('text=가짜 결제 승인');
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => !!S.v97.store.pack), true);
  assert.ok(Math.abs((await p.evaluate(() => S.stats.pow)) - Math.min(99, pow0 + 0.8)) < 1e-9);
  assert.deepEqual(g.errors, []);
  await g.close();
});

test('가짜 네이티브: 뒤로가기 = 시트 닫기, 저장은 Preferences 로 미러, 시즌 응모는 무료 그대로', async () => {
  const g = await openGame({ root: www, init: FAKE_CAP });
  const p = g.page;
  await createCharacter(p);
  const r = await p.evaluate(async () => {
    UI.v96CodeSheet();
    const open1 = !!document.querySelector('#overlay .sheet, .overlay .sheet');
    window.__listeners.backButton.forEach(fn => fn());
    await new Promise(r => setTimeout(r, 400));
    const open2 = !!document.querySelector('#overlay .sheet, .overlay .sheet');   /* closeSheet() 는 #overlay 를 비운다 */
    save();
    await new Promise(r => setTimeout(r, 1000));
    const pref = window.__calls.filter(c => c[0] === 'Preferences' && c[1] === 'set').map(c => c[2].key);
    const n = window.__calls.length;
    await UI.v97Store('season');
    const adsForSeason = window.__calls.slice(n).filter(c => c[0] === 'AdMob').length;
    return { open1, open2, pref, adsForSeason, sound: pref.includes('boxing-life.sound.v1') };
  });
  assert.equal(r.open1, true);
  assert.equal(r.open2, false, '뒤로가기로 닫힘');
  assert.ok(r.pref.includes('boxing-life.save.v1'), 'save 미러');
  assert.equal(r.sound, false, '기기 설정은 미러하지 않음');
  assert.equal(r.adsForSeason, 0, '무료 슬롯은 광고 없음');
  assert.deepEqual(g.errors, []);
  await g.close();
});

test('sync-core: 결정 표 (빈 기기가 클라우드를 덮지 않음)', () => {
  require('../../platform/sync-core.js');
  const { decide, canAutoUpload, nextRev, makeScheduler } = globalThis.BoxSync;
  const life = { 'boxing-life.save.v1': '{"version":1}' };
  const life2 = { 'boxing-life.save.v1': '{"version":1,"months":3}' };
  assert.equal(decide({ data: {} }, null), 'noop');
  assert.equal(decide({ data: life }, null), 'upload-first');
  assert.equal(decide({ data: {} }, { data: life, rev: 2 }), 'offer-download');
  assert.equal(decide({ data: life }, { data: life, rev: 2 }), 'in-sync');
  assert.equal(decide({ data: life }, { data: life2, rev: 2 }), 'conflict');
  assert.equal(canAutoUpload({}, { data: life, rev: 1 }), false);
  assert.equal(canAutoUpload(life, { data: life2, rev: 1 }), true);
  assert.equal(nextRev(null), 1); assert.equal(nextRev({ rev: 4 }), 5);
  // 디바운스: 여러 번 건드려도 한 번만 올린다
  let fired = 0; const q = [];
  const s = makeScheduler(() => fired++, 100, { set: (fn) => { q.push(fn); return q.length; }, clear: () => {} });
  s.touch(); s.touch(); s.touch();
  q[q.length - 1]();
  assert.equal(fired, 1);
  s.touch(); s.flush(); assert.equal(fired, 2);
});

test('sync-core: 기본 타이머로 실제 브라우저에서 돈다 (setTimeout 을 메서드로 불러 생기던 Illegal invocation 회귀)', async (t) => {
  const g = await openGame({ root: www });
  t.after(() => g.close());
  const r = await g.page.evaluate(() => new Promise((resolve) => {
    let fired = 0;
    const s = BoxSync.makeScheduler(() => { fired++; }, 30);
    try { s.touch(); s.touch(); } catch (e) { resolve({ err: e.message }); return; }
    setTimeout(() => resolve({ fired }), 120);
  }));
  assert.deepEqual(r, { fired: 1 });
  assert.deepEqual(g.errors, []);
});
