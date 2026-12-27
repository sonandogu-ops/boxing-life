// v9.32L — 클린 로비(로비 다이어트) 시안 적용
//  1) 상단 HUD 1줄(54) + 초슬림 거처 1줄 칩(26) · 무대 약 56% · 캐릭터 143×356 · 왼쪽 하늘 말풍선
//  2) 우측 원형 아이콘 3개(외형 / 랭킹·업적 배지 / 톡방) — 기존 화면 그대로 연결
//  3) 하단 3단: 상태 미니 바 1줄 + 통합 '다음 할 일' 카드 1장 + 핵심 액션 2버튼
//  4) 로비에서 걷어낸 중복 줄(미션 칩·CH 카드·다음 대회 카드·COACH 카드·첫 스파링 바·랭킹/업적 바·중복 칩 5개)
//     — 기능은 훈련 탭·메뉴·우측 아이콘·거처 칩으로 그대로 접근
//  5) 하단 우드 6탭 유지 · 콘솔 에러 0 · 404 0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

const PORT = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };

async function boot(fn, opts = PORT) {
  const g = await openGame(opts);
  try { await createCharacter(g.page); await g.page.waitForTimeout(450); await fn(g.page, g); }
  finally { await g.close(); }
}

/* ------------------------------------------------------------------ 1. 클린 로비 레이아웃 */
test('v9.32L-1 클린 로비: HUD 1줄(54) · 거처 1줄 칩(26) · 무대 56% · 캐릭터 143×356 · 말풍선 겹침 0 · 하단 3단 · 하단 6탭', async () => {
  await boot(async (p, g) => {
    await p.evaluate(() => UI.v7Talk()); await p.waitForTimeout(380);
    const r = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      const cs = e => e ? getComputedStyle(e) : null;
      const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
      const ov = (a, c) => (a && c) ? Math.round(Math.max(0, Math.min(a.right, c.right) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y))) : 0;
      const R = s => rect(q(s));
      const hiddenSel = ['.v7-mb', '.v93-ch', '.v7-nx', '.v7-coach', '.v914-tutbtn', '.v926-beltbar', '.v7-smalls', '.v916-lookbtn'];
      const hiddenDisp = hiddenSel.map(s => { const e = q('.v7-lobby ' + s) || q(s); return s + ':' + (e ? cs(e).display : 'none'); });
      const stage = R('.v7-stage'), hero = R('.v7-hero'), fig = R('.v7-hero .v932-fig'), bubble = R('.v7-bubble'), hud = R('.v7-hud'), res = R('.v931-resbar');
      const gauges = R('.v7-gauges'), task = R('.v932-task'), acts = R('.v7-btns'), nav = R('.v930-nav');
      const floatBtns = [...document.querySelectorAll('.v932-fb')];
      const taskTxt = (q('.v932-task') || {}).innerText ? q('.v932-task').innerText.replace(/\s+/g, ' ') : '';
      const resTxt = (q('.v931-resbar') || {}).innerText ? q('.v931-resbar').innerText.replace(/\s+/g, ' ') : '';
      const heroEl = q('.v7-hero'), figEl = q('.v7-hero .v932-fig');
      return {
        ver: window.V932L && V932L.version,
        attr: q('.v7-lobby') ? q('.v7-lobby').getAttribute('data-v932l') : null,
        ih: innerHeight, iw: innerWidth, sw: document.documentElement.scrollWidth,
        hud, res, stage, hero, fig, bubble, gauges, task, acts, nav,
        heroBox: heroEl ? { w: heroEl.offsetWidth, h: heroEl.offsetHeight } : null,
        figBox: figEl ? { w: figEl.offsetWidth, h: figEl.offsetHeight } : null,
        stagePct: Math.round(stage.h / innerHeight * 1000) / 10,
        bubbleOn: q('.v7-bubble') ? q('.v7-bubble').classList.contains('on') : false,
        ovBubbleHero: ov(bubble, hero), ovBubbleFig: ov(bubble, fig),
        ovBubbleStageOut: (bubble.x < stage.x - 0.5 || bubble.right > stage.right + 0.5 || bubble.y < stage.y - 0.5 || bubble.bottom > stage.bottom + 0.5) ? 1 : 0,
        floatNames: floatBtns.map(e => e.getAttribute('data-v932-fb')),
        floatRect: floatBtns.map(e => rect(e)),
        ovFloatHero: floatBtns.reduce((n, e) => n + ov(rect(e), hero), 0),
        floatInsideStage: floatBtns.every(e => { const b = rect(e); return b.x >= stage.x && b.right <= stage.right + 0.5 && b.y >= stage.y && b.bottom <= stage.bottom + 0.5; }),
        floatLabelSize: floatBtns.map(e => { const s = e.querySelector('span'); return s ? cs(s).fontSize : ''; }),
        resNextDisp: q('.v931-res-next') ? cs(q('.v931-res-next')).display : 'none',
        gaugeCount: document.querySelectorAll('.v7-gauges .v7-g').length,
        gaugeDisp: q('.v7-gauges') ? cs(q('.v7-gauges')).display : '',
        taskCount: document.querySelectorAll('.v932-task').length,
        taskTxt, resTxt,
        hiddenDisp,
        navTabs: [...document.querySelectorAll('.v7-lobby .v930-navb')].map(b => b.getAttribute('data-v930-tab')),
        navPos: q('.v930-nav') ? cs(q('.v930-nav')).position : '',
        noClip: [...document.querySelectorAll('.v932-task .tt, .v932-task .ev, .v932-task .said, .v932-task .go')].every(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0)
      };
    });
    assert.equal(r.ver, '9.32.1', 'V932L API');
    assert.equal(r.attr, '1', '로비에 클린 로비 표식');
    /* ① 상단 */
    assert.ok(r.hud && r.hud.h === 54, '상단 HUD 1줄 54px: ' + JSON.stringify(r.hud));
    assert.ok(r.hud.x === 10 && r.hud.w === 370, 'HUD 좌우 10 여백: ' + JSON.stringify(r.hud));
    assert.ok(r.res && r.res.h === 26 && Math.abs(r.res.y - (r.hud.bottom + 5)) <= 1, '초슬림 거처 1줄 칩(26px): ' + JSON.stringify(r.res));
    assert.equal(r.resNextDisp, 'none', '거처 아래 2줄 설명(다음·이사비) 감춤');
    assert.ok(!/반지하까지|이사비/.test(r.resTxt), '거처 칩에 2줄 설명 문구 없음: ' + r.resTxt);
    assert.match(r.resTxt, /원룸/, '거처 이름(v9.37: 지금 사는 집): ' + r.resTxt);
    /* ② 무대 */
    assert.ok(r.stagePct >= 54 && r.stagePct <= 58, '무대가 화면의 약 55~56%: ' + r.stagePct + '%');
    assert.ok(r.heroBox && r.heroBox.h === 356 && r.heroBox.w === 143, '캐릭터 상자 143×356: ' + JSON.stringify(r.heroBox));
    assert.ok(r.figBox && r.figBox.h >= 350 && r.figBox.w >= 140, '그려진 캐릭터 크기 ~143×356: ' + JSON.stringify(r.figBox));
    assert.equal(r.bubbleOn, true, '말풍선 표시');
    assert.ok(r.bubble.x <= 14 && r.bubble.y >= r.stage.y + 30, '말풍선은 왼쪽 하늘: ' + JSON.stringify(r.bubble));
    assert.equal(r.ovBubbleHero, 0, '말풍선 × 캐릭터 상자 겹침 0px');
    assert.equal(r.ovBubbleFig, 0, '말풍선 × 캐릭터 겹침 0px');
    assert.equal(r.ovBubbleStageOut, 0, '말풍선이 무대 안');
    assert.deepEqual(r.floatNames, ['look', 'rank', 'talk'], '우측 원형 아이콘 3개: 외형·랭킹·톡방');
    assert.ok(r.floatRect.every(x => x.w === 50 && x.h === 50), '원형 아이콘 50px: ' + JSON.stringify(r.floatRect));
    assert.equal(r.ovFloatHero, 0, '플로팅 아이콘 × 캐릭터 겹침 0px');
    assert.equal(r.floatInsideStage, true, '플로팅 아이콘이 무대 안');
    /* ③ 하단 3단 */
    assert.equal(r.gaugeCount, 3, '상태 미니 바 3칸(HP·동기·컨디)');
    assert.equal(r.gaugeDisp, 'flex', '상태 미니 바 한 줄');
    assert.equal(r.gauges.h, 26, '상태 미니 바 높이 26: ' + JSON.stringify(r.gauges));
    assert.equal(r.taskCount, 1, "통합 '다음 할 일' 카드 1장");
    assert.ok(Math.abs(r.task.h - 80) <= 2, '카드 높이 ~80: ' + JSON.stringify(r.task));
    assert.ok(r.task.y >= r.gauges.bottom && r.task.y - r.gauges.bottom <= 9, '카드가 상태 바 아래: ' + JSON.stringify(r.task));
    assert.equal(r.acts.h, 64, '핵심 액션 2버튼 64px: ' + JSON.stringify(r.acts));
    assert.ok(Math.abs(r.acts.y - (r.task.bottom + 7)) <= 1, '버튼이 카드 아래');
    assert.equal(r.noClip, true, '카드 글자 모두 표시');
    /* ④ 걷어낸 중복 줄 */
    for (const s of r.hiddenDisp) assert.match(s, /:none$/, '로비에서 감춤: ' + s);
    /* 하단 6탭 */
    assert.deepEqual(r.navTabs, ['home', 'train', 'player', 'map', 'fight', 'shop'], '하단 6탭 유지');
    assert.equal(r.navPos, 'fixed', '하단 6탭 고정');
    assert.ok(r.nav.y >= 780 && Math.abs(r.nav.bottom - r.ih) <= 1, '하단 탭이 맨 아래: ' + JSON.stringify(r.nav));
    assert.ok(r.sw <= r.iw + 1, '가로 넘침 없음');
    assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []);
  });
});

