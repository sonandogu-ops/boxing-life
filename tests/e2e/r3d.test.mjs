// v10 3D 레이어 E2E — 로비(체육관)·선수 카드·집·지도·훈련·시합에서 3D 캔버스가 붙고, 콘솔 에러 0 · 404 0.
// SwiftShader(WebGL2 소프트웨어)로 돌리므로 fps 수치는 실기기와 다르다. 여기서는 '붙는가/깨지는가'만 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch, landPunch } from './flow.mjs';

async function viewOf(p, wait = 1800) {
  await p.waitForTimeout(wait);
  return p.evaluate(() => {
    const cv = document.querySelector('.r3d-cv');
    return { on: R3D.on, view: R3D.stats.view, mounted: !!(cv && cv.isConnected && cv.parentElement.classList.contains('r3d-host')) };
  });
}

test('3D: 다섯 화면 + 훈련 배경에 캔버스가 붙고 에러·404 없음', { timeout: 300000 }, async () => {
  const g = await openGame({ render: '3d', gl: true });
  try {
    const p = g.page;
    await createCharacter(p);
    let v = await viewOf(p, 3000);
    assert.equal(v.on, true, 'R3D 켜짐');
    assert.match(v.view, /^gym:/); assert.ok(v.mounted, '로비 체육관');

    await p.evaluate(() => UI.go('player'));
    v = await viewOf(p); assert.equal(v.view, 'show'); assert.ok(v.mounted, '선수 카드 3D');
    // 커스텀 변경이 즉시 반영되는지: 글러브를 바꾸면 3D 모델 글러브 색이 달라진다
    const col = () => p.evaluate(() => { const m = R3D.current().hero.mats.Glove; return m ? m.color.getHexString() : null; });
    const c0 = await col();
    await p.evaluate(() => { S.gear = S.gear || {}; S.gear.glove = 'glove1'; save(); UI.go('player'); });
    await p.waitForTimeout(800);
    const c1 = await col();
    assert.ok(c0 && c1 && c0 !== c1, '글러브 색 즉시 반영 ' + c0 + '→' + c1);

    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('room'); });
    v = await viewOf(p); assert.equal(v.view, 'room'); assert.ok(v.mounted, '집');

    // 위치·재력 지도: 세계 → 대한민국 → 목포(동네) 드릴다운, 검색, 나라→지역→내 카드
    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
    await p.waitForTimeout(500);
    await p.evaluate(() => UI.v7CareerTab('compare'));
    v = await viewOf(p, 2500); assert.equal(v.view, 'atlas'); assert.ok(v.mounted, '세계 지도');
    await p.click('[data-go="country:대한민국"]');
    v = await viewOf(p, 1500); assert.equal(await p.evaluate(() => R3D.current().level), 'country', '나라 단계');
    const pins = await p.evaluate(() => [...document.querySelectorAll('.r3d-map .r3d-lb[data-go^="region:"]')].map(e => e.getAttribute('data-go')));
    assert.ok(pins.includes('region:목포') && pins.length >= 7, '도시 기둥 ' + pins.join(','));
    await p.click('[data-go="region:목포"]');
    v = await viewOf(p, 2500); assert.equal(v.view, 'town'); assert.ok(v.mounted, '동네');
    const labels = await p.evaluate(() => [...document.querySelectorAll('.r3d-map .r3d-lb')].map(e => e.textContent));
    assert.equal(labels.length, 3, '목포 = 나 + 라이벌 2명 ' + labels.join('|'));
    // 뒤로 = 상위 지역
    await p.click('.mp-back'); await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => V10R.mapS.lv), 'country');
    // 검색 → 사람 카드
    await p.click('.mp-search'); await p.keyboard.type('한태오'); await p.waitForTimeout(200);
    await p.click('.mp-res [data-go="card:한태오"]'); await p.waitForTimeout(300);
    const card = await p.evaluate(() => document.querySelector('.mp-card').textContent);
    assert.match(card, /한태오/); assert.match(card, /부산/);
    // 나라 → 지역 → 나의 카드
    await p.click('[data-go="sheet:crank"]'); assert.match(await p.textContent('.mp-sheet'), /대한민국/);
    await p.click('[data-go="sheet:rrank"]'); assert.match(await p.textContent('.mp-sheet'), /목포 · 우리 동네/);
    await p.click('[data-go="sheet:card"]');
    const mine = await p.textContent('.mp-sheet');
    assert.match(mine, /나의 카드/); assert.match(mine, /파워/); assert.match(mine, /재산/); assert.ok(await p.$('.mp-sheet .mp-ph img'), '증명사진');
    await p.click('[data-go="close"]');

    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); renderHome(); S.ap = 3; doAction('road'); });
    v = await viewOf(p, 2500); assert.equal(v.view, 'out:river'); assert.ok(v.mounted, '로드워크 강변');
    await p.evaluate(() => { try { v7CloseAct(); } catch (e) { } v7CloseAllScenes && v7CloseAllScenes(); renderHome(); });

    await goToLiveMatch(p);
    v = await viewOf(p, 2500); assert.match(v.view, /^arena:/); assert.ok(v.mounted, '시합 링');
    // 간격: 기본 스탠스에서 두 선수는 겹치지 않는다
    const gap = await p.evaluate(() => { const a = R3D.current(); return Math.abs(a.me.root.position.x - a.op.root.position.x); });
    assert.ok(gap > 0.46, '선수 간격 ' + gap.toFixed(2));
    await landPunch(p, 'j');
    await p.waitForTimeout(400);

    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  } finally { await g.close(); }
});

test('?render=2d 면 3D 를 아예 띄우지 않는다', { timeout: 120000 }, async () => {
  const g = await openGame({ render: '2d', gl: true });
  try {
    const p = g.page;
    await createCharacter(p);
    await p.waitForTimeout(1200);
    const st = await p.evaluate(() => ({ on: !!(window.R3D && R3D.on), reason: window.R3D && R3D.reason, cv: !!document.querySelector('.r3d-cv') }));
    assert.equal(st.on, false); assert.equal(st.reason, 'url'); assert.equal(st.cv, false);
    // 2D 에서도 지도 화면 구조(드릴다운·검색·카드)는 같다 — 지도 자리에 목록 판
    await p.evaluate(() => UI.go('rank')); await p.waitForTimeout(400);
    await p.evaluate(() => UI.v7CareerTab('compare')); await p.waitForTimeout(400);
    assert.ok(await p.$('.r3d-map.flat'), '2D 지도 판');
    await p.click('.mp-flat [data-go="country:대한민국"]');
    await p.click('.mp-flat [data-go="region:부산"]');
    assert.equal(await p.evaluate(() => V10R.mapS.region), '부산');
    await p.click('.mp-flat [data-go="card:한태오"]');
    assert.match(await p.textContent('.mp-card'), /한태오/);
    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  } finally { await g.close(); }
});
