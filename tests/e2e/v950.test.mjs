// v9.50 — 알바 오버홀: 미니게임 3종(주문·서빙 / 타이밍 작업 / 분류·스피드) · 숙련도 Lv.1~5 ·
//   결과 영수증 · 권역별 알바 배경 6종 · 알바 중 자연스러운 인연 조우.
//   ① tools/v950.* ≡ index.html V950 블록 (V949 바로 뒤 · 외부주소/저장소/캔버스 없음) · 배경 6장 ≤ 250KB
//   ② 모든 권역(16개 · 90개 알바)이 3종 미니게임에 매핑 · 배경은 bg-river.jpg 가 아니다
//   ③ 3종 미니게임이 열리고 · 점수를 매기고 · 기본 일당+팁/수당+숙련도 보너스·피로를 정확히 반영한다
//   ④ 숙련도가 오르고 새로고침 뒤에도 남는다 · Lv.2부터 '빠른 마무리'
//   ⑤ 알바 중 인연 조우: 실제 v9.33 연인 카드(호감도 10 · v9.35 등급 버프) 를 멱등하게 해금 · 거절 선택지 존중
//   ⑥ 콘솔 에러 0 · 404 0 · 새 localStorage 키 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { openGame, createCharacter, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
const LASTF = () => {
  const l = window.V950.last || {};
  return {
    jobId: l.jobId, kind: l.kind, base: l.base, bonusPct: l.bonusPct, bonus: l.bonus,
    masteryLv: l.masteryLv, masteryPct: l.masteryPct, masteryBonus: l.masteryBonus,
    pay: l.pay, fatDelta: l.fatDelta, fat: l.fat, stat: l.stat, xpGain: l.xpGain,
    grade: l.grade, label: l.label, extra: l.extra, hits: l.hits, n: l.n, greats: l.greats,
    goods: l.goods, maxStreak: l.maxStreak, comboMax: l.comboMax, lvUp: l.lvUp,
    afterLv: l.afterLv, encounter: l.encounter || null, skip: l.skip
  };
};
async function boot(p) {
  await createCharacter(p, { birth: { dec: 6 } });
  await p.waitForTimeout(200);
}

/* ------------------------------------------------------------------ 0. 블록·에셋 */
test('v9.50-0 삽입: V949 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 배경 6장 ≤ 250KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V949E -->\s*<!-- V950S -->/);
  assert.equal(s.split('<!-- V950S -->').length, 2);
  assert.match(s, /<!-- V950E -->\s*(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V950S -->'), s.indexOf('<!-- V950E -->'));
  assert.ok(b.includes(readFileSync('tools/v950.css', 'utf8')) && b.includes(readFileSync('tools/v950.js', 'utf8')), '임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const dir = 'assets/v950';
  const files = readdirSync(dir).sort();
  const want = ['bg-jp-alley.webp', 'bg-kr-night.webp', 'bg-market-day.webp', 'bg-study-desk.webp', 'bg-warehouse.webp', 'bg-west-diner.webp'];
  assert.deepEqual(files, want, 'v950 배경 6장');
  let total = 0;
  for (const f of files) total += statSync(dir + '/' + f).size;
  assert.ok(total <= 250 * 1024, '배경 6장 합계 ≤ 250KB: ' + total);
  /* sync 스크립트에 등록돼 있는지 */
  const syncSrc = readFileSync('../../tools/boxing-miniapp-sync.py', 'utf8');
  for (const f of want) assert.ok(syncSrc.includes('v950/' + f), 'boxing-miniapp-sync 인라인 목록: ' + f);
});

/* ------------------------------------------------------------------ 1. 권역·알바 매핑 */
test('v9.50-1 모든 권역 90개 알바가 3종 미니게임과 6종 배경에 빠짐없이 매핑되고 bg-river.jpg 를 쓰지 않는다', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(() => {
      const out = { n: 0, bad: [], river: [], scenes: {}, sample: {}, routes: 0 };
      Object.keys(V910.routes).forEach((k) => {
        out.routes++;
        V910.routes[k].jobs.forEach((j) => {
          out.n++;
          const kind = V950.kindOf(j);
          if (['serve', 'timing', 'sort'].indexOf(kind) < 0) out.bad.push(j.id + ':' + kind);
          const sc = V950.sceneOf(j, k), bg = V950.bgOf(j, k);
          if (!V950.BG[sc] || !bg || /bg-river/.test(bg)) out.river.push(j.id + ':' + bg);
          out.scenes[sc] = (out.scenes[sc] || 0) + 1;
          out.sample[j.id] = [kind, sc];
        });
      });
      const rb = {};
      Object.keys(V910.routes).forEach((k) => { rb[k] = V950.routeBg(k); });
      out.rb = rb;
      out.rbRiver = Object.values(rb).filter((x) => /bg-river/.test(x));
      return out;
    });
    assert.equal(r.routes, 16, '16개 권역');
    assert.equal(r.n, 90, '알바 90개');
    assert.deepEqual(r.bad, [], '잘못된 매핑: ' + r.bad.join(','));
    assert.deepEqual(r.river, [], 'bg-river 재사용: ' + r.river.join(','));
    assert.deepEqual(r.rbRiver, []);
    assert.equal(Object.keys(r.scenes).length, 6, '배경 6종 모두 사용');
    /* 표본: 한국·일본·미국·인도·멕시코·동남아·유럽 */
    assert.deepEqual(r.sample.kr_conv, ['serve', 'kr-night']);
    assert.deepEqual(r.sample.kr_cafe, ['serve', 'kr-night']);
    assert.deepEqual(r.sample.kr_logi, ['timing', 'warehouse']);
    assert.deepEqual(r.sample.kr_mart, ['sort', 'study-desk']);
    assert.deepEqual(r.sample.jp_izaka, ['serve', 'jp-alley']);
    assert.deepEqual(r.sample.jp_paper, ['timing', 'warehouse']);
    assert.deepEqual(r.sample.us_fast, ['serve', 'west-diner']);
    assert.deepEqual(r.sample.us_baby, ['sort', 'study-desk']);
    assert.deepEqual(r.sample.in_tutor, ['sort', 'study-desk']);
    assert.deepEqual(r.sample.mx_car, ['timing', 'market-day']);
    assert.deepEqual(r.sample.sea_ojol, ['timing', 'market-day']);
    assert.deepEqual(r.sample.eu_mart, ['sort', 'study-desk']);
    assert.deepEqual(r.sample.eu_cafe, ['serve', 'west-diner']);
    assert.deepEqual(r.sample.af_veg, ['serve', 'market-day']);
    assert.equal(r.rb.KOR, 'assets/v950/bg-kr-night.webp');
    assert.equal(r.rb.JPN, 'assets/v950/bg-jp-alley.webp');
    assert.equal(r.rb.USA, 'assets/v950/bg-west-diner.webp');
    assert.equal(r.rb.SEA, 'assets/v950/bg-market-day.webp');
  });
});

