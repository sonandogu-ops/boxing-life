// v9.9 2D 지도 — 손그림 구조(세계 → 나라 → 지역 → 나의 카드 + 돋보기 검색) 회귀 테스트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  return G;
}
test.after(async () => { if (G) await G.close(); });

test('지도: 세계 → 대한민국 → 동네 드릴다운, 뒤로, 검색, 나라·지역 랭크, 나의 카드', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.v7CareerTab('compare'));
  await p.waitForSelector('.mp-map .mp-board svg path', { state: 'attached', timeout: 8000 });

  const st = await p.evaluate(() => ({
    lv: V99M.mapS.lv,
    countries: document.querySelectorAll('.mp-board [data-go^="country:"]').length,
    map2d: !!(window.MAP2D && MAP2D.world && MAP2D.korea),
    peers: V97.peerSet().length
  }));
  assert.equal(st.lv, 'world');
  assert.ok(st.map2d, 'MAP2D 윤곽 데이터');
  assert.ok(st.countries >= 8, '나라 핀 ' + st.countries);
  assert.equal(st.peers, 9, '동세대 9명');

  // 세계 → 대한민국
  await p.click('.mp-board [data-go="country:대한민국"]');
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => V99M.mapS.lv), 'country', '나라 단계');
  const cities = await p.evaluate(() => [...document.querySelectorAll('.mp-board [data-go^="region:"]')].map(e => e.getAttribute('data-go')));
  assert.ok(cities.length >= 5, '도시 핀 ' + cities.join(','));

  // 나라 → 동네(내 지역)
  const myCity = await p.evaluate(() => (V97.peerSet().filter(r => r.me)[0] || {}).city);
  await p.click('.mp-board [data-go="region:' + myCity + '"]');
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => V99M.mapS.lv), 'region', '동네 단계');
  const houses = await p.evaluate(() => document.querySelectorAll('.mp-board g[data-go^="card:"]').length);
  assert.ok(houses >= 2, '동네 집 ' + houses);

  // 뒤로: 동네 → 나라
  await p.click('.mp-back');
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => V99M.mapS.lv), 'country', '뒤로 = 나라');

  // 검색: 이름으로 도전자 카드
  const peer = await p.evaluate(() => (V97.peerSet().filter(r => !r.me)[0] || {}).name);
  await p.click('.mp-search');
  await p.waitForTimeout(300);
  await p.fill('.mp-q', peer);
  await p.waitForTimeout(250);
  assert.ok(await p.$('.mp-res [data-go="card:' + peer + '"]'), '검색 결과에 ' + peer);
  await p.click('.mp-res [data-go="card:' + peer + '"]');
  await p.waitForTimeout(300);
  const card = await p.textContent('.mp-sheet');
  assert.match(card, new RegExp(peer));
  assert.match(card, /OVR/); assert.match(card, /재산/);
  assert.ok(await p.$('.mp-sheet .mp-ph img'), '증명사진');
  await p.click('[data-go="close"]');

  // 나라 랭크 · 지역 랭크 · 나의 카드
  await p.click('[data-go="sheet:crank"]');
  assert.match(await p.textContent('.mp-sheet'), /대한민국/);
  await p.click('[data-go="sheet:rrank"]');
  assert.match(await p.textContent('.mp-sheet'), new RegExp(myCity));
  await p.click('[data-go="sheet:card"]');
  const mine = await p.textContent('.mp-sheet');
  assert.match(mine, /나의 카드/); assert.match(mine, /파워/);
  await p.click('[data-go="close"]');

  assert.deepEqual(G.errors, []);
  assert.deepEqual(G.bad, []);
});

test('지도는 390×844 폰 화면 안에 들어오고, 카드·시트가 넘치지 않는다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
  await p.waitForTimeout(300);
  await p.evaluate(() => UI.v7CareerTab('compare'));
  await p.waitForSelector('.mp-map');
  await p.waitForTimeout(300);
  const box = await p.evaluate(() => {
    const m = document.querySelector('.mp-map').getBoundingClientRect();
    return { w: m.width, vw: innerWidth, top: m.top, bottom: m.bottom };
  });
  assert.ok(box.w <= box.vw && box.w > 200, '지도 폭 ' + box.w + '/' + box.vw);
  await p.click('.mp-search');
  await p.waitForTimeout(250);
  const sheet = await p.evaluate(() => {
    const s = document.querySelector('.mp-sheet').getBoundingClientRect();
    return { top: s.top, bottom: s.bottom, vh: innerHeight };
  });
  assert.ok(sheet.top >= 0 && sheet.bottom <= sheet.vh + 1, '검색 시트가 화면 안 ' + JSON.stringify(sheet));
  assert.deepEqual(G.errors, []);
});
