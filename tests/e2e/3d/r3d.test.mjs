// v10 3D E2E (기능 플래그 ENABLE_3D 전용 · npm test 대상 아님) — 3D는 캐릭터(로비·집)와 링 시합만, 배경·집·지도·훈련은 2D 일러스트. 콘솔 에러 0 · 404 0.
// SwiftShader(WebGL2 소프트웨어)로 돌리므로 fps 수치는 실기기와 다르다. 여기서는 '붙는가/깨지는가'만 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
/* 실행: BOXING_3D=1 node --test tests/e2e/3d/r3d.test.mjs
   준비: 3D 모델(assets/characters/*.vrm)은 닫은 PR #3(v10-3d) 브랜치에서 가져온다:
         git checkout origin/v10-3d -- assets/characters
   기본 npm test 는 이 폴더를 돌리지 않는다 (2D 기본 실행에는 3D 코드가 로드되지 않는다). */
import { openGame, createCharacter, goToLiveMatch, landPunch } from './flow.mjs';

async function viewOf(p, wait = 1800) {
  await p.waitForTimeout(wait);
  return p.evaluate(() => {
    const cv = document.querySelector('.r3d-cv');
    return { on: R3D.on, view: R3D.stats.view, mounted: !!(cv && cv.isConnected && cv.parentElement.classList.contains('r3d-host')) };
  });
}
// 2D 그림이 실제로 보이는가(숨김·0 크기 아님)
const shown = (p, sel) => p.evaluate((sel) => {
  const e = document.querySelector(sel); if (!e) return false;
  const cs = getComputedStyle(e), r = e.getBoundingClientRect();
  return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0 && r.width > 20 && r.height > 20;
}, sel);

async function mapFlow(p) {
  // 위치·재력 지도(2D 일러스트): 세계 → 대한민국 → 목포(동네) 드릴다운, 검색, 나라→지역→내 카드
  await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
  await p.waitForTimeout(500);
  await p.evaluate(() => UI.v7CareerTab('compare'));
  await p.waitForTimeout(400);
  assert.ok(await p.$('.mp-map .mp-board svg path'), '세계 지도 윤곽');
  await p.click('.mp-board [data-go="country:대한민국"]');
  assert.equal(await p.evaluate(() => V99M.mapS.lv), 'country', '나라 단계');
  const pins = await p.evaluate(() => [...document.querySelectorAll('.mp-board [data-go^="region:"]')].map(e => e.getAttribute('data-go')));
  assert.ok(pins.includes('region:목포') && pins.length >= 7, '도시 핀 ' + pins.join(','));
  await p.click('.mp-board [data-go="region:목포"]');
  const houses = await p.evaluate(() => [...document.querySelectorAll('.mp-board g[data-go^="card:"][role]')].map(e => e.getAttribute('aria-label')));
  assert.equal(houses.length, 6, '목포 = 나 + 라이벌 2명 (집 + 이름표) ' + houses.join('|'));
  await p.click('.mp-back'); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => V99M.mapS.lv), 'country');
  await p.click('.mp-search'); await p.keyboard.type('한태오'); await p.waitForTimeout(200);
  await p.click('.mp-res [data-go="card:한태오"]'); await p.waitForTimeout(300);
  const card = await p.evaluate(() => document.querySelector('.mp-card').textContent);
  assert.match(card, /한태오/); assert.match(card, /부산/);
  await p.click('[data-go="sheet:crank"]'); assert.match(await p.textContent('.mp-sheet'), /대한민국/);
  await p.click('[data-go="sheet:rrank"]'); assert.match(await p.textContent('.mp-sheet'), /목포 · 우리 동네/);
  await p.click('[data-go="sheet:card"]');
  const mine = await p.textContent('.mp-sheet');
  assert.match(mine, /나의 카드/); assert.match(mine, /파워/); assert.match(mine, /재산/); assert.ok(await p.$('.mp-sheet .mp-ph img'), '증명사진(2D)');
  await p.click('[data-go="close"]');
}