/* ------------------------------------------------------------------ 2. 알바 목록 화면 */
test('v9.50-2 알바 목록: 권역 배경·분류 배지·숙련도 스트립이 뜨고 배경 이미지가 640×360 WebP 로 읽힌다', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 19; S.ap = 5; save(); UI.pickTraining(); UI.v8TrainTab('job'); });
    await p.waitForTimeout(650);
    const r = await p.evaluate(async () => {
      const sc = document.querySelector('.v950-jsc');
      const hero = document.querySelector('.v8-tr-hero [data-v950-hero-bg]');
      const im = new Image();
      await new Promise((res) => { im.onload = res; im.onerror = res; im.src = hero.getAttribute('src'); });
      return {
        scene: sc && sc.getAttribute('data-v950-scene'),
        route: sc && sc.getAttribute('data-v950-route'),
        heroSrc: hero && hero.getAttribute('src'),
        heroSize: [im.naturalWidth, im.naturalHeight],
        cards: [...document.querySelectorAll('.v8-card')].map((c) => c.getAttribute('data-v950-kind')),
        cats: [...document.querySelectorAll('.v950-cardcat')].map((e) => e.getAttribute('data-v950-cardcat')),
        ms: [...document.querySelectorAll('.v950-mstrip .ms-chip')].map((e) => e.getAttribute('data-v950-ms') + ':Lv' + e.getAttribute('data-lv')),
        tab: (document.querySelector('button.v8-tab.on') || {}).textContent || ''
      };
    });
    assert.equal(r.scene, 'kr-night');
    assert.equal(r.route, 'KOR');
    assert.match(r.heroSrc, /assets\/v950\/bg-kr-night\.webp$/);
    assert.deepEqual(r.heroSize, [640, 360]);
    assert.equal(r.cards.length, 7, '한국 알바 7개');
    assert.ok(r.cards.every((k) => ['serve', 'timing', 'sort'].indexOf(k) >= 0));
    assert.equal(r.cats.length, 7);
    assert.deepEqual(r.ms, ['serve:Lv1', 'timing:Lv1', 'sort:Lv1']);
    assert.match(r.tab, /알바/);
    /* 해외 권역(일본) 목록으로 바꾸면 배경도 바뀐다 */
    const jp = await p.evaluate(() => {
      const keep = S.birth && S.birth.cc;
      S.birth = Object.assign({}, S.birth, { c: '일본', cc: 'JPN', city: '도쿄' });
      const sc = V950.routeScene(V910.routeKey());
      const b = V950.routeBg(V910.routeKey());
      const h = V910.jobScene();
      S.birth.cc = keep || 'KOR';
      return { sc, b, has: h.indexOf('bg-jp-alley.webp') >= 0, dataScene: h.indexOf('data-v950-scene="jp-alley"') >= 0 };
    });
    assert.equal(jp.sc, 'jp-alley');
    assert.match(jp.b, /assets\/v950\/bg-jp-alley\.webp$/);
    assert.equal(jp.has, true);
    assert.equal(jp.dataScene, true);
  });
});