/* ------------------------------------------------------------------ 2. 우측 원형 아이콘 연결 */
test('v9.32L-2 우측 아이콘: 외형(외형 화면·NEW 제거) / 랭킹(랭킹전 시트·업적 도감 입구·미수령 배지) / 톡방(톡방 시트)', async () => {
  await boot(async (p, g) => {
    /* 외형 */
    const hasNew0 = await p.evaluate(() => !!document.querySelector('.v932-fb[data-v932-fb="look"] .v916-new'));
    assert.equal(hasNew0, true, '처음엔 외형 아이콘에 NEW');
    await p.click('.v932-fb[data-v932-fb="look"]'); await p.waitForTimeout(600);
    const look = await p.evaluate(() => ({
      view: window.G2 ? G2.view : '', card: !!document.querySelector('.v932-lookcard'),
      newLeft: !!document.querySelector('.v932-fb .v916-new'), seen: !!(S.flags.v916 && S.flags.v916.lookSeen)
    }));
    assert.ok(look.view === 'look' || look.card, '외형 화면이 열린다: ' + JSON.stringify(look));
    assert.equal(look.newLeft, false, '열면 NEW 배지 제거');
    assert.equal(look.seen, true, 'lookSeen 기록');
    await p.evaluate(() => UI.cancelLook()); await p.waitForTimeout(500);

    /* 랭킹 → 랭킹전 시트 + 업적 도감 입구 */
    await p.click('.v932-fb[data-v932-fb="rank"]'); await p.waitForTimeout(400);
    const rk = await p.evaluate(() => ({
      sheet: !!document.querySelector('#overlay .v926rk') || !!document.querySelector('.overlay .v926rk'),
      achBtn: (document.querySelector('[data-v932l-achbtn]') || {}).textContent || ''
    }));
    assert.equal(rk.sheet, true, '랭킹전 시트가 열린다');
    assert.match(rk.achBtn, /업적 도감/, '랭킹전 시트에 업적 도감 입구: ' + rk.achBtn);
    await p.evaluate(() => document.querySelector('[data-v932l-achbtn]').click()); await p.waitForTimeout(350);
    assert.equal(await p.evaluate(() => !!document.querySelector('#overlay .v926ach') || !!document.querySelector('.overlay .v926ach')), true, '업적 도감 시트 열림');
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(250);

    /* 업적 미수령 배지 — 달성하면 배지 숫자 표시, 배지를 누르면 업적 도감 */
    await p.evaluate(() => { S.money = 1000000; S.koWins = 1; S.fans = 100; save(); renderHome(); }); await p.waitForTimeout(500);
    const badge = await p.evaluate(() => {
      const b = document.querySelector('[data-v932-achbadge]');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { hidden: b.hidden, text: b.textContent, disp: getComputedStyle(b).display, w: r.width, h: r.height, sum: V926.achSummary() };
    });
    assert.ok(badge, '업적 배지 요소');
    assert.ok(badge.sum.claimable >= 1, '미수령 업적 있음: ' + JSON.stringify(badge.sum));
    assert.equal(badge.hidden, false, '배지 표시');
    assert.equal(badge.text, String(badge.sum.claimable), '배지 숫자 = 미수령 업적 수');
    assert.ok(badge.disp !== 'none' && badge.w > 0 && badge.h > 0, '배지가 보인다');
    await p.click('[data-v932-achbadge]'); await p.waitForTimeout(400);
    assert.equal(await p.evaluate(() => !!document.querySelector('#overlay .v926ach') || !!document.querySelector('.overlay .v926ach')), true, '배지를 누르면 업적 도감');
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(250);

    /* 톡방 */
    await p.click('.v932-fb[data-v932-fb="talk"]'); await p.waitForTimeout(450);
    const talk = await p.evaluate(() => ({ box: !!document.querySelector('#v97talkbox'), ov: !!document.querySelector('.overlay .sheet') }));
    assert.equal(talk.ov, true, '톡방 시트가 열린다');
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(250);

    /* 거처 1줄 칩 → 부동산(v9.37) → 내 방 */
    await p.click('.v931-resbar'); await p.waitForTimeout(650);
    assert.equal(await p.locator('.v7-scene:not(.out) [data-v937-market]').count(), 1, '거처 칩을 누르면 부동산 화면');
    await p.click('[data-v937-room]'); await p.waitForTimeout(650);
    const room = await p.evaluate(() => {
      const sc = [...document.querySelectorAll('.v7-scene:not(.out)')].pop();
      return { kind: sc ? sc.getAttribute('data-v930') : '', card: !!document.querySelector('.v931-rescard') };
    });
    assert.equal(room.kind, 'room', '부동산에서 내 방으로: ' + JSON.stringify(room));
    assert.equal(room.card, true, '거처 카드 표시');
    assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []);
  });
});

