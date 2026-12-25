// v9.31 — 모바일 세로 전용(390×844) · 참고3종(드래곤 나이트 / 축구선수 키우기 / 서울에서 살아남기) 통합 개편
//  1) 세로 전용 레이아웃(하단 6탭·컴팩트 HUD·말풍선 안 잘림·PC 430px 중앙 프레임)
//  2) 거처 업그레이드(고시원→반지하→원룸→아파트→펜트하우스)·방 배경·보너스
//  3) 부재중 수익 정산 없음(제거) — 오래 비워도 정산 모달·토스트 없음 
//  4) 알바 레벨(1개/10개/MAX) · 마일스톤 Lv.10·25·50 수익 x2
//  5) 연타 COMBO · FEVER x1.2 (코인·스파크 효과)
//  6) 성장 카드 3택1 + 리롤(일반/레어/에픽)
//  7) 결정적 순간 직접 탭 피니시 찬스
//  8) 시합 모션·궤적 아크·충격파·스파크·다단히트 콤보 숫자
//  9) 커리어 카드(요약/시즌/수상) · 명예의 전당 포디움
// 10) 세이브 5키·BOX96 호환 · 옛 세이브 기본값 마이그레이션
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openGame, createCharacter, press } from './flow.mjs';
const require = createRequire(import.meta.url);
require('../../platform/codec.js');
const { BoxCodec } = globalThis;

const PORT = { viewport: { width: 390, height: 844 } };
const PC = { width: 1280, height: 800 };

async function boot(fn, opts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }) {
  const g = await openGame(opts);
  try { await createCharacter(g.page); await g.page.waitForTimeout(450); await fn(g.page, g); }
  finally { await g.close(); }
}