/* ------------------------------------------------------------------ 3. ① 주문·서빙 */
test('v9.50-3 주문·서빙: 첫 안내 1회 → 6개 맞히면 팁 30% · 기본 일당+팁 정확 · 영수증·XP 바', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 16; S.ap = 5; S.money = 50000; S.fatigue = 0; S.v910.jobs = 0; save(); });
    const job = await p.evaluate(() => { const j = V910.job('kr_conv'); return { pay: j.pay, fat: j.fat, ap: j.ap }; });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(120);
    const hint = await p.evaluate(() => ({
      phase: V950.job.phase, hint: !!document.querySelector('[data-v950-hint]'),
      title: (document.querySelector('.v950-hint h3') || {}).textContent || '',
      li: document.querySelectorAll('.v950-hint li').length,
      btns: [...document.querySelectorAll('.v950-hint .bt button')].map((b) => b.textContent)
    }));
    assert.equal(hint.phase, 'hint', '첫 플레이 안내가 먼저');
    assert.equal(hint.hint, true);
    assert.equal(hint.li, 3, '안내 3줄');
    assert.deepEqual(hint.btns, ['건너뛰기', '시작']);
    /* 시작 → 6개 즉시 정답 (속도 만점 → 팁 30% · v9.53) */
    const play = await p.evaluate(() => {
      V950.hintDone();
      const st = V950.job;
      const out = { phase: st.phase, kind: st.kind, n: st.n, hint: S.v950.hint.serve, items: document.querySelectorAll('[data-v950-item]').length };
      let guard = 0;
      while (V950.job && !V950.job.done && guard++ < 30) V950.pick(V950.job.order);
      return out;
    });
    assert.equal(play.phase, 'play');
    assert.equal(play.kind, 'serve');
    assert.equal(play.n, 6);
    assert.equal(play.hint, 1, '첫 안내 1회 기록');
    assert.equal(play.items, 4);
    await p.waitForTimeout(150);
    const out = await p.evaluate(() => ({
      last: (function () { const l = V950.last || {}; return { base: l.base, bonusPct: l.bonusPct, bonus: l.bonus, masteryPct: l.masteryPct, masteryBonus: l.masteryBonus, pay: l.pay, fat: l.fat, n: l.n, hits: l.hits, grade: l.grade, xpGain: l.xpGain, extra: l.extra, afterXp: l.afterXp }; })(),
      money: S.money, fat: S.fatigue, ap: S.ap, jobs: S.v910.jobs, xp: S.v950.m.serve,
      receipt: !!document.querySelector('[data-v950-receipt]'),
      text: (document.querySelector('.overlay .sheet') || {}).innerText || '',
      payTxt: (document.querySelector('[data-v950-pay]') || {}).textContent || '',
      bonusTxt: (document.querySelector('[data-v950-bonus]') || {}).textContent || '',
      xpBar: !!document.querySelector('[data-v950-xpbar] .bar i')
    }));
    assert.equal(out.last.hits, 6);
    assert.equal(out.last.n, 6);
    assert.equal(out.last.grade, 'perfect');
    assert.equal(out.last.base, job.pay);
    assert.equal(out.last.bonusPct, 30, '즉시 6/6 → 팁 30% (v9.53)');
    assert.equal(out.last.bonus, Math.round(job.pay * 30 / 100));
    assert.equal(out.last.masteryPct, 0, '첫 알바는 숙련 Lv.1 (+0%)');
    assert.equal(out.last.pay, job.pay + Math.round(job.pay * 30 / 100));
    assert.equal(out.last.fat, job.fat);
    assert.equal(out.last.extra, 0, '알바 레벨 보너스 없음 (Lv.1)');
    assert.equal(out.money, 50000 + out.last.pay, '기본 일당 + 팁 정확');
    assert.equal(out.fat, job.fat);
    assert.equal(out.ap, 5 - job.ap);
    assert.equal(out.jobs, 1);
    assert.equal(out.receipt, true);
    assert.equal(out.payTxt, '+' + out.last.pay.toLocaleString('en-US') + '원');
    assert.equal(out.bonusTxt, '+' + out.last.bonus.toLocaleString('en-US') + '원');
    assert.match(out.text, /기본 일당/);
    assert.match(out.text, /팁 30%/);
    assert.match(out.text, /숙련도 보너스/);
    assert.equal(out.xpBar, true, '영수증 숙련도 XP 바');
    assert.deepEqual(out.xp, { xp: 24, runs: 1 }, '완벽 6/6 → XP 24');
    /* 같은 종류 두 번째는 안내 없이 바로 시작 */
    await p.evaluate(() => { closeSheet(); S.ap = 5; V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(80);
    const again = await p.evaluate(() => ({ phase: V950.job.phase, hintDom: !!document.querySelector('[data-v950-hint]') }));
    assert.equal(again.phase, 'play', '두 번째부터 바로 시작');
    assert.equal(again.hintDom, false);
    await p.evaluate(() => V950.skipJob());
    await p.waitForTimeout(80);
    const sk = await p.evaluate(() => ({ last: (function () { const l = V950.last; return { pay: l.pay, base: l.base, bonusPct: l.bonusPct, fat: l.fat, skip: l.skip, grade: l.grade, masteryPct: l.masteryPct, lvUp: l.lvUp, afterLv: l.afterLv }; })(), ap: S.ap, xp: S.v950.m.serve, lv: V950.mastery('serve').lv }));
    assert.equal(sk.last.skip, true);
    assert.equal(sk.last.bonusPct, 0, '간편히 하기 = 팁 없음');
    assert.equal(sk.last.masteryPct, 0, '두 번째 일도 Lv.1(+0%) 기준으로 시작');
    assert.equal(sk.last.pay, job.pay);
    assert.equal(sk.last.fat, job.fat);
    assert.equal(sk.xp.xp, 34, '24 + 간편 처리 10 XP');
    assert.equal(sk.lv, 2, '일을 마치고 Lv.2');
    assert.equal(sk.last.lvUp, true);
    await p.evaluate(() => closeSheet());
  });
});