/* ------------------------------------------------------------------ 3. 통합 '다음 할 일' 카드 + 액션 2버튼 */
test("v9.32L-3 통합 카드(챕터·대회 D-day·계체·관장님 한마디·바로 가기)와 액션 2버튼이 기존 기능으로 연결된다", async () => {
  await boot(async (p, g) => {
    const card = await p.evaluate(() => {
      const t = document.querySelector('.v932-task');
      return t ? {
        text: t.innerText.replace(/\s+/g, ' '),
        ch: (t.querySelector('.tr1 .ch') || {}).textContent || '',
        tt: (t.querySelector('.tr1 .tt') || {}).textContent || '',
        step: (t.querySelector('.tr1 .step') || {}).textContent || '',
        ev: (t.querySelector('.tr2 .ev') || {}).textContent || '',
        dd: (t.querySelector('.tr2 .dd') || {}).textContent || '',
        ok: (t.querySelector('.tr2 .ok') || {}).textContent || '',
        said: (t.querySelector('.tr3 .said') || {}).textContent || '',
        cav: (t.querySelector('.tr3 .cav img') || {}).getAttribute ? t.querySelector('.tr3 .cav img').getAttribute('src') : '',
        go: (t.querySelector('.go') || {}).textContent || '',
        goW: t.querySelector('.go') ? t.querySelector('.go').getBoundingClientRect().width : 0,
        goH: t.querySelector('.go') ? t.querySelector('.go').getBoundingClientRect().height : 0
      } : null;
    });
    assert.ok(card, '통합 카드 있음');
    assert.match(card.ch, /^CH\.\d+$/, 'CH.x 배지: ' + card.ch);
    assert.ok(card.tt.length > 0, '스토리 제목: ' + card.tt);
    assert.match(card.step, /^\d+\/\d+$/, '진행률 n/m: ' + card.step);
    assert.ok(card.ev.length > 0, '다음 대회/준비 줄: ' + card.ev);
    assert.ok(card.dd.length > 0, 'D-day/준비: ' + card.dd);
    assert.match(card.ok, /계체|보호자/, '계체 상태: ' + card.ok);
    assert.ok(card.said.length > 5 && /관장님|코치님/.test(card.said), '관장님 한마디 1줄: ' + card.said);
    assert.match(card.cav, /coach/, '관장님 얼굴: ' + card.cav);
    assert.match(card.go, /바로 가기/, '바로 가기 버튼');
    assert.ok(Math.abs(card.goW - 78) <= 2 && Math.abs(card.goH - 48) <= 2, '바로 가기 78×48: ' + card.goW + '×' + card.goH);

    /* 카드 자체 → 다음 대회 상세 */
    await p.click('.v932-task .tr1'); await p.waitForTimeout(400);
    const md = await p.evaluate(() => ((document.querySelector('.overlay .sheet') || {}).innerText || '').replace(/\s+/g, ' '));
    assert.match(md, /대회 정보|계체/, '카드를 누르면 대회 상세: ' + md.slice(0, 80));
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(250);

    /* 관장님 줄 → 관장님 미션 */
    await p.click('.v932-task .tr3'); await p.waitForTimeout(400);
    const ms = await p.evaluate(() => ((document.querySelector('.overlay .sheet') || {}).innerText || '').replace(/\s+/g, ' '));
    assert.match(ms, /미션/, '관장님 줄을 누르면 미션: ' + ms.slice(0, 80));
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(250);

    /* 바로 가기 → 코치 안내 경로(훈련 탭) */
    await p.click('.v932-task .go'); await p.waitForTimeout(600);
    const goScene = await p.evaluate(() => {
      const sc = document.querySelector('.v7-scene:not(.out)');
      return { kind: sc ? sc.getAttribute('data-v930') : '', txt: sc ? sc.innerText.replace(/\s+/g, ' ').slice(0, 40) : '' };
    });
    assert.equal(goScene.kind, 'train', '바로 가기 → 추천 경로(훈련) 화면: ' + JSON.stringify(goScene));
    await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(500);

    /* 훈련 · 일상 버튼 → 훈련 탭 */
    const tr = await p.evaluate(() => {
      const b = document.querySelector('#btnTrain'); const s = b.querySelector('.bt span');
      return { h: b.getBoundingClientRect().height, b: (b.querySelector('.bt b') || {}).textContent || '', s: s ? s.innerText.replace(/\s+/g, ' ') : '', pips: b.querySelectorAll('.bt .pip').length };
    });
    assert.equal(Math.round(tr.h), 64, '훈련 버튼 64px');
    assert.match(tr.b, /훈련/, '훈련 · 일상');
    assert.equal(tr.pips, 5, 'AP 점 5개 (v9.45: 한 달 5칸)');
    assert.match(tr.s, /AP\s*남음/, 'AP 남음 표기: ' + tr.s);
    await p.click('#btnTrain'); await p.waitForTimeout(600);
    const trScene = await p.evaluate(() => { const sc = document.querySelector('.v7-scene:not(.out)'); return sc ? sc.getAttribute('data-v930') : ''; });
    assert.equal(trScene, 'train', '훈련 버튼 → 훈련 탭');
    await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(500);

    /* v9.45 — [다음 진행] 버튼은 없어지고 [훈련 · 일상] 하나만 풀폭으로 남는다 */
    const single = await p.evaluate(() => {
      const btns = [...document.querySelectorAll('.v7-dock .v7-btns button')];
      const b = document.getElementById('btnTrain'), row = b.parentNode.getBoundingClientRect(), r = b.getBoundingClientRect();
      return { n: btns.length, ids: btns.map(x => x.id), next: !!document.getElementById('btnNext'), bw: Math.round(r.width), rw: Math.round(row.width) };
    });
    assert.equal(single.n, 1, '로비 액션 버튼은 하나: ' + JSON.stringify(single));
    assert.equal(single.next, false, '[다음 진행] 버튼 없음');
    assert.ok(Math.abs(single.bw - single.rw) <= 1, '훈련 버튼 풀폭: ' + single.bw + ' / ' + single.rw);

    /* AP를 다 쓰면 별도 버튼 없이 달이 넘어간다 — 마지막 1칸으로 한 번 움직이고 결과 카드를 닫으면 월간 결산이 뜬다 */
    const m0 = await p.evaluate(() => { S.ap = 1; S.flags.mgOff = true; S.flags.fast = false; S.fatigue = 10; save(); renderHome(); return S.months; });
    await p.waitForTimeout(300);
    await p.evaluate(() => UI.doAction('rest'));
    await p.waitForSelector('.v7-act.settled');
    await p.evaluate(() => UI.afterAction());
    await p.waitForTimeout(900);
    const m1 = await p.evaluate(() => ({ m: S.months, ap: apLeft(), report: ((document.querySelector('.overlay .sheet') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 60) }));
    assert.ok(m1.m > m0, 'AP 0 → 자동 월말 마감: ' + m0 + ' → ' + JSON.stringify(m1));
    assert.match(m1.report, /한 달이 지났다/, '월간 결산 카드: ' + m1.report);
    assert.equal(m1.ap, 5, '다음 달 AP 5칸');
    assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []);
  });
});