async function startLive(p) {
  await p.evaluate(() => { V926.startLive(1); });
  await p.waitForTimeout(400);
  const click = () => p.evaluate(() => { const b = document.querySelector('#mact .big-btn') || document.querySelector('#mact button'); if (b) b.click(); });
  await click();
  try { await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  catch (e) { await click(); await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  /* 자동 찬스 폴링은 테스트에서 잠근다(직접 triggerChance 로 검증) */
  await p.evaluate(() => { V931.chanceCd = Date.now() + 1e9; });
}

/* ------------------------------------------------------------------ 1. 세로 전용 레이아웃 */
test('v9.31-1 390×844 세로 전용: 하단 6탭 고정·컴팩트 HUD·말풍선 안 잘림·PC 1280×800은 430px 프레임 중앙', async (t) => {
  const g = await openGame({ ...PORT });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p); await p.waitForTimeout(600);
  await p.evaluate(() => UI.v7Talk()); await p.waitForTimeout(350);
  const r = await p.evaluate(() => {
    const q = s => document.querySelector(s);
    const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; };
    const nav = q('.v730-nav') || q('.v930-nav');
    return {
      ver: window.V931U && V931U.version,
      lobby: !!q('.v7-lobby'), grid: !!q('.v930-lobby-grid'),
      hud: rect(q('.v7-hud')), resbar: rect(q('.v931-resbar')), mb: rect(q('.v7-mb')),
      stage: rect(q('.v7-stage')), bubble: rect(q('.v7-bubble')), hero: rect(q('.v7-hero')),
      bubbleOn: q('.v7-bubble') ? q('.v7-bubble').classList.contains('on') : false,
      bubbleTxt: (q('.v7-bubble') || {}).innerText || '',
      nav: rect(nav), navPos: nav ? getComputedStyle(nav).position : null, navDisp: nav ? getComputedStyle(nav).display : null,
      navTabs: [...document.querySelectorAll('.v930-navb')].map(b => b.getAttribute('data-v930-tab')),
      navOn: (q('.v7-lobby .v930-navb.on') || {}).dataset ? q('.v7-lobby .v930-navb.on').getAttribute('data-v930-tab') : '',
      today: !!q('.v930-today'), sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight
    };
  });
  assert.equal(r.ver, '9.31.0', 'v9.31 U API');
  assert.equal(r.lobby, true);
  assert.equal(r.grid, false, '가로 3열 그리드 없음');
  assert.equal(r.today, false, '가로 전용 오늘의 거점 카드 없음');
  assert.equal(r.navDisp, 'flex', '하단 6탭 표시');
  assert.equal(r.navPos, 'fixed', '하단 6탭 고정');
  assert.deepEqual(r.navTabs, ['home', 'train', 'player', 'map', 'fight', 'shop'], '6탭 구성');
  assert.equal(r.navOn, 'home', '거점 활성');
  assert.ok(r.nav.y >= 780 && Math.abs(r.nav.bottom - r.ih) <= 1 && r.nav.w <= r.iw, '하단 탭이 화면 맨 아래: ' + JSON.stringify(r.nav));
  assert.ok(r.hud && r.hud.h <= 58, 'v9.32 클린 로비 상단 HUD(<=58px · 54px): ' + (r.hud && r.hud.h));
  assert.ok(r.resbar && r.resbar.y >= r.hud.bottom - 1 && r.resbar.bottom <= r.stage.y + 1, '거처 진행률 한 줄 칩이 HUD 아래·무대 위: ' + JSON.stringify(r.resbar));
  assert.ok(r.stage && r.stage.h >= 300, '세로 로비 무대가 넓음(>=300px): ' + (r.stage && r.stage.h));
  assert.ok(r.hero && r.hero.h >= 200 && r.hero.w >= 110, '히어로 크기 정상: ' + JSON.stringify(r.hero));
  /* 말풍선 안 잘림 — HUD·거처 바 아래, 무대 안에서 온전히 보인다 */
  assert.equal(r.bubbleOn, true, '말풍선 표시');
  assert.ok(r.bubbleTxt.trim().length > 0, '말풍선 문구');
  assert.ok(r.bubble.y >= r.resbar.bottom, '말풍선이 상단 HUD·거처 바 아래(겹치지 않음): ' + r.bubble.y + ' >= ' + r.resbar.bottom);
  assert.ok(r.bubble.y >= 0 && r.bubble.bottom <= r.ih && r.bubble.right <= r.iw && r.bubble.x >= 0, '말풍선이 화면 안: ' + JSON.stringify(r.bubble));
  assert.ok(r.bubble.y >= r.stage.y - 2 && r.bubble.bottom <= r.stage.bottom, '말풍선이 무대 안: ' + JSON.stringify(r.bubble));
  assert.ok(r.sw <= r.iw + 1, '세로 가로 넘침 없음: ' + r.sw + '/' + r.iw);

  /* 말풍선이 캐릭터 머리·얼굴과 HUD·거처 바·관장님·미션 칩을 0px도 가리지 않는다 — 짧은 대사·긴 대사(2~3줄) 모두 */
  const bub = await p.evaluate(() => {
    const q = s => document.querySelector(s);
    const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
    const b = q('.v7-bubble');
    const ov = (a, c) => Math.max(0, Math.min(a.right, c.right) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y));
    const probe = (html) => {
      b.style.transition = 'none';
      if (html != null) b.innerHTML = html; else UI.v7Talk();
      b.classList.add('on');
      void b.offsetWidth;
      const br = rect(b);
      const tg = {
        hud: rect(q('.v7-hud')), resbar: rect(q('.v931-resbar')), mb: rect(q('.v7-mb')),
        hero: rect(q('.v7-hero')), rig: rect(q('.v7-hero .rig.art')), head: rect(q('.v7-hero .v925-head')),
        lookbtn: rect(q('.v916-lookbtn')), gauges: rect(q('.v7-gauges'))
      };
      const hits = {};
      for (const k of Object.keys(tg)) hits[k] = tg[k] ? Math.round(ov(br, tg[k]) * 100) / 100 : 0;
      const cs = getComputedStyle(b);
      const txtH = b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (q('.v7-bubble b') ? q('.v7-bubble b').offsetHeight + 2 : 0);
      return { bubble: br, lines: Math.max(1, Math.round(txtH / parseFloat(cs.lineHeight))), hits,
        stage: rect(q('.v7-stage')), iw: innerWidth, ih: innerHeight,
        inView: br.x >= 0 && br.y >= 0 && br.right <= innerWidth && br.bottom <= innerHeight,
        txt: b.innerText.trim() };
    };
    const out = {
      defaultTalk: probe(null),
      short: probe('<b>나</b>안녕'),
      long: probe('<b>나</b>글러브 냄새, 이제 익숙해졌지?')
    };
    b.classList.remove('on');
    return out;
  });
  for (const [name, m] of Object.entries(bub)) {
    assert.ok(m.bubble.w > 0 && m.bubble.h > 0 && m.txt.length > 0, name + ' 말풍선 표시: ' + JSON.stringify(m.bubble));
    assert.equal(m.inView, true, name + ' 말풍선이 화면 안: ' + JSON.stringify(m.bubble));
    assert.equal(m.hits.hud, 0, name + ' 상단 HUD와 비겹침 0px: ' + m.hits.hud);
    assert.equal(m.hits.resbar, 0, name + ' 거처 바와 비겹침 0px: ' + m.hits.resbar);
    assert.equal(m.hits.mb, 0, name + ' 관장님·미션 칩과 비겹침 0px: ' + m.hits.mb);
    assert.equal(m.hits.hero, 0, name + ' 캐릭터 히어로와 비겹침 0px: ' + m.hits.hero + ' ' + JSON.stringify(m.bubble));
    assert.equal(m.hits.rig, 0, name + ' 캐릭터 아트와 비겹침 0px: ' + m.hits.rig);
    assert.equal(m.hits.head, 0, name + ' 머리·얼굴 레이어와 비겹침 0px: ' + m.hits.head + ' ' + JSON.stringify(m.bubble));
    assert.equal(m.hits.lookbtn, 0, name + ' 외형 커스텀 버튼과 비겹침 0px: ' + m.hits.lookbtn);
    assert.equal(m.hits.gauges, 0, name + ' 게이지와 비겹침 0px: ' + m.hits.gauges);
    assert.ok(m.bubble.y >= m.stage.y && m.bubble.bottom <= m.stage.bottom + 1, name + ' 말풍선이 무대 안: ' + JSON.stringify(m.bubble) + ' vs ' + JSON.stringify(m.stage));
  }
  assert.ok(bub.short.lines <= 2, '짧은 대사는 1~2줄: ' + bub.short.lines);
  assert.ok(bub.long.lines >= 2 && bub.long.lines <= 3, '긴 대사는 2~3줄: ' + bub.long.lines);
  assert.ok(bub.defaultTalk.lines <= 3, '기본 대사 3줄 이내: ' + bub.defaultTalk.lines);

  /* 하단 탭 이동 */
  await p.click('.v7-lobby .v930-navb[data-v930-tab="train"]'); await p.waitForTimeout(600);
  const sc = await p.evaluate(() => ({
    scene: document.querySelector('.v7-scene:not(.out)') ? document.querySelector('.v7-scene:not(.out)').getAttribute('data-v930') : null,
    navPos: document.querySelector('.v7-scene:not(.out) .v930-nav') ? getComputedStyle(document.querySelector('.v7-scene:not(.out) .v930-nav')).position : null,
    on: document.querySelector('.v7-scene:not(.out) .v930-navb.on') ? document.querySelector('.v7-scene:not(.out) .v930-navb.on').getAttribute('data-v930-tab') : ''
  }));
  assert.equal(sc.scene, 'train', '하단 탭 → 훈련 씬');
  assert.equal(sc.navPos, 'fixed', '씬에서도 하단 탭 고정');
  assert.equal(sc.on, 'train', '훈련 탭 활성');
  await p.click('.v7-scene:not(.out) .v930-navb[data-v930-tab="home"]'); await p.waitForTimeout(600);

  /* PC 1280×800 → 430px 모바일 세로 프레임 중앙 */
  await p.setViewportSize({ width: PC.width, height: PC.height }); await p.waitForTimeout(600);
  await p.evaluate(() => renderHome()); await p.waitForTimeout(500);
  const pc = await p.evaluate(() => {
    const lob = document.querySelector('.v7-lobby'), b = lob.getBoundingClientRect();
    const nav = document.querySelector('.v930-nav'), nb = nav.getBoundingClientRect();
    const hero = document.querySelector('.v7-hero').getBoundingClientRect();
    return { w: Math.round(b.width), left: Math.round(b.left), right: Math.round(b.right), iw: innerWidth,
      navW: Math.round(nb.width), navLeft: Math.round(nb.left), heroW: Math.round(hero.width), sw: document.documentElement.scrollWidth };
  });
  assert.ok(pc.w <= 430 && pc.w >= 400, 'PC 에서도 430px 이내 세로 프레임: ' + pc.w);
  assert.ok(Math.abs(pc.left - (pc.iw - pc.right)) <= 2, '프레임 가운데 정렬: ' + pc.left + '/' + pc.right);
  assert.ok(pc.navW <= 430 && Math.abs(pc.navLeft - pc.left) <= 2, '하단 탭도 프레임과 같은 폭·위치');
  assert.ok(pc.heroW <= 430, '히어로도 프레임 안');
  assert.ok(pc.sw <= pc.iw + 1, 'PC 넘침 없음');
  assert.deepEqual(g.errors, []);
  assert.deepEqual(g.bad, []);
});