test('하이브리드: 로비·집 = 2D 그림 + 3D 캐릭터, 지도·훈련·선수 카드 = 2D, 시합 = 3D 링', { timeout: 300000 }, async () => {
  const g = await openGame({ page: 'index.html?3d=1' });
  try {
    const p = g.page;
    await createCharacter(p);
    let v = await viewOf(p, 3000);
    assert.equal(v.on, true, 'R3D 켜짐');
    assert.equal(v.view, 'fig:lobby'); assert.ok(v.mounted, '로비 3D 캐릭터');
    assert.ok(await shown(p, '.v7-lobby .v7-bg img'), '로비 2D 체육관 그림');
    assert.equal(await p.evaluate(() => document.querySelector('.r3d-cv').parentElement.classList.contains('v7-hero')), true);
    // VRM 캐릭터가 실제로 떴는지(모델·humanoid·표정)
    const vs = await p.evaluate(() => ({ url: R3D.vrmURL, hum: !!R3D.current().hero.humanoid, ex: Object.keys(R3D.current().hero.EX).length }));
    assert.match(String(vs.url), /assets\/characters\/(main|sample\.opt)\.vrm$/, 'VRM 모델 경로');
    assert.ok(vs.hum && vs.ex > 0, 'humanoid·표정');
    // 헤어·눈썹: 외곽선 0(외곽선 패스는 숨김), 뒷머리도 알파 컷 불투명(깊이 씀)
    const hair = await p.evaluate(() => R3D.current().hero.mats.filter(m => /Hair|Brow/i.test(m.name)).map(m => ({ n: m.name, w: m.outlineWidthFactor || 0, ol: !!m.isOutline, vis: m.visible, tr: m.transparent && /HAIR/.test(m.name) })));
    assert.ok(hair.length >= 3, '헤어 재질 ' + hair.length);
    assert.ok(hair.every(h => h.w === 0 && (!h.ol || !h.vis) && !h.tr), '헤어 외곽선 끔 ' + JSON.stringify(hair.filter(h => h.w || (h.ol && h.vis) || h.tr)));
    // 복싱 글러브: 손 본에 붙고 장비 글러브 색을 따른다. 트렁크: 바지 재질이 높이 마스크 셰이더를 쓴다
    const gv = await p.evaluate(() => { const H = R3D.current().hero, gb = gearById(S.gear.glove || 'glove0');
      return { n: (H.gloves || []).length, par: (H.gloves || []).map(g => g.parent && g.parent.name), vis: (H.gloves || []).every(g => g.visible), col: H.gearMats.glove.color.getHexString(), gear: gb && gb.col, tk: (H.tkMats || []).length, vc: (H.tkMats || []).every(m => m.vertexColors && !m.ignoreVertexColor) }; });
    assert.equal(gv.n, 2, '글러브 2개');
    assert.ok(gv.vis && gv.par.every(n => /Hand/.test(n)), '글러브는 손 본에 ' + JSON.stringify(gv.par));
    const hue = h => { const T = { r: parseInt(h.slice(-6, -4), 16), g: parseInt(h.slice(-4, -2), 16), b: parseInt(h.slice(-2), 16) }; return Object.entries(T).sort((a, b) => b[1] - a[1])[0][0]; };
    assert.equal(hue(gv.col), hue(gv.gear), '글러브 색 = 장비 색 계열 ' + gv.col + ' / ' + gv.gear);
    assert.ok(gv.tk >= 1 && gv.vc, '트렁크 셰이더 ' + JSON.stringify(gv));
    // 헤어 장비를 바꾸면 3D 머리색이 바로 바뀐다(hair0 흑발 → hair4 골드)
    const hairCol = () => p.evaluate(() => { const m = R3D.current().hero.mats.find(x => /HAIR/.test(x.name) && !x.isOutline); return m.color.getHexString(); });
    const h0 = await hairCol();
    await p.evaluate(() => { S.gear.hair = S.gear.hair === 'hair4' ? 'hair0' : 'hair4'; save(); v7Refresh(); });
    await p.waitForTimeout(900);
    assert.notEqual(await hairCol(), h0, '헤어 장비 색 반영');
    await p.evaluate(() => { S.gear.hair = 'hair0'; save(); v7Refresh(); });
    // 커스텀 변경이 즉시 반영되는지: 상의(로브)를 바꾸면 VRM 상의 색조(장비 색 + 티어 색)가 달라진다
    const col = () => p.evaluate(() => { const m = R3D.current().hero.mats.find(x => /Tops/i.test(x.name)); return m ? m.color.getHexString() : null; });
    const c0 = await col();
    await p.evaluate(() => { S.gear = S.gear || {}; S.gear.robe = S.gear.robe === 'robe1' ? 'robe0' : 'robe1'; save(); v7Refresh(); });
    await p.waitForTimeout(900);
    const c1 = await col();
    assert.ok(c0 && c1 && c0 !== c1, '상의 색조 즉시 반영 ' + c0 + '→' + c1);

    // 선수 카드: 증명사진·초상은 2D 그대로(3D 캔버스가 붙지 않는다)
    await p.evaluate(() => UI.go('player'));
    await p.waitForTimeout(1200);
    assert.equal(await p.evaluate(() => !!document.querySelector('.v9p-photo.r3d-host, .show-art.r3d-host')), false, '선수 카드 2D');

    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('room'); });
    v = await viewOf(p); assert.equal(v.view, 'fig:room'); assert.ok(v.mounted, '집 3D 캐릭터');
    assert.ok(await shown(p, '.v8-rm-stage > img'), '집 2D 방 그림');

    await mapFlow(p);
    assert.equal(await p.evaluate(() => !!document.querySelector('.mp-map .r3d-cv')), false, '지도엔 3D 없음');

    // 훈련: 2D 배경 그대로
    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); renderHome(); S.ap = 3; doAction('road'); });
    await p.waitForTimeout(1500);
    const act = await p.evaluate(() => { const b = document.querySelector('.v7-act-bg'); return b ? { host: b.classList.contains('r3d-host'), bg: getComputedStyle(b).backgroundImage } : null; });
    assert.ok(act && !act.host && /url\(/.test(act.bg), '훈련 2D 배경 ' + JSON.stringify(act));
    await p.evaluate(() => { try { v7CloseAct(); } catch (e) { } v7CloseAllScenes && v7CloseAllScenes(); renderHome(); });

    await goToLiveMatch(p);
    v = await viewOf(p, 2500); assert.match(v.view, /^arena:/); assert.ok(v.mounted, '시합 링');
    const gap = await p.evaluate(() => { const a = R3D.current(); return Math.abs(a.me.root.position.x - a.op.root.position.x); });
    assert.ok(gap > 0.46, '선수 간격 ' + gap.toFixed(2));
    // 어깨 너머 로우 앵글: 내 선수 = 왼쪽 전경, 상대 = 오른쪽 가운데 전신(머리는 타이머 아래, 발은 아래 로프 띠 위)
    await p.waitForFunction(() => (R3D.current().camS.k || 0) > 0.98, null, { timeout: 20000 });
    const cam = await p.evaluate(() => {
      const v = R3D.current(), T3 = R3D.T(), H = R3D.HERO_H, pr = (x, y, z) => new T3.Vector3(x, y, z).project(v.camera);
      const m = v.me.root.position, o = v.op.root.position;
      return { fov: v.camera.fov, camY: v.camera.position.y, meX: pr(m.x, H * 0.8, m.z).x, opX: pr(o.x, H * 0.55, o.z).x, opHead: pr(o.x, H, o.z).y, opFeet: pr(o.x, 0, o.z).y };
    });
    assert.ok(cam.camY < (await p.evaluate(() => R3D.HERO_H)) * 0.85, '로우 앵글(어깨보다 낮게) ' + JSON.stringify(cam));
    assert.ok(cam.meX < -0.15 && cam.opX > 0 && cam.opX > cam.meX + 0.3, '나 왼쪽 · 상대 오른쪽 ' + JSON.stringify(cam));
    assert.ok(cam.opHead < 0.75 && cam.opFeet > -0.75, '상대 전신 ' + JSON.stringify(cam));
    // Mixamo 클립이 하나도 없으면(assets/3d/anim/clips.json 빈 목록) 조용히 절차 포즈
    assert.deepEqual(await p.evaluate(() => R3D.animLoad()), [], '기본 클립 목록 = 비어 있음');
    assert.equal(await p.evaluate(() => R3D.current().me.anim || null), null, '절차 포즈 폴백');
    await landPunch(p, 'j');
    await p.waitForTimeout(400);

    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  } finally { await g.close(); }
});