/* ------------------------------------------------------------------ 4. ② 타이밍 작업 */
test('v9.50-4 타이밍 작업: 3번 GREAT → 수당 26% · 피로 3 감소 · 영수증에 정확히 반영', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 16; S.ap = 5; S.money = 40000; S.fatigue = 10; S.v910.jobs = 0; S.v950.hint.timing = 1; save(); });
    const job = await p.evaluate(() => { const j = V910.job('kr_flyer'); return { pay: j.pay, fat: j.fat }; });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_flyer'); });
    await p.waitForTimeout(120);
    const start = await p.evaluate(() => ({
      phase: V950.job.phase, kind: V950.job.kind, n: V950.job.n,
      scene: V950.job.scene, bg: V950.job.bg, track: !!document.querySelector('.v950-track'), tap: !!document.querySelector('[data-v950-tap]')
    }));
    assert.equal(start.phase, 'play');
    assert.equal(start.kind, 'timing');
    assert.equal(start.n, 3);
    assert.equal(start.scene, 'warehouse', '한국 전단지(배달) → 물류창고 배경');
    assert.match(start.bg, /assets\/v950\/bg-warehouse\.webp$/);
    assert.equal(start.track, true);
    assert.equal(start.tap, true);
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction((idx) => !!(window.V950 && V950.job && !V950.job.waiting && V950.job.round === idx && Math.abs(V950.job.pos - 0.5) < 0.03), i, { timeout: 5000 });
      await p.evaluate(() => V950.tap());
      await p.waitForTimeout(60);
    }
    await p.waitForTimeout(620);
    const out = await p.evaluate(() => ({
      last: (function () { const l = V950.last || {}; return { base: l.base, bonusPct: l.bonusPct, bonus: l.bonus, masteryPct: l.masteryPct, pay: l.pay, fat: l.fat, fatDelta: l.fatDelta, greats: l.greats, goods: l.goods, maxStreak: l.maxStreak, grade: l.grade, extra: l.extra }; })(),
      money: S.money, fat: S.fatigue, ap: S.ap,
      receipt: !!document.querySelector('[data-v950-receipt]'),
      text: (document.querySelector('.overlay .sheet') || {}).innerText || '',
      fatAttr: (document.querySelector('[data-v950-fat]') || {}).getAttribute('data-v950-fat'),
      badge: (document.querySelector('[data-v950-badge]') || {}).textContent || ''
    }));
    assert.equal(out.last.greats, 3);
    assert.equal(out.last.maxStreak, 3);
    assert.equal(out.last.grade, 'perfect');
    assert.equal(out.last.base, job.pay);
    assert.equal(out.last.bonusPct, 26, 'GREAT 3번 → 수당 26% (v9.53)');
    assert.equal(out.last.bonus, Math.round(job.pay * 26 / 100));
    assert.equal(out.last.pay, job.pay + Math.round(job.pay * 26 / 100));
    assert.equal(out.last.fatDelta, -3);
    assert.equal(out.last.fat, job.fat - 3, '피로 3 감소');
    assert.equal(out.money, 40000 + out.last.pay);
    assert.equal(out.fat, 10 + job.fat - 3);
    assert.equal(out.ap, 4, '전단지 1 AP');
    assert.equal(out.receipt, true);
    assert.equal(out.fatAttr, String(job.fat - 3));
    assert.match(out.badge, /PERFECT · GREAT 3\/3/);
    assert.match(out.text, /타이밍 수당/);
    assert.match(out.text, /26%/);
    /* 순수 계산: 1 GREAT + 1 GOOD → 수당 (9+3)=12%, 피로 감소 0 (v9.53 상한 26% 기준) */
    const pure = await p.evaluate(() => {
      const r = V950.computeResult(V910.job('kr_flyer'), { greats: 1, goods: 1, maxStreak: 1 });
      return { pct: r.bonusPct, fat: r.fat, fatDelta: r.fatDelta, grade: r.grade };
    });
    assert.deepEqual(pure, { pct: 12, fat: job.fat, fatDelta: 0, grade: 'good' });
    await p.evaluate(() => closeSheet());
  });
});