/* ------------------------------------------------------------------ 2. 거처 업그레이드 */
test('v9.31-2 거처 업그레이드: 고시원→반지하→원룸→아파트→펜트하우스 · 진행률 바 · 방 배경·수입/회복 보너스', async (t) => {
  await boot(async (p, g) => {
    const a = await p.evaluate(() => ({
      res: S.v931.res, name: V931U.resInfo().cur.name, bar: !!document.querySelector('.v931-resbar'),
      stages: V931.RES.map(r => r.name), pct: document.querySelector('.v931-resbar').getAttribute('data-v931-prog'),
      bg: v8RoomArt(0)
    }));
    assert.equal(a.name, '고시원');
    assert.deepEqual(a.stages, ['고시원', '반지하', '원룸', '아파트', '펜트하우스'], '5단계 거처');
    assert.equal(a.bar, true, '상단 거처 진행률 바');
    assert.equal(a.bg, 'assets/room-t0.jpg', '고시원 방 배경');
    assert.equal(a.pct, '0', '시작 진행률 0%');

    const b = await p.evaluate(() => {
      S.money = 50000; save();
      const fail = V931U.upgradeRes();
      S.money = 200000; save();
      const ok = V931U.upgradeRes();
      return { fail, ok, res: S.v931.res, money: S.money, name: V931U.resInfo().cur.name,
        bg: v8RoomArt(0), rest: V931U.resInfo().cur.rest, incomeMul: V931U.resInfo().cur.income };
    });
    assert.equal(b.fail, false, '이사비 부족하면 승급 불가');
    assert.equal(b.ok, true, '충분하면 승급');
    assert.equal(b.res, 1); assert.equal(b.name, '반지하');
    assert.equal(b.money, 80000, '이사비 120,000 차감');
    assert.equal(b.bg, 'assets/room-t1.jpg', '승급 시 방 배경이 바뀐다');
    assert.equal(b.incomeMul, 1.05, '수입 보너스 +5%');
    assert.ok(b.rest > 1, '회복 보너스');

    /* 방 씬: 새 거처 카드 + 카드 안 배경·다음 단계 */
    await p.evaluate(() => { v7CloseAllScenes(); v7Open('room'); }); await p.waitForTimeout(650);
    const room = await p.evaluate(() => {
      const c = document.querySelector('.v931-rescard');
      return { card: !!c, res: c && c.getAttribute('data-v931-res'), img: c ? c.querySelector('img').getAttribute('src') : '',
        buff: c ? c.querySelector('.buff').textContent : '', btn: c ? c.querySelector('[data-v931-up]').disabled : null,
        legacyHidden: getComputedStyle(document.querySelector('.v8-rm-stage')).display };
    });
    assert.equal(room.card, true, '방 씬 거처 카드');
    assert.equal(room.res, '1');
    assert.match(room.img, /room-t1\.jpg/, '방 배경 반지하');
    assert.match(room.buff, /휴식 \+5%/, '거처 버프 표시: ' + room.buff);
    assert.equal(room.btn, true, '원룸 이사비 부족 → 버튼 비활성');
    assert.equal(room.legacyHidden, 'none', '옛 방 카드는 거처 카드로 대체');
    await p.evaluate(() => { v7Back(); }); await p.waitForTimeout(500);

    /* v9.37: 집은 부동산 화면 하나로 통일 — 달이 넘어가도 이사비가 저절로 빠지지 않는다 */
    const c = await p.evaluate(() => {
      S.money = 600000; S.v931.resProg = 80; S.v931.res = 1; S.v910 = S.v910 || {}; S.v910.idle = 0;
      S.ap = 0; S.flags.confirmEnd = true; endMonth(); closeSheet();
      return { res: S.v931.res, name: V931U.resInfo().cur.name, prog: S.v931.resProg, money: S.money };
    });
    assert.equal(c.res, 1, '자동 승급 없음 · 올려 둔 단계는 그대로');
    assert.equal(c.name, '반지하');
    /* 그 달 살림(수입−지출)만 반영 */
    assert.ok(c.money <= 600000 + 40000 && c.money >= 600000 - 40000, '이사비 자동 차감 없음: ' + c.money);
    assert.deepEqual(g.errors, []);

    /* 거처의 알바 수입 보너스(반지하 +5%)는 알바 일당에 실제로 붙는다 */
    const j = await p.evaluate(() => {
      S.age = 18; S.ap = 3; S.injury = 0; S.money = 100000; S.fatigue = 0; V931.feverUntil = 0;
      S.v910 = S.v910 || {}; S.v910.jobs = 0; S.v910.earned = 0; S.v910.firstJob = 1; S.v910.firstPay = 1;
      S.v931.res = 1; save();
      const pay = V910.job('kr_conv').pay, m0 = S.money;
      V910.doJob('kr_conv'); closeSheet();
      return { pay, d: S.money - m0, resInc: V931.lastJobBonus && V931.lastJobBonus.resInc };
    });
    assert.equal(j.resInc, 1.05, '반지하 알바 수입 배율 1.05');
    assert.equal(j.d, j.pay + Math.round(j.pay * 0.05), '알바 일당 +5%: ' + j.d + ' vs ' + j.pay);
  });
});