test('?render=2d 면 3D 를 아예 띄우지 않는다 (지도는 같은 2D 화면)', { timeout: 120000 }, async () => {
  const g = await openGame({ page: 'index.html' });
  try {
    const p = g.page;
    await createCharacter(p);
    await p.waitForTimeout(1200);
    const st = await p.evaluate(() => ({ on: !!(window.R3D && R3D.on), reason: window.R3D && R3D.reason, cv: !!document.querySelector('.r3d-cv') }));
    assert.equal(st.on, false); assert.equal(st.reason, 'url'); assert.equal(st.cv, false);
    assert.ok(await shown(p, '.v7-hero .rig'), '로비 2D 캐릭터');
    await mapFlow(p);
    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  } finally { await g.close(); }
});

test('Mixamo 리타깃: --demo 클립(idle·jab)을 VRM 정규화 본에 그대로 재생한다', { timeout: 200000 }, async () => {
  const g = await openGame({ page: 'index.html?3d=1', init: () => { window.R3D_ANIM = 'assets/3d/anim/demo/'; } });
  try {
    const p = g.page;
    await createCharacter(p);
    assert.deepEqual((await p.evaluate(() => R3D.animLoad())).sort(), ['idle', 'jab']);
    await goToLiveMatch(p);
    await viewOf(p, 2000);
    // 잽: 클립이 걸리고, 가중치가 다 오르면 정규화 왼팔 회전 = 클립 값(거울상 아닌 내 선수)
    await p.evaluate(() => R3D.current().fight.act('me', 'jab', 1500));
    await p.waitForFunction(() => { const A = R3D.current().me.anim; return A && A.c.name === 'jab' && A.w >= 1; }, null, { timeout: 8000, polling: 16 });
    const r = await p.evaluate(() => {
      const v = R3D.current(), H = v.me;
      const A = H.anim; if (!A) return { none: true };
      const T = R3D.T(), q = new T.Quaternion(), c = R3D.CLIPS.jab;
      const arr = c.Q.leftUpperArm, i = Math.min(c.n - 1, Math.round(A.t * c.fps));
      q.fromArray(arr, i * 4);
      const nd = H.humanoid.getNormalizedBoneNode('leftUpperArm').quaternion;
      return { name: A.c.name, w: A.w, t: A.t, dot: Math.abs(q.dot(nd)), hy: c.hy.some(y => y < -0.005), mirOp: !!v.op.mirror };
    });
    assert.equal(r.name, 'jab', JSON.stringify(r));
    assert.ok(r.w > 0.99, '가중치 ' + r.w);
    assert.ok(r.dot > 0.98, '왼팔 = 클립 (dot ' + r.dot + ')');
    assert.ok(r.hy, '엉덩이 위아래 루트 모션');
    assert.ok(r.mirOp, '상대 선수는 거울상');
    // 클립이 없는 포즈(가드 등)로 돌아가면 절차 포즈로 서서히 복귀
    await p.waitForFunction(() => { const A = R3D.current().me.anim; return !A || A.c.name !== 'jab'; }, null, { timeout: 8000 });
    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  } finally { await g.close(); }
});