/* ------------------------------------------------------------------ 4. 첫 스파링 입구는 훈련 탭·메뉴에 그대로 */
test('v9.32L-4 걷어낸 첫 스파링 바 대신 훈련 탭과 메뉴에서 첫 스파링 조작 배우기를 연다', async () => {
  await boot(async (p, g) => {
    const lobby = await p.evaluate(() => ({ tut: !!document.querySelector('.v7-lobby .v914-tutbtn'), disp: getComputedStyle(document.querySelector('.v7-lobby .v914-tutbtn')).display }));
    assert.equal(lobby.tut, true, '기존 첫 스파링 버튼 요소는 남아 있음(상태용)');
    assert.equal(lobby.disp, 'none', '로비에서는 감춤');

    /* 훈련 탭 */
    await p.click('.v7-lobby .v930-navb[data-v930-tab="train"]'); await p.waitForTimeout(650);
    const row = await p.evaluate(() => {
      const b = document.querySelector('.v7-scene:not(.out) .v932-tutrow');
      if (!b) return null;
      const r = b.getBoundingClientRect(); const cs = getComputedStyle(b);
      return { txt: b.innerText.replace(/\s+/g, ' '), w: r.width, h: r.height, disp: cs.display };
    });
    assert.ok(row, '훈련 탭에 첫 스파링 안내');
    assert.match(row.txt, /첫 스파링/, '문구: ' + row.txt);
    assert.ok(row.w > 200 && row.h >= 36 && row.disp !== 'none', '보이는 크기: ' + JSON.stringify(row));
    await p.click('.v7-scene:not(.out) .v932-tutrow'); await p.waitForTimeout(400);
    const sh = await p.evaluate(() => ((document.querySelector('.overlay .sheet') || {}).innerText || '').replace(/\s+/g, ' '));
    assert.match(sh, /첫 스파링/); assert.match(sh, /3라운드/); assert.match(sh, /AUTO로 보기/);
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(250);

    /* 로비로 → 메뉴 */
    await p.click('.v7-scene:not(.out) .v930-navb[data-v930-tab="home"]'); await p.waitForTimeout(600);
    await p.click('.v7-lobby .v7-menu-b'); await p.waitForTimeout(350);
    const menu = await p.evaluate(() => {
      const b = document.querySelector('.v7-menu-wrap .v7-menu [data-v932l-tut]');
      return { has: !!b, txt: b ? b.innerText.replace(/\s+/g, ' ') : '' };
    });
    assert.equal(menu.has, true, '메뉴에 첫 스파링 항목');
    assert.match(menu.txt, /첫 스파링/, '메뉴 문구: ' + menu.txt);
    await p.evaluate(() => document.querySelector('.v7-menu-wrap .v7-menu [data-v932l-tut]').click()); await p.waitForTimeout(400);
    const sh2 = await p.evaluate(() => ((document.querySelector('.overlay .sheet') || {}).innerText || '').replace(/\s+/g, ' '));
    assert.match(sh2, /첫 스파링/, '메뉴에서도 첫 스파링 시트가 열린다');
    await p.evaluate(() => closeSheet());
    assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []);
  });
});