/* ------------------------------------------------------------------ 5. ③ 분류·스피드 */
test('v9.50-5 분류·스피드: 8개 전부 맞히면 수당 26% + 기술 +0.2·동기 +2 · 영수증에 정확히 반영', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 18; S.ap = 5; S.money = 30000; S.fatigue = 0; S.stats.tec = 12; S.motiv = 65; S.v910.jobs = 0; S.v950.hint.sort = 1; save(); });
    const job = await p.evaluate(() => { const j = V910.job('kr_mart'); return { pay: j.pay, fat: j.fat, mot: j.mot }; });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_mart'); });
    await p.waitForTimeout(120);
    const start = await p.evaluate(() => ({ phase: V950.job.phase, kind: V950.job.kind, n: V950.job.n, theme: V950.job.theme, sides: document.querySelectorAll('[data-v950-side]').length, bg: V950.job.bg, scene: V950.job.scene }));
    assert.equal(start.kind, 'sort');
    assert.equal(start.n, 8);
    assert.equal(start.theme, 'stock', '마트 진열 → 가벼움/무거움 분류');
    assert.equal(start.sides, 2);
    assert.equal(start.scene, 'study-desk');
    assert.match(start.bg, /assets\/v950\/bg-study-desk\.webp$/);
    await p.evaluate(() => {
      let guard = 0;
      while (V950.job && !V950.job.done && guard++ < 40) {
        const it = V950.job.queue[V950.job.idx];
        V950.sortSide(it.s);
      }
    });
    await p.waitForTimeout(150);
    const out = await p.evaluate(() => ({
      last: (function () { const l = V950.last || {}; return { base: l.base, bonusPct: l.bonusPct, bonus: l.bonus, pay: l.pay, fat: l.fat, hits: l.hits, n: l.n, comboMax: l.comboMax, grade: l.grade, stat: l.stat, extra: l.extra }; })(),
      money: S.money, fat: S.fatigue, tec: S.stats.tec, motiv: S.motiv, ap: S.ap,
      receipt: !!document.querySelector('[data-v950-receipt]'),
      text: (document.querySelector('.overlay .sheet') || {}).innerText || '',
      tecAttr: (document.querySelector('[data-v950-tec]') || {}).getAttribute('data-v950-tec')
    }));
    assert.equal(out.last.hits, 8);
    assert.equal(out.last.comboMax, 8);
    assert.equal(out.last.grade, 'perfect');
    assert.equal(out.last.base, job.pay);
    assert.equal(out.last.bonusPct, 26, '전부 정답 + 만콤보 → 수당 26% (v9.53)');
    assert.equal(out.last.bonus, Math.round(job.pay * 26 / 100));
    assert.equal(out.last.pay, job.pay + Math.round(job.pay * 26 / 100));
    assert.equal(out.money, 30000 + out.last.pay);
    assert.equal(out.fat, job.fat);
    assert.equal(out.ap, 3);
    assert.deepEqual(out.last.stat, { tec: 0.2, motiv: 2 });
    assert.ok(Math.abs(out.tec - 12.2) < 1e-9, '기술 +0.2');
    assert.equal(out.motiv, Math.max(0, Math.min(100, 65 + job.mot + 2)), '동기 +2');
    assert.equal(out.tecAttr, '0.2');
    assert.match(out.text, /분류 수당/);
    assert.match(out.text, /26%/);
    assert.match(out.text, /기술 \+0\.2/);
    assert.equal(out.receipt, true);
    /* 과외 알바는 맞음/틀림 분류 테마 */
    const th = await p.evaluate(() => { S.birth = Object.assign({}, S.birth, { cc: 'IND', c: '인도', city: '델리', dec: 5 }); return V950.kindOf(V910.job('in_tutor')); });
    assert.equal(th, 'sort');
    await p.evaluate(() => closeSheet());
  });
});