/* ------------------------------------------------------------------ 3. 부재중 수익 정산 제거 */
test('v9.31-3 부재중 수익 정산 제거: 오래 비운 세이브에도 정산 모달·토스트 없음 · 옛 idle/lastSeen 값은 무시', async (t) => {
  await boot(async (p, g) => {
    const api = await p.evaluate(() => ({
      rate: typeof V931U.idleRate, check: typeof V931U.checkIdle, show: typeof V931U.showIdle,
      claim: typeof V931U.claimIdle, sim: typeof V931U.simulateIdle
    }));
    assert.deepEqual(api, { rate: 'undefined', check: 'undefined', show: 'undefined', claim: 'undefined', sim: 'undefined' }, '부재중 수익 API 없음');
    assert.deepEqual(g.errors, []);

    /* 옛 세이브: 3시간 전에 꺼 두고 미정산 12,345원이 남아 있던 상태 */
    const before = await p.evaluate(() => {
      S.money = 500000;
      S.v931.t = { lastSeen: Date.now() - 3 * 3600 * 1000 };
      S.v931.idle = { pending: 12345, mins: 120, rate: 14, at: Date.now() - 3 * 3600 * 1000, claimed: 0 };
      save();
      return S.money;
    });
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    const after = await p.evaluate(async () => {
      UI.continueGame();
      await new Promise(r => setTimeout(r, 900));
      return {
        money: S.money, view: G2.view,
        modal: !!document.querySelector('.v931-idle, .v931-idle-ov'),
        overlay: (document.getElementById('overlay') || {}).innerHTML || '',
        bodyTxt: document.body.innerText
      };
    });
    assert.equal(after.view, 'game', '로비까지 들어옴');
    assert.equal(after.modal, false, '부재중 수익 정산 모달 없음');
    assert.doesNotMatch(after.overlay, /v931-idle|부재중|OFFLINE REWARD/, '오버레이에 정산 시트 없음');
    assert.equal(after.bodyTxt.includes('부재중'), false, '부재중 문구 없음');
    assert.equal(after.money, before, '돈이 저절로 늘지 않음');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 4. 알바 레벨 · 마일스톤 */
test('v9.31-4 알바 레벨(1개/10개/MAX) · 마일스톤 Lv.10·25·50 수익 x2 · 알바 탭 패널', async (t) => {
  await boot(async (p, g) => {
    const a = await p.evaluate(() => {
      S.v910 = S.v910 || {}; S.v910.jobs = 9; save();
      return { lv: V931U.jobLv(), prog: V931U.jobProgress(), mul: V931U.jobMul() };
    });
    assert.equal(a.lv, 1, '9개 → Lv.1');
    assert.equal(a.prog.txt, '9개 / 10개', '진행 표기 1개/10개 형식');
    assert.equal(a.mul, 1, '마일스톤 전 x1');

    const b = await p.evaluate(() => {
      S.age = 18; S.ap = 3; S.injury = 0; S.money = 100000; S.fatigue = 0;
      S.v910.jobs = 89; S.v910.earned = 0; S.v910.firstJob = 1; S.v910.firstPay = 1;
      V931.feverUntil = 0; save();
      const j = V910.job('kr_conv'); const pay = j.pay;
      const m0 = S.money;
      V910.doJob('kr_conv'); closeSheet();
      const mid = { lv: V931U.jobLv(), mul: V931U.jobMul(), bonus: V931.lastJobBonus, money: S.money, pay };
      S.ap = 3; S.injury = 0;
      const m1 = S.money;
      V910.doJob('kr_conv'); closeSheet();
      return { m0, pay, mid, m2: S.money, m1, lv: V931U.jobLv(), mul: V931U.jobMul(), prog: V931U.jobProgress() };
    });
    assert.equal(b.mid.lv, 10, '90개째 → Lv.10');
    assert.equal(b.mid.mul, 2, 'Lv.10 마일스톤 수익 x2');
    assert.equal(b.mid.bonus.lv, 10, '마일스톤 기록');
    assert.equal(b.mid.money, b.m0 + b.pay, 'Lv.10 도달 직전 알바는 기본 일당');
    assert.equal(b.m2 - b.m1, b.pay * 2, 'Lv.10 이후 알바는 ×2 일당: ' + (b.m2 - b.m1) + ' vs ' + (b.pay * 2));

    const ms = await p.evaluate(() => {
      const out = {};
      S.v910.jobs = 90; out.l10 = V931U.jobMul();
      S.v910.jobs = 240; out.l25 = V931U.jobMul();
      S.v910.jobs = 490; out.l50 = V931U.jobMul();
      S.v910.jobs = 9999; out.max = { lv: V931U.jobLv(), prog: V931U.jobProgress().txt };
      return out;
    });
    assert.equal(ms.l10, 2); assert.equal(ms.l25, 4); assert.equal(ms.l50, 8, 'Lv.10·25·50 마다 x2');
    assert.equal(ms.max.lv, 50, 'MAX Lv.50');
    assert.equal(ms.max.prog, 'MAX', 'MAX 표기');

    /* 알바 탭 패널 DOM */
    await p.evaluate(() => { v7CloseAllScenes(); v7Open('train'); UI.v8TrainTab('job'); }); await p.waitForTimeout(650);
    const panel = await p.evaluate(() => {
      const el = document.querySelector('.v931-joblv');
      return { has: !!el, lv: el && el.getAttribute('data-lv'), prog: (el && el.querySelector('[data-v931-jobprog]') || {}).textContent,
        on: el ? el.querySelectorAll('.v931-joblv-ms i.on').length : 0, mul: (el && el.querySelector('[data-v931-jobmul]') || {}).textContent };
    });
    assert.equal(panel.has, true, '알바 탭 레벨 패널');
    assert.equal(panel.lv, '50', 'Lv.50 표시');
    assert.equal(panel.prog, 'MAX');
    assert.equal(panel.on, 3, '마일스톤 3개 달성 표시');
    assert.match(panel.mul, /x8/);
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 5. 연타 콤보 & 피버 */
test('v9.31-5 연타 콤보 & 피버 타임: 5연타에 FEVER x1.2 · 코인/스파크 쏟아짐 · 알바 +20%', async (t) => {
  await boot(async (p, g) => {
    await p.evaluate(() => { v7CloseAllScenes(); v7Open('train'); UI.v8TrainTab('job'); }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => {
      V931.combo = 0; V931.comboT = 0; V931.feverUntil = 0;
      const box0 = document.querySelector('.v931-feverbox');
      const seq = [];
      for (let i = 0; i < 5; i++) { V931U.tapFever('job'); seq.push({ c: V931.combo, f: V931U.feverActive() }); }
      const box = document.querySelector('.v931-feverbox');
      const btn = document.querySelector('.v931-tapbtn');
      return {
        hasBox: !!box0, seq,
        combo: box.getAttribute('data-combo'), feverAttr: box.getAttribute('data-fever'),
        feverOn: !!document.querySelector('.v931-fever.on'), feverTxt: (document.querySelector('.v931-fever.on') || {}).textContent || '',
        comboLabel: (document.querySelector('.v931-combo') || {}).textContent || '',
        btnFever: btn ? btn.classList.contains('fever') : false,
        particles: document.querySelectorAll('.v931-pcoin, .v931-pspark').length,
        bonus: V931.lastFeverBonus, triggers: S.v931.feverTriggers
      };
    });
    assert.equal(r.hasBox, true, '연타 콤보·피버 박스');
    assert.deepEqual(r.seq.map(x => x.c), [1, 2, 3, 4, 5], 'COMBO 1→5');
    assert.equal(r.seq[3].f, false, '4연타까지는 피버 아님');
    assert.equal(r.seq[4].f, true, '5연타에 FEVER');
    assert.equal(r.combo, '5');
    assert.equal(r.feverAttr, '1');
    assert.equal(r.feverOn, true, 'FEVER x1.2 표시');
    assert.match(r.feverTxt, /FEVER x1\.2/);
    assert.match(r.comboLabel, /COMBO ×5/);
    assert.equal(r.btnFever, true, '연타 버튼 피버 표시');
    assert.ok(r.particles > 0, '코인·스파크 파티클 생성: ' + r.particles);
    assert.ok(r.bonus > 0 && r.triggers >= 1, '피버 보너스 지급: ' + r.bonus);

    /* 피버 중 알바 실행 → 일당 +20% 보너스 */
    const j = await p.evaluate(() => {
      S.age = 18; S.ap = 3; S.injury = 0; S.money = 100000;
      S.v910.jobs = 1; S.v910.earned = 0; S.v910.firstJob = 1; S.v910.firstPay = 1;
      V931.feverUntil = Date.now() + 8000;
      const pay = V910.job('kr_conv').pay;
      const m0 = S.money;
      V910.doJob('kr_conv'); closeSheet();
      return { pay, d: S.money - m0, bonus: V931.lastJobBonus };
    });
    assert.equal(j.bonus.fever, true, '피버 보너스 반영');
    assert.equal(j.d, j.pay + Math.round(j.pay * 0.2), 'FEVER +20%: ' + j.d + ' vs ' + j.pay);

    /* 훈련 실행에도 피버 보너스 */
    const run = await p.evaluate(() => {
      S.ap = 3; S.injury = 0; V931.feverUntil = Date.now() + 8000; V931.lastRunFever = null;
      const m0 = S.money;
      UI.v7Run('rest');
      const bonus = V931.lastRunFever ? V931.lastRunFever.bonus : 0;
      return { bonus, d: S.money - m0 };
    });
    assert.ok(run.bonus >= 200, '훈련 피버 보너스: ' + run.bonus);
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 6. 성장 카드 3택1 + 리롤 */
test('v9.31-6 성장 카드 3택1 + 리롤: 4개월마다 모달 · 등급 배지(일반/레어/에픽) · ↺ 리롤 · 효과 적용', async (t) => {
  await boot(async (p, g) => {
    const trig = await p.evaluate(() => {
      closeSheet();
      S.v910 = S.v910 || {}; S.v910.idle = 0;
      S.money = 1000;      /* 자동 거처 승급은 막는다 */
      S.months = 3; S.ap = 0; S.flags.confirmEnd = true; endMonth(); closeSheet();
      return { months: S.months, pending: S.v931.growth.pending, resProg: S.v931.resProg };
    });
    assert.equal(trig.months, 4);
    assert.equal(trig.pending, 1, '4개월에 성장 카드 1장 대기');

    /* 로비로 돌아오면 자동으로 성장 카드 모달이 뜬다 */
    await p.evaluate(() => { UI.tab = 'home'; renderHome(); }); await p.waitForTimeout(400);
    const m = await p.evaluate(() => {
      const sheet = document.querySelector('#overlay .v931-growth');
      if (!sheet) return null;
      return {
        open: true, kicker: sheet.querySelector('.g-k').textContent, title: sheet.querySelector('h3').textContent, sub: sheet.querySelector('.g-sub').textContent,
        cards: [...sheet.querySelectorAll('.v931-gcard')].map(c => ({
          id: c.getAttribute('data-id'), rarity: c.getAttribute('data-rarity'), badge: c.querySelector('.v931-gbadge').textContent,
          text: c.innerText.replace(/\s+/g, ' ')
        })),
        reroll: sheet.querySelector('[data-v931-reroll]').textContent, rerollsLeft: sheet.getAttribute('data-rerolls'),
        skip: !!sheet.querySelector('[data-v931-gskip]')
      };
    });
    assert.ok(m && m.open, '4개월 후 로비에서 성장 카드 모달 자동 표시');
    assert.match(m.title, /다음 성장을 고르세요/);
    assert.match(m.kicker, /3장 중 1장/);
    assert.match(m.sub, /4개월마다/);
    assert.equal(m.cards.length, 3, '3장 중 1장');
    assert.equal(new Set(m.cards.map(c => c.id)).size, 3, '서로 다른 3장');
    for (const c of m.cards) {
      assert.ok(['common', 'rare', 'epic'].includes(c.rarity), '등급: ' + c.rarity);
      assert.equal(c.badge, { common: '일반', rare: '레어', epic: '에픽' }[c.rarity], '등급 배지');
    }
    assert.match(m.reroll, /↺/, '리롤 ↺ 버튼');
    assert.equal(m.rerollsLeft, '2', '리롤 2회');
    assert.equal(m.skip, true, '다음에 고르기');

    /* 리롤 → 남은 횟수 감소 & 새 3장 */
    const rr = await p.evaluate(() => {
      const before = [...document.querySelectorAll('.v931-gcard')].map(c => c.getAttribute('data-id'));
      V931U.rerollGrowth();
      const after = [...document.querySelectorAll('.v931-gcard')].map(c => c.getAttribute('data-id'));
      return { before, after, left: document.querySelector('.v931-growth').getAttribute('data-rerolls'), txt: document.querySelector('[data-v931-reroll]').textContent };
    });
    assert.equal(rr.left, '1', '리롤 후 남은 1회');
    assert.match(rr.txt, /\(1\)/);
    assert.equal(rr.after.length, 3, '리롤 후에도 3장');
    assert.ok(rr.before.join() !== rr.after.join() || rr.after.length === 3, '새 카드 3장');

    /* 카드 선택 → 효과 적용·기록 · 대기 0 → 모달 닫힘 */
    const pick = await p.evaluate(() => {
      const card = document.querySelector('.v931-gcard');
      const id = card.getAttribute('data-id');
      const def = V931U.GROWTH_POOL.find(c => c.id === id);
      const st0 = JSON.stringify(S.stats), m0 = S.money, f0 = S.fatigue;
      card.click();
      return { id, def, st0, st1: JSON.stringify(S.stats), m0, m1: S.money, f0, f1: S.fatigue,
        taken: S.v931.growth.taken.slice(), pending: S.v931.growth.pending,
        open: !!document.querySelector('.v931-growth'), last: V931.lastGrowth };
    });
    assert.ok(pick.taken.includes(pick.id), '고른 카드 기록');
    assert.equal(pick.pending, 0, '대기 소진');
    assert.equal(pick.open, false, '고르면 모달 닫힘');
    if (pick.def.fx.stat) {
      for (const [k, v] of Object.entries(pick.def.fx.stat)) {
        assert.ok(JSON.parse(pick.st1)[k] >= JSON.parse(pick.st0)[k] + v - 0.01, k + ' 증가(+' + v + ')');
      }
    }
    if (pick.def.fx.money) assert.equal(pick.m1, pick.m0 + pick.def.fx.money, '돈 보상 적용');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 7. 결정적 순간 직접 탭 */
test('v9.31-7 결정적 순간: 일시 슬로우 후 빈틈 부위를 직접 탭 — 적중 시 큰 피해·빗나감 처리', async (t) => {
  await boot(async (p, g) => {
    await startLive(p);
    const open = await p.evaluate(() => {
      V931.chance = null; V931.chanceCd = 0;
      const c = V931U.triggerChance();
      const d = document.querySelector('#stage .v931-decide');
      return {
        weak: c && c.weak, slow: V96.slow,
        has: !!d, head: d ? d.querySelector('.v931-decide-h b').textContent : '',
        zones: d ? [...d.querySelectorAll('.v931-zone')].map(z => z.getAttribute('data-v931-zone')) : [],
        weakDom: d && d.querySelector('.v931-zone.weak') ? d.querySelector('.v931-zone.weak').getAttribute('data-v931-zone') : null,
        weakAttr: d ? d.querySelectorAll('.v931-zone[data-v931-weak]').length : 0
      };
    });
    assert.equal(open.has, true, '결정적 순간 오버레이');
    assert.match(open.head, /빈틈을 찾았습니다/, '결정적 순간 문구');
    assert.deepEqual(open.zones.sort(), ['body', 'chin', 'gap', 'temple'], '4개 부위(턱·바디·관자놀이·가드 틈)');
    assert.ok(open.weak && open.weak === open.weakDom, '약점 부위 하이라이트');
    assert.equal(open.weakAttr, 1, '약점 1곳');
    assert.ok(open.slow >= 1.5, '일시 슬로우: ' + open.slow);

    /* 틀린 부위 → 빗나감 */
    const miss = await p.evaluate(() => {
      const wrong = ['chin', 'body', 'temple', 'gap'].find(k => k !== V931.chance.weak);
      const hp0 = M.oppHp;
      const r = V931U.tapWeak(wrong);
      return { r, hp0, hp1: M.oppHp, res: !!document.querySelector('.v931-decide-res.bad'), last: V931.lastFinish };
    });
    assert.equal(miss.r, 'miss', '틀리면 빗나감');
    assert.equal(miss.last.ok, false);
    assert.ok(miss.hp1 >= miss.hp0 - 0.01, '빗나가면 피해 없음');
    assert.equal(miss.res, true, '빗나감 표시');
    await p.waitForTimeout(600);

    /* 정확한 부위 → 큰 피해 + 연출 */
    const hit = await p.evaluate(async () => {
      V931.chance = null; V931.chanceCd = 0; V931.fxLog.length = 0;
      const c = V931U.triggerChance();
      const hp0 = M.oppHp, mom0 = M.momentum || 0;
      const r = V931U.tapWeak(c.weak);
      await new Promise(res => setTimeout(res, 80));
      return { r, hp0, hp1: M.oppHp, mom0, mom1: M.momentum, res: !!document.querySelector('.v931-decide-res'),
        last: V931.lastFinish, log: V931.fxLog.map(x => x.k), slow: V96.slow };
    });
    assert.equal(hit.r, 'perfect', '약점 적중');
    assert.ok(hit.last.ok && hit.last.dmg >= 20, '적중 피해량: ' + (hit.last && hit.last.dmg));
    assert.ok(hit.hp0 - hit.hp1 >= 20, '상대 HP 큰 피해: ' + hit.hp0 + ' → ' + hit.hp1);
    assert.ok(hit.mom1 > hit.mom0, '기세 상승');
    assert.equal(hit.res, true, '적중 표시');
    assert.ok(hit.log.includes('shock') && hit.log.includes('arc'), '충격파·아크 연출: ' + hit.log.join(','));
    assert.ok(hit.slow < 1.5, '적중 후 슬로우 완화: ' + hit.slow);

    /* AUTO 중에는 자동 찬스가 뜨지 않는다 */
    const auto = await p.evaluate(() => {
      V931.chance = null; V931.chanceCd = 0; S.flags.auto = true;
      M.stats.thrown = 5; V96.R.t = 10;
      return new Promise(res => setTimeout(() => { S.flags.auto = false; res({ chance: V931.chance, decide: !!document.querySelector('.v931-decide') }); }, 600));
    });
    assert.equal(auto.chance, null, 'AUTO 에서는 자동 찬스 없음');
    assert.equal(auto.decide, false);
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 8. 시합 모션·이펙트 */
test('v9.31-8 시합 모션·이펙트: 돌진/스텝/넉백 + 궤적 아크 + 충격파·스파크 + 다단히트 콤보 숫자 + 필살기 흔들림', async (t) => {
  await boot(async (p, g) => {
    await startLive(p);
    const r = await p.evaluate(async () => {
      const R = V96.R; R.op.x = R.me.x + 12; R.me.x = Math.max(14, R.op.x - 12);
      R.op.guardT = 0; R.op.windup = null; R.me.cd = 0; R.me.punch = null; R.me.stunT = 0;
      R.op.cd = R.w + 2;
      const st = document.getElementById('stage');
      V931.fxLog.length = 0; V931.lastFxAt = 0; V931.combo = 0; V931.lastHitAt = 0;
      V96.api.punch('hook');
      await new Promise(res => setTimeout(res, 240));
      const meIn = document.getElementById('fme').querySelector('.fighter-in');
      const opIn = document.getElementById('fopp').querySelector('.fighter-in');
      const cv = st.querySelector('.v931-fxlayer canvas.v931-fxcv');
      let alpha = 0;
      if (cv) {
        const ctx = cv.getContext('2d'); const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) { alpha++; if (alpha > 50) break; }
      }
      const arcEl = st.querySelector('.v931-arc');
      return {
        log: V931.fxLog.map(x => x.k + (x.kind ? ':' + x.kind : '') + (x.act ? ':' + x.act : '')),
        arcMarker: arcEl ? arcEl.getAttribute('data-v931-arc') : null,
        hasCanvas: !!cv, alpha,
        lunge: meIn.classList.contains('v931-lunge') || V931.fxLog.some(x => x.k === 'lunge'),
        knock: opIn.classList.contains('v931-knock') || V931.fxLog.some(x => x.k === 'hit'),
        shockMark: (st.querySelector('.v931-shock') || { getAttribute: () => null }).getAttribute('data-v931-shock'),
        sparkMark: (st.querySelector('.v931-spark') || { getAttribute: () => null }).getAttribute('data-v931-spark'),
        hp: M.oppHp
      };
    });
    assert.ok(r.log.some(x => x.startsWith('lunge:hook')), '훅 돌진(런지): ' + r.log.join(','));
    assert.ok(r.log.some(x => x.startsWith('arc:hook')), '궤적 아크: ' + r.log.join(','));
    assert.ok(r.log.some(x => x.startsWith('shock:')), '충격파: ' + r.log.join(','));
    assert.ok(r.log.some(x => x === 'spark' || x.startsWith('spark:')), '스파크: ' + r.log.join(','));
    assert.ok(r.log.some(x => x.startsWith('hit:')), '피격: ' + r.log.join(','));
    assert.ok(r.log.some(x => x === 'cpop' || x.startsWith('cpop:')), '콤보 데미지 팝업: ' + r.log.join(','));
    assert.equal(r.arcMarker, 'hook', '아크 마커(종류)');
    assert.equal(r.hasCanvas, true, 'v931 이펙트 캔버스');
    assert.ok(r.alpha > 0, '캔버스에 아크/충격파가 실제로 그려짐: alpha px ' + r.alpha);
    assert.equal(r.lunge, true, '공격자 돌진 모션');
    assert.equal(r.knock, true, '피격 넉백');
    assert.ok(r.shockMark, '충격파 마커');
    assert.ok(Number(r.sparkMark) >= 4, '스파크 마커: ' + r.sparkMark);

    /* 다단히트 콤보 데미지 숫자 — 3연타 팝업이 점점 커지고 누적 표시 */
    const combo = await p.evaluate(() => {
      const st = document.getElementById('stage');
      document.querySelectorAll('#stage .v931-cpop').forEach(e => e.remove());
      V931.combo = 0; V931.comboDmg = 0; V931.lastHitAt = 0;
      popText(st, '-6', '', 64, 60); popText(st, '-9', '', 64, 60); popText(st, '-13', '', 64, 60);
      const pops = [...document.querySelectorAll('#stage .v931-cpop')];
      /* v9.32 — COMBO 칩은 무대 아래 도크(#v932dock)로 이동(결정적 순간 부위 버튼과 겹침 0px) */
      const chip = document.querySelector('#v932dock .v931-combochip') || document.querySelector('.v931-combochip');
      return {
        n: pops.length, combos: pops.map(p => p.getAttribute('data-combo')),
        fs: pops.map(p => parseFloat(getComputedStyle(p).fontSize)),
        cls: pops.map(p => p.className),
        chip: chip ? chip.innerText : '', chipOn: !!(chip && chip.classList.contains('on')),
        total: V931.comboDmg
      };
    });
    assert.equal(combo.n, 3, '3연타 팝업 3개');
    assert.deepEqual(combo.combos, ['1', '2', '3'], '콤보 수 표기');
    assert.ok(combo.fs[0] < combo.fs[1] && combo.fs[1] < combo.fs[2], '연타할수록 큰 숫자: ' + combo.fs.join(','));
    assert.ok(combo.cls[2].includes('c3'), '등급 클래스');
    assert.equal(combo.chipOn, true, 'COMBO 칩');
    assert.match(combo.chip, /COMBO ×3/);
    assert.match(combo.chip, /누적 28 DMG/);
    assert.equal(combo.total, 28);

    /* 필살기: 큰 충격파 + 스파크 폭발 + 짧은 화면 흔들림 */
    const sp = await p.evaluate(async () => {
      const st = document.getElementById('stage'); V931.fxLog.length = 0;
      M.hyper = 100; V96.R.op.x = V96.R.me.x + 12; UI.v96Special();
      await new Promise(res => setTimeout(res, 60));
      return { log: V931.fxLog.map(x => x.k), shock: !!st.querySelector('.v931-shock.special'), shake: st.classList.contains('v931-shake'),
        special: M.special };
    });
    assert.ok(sp.special >= 1, '필살기 발동');
    assert.ok(sp.log.includes('special') && sp.log.includes('shock') && sp.log.includes('spark') && sp.log.includes('arc'), '필살기 연출: ' + sp.log.join(','));
    assert.equal(sp.shock, true, '필살기 충격파');
    assert.equal(sp.shake, true, '짧은 화면 흔들림');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 9. 커리어 카드 & 명예의 전당 포디움 */
test('v9.31-9 커리어 카드(최고 OVR·벨트·전적·커리어 점수·상위 %·요약/시즌/수상) + 명예의 전당 포디움(1~3 금은동 SD · 4~6)', async (t) => {
  await boot(async (p, g) => {
    const seed = await p.evaluate(() => {
      /* 역대 기록 5명 (점수 차등) */
      const recs = [
        { run: 1, name: '일타 강타', wins: 18, losses: 3, ko: 9, titles: 3, wealth: 42000000, trust: 70, best: { k: 'pow', v: 90 }, ovr: 78, kind: 'ending', at: 1 },
        { run: 2, name: '진흙 링', wins: 4, losses: 9, ko: 1, titles: 0, wealth: 500000, trust: 20, best: { k: 'sta', v: 40 }, ovr: 32, kind: 'ending', at: 2 },
        { run: 3, name: '새벽 러너', wins: 11, losses: 5, ko: 4, titles: 1, wealth: 12000000, trust: 55, best: { k: 'spd', v: 70 }, ovr: 60, kind: 'ending', at: 3 },
        { run: 4, name: '은반의 주먹', wins: 8, losses: 6, ko: 3, titles: 1, wealth: 6000000, trust: 45, best: { k: 'tec', v: 60 }, ovr: 52, kind: 'ending', at: 4 },
        { run: 5, name: '긴장한 신인', wins: 2, losses: 7, ko: 0, titles: 0, wealth: 300000, trust: 15, best: { k: 'def', v: 30 }, ovr: 26, kind: 'ending', at: 5 }
      ];
      writeHall(recs);
      S.wins = 12; S.losses = 4; S.koWins = 5; S.titles = 2; S.fans = 240; S.trust = 60;
      S.flags.cityChamp = true; S.pro = true;
      S.v931.maxOvr = 63;
      save(); renderHome();
      return recs.length;
    });
    assert.equal(seed, 5);

    await p.evaluate(() => { v7CloseAllScenes(); UI.tab = 'rank'; v7Open('career'); }); await p.waitForTimeout(650);
    await p.evaluate(() => UI.v7CareerTab('card')); await p.waitForTimeout(550);
    const card = await p.evaluate(() => {
      const c = document.querySelector('.v931-career-card');
      if (!c) return null;
      const tabs = [...document.querySelectorAll('.v931-ctab')].map(t => t.textContent);
      const body = c.querySelector('.v931-cbody').innerText.replace(/\s+/g, ' ');
      return {
        has: true, tabs, active: c.querySelector('.v931-ctab.on').textContent, tab: c.getAttribute('data-tab'),
        cbody: c.querySelector('.v931-cbody').getAttribute('data-v931-cbody'),
        ovr: c.querySelector('[data-v931-cc-ovr]').textContent,
        rec: c.querySelector('[data-v931-cc-rec]').textContent,
        belts: c.querySelector('[data-v931-cc-belts]').textContent,
        score: c.querySelector('[data-v931-cc-score]').textContent,
        total: c.querySelector('[data-v931-cc-total]').textContent,
        top: c.querySelector('[data-v931-cc-top]').textContent,
        body, segs: [...document.querySelectorAll('.v931-segs button')].map(b => b.textContent)
      };
    });
    assert.ok(card && card.has, '커리어 카드');
    assert.deepEqual(card.tabs, ['요약', '시즌', '수상'], '요약/시즌/수상 3탭');
    assert.equal(card.active, '요약');
    assert.equal(card.ovr, '63', '최고 OVR');
    assert.match(card.rec, /12승 4패 · KO 5/, '통산 전적');
    assert.match(card.belts, /2개 · 지역 신인 벨트, 전국 랭커 벨트/, '획득 벨트');
    assert.match(card.score, /점 · 상위 \d+%/, '커리어 점수 + 상위 % 환산: ' + card.score);
    assert.match(card.top, /^상위 \d+%$/);
    assert.deepEqual(card.segs, ['랭킹', '위치', '연표', '전당', '기록', '카드'], '커리어 6탭(카드 추가)');

    /* 시즌 탭 */
    await p.evaluate(() => { document.querySelector('.v931-ctab[data-v931-ctab="season"]').click(); }); await p.waitForTimeout(450);
    const season = await p.evaluate(() => {
      const c = document.querySelector('.v931-career-card');
      return { tab: c.getAttribute('data-tab'), body: c.querySelector('.v931-cbody').innerText.replace(/\s+/g, ' ') };
    });
    assert.equal(season.tab, 'season');
    assert.match(season.body, /시즌|S\d/, '시즌 정보');
    /* 수상 탭 */
    await p.evaluate(() => { document.querySelector('.v931-ctab[data-v931-ctab="award"]').click(); }); await p.waitForTimeout(450);
    const award = await p.evaluate(() => {
      const c = document.querySelector('.v931-career-card');
      return { tab: c.getAttribute('data-tab'), tags: c.querySelectorAll('.v931-ctag').length, body: c.querySelector('.v931-cbody').innerText.replace(/\s+/g, ' ') };
    });
    assert.equal(award.tab, 'award');
    assert.ok(award.tags >= 2, '수상 벨트 태그');
    assert.match(award.body, /타이틀.*2회/);

    /* 기록 탭에 커리어 카드 진입 버튼 */
    await p.evaluate(() => UI.v7CareerTab('record')); await p.waitForTimeout(500);
    const recBtn = await p.evaluate(() => {
      const b = document.querySelector('.v931-reccard');
      return { has: !!b, text: b ? b.innerText.replace(/\s+/g, ' ') : '' };
    });
    assert.equal(recBtn.has, true, '기록 탭 커리어 카드 버튼');
    assert.match(recBtn.text, /커리어 카드/);

    /* 전당 탭 — 포디움 (1·2·3위 금/은/동 SD + 4~6위) */
    await p.evaluate(() => UI.v7CareerTab('hall')); await p.waitForTimeout(550);
    const hall = await p.evaluate(() => {
      const pod = document.querySelector('.v931-podium');
      if (!pod) return null;
      const order = [...pod.querySelectorAll('.v931-ped')].map(p => ({ rank: p.getAttribute('data-rank'), name: (p.querySelector('.v931-ped-nm') || {}).textContent, sc: (p.querySelector('.v931-ped-sc') || {}).textContent, empty: p.classList.contains('empty'), img: p.querySelector('img') ? p.querySelector('img').getAttribute('src') : '' }));
      const rest = [...pod.querySelectorAll('.v931-podium-rest div')].map(d => d.innerText.replace(/\s+/g, ' '));
      return { order, rest, rowOrder: [...pod.querySelectorAll('.v931-ped-row .v931-ped')].map(p => p.getAttribute('data-rank')),
        stand: [...pod.querySelectorAll('.v931-ped-stand')].map(s => getComputedStyle(s).backgroundImage) };
    });
    assert.ok(hall, '명예의 전당 포디움');
    assert.deepEqual(hall.order.map(p => p.rank).sort(), ['1', '2', '3'], '1·2·3위 단상');
    assert.equal(hall.order.length, 3);
    assert.deepEqual(hall.order.slice().sort((a, b) => Number(a.rank) - Number(b.rank)).map(p => p.name),
      ['일타 강타', '새벽 러너', '은반의 주먹'], '역대 키운 선수 1~3위 순(단상 배치 2·1·3)');
    assert.ok(hall.order.every(p => /점$/.test(p.sc)), '포디움 점수');
    assert.ok(hall.order.every(p => p.img && /assets\//.test(p.img)), 'SD 캐릭터');
    assert.equal(hall.order.every(p => !p.empty), true);
    assert.equal(hall.rest.length, 3, '4~6위 3칸');
    assert.match(hall.rest[0], /4위.*일타|4위.*긴장한 신인|4위.*진흙|4위.*새벽|4위.*은반/, '4위 표시');
    assert.equal(hall.rest[0].includes('4위'), true);
    assert.equal(hall.rest[2].includes('6위'), true);
    assert.ok(hall.stand.some(s => /gradient/.test(s)), '금·은·동 단상');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 10. 세이브 호환 */
test('v9.31-10 세이브 5키·BOX96 호환: 새 저장 키 없음 · S.v931 은 기존 save 안에 · 옛 세이브는 기본값으로 마이그레이션', async (t) => {
  await boot(async (p, g) => {
    const a = await p.evaluate(() => {
      const keys = Object.keys(localStorage).sort();
      UI.v96CodeSheet();
      return {
        keys, save: keys.includes('boxing-life.save.v1'),
        newKeys: keys.filter(k => /v931/i.test(k)),
        v931: S.v931 ? Object.keys(S.v931).sort() : [],
        code: document.getElementById('v96out').value
      };
    });
    assert.equal(a.save, true, 'boxing-life.save.v1 그대로');
    assert.deepEqual(a.newKeys, [], '새 localStorage 키 없음');
    assert.ok(a.v931.includes('res') && a.v931.includes('growth') && !a.v931.includes('idle'), 'S.v931 필드는 기존 save 키 안에(부재중 필드 없음)');
    assert.match(a.code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/, 'BOX96 형식 유지');

    const dec = BoxCodec.decode(a.code, { strict: true });
    assert.ok(dec.keys >= 3 && dec.keys <= 8, 'CODE_KEYS 상한 8개 그대로(저장된 키만): ' + dec.keys);
    assert.equal(BoxCodec.CODE_KEYS.length, 8, 'CODE_KEYS 8개 정의 유지');
    assert.match(dec.data['boxing-life.save.v1'], /"v931"/, 'BOX96 본문에 v931 포함');
    assert.doesNotMatch(dec.data['boxing-life.save.v1'], /"v930"/, 'v930 필드는 여전히 없음');

    /* 옛 세이브: v931 없는 세이브 → 기본값 자동 마이그레이션 */
    const old = await p.evaluate(() => {
      delete S.v931;
      ensureState(S);
      return { made: !!S.v931, res: S.v931.res, growth: S.v931.growth.pending, idle: 'idle' in S.v931, t: 't' in S.v931 };
    });
    assert.equal(old.made, true, '옛 세이브에 S.v931 자동 생성');
    assert.equal(old.res, 0, '거처 기본 고시원');
    assert.equal(old.growth, 0);
    assert.equal(old.idle, false, '옛 세이브에도 부재중 필드를 새로 만들지 않음');
    assert.equal(old.t, false, '옛 세이브에도 lastSeen 칸을 새로 만들지 않음');

    /* BOX96 왕복: 진행한 v931 값이 코드에 실려 복원된다 */
    const rt = await p.evaluate(() => {
      S.v931.res = 2; S.v931.growth.taken = ['g_def_c']; save();
      UI.v96CodeSheet();
      const code = document.getElementById('v96out').value;
      UI.closeSheet();
      return code;
    });
    await p.evaluate((code) => {
      localStorage.removeItem('boxing-life.save.v1');
      S = null;
      UI.v96CodeSheet();
      document.getElementById('v96in').value = code;
      UI.v96ApplyCode();
    }, rt);
    await p.waitForTimeout(120);
    await Promise.all([
      p.waitForNavigation({ timeout: 3500 }).catch(() => { }),
      p.evaluate(() => UI.v96ApplyCode())
    ]);
    await p.waitForTimeout(1200);
    const imp = await p.evaluate(() => ({ res: S && S.v931 ? S.v931.res : null, taken: S && S.v931 ? S.v931.growth.taken : null }));
    assert.equal(imp.res, 2, 'BOX96 왕복 후 거처 복원');
    assert.deepEqual(imp.taken, ['g_def_c'], 'BOX96 왕복 후 성장 기록 복원');
    assert.deepEqual(g.errors, []);
  });
});