test('타격감: 히트스톱 0.06/0.09 · 셰이크 · 섬광 · 강타 슬로모션 · KO 리플레이 · 저품질 심판 생략', { timeout: 240000 }, async () => {
  const g = await openGame({ page: 'index.html?3d=1' });
  try {
    const p = g.page;
    await createCharacter(p);
    await goToLiveMatch(p);
    await viewOf(p, 2000);
    const hit = (strong) => p.evaluate((s) => { const v = R3D.current(); v.fight.hit('op', s); const c = v.camS;
      return { hs0: v.hitstop, trauma: c.trauma, slow: c.hs, zoom: c.zoom, ev: v.rec.ev.length }; }, strong);
    const a = await hit(false);
    assert.equal(a.hs0, 0.06, '약타 히트스톱'); assert.ok(a.trauma > 0.3 && a.slow === 0, JSON.stringify(a));
    await p.waitForTimeout(1500);
    const b = await hit(true);
    assert.equal(b.hs0, 0.09, '강타 히트스톱'); assert.ok(b.slow > 0.3 && b.zoom >= 0.8, '강타 슬로모션·줌 ' + JSON.stringify(b));
    // 히트스톱 중에도 섬광이 켜진다(MToon emissive)
    await p.waitForTimeout(30);
    const em = await p.evaluate(() => { const m = R3D.current().op.mats.find(x => x.emissive && x.userData.em0); return m ? m.emissive.r : 0; });
    assert.ok(em > 0.2, '피격 섬광 ' + em);
    // KO → 0.5배속 · 2초 리플레이 → 실시간 복귀
    await p.evaluate(() => { const v = R3D.current(); v.fight.hit('op', true); v.fight.ko('op'); });
    await p.waitForFunction(() => !!R3D.current().replay, null, { timeout: 30000 });
    const r = await p.evaluate(() => { const rp = R3D.current().replay; return { span: rp.t1 - rp.t0, speed: rp.speed, ev: rp.ev.length, badge: !!document.querySelector('.r3d-replay'), pb: R3D.current().op.playback }; });
    assert.ok(r.span > 1.9 && r.span < 2.1, '리플레이 길이 ' + r.span);
    assert.equal(r.speed, 0.5); assert.ok(r.ev >= 1, '타격 이펙트 재생'); assert.ok(r.badge && r.pb);
    await p.waitForFunction(() => !R3D.current().replay, null, { timeout: 60000 });
    assert.equal(await p.evaluate(() => !document.querySelector('.r3d-replay') && !R3D.current().op.playback && R3D.current().replayed), true, '리플레이 끝 · 한 번만');
    // 저품질: 심판을 뺀다
    await p.evaluate(() => R3D.setQuality('low'));
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => R3D.current().ref.root.visible), false, '저품질 심판 생략');
    await p.evaluate(() => R3D.setQuality('mid'));
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => R3D.current().ref.root.visible), true);
    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  } finally { await g.close(); }
});