/* ------------------------------------------------------------------ 6. 숙련도 · 영속 · 빠른 마무리 */
test('v9.50-6 숙련도: 오르고 새로고침 뒤에도 남는다 · Lv.2 +3% 시급 · Lv.2부터 빠른 마무리', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 16; S.ap = 5; S.money = 100000; S.fatigue = 0; S.v910.jobs = 0; S.v950.hint.serve = 1; save(); });
    const base = await p.evaluate(() => V910.job('kr_conv').pay);
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_conv'); let g = 0; while (!V950.job.done && g++ < 20) V950.pick(V950.job.order); });
    await p.waitForTimeout(120);
    let st = await p.evaluate(() => ({ m: S.v950.m.serve, lv: V950.mastery('serve'), money: S.money }));
    assert.deepEqual(st.m, { xp: 24, runs: 1 });
    assert.equal(st.lv.lv, 1);
    assert.equal(st.lv.cur, 24);
    assert.equal(st.lv.need, 30);
    assert.equal(st.money, 100000 + base + Math.round(base * 30 / 100));
    /* 새로고침 → 이어하기: 숙련도·기록 유지 */
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await press(p, 'UI.continueGame()'), true);
    await p.waitForTimeout(500);
    st = await p.evaluate(() => ({ m: S.v950 && S.v950.m.serve, lv: V950.mastery('serve').lv, money: S.money }));
    assert.deepEqual(st.m, { xp: 24, runs: 1 }, '숙련도가 새로고침 뒤에도 남는다');
    assert.equal(st.lv, 1);
    /* XP 29 로 맞춰 두고 간편히 하기(+10) → Lv.2 (이번 일당은 Lv.1 기준 +0%) */
    await p.evaluate(() => { S.v950.m.serve.xp = 29; S.ap = 5; S.money = 50000; save(); V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(80);
    await p.evaluate(() => V950.skipJob());
    await p.waitForTimeout(100);
    let lv2 = await p.evaluate(() => ({ xp: S.v950.m.serve.xp, runs: S.v950.m.serve.runs, lv: V950.mastery('serve').lv, pct: V950.mastery('serve').pct, lvUp: V950.last.lvUp, afterLv: V950.last.afterLv, masteryPct: V950.last.masteryPct, pay: V950.last.pay, base: V950.last.base, money: S.money }));
    assert.equal(lv2.xp, 39);
    assert.equal(lv2.lv, 2);
    assert.equal(lv2.pct, 3);
    assert.equal(lv2.lvUp, true);
    assert.equal(lv2.masteryPct, 0, '이번 일급은 오르기 전 Lv.1 기준');
    assert.equal(lv2.pay, base);
    assert.equal(lv2.money, 50000 + base);
    /* Lv.2 다음 일: 숙련 보너스 +3% · '빠른 마무리' 버튼 · 자동 마무리 */
    await p.evaluate(() => { closeSheet(); S.ap = 5; S.money = 50000; V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(100);
    const autoBtn = await p.evaluate(() => !!document.querySelector('[data-v950-auto]'));
    assert.equal(autoBtn, true, 'Lv.2부터 빠른 마무리 버튼');
    const autoRes = await p.evaluate(() => V950.autoJob());
    assert.equal(autoRes, true);
    await p.waitForTimeout(100);
    const lv2b = await p.evaluate(() => ({ last: (function () { const l = V950.last; return { base: l.base, bonus: l.bonus, bonusPct: l.bonusPct, masteryLv: l.masteryLv, masteryPct: l.masteryPct, masteryBonus: l.masteryBonus, pay: l.pay, grade: l.grade, skip: l.skip }; })(), money: S.money, xp: S.v950.m.serve.xp }));
    assert.equal(lv2b.last.masteryLv, 2);
    assert.equal(lv2b.last.masteryPct, 3);
    assert.equal(lv2b.last.masteryBonus, Math.round(base * 3 / 100), 'Lv.2 시급 +3%');
    assert.equal(lv2b.last.pay, base + lv2b.last.bonus + Math.round(base * 3 / 100));
    assert.equal(lv2b.last.grade, 'good', '빠른 마무리 = GOOD');
    assert.equal(lv2b.money, 50000 + lv2b.last.pay);
    /* 새로고침 한 번 더: Lv.2 유지 */
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await press(p, 'UI.continueGame()'), true);
    await p.waitForTimeout(450);
    const final = await p.evaluate(() => ({ lv: V950.mastery('serve').lv, xp: S.v950.m.serve.xp, pct: V950.mastery('serve').pct }));
    assert.equal(final.lv, 2);
    assert.equal(final.pct, 3);
    assert.equal(final.xp, lv2b.xp);
  });
});