/* ------------------------------------------------------------------ 5. 상태가 바뀌면 카드가 따라 바뀐다 */
test('v9.32L-5 허락 뒤에는 통합 카드가 실제 대회 D-day·계체 OK로 갱신된다 · 새 세이브 키 없음', async () => {
  await boot(async (p, g) => {
    const r = await p.evaluate(() => {
      const before = document.querySelector('.v932-task').innerText.replace(/\s+/g, ' ');
      S.permission = true; S.months = 1; S.injury = 0; save(); renderHome();
      const t = document.querySelector('.v932-task');
      const after = t.innerText.replace(/\s+/g, ' ');
      const keys = Object.keys(localStorage).filter(k => /v932l|clean/i.test(k));
      return {
        before, after,
        ev: (t.querySelector('.tr2 .ev') || {}).textContent || '',
        dd: (t.querySelector('.tr2 .dd') || {}).textContent || '',
        ok: (t.querySelector('.tr2 .ok') || {}).textContent || '',
        warn: !!t.querySelector('.tr2 .ok.warn'),
        keys
      };
    });
    assert.match(r.before, /보호자 동의 필요/, '허락 전 카드: ' + r.before);
    assert.match(r.ev, /복싱대회|대회/, '허락 뒤 대회 이름: ' + r.ev);
    assert.match(r.dd, /^D-\d+$/, '허락 뒤 D-day: ' + r.dd);
    assert.match(r.ok, /계체 OK/, '허락 뒤 계체 OK: ' + r.ok);
    assert.equal(r.warn, false, '경고 색 아님');
    assert.deepEqual(r.keys, [], '새 저장 키 없음');
    assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []);
  });
});