/* ------------------------------------------------------------------ 7. 알바 중 인연 조우 */
test('v9.50-7 알바 중 인연 조우: 실제 연인 카드 해금(호감도 10 · v9.35 버프) · 거절 선택지 존중 · 멱등 · 전원 보유 시 조용히 넘어감', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 19; S.ap = 5; S.money = 60000; S.fatigue = 0; S.v910.jobs = 0; S.v950.hint.serve = 1; S.love = null; S.married = false; save(); });
    /* 확률 설계: 첫 35% · 이후 18% · 10회 천장 */
    const ch = await p.evaluate(() => {
      S.v950.encTotal = 0; S.v950.encPity = 0; S.v950.encNext = 0;
      const c0 = V950.encChance();
      S.v950.encTotal = 1; S.v950.encPity = 0; const c1 = V950.encChance();
      S.v950.encPity = 9; const cp = V950.encChance();
      S.v950.encPity = 0;
      const pool = V950.eligiblePool();
      const badAge = pool.filter((l) => !(l.age >= 19) || l.fixed).map((l) => l.id);
      const sTier = pool.filter((l) => l.tier === 'S').map((l) => l.id);
      let noS = true;
      for (let i = 0; i < 120; i++) { const l = V950.pickPartner(Math.random()); if (!l || l.tier === 'S') noS = false; }
      return { c0, c1, cp, poolN: pool.length, badAge, sTier, noS };
    });
    assert.ok(Math.abs(ch.c0 - 0.35) < 1e-9, '첫 알바 35%');
    assert.ok(Math.abs(ch.c1 - 0.18) < 1e-9, '기본 18%');
    assert.equal(ch.cp, 1, '10회 천장');
    assert.deepEqual(ch.badAge, [], '성인·비고정만');
    assert.deepEqual(ch.sTier, [], 'S급은 알바 조우에 없다');
    assert.equal(ch.noS, true, '무작위 추첨에도 S급 없음');
    assert.ok(ch.poolN >= 50, '미보유 풀 ' + ch.poolN);

    /* 조우 강제 → 대화 4턴 → 두 번째 선택지(수락) */
    await p.evaluate(() => { V950.setRoll(0.99); V950.forceEncounter(); UI.v910Job('kr_conv'); V950.skipJob(); });
    await p.waitForTimeout(150);
    const enc = await p.evaluate(() => ({
      id: V950.enc && V950.enc.partner.id, name: V950.enc && V950.enc.partner.name, tier: V950.enc && V950.enc.partner.tier,
      age: V950.enc && V950.enc.partner.age, lines: V950.enc && V950.enc.lines.length, step: V950.enc && V950.enc.step,
      ownedBefore: !!(V950.enc && S.v933.owned[V950.enc.partner.id]),
      dom: !!document.querySelector('.v950-enc'), text: (document.querySelector('[data-v950-enc-text]') || {}).textContent || '',
      img: (document.querySelector('[data-v950-enc-img]') || {}).getAttribute('src') || '',
      roster: V933DATA.lovers.items.some((l) => V950.enc && l.id === V950.enc.partner.id)
    }));
    assert.ok(enc.id, '인연이 뽑혔다');
    assert.ok(enc.age >= 19);
    assert.equal(enc.ownedBefore, false, '미보유 인연만');
    assert.equal(enc.lines, 4, '4턴 대화');
    assert.equal(enc.dom, true);
    assert.ok(enc.text.length > 5);
    assert.equal(enc.roster, true, '실제 65인 로스터의 카드');
    assert.match(enc.img, /assets\/v933\/lovers\/.*\.webp$/);
    const imgOk = await p.evaluate(async () => { const im = document.querySelector('[data-v950-enc-img]'); if (!im) return false; if (im.complete && im.naturalWidth > 0) return true; await new Promise((r) => { im.onload = r; im.onerror = r; setTimeout(r, 1500); }); return im.naturalWidth > 0; });
    assert.equal(imgOk, true, '실제 초상 그림이 보인다');
    /* 탭으로 3번 진행 → 선택지 2개 */
    const turns = await p.evaluate(() => {
      V950.encTap(); V950.encTap(); V950.encTap();
      const again = V950.encTap();
      return { step: V950.enc.step, again, choices: [...document.querySelectorAll('[data-v950-choice]')].map((b) => b.getAttribute('data-v950-choice')), labels: [...document.querySelectorAll('[data-v950-choice] b')].map((b) => b.textContent) };
    });
    assert.equal(turns.step, 3);
    assert.equal(turns.again, false);
    assert.deepEqual(turns.choices, ['accept', 'decline']);
    assert.ok(turns.labels.every((x) => x.length >= 4));
    const moneyBefore = await p.evaluate(() => S.money);
    const c1 = await p.evaluate(() => V950.encChoose(1));
    const c2 = await p.evaluate(() => V950.encChoose(1));   /* 멱등: 두 번째는 아무 일도 없다 */
    assert.equal(c1, true);
    assert.equal(c2, false);
    const owned = await p.evaluate((id) => ({
      owned: S.v933.owned[id], partner: S.v933.partner, money: S.money,
      active: (function () { const a = V935.active(); return a && { id: a.id, tier: a.tier, aff: a.aff, stat: a.stat, motiv: a.motiv, max: a.max }; })(),
      resolved: V950.enc.resolved, accepted: V950.enc.accepted
    }), enc.id);
    assert.deepEqual(owned.owned, { n: 1, aff: 10, at: 0 }, '실제 연인 카드 · 호감도 10');
    assert.equal(owned.partner, enc.id, '곁에 둔 사람으로 등록');
    assert.equal(owned.money, moneyBefore, '수락은 돈이 들지 않는다');
    assert.ok(owned.active && owned.active.id === enc.id && owned.active.aff === 10, 'v9.35 등급 버프 활성');
    assert.ok(owned.active.stat > 0, '호감도 10 만큼 실제 능력치 버프');
    /* 확인 → 영수증에 조우 결과 칩 */
    await p.evaluate(() => V950.encDone());
    await p.waitForTimeout(120);
    const rcp = await p.evaluate(() => ({
      receipt: !!document.querySelector('[data-v950-receipt]'), chip: (document.querySelector('[data-v950-encchip]') || {}).textContent || '',
      enc: V950.last && V950.last.encounter
    }));
    assert.equal(rcp.receipt, true);
    assert.match(rcp.chip, /연인 카드 획득/);
    assert.equal(rcp.enc.accepted, true);
    assert.equal(rcp.enc.id, enc.id);

    /* 거절: 새 게임에서 조우 → 거절 → 카드 없음 · 커피값 +1,000 · 동기 +1 */
    await p.evaluate(() => closeSheet());
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await press(p, 'UI.continueGame()'), true);
    await p.waitForTimeout(400);
    await p.evaluate(() => { closeSheet(); S.v950.encTotal = 1; S.v950.encPity = 0; S.v950.encNext = 0; S.ap = 5; S.money = 60000; S.motiv = 60; S.v910.jobs = 0; save(); V950.setRoll(0.99); V950.forceEncounter(); UI.v910Job('kr_conv'); V950.skipJob(); });
    await p.waitForTimeout(150);
    const d0 = await p.evaluate(() => ({ id: V950.enc && V950.enc.partner.id, money: S.money, motiv: S.motiv, partner: S.v933.partner || '', owned: !!(V950.enc && S.v933.owned[V950.enc.partner.id]) }));
    assert.ok(d0.id);
    assert.equal(d0.owned, false);
    const dec = await p.evaluate((id) => {
      const a = V950.encChoose(0);
      const b = V950.encChoose(0);
      return { a, b, owned: !!S.v933.owned[id], money: S.money, motiv: S.motiv, partner: S.v933.partner, accepted: V950.enc.accepted, resolved: V950.enc.resolved };
    }, d0.id);
    assert.equal(dec.a, true);
    assert.equal(dec.b, false);
    assert.equal(dec.owned, false, '거절하면 카드 없음');
    assert.equal(dec.partner, d0.partner, '거절하면 곁에 둔 사람도 그대로');
    assert.equal(dec.money, d0.money + 1000, '거절 → 커피값 +1,000원');
    assert.equal(dec.motiv, d0.motiv + 1, '거절 → 동기 +1');
    assert.equal(dec.accepted, false);
    await p.evaluate(() => V950.encDone());
    await p.waitForTimeout(100);
    const chip2 = await p.evaluate(() => ({ receipt: !!document.querySelector('[data-v950-receipt]'), chip: (document.querySelector('[data-v950-encchip]') || {}).textContent || '' }));
    assert.equal(chip2.receipt, true);
    assert.match(chip2.chip, /커피값 \+1,000원/);

    /* 전원 보유: eligiblePool 이 비면 조용히 넘어가고 확률 0 · 영수증 바로 */
    await p.evaluate(() => {
      closeSheet();
      const pool = V950.eligiblePool();
      pool.forEach((l) => { S.v933.owned[l.id] = { n: 1, aff: 10, at: 0 }; });
      S.v950.encNext = 1; S.ap = 5; save();
      V950.setRoll(0.99); UI.v910Job('kr_conv'); V950.skipJob();
    });
    await p.waitForTimeout(120);
    const all = await p.evaluate(() => ({ pool: V950.eligiblePool().length, chance: V950.encChance(), enc: !!V950.enc, receipt: !!document.querySelector('[data-v950-receipt]') }));
    assert.equal(all.pool, 0);
    assert.equal(all.chance, 0);
    assert.equal(all.enc, false, '조우 없음');
    assert.equal(all.receipt, true, '영수증은 정상');
  });
});

/* ------------------------------------------------------------------ 8. 저장 키 호환 */
test('v9.50-8 저장: 새 localStorage 키가 생기지 않는다 · S.v950 하나만 추가 · 19세 미만은 조우 없음', async () => {
  await withGame(async (p) => {
    await boot(p);
    const keys0 = await p.evaluate(() => Object.keys(localStorage).sort());
    await p.evaluate(() => { S.age = 16; S.ap = 5; S.money = 10000; S.v910.jobs = 0; S.v950.hint.serve = 1; save(); V950.setRoll(0); UI.v910Job('kr_conv'); let g = 0; while (!V950.job.done && g++ < 20) V950.pick(V950.job.order); });
    await p.waitForTimeout(120);
    const r = await p.evaluate(() => ({ keys: Object.keys(localStorage).sort(), enc: !!V950.enc, receipt: !!document.querySelector('[data-v950-receipt]'), v950: Object.keys(S.v950).sort(), has: !!(S.v950 && S.v950.m && S.v950.m.serve && S.v950.hint) }));
    assert.deepEqual(r.keys, keys0, 'localStorage 키 변화 0');
    assert.equal(r.enc, false, '19세 미만은 알바 조우가 없다');
    assert.equal(r.receipt, true);
    assert.deepEqual(r.v950, ['encNext', 'encPity', 'encTotal', 'hint', 'm', 'v'], 'S.v950 최소 필드');
    assert.equal(r.has, true);
  });
});
