// v9.55 — 복싱 연계 알바: 알바 미니게임 3종을 복싱 감각·실제 능력치와 연결
//   ① tools/v955.* ≡ index.html V955 블록(V954 바로 뒤 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 15KB)
//   ② 매핑: serve→spd(순발력) · timing→pow(코어·파워) · sort→def(시야·회피) — 실제 STAT_KEYS
//   ③ 알바 목록 카드 배지 3종(⚡ 순발력 / 💥 파워 / 👁️ 회피) · 미니게임 배너 훈련 태그
//   ④ 미니게임 성적대로 실제 S.stats 가 오르고, 영수증 숫자·멘트가 실제 증가량과 일치한다
//   ⑤ GOOD +0.1 · PERFECT +0.3 · 아쉬움 0 · 간편히 하기 0 · 빠른 마무리 +0.1 · 100 상한 절단
//   ⑥ 성인 로비 알바 인연 조우(v9.52) 유지 · v9.53 시급/보너스·v9.50 분류 기술(tec) 유지
//   ⑦ 콘솔/페이지/404 에러 0 · 새 localStorage 키 0 · S.v950 필드 변화 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
async function boot(p) {
  await createCharacter(p, { birth: { dec: 6 } });
  await p.waitForTimeout(200);
}

/* ------------------------------------------------------------------ 0. 블록 · 용량 */
test('v9.55-0 삽입: V954 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 15KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V954E -->\s*<!-- V955S -->/);
  assert.equal(s.split('<!-- V955S -->').length, 2);
  assert.match(s, /<!-- V955E -->\s*(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V955S -->'), s.indexOf('<!-- V955E -->'));
  assert.ok(b.includes(readFileSync('tools/v955.js', 'utf8')), 'JS 임베드가 최신 (python3 tools/v955-embed.py)');
  assert.ok(b.includes(readFileSync('tools/v955.css', 'utf8')), 'CSS 임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const added = Buffer.byteLength(b, 'utf8') + 2;
  assert.ok(added <= 15 * 1024, '추가 용량 ' + added);
  execFileSync('python3', ['tools/v955-embed.py', '--check']);
  const js = readFileSync('tools/v955.js', 'utf8');
  assert.ok(js.includes('W.V955'), 'V955 전역');
  assert.ok(js.includes("kind: 'serve', stat: 'spd'"), 'serve → spd');
  assert.ok(js.includes("kind: 'timing', stat: 'pow'"), 'timing → pow');
  assert.ok(js.includes("kind: 'sort', stat: 'def'"), 'sort → def');
});

/* ------------------------------------------------------------------ 1. 매핑·보너스 표 */
test('v9.55-1 매핑·보너스: serve→spd · timing→pow · sort→def(디펜스=회피) · PERFECT 0.3 / GOOD 0.1 / 그 외 0', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(() => {
      const o = {};
      o.box = Object.fromEntries(Object.keys(V955.BOX).map(k => {
        const b = V955.BOX[k];
        return [k, { stat: b.stat, statName: b.statName, sense: b.sense, badge: b.badge, icon: b.icon, tag: b.tag,
          realName: STAT_NAMES[b.stat], inKeys: STAT_KEYS.indexOf(b.stat) >= 0 }];
      }));
      o.bonus = {
        sp: V955.bonusFor('serve', 'perfect'), sg: V955.bonusFor('serve', 'good'), sm: V955.bonusFor('serve', 'miss'), sk: V955.bonusFor('serve', 'skip', true),
        tp: V955.bonusFor('timing', 'perfect'), tg: V955.bonusFor('timing', 'good'), tm: V955.bonusFor('timing', 'miss'),
        op: V955.bonusFor('sort', 'perfect'), og: V955.bonusFor('sort', 'good'), om: V955.bonusFor('sort', 'miss'),
        skipFlag: V955.bonusFor('sort', 'perfect', true), bad: V955.bonusFor('none', 'perfect')
      };
      /* 90개 알바 전부 복싱 감각으로 매핑된다 */
      let n = 0, unmapped = [];
      Object.keys(V910.routes).forEach(rk => (V910.routes[rk].jobs || []).forEach(j => {
        n++;
        const b = V955.boxOf(V950.kindOf(j));
        if (!b || STAT_KEYS.indexOf(b.stat) < 0) unmapped.push(j.id);
      }));
      o.jobs = n; o.unmapped = unmapped;
      /* 등급별 멘트: 종류×등급 모두 서로 다른 한 줄 */
      o.comments = {};
      ['serve', 'timing', 'sort'].forEach(k => {
        o.comments[k] = {};
        ['perfect', 'good', 'miss', 'skip'].forEach(g => { o.comments[k][g] = V955.commentFor(k, g, g === 'skip'); });
      });
      /* 순수 계산: 세 종류 PERFECT = 0.3 · GOOD(빠른 마무리 raw) = 0.1 */
      o.calc = {
        serveP: V955.calc(V910.job('kr_conv'), { hits: 6, n: 6, comboMax: 6, usedMs: 100, limitMs: 7000 }).add,
        serveG: V955.calc(V910.job('kr_conv'), { hits: 4, n: 6, comboMax: 3, usedMs: 3500, limitMs: 7000 }).add,
        serveM: V955.calc(V910.job('kr_conv'), { hits: 2, n: 6, comboMax: 1, usedMs: 6000, limitMs: 7000 }).add,
        timingP: V955.calc(V910.job('kr_flyer'), { greats: 3, goods: 0, maxStreak: 3 }).add,
        timingG: V955.calc(V910.job('kr_flyer'), { greats: 1, goods: 2, maxStreak: 1 }).add,
        sortP: V955.calc(V910.job('kr_mart'), { hits: 8, n: 8, comboMax: 8, usedMs: 3800, limitMs: 7000 }).add,
        sortSkip: V955.calc(V910.job('kr_mart'), { skip: true }).add
      };
      return o;
    });
    assert.deepEqual(r.box.serve, { stat: 'spd', statName: '스피드', sense: '순발력', badge: '순발력', icon: '⚡', tag: '순발력 훈련 겸용', realName: '스피드', inKeys: true });
    assert.deepEqual(r.box.timing, { stat: 'pow', statName: '파워', sense: '코어·파워', badge: '파워', icon: '💥', tag: '코어·파워 훈련 겸용', realName: '파워', inKeys: true });
    assert.deepEqual(r.box.sort, { stat: 'def', statName: '디펜스', sense: '시야·회피', badge: '회피', icon: '👁️', tag: '시야·회피 훈련 겸용', realName: '디펜스', inKeys: true });
    assert.equal(r.box.sort.statName, '디펜스', '실제 코드의 회피 스탯명 = 디펜스(def)');
    assert.deepEqual(r.bonus, { sp: 0.3, sg: 0.1, sm: 0, sk: 0, tp: 0.3, tg: 0.1, tm: 0, op: 0.3, og: 0.1, om: 0, skipFlag: 0, bad: 0 });
    assert.equal(r.jobs, 90);
    assert.deepEqual(r.unmapped, []);
    for (const k of ['serve', 'timing', 'sort']) {
      const vals = Object.values(r.comments[k]);
      assert.equal(vals.length, 4);
      assert.ok(vals.every(x => typeof x === 'string' && x.length >= 12 && x.length <= 32), k + ' 멘트 길이');
      assert.equal(new Set(vals).size, 4, k + ' 등급별 멘트 구분');
    }
    assert.deepEqual(r.calc, { serveP: 0.3, serveG: 0.1, serveM: 0, timingP: 0.3, timingG: 0.1, sortP: 0.3, sortSkip: 0 });
  });
});

/* ------------------------------------------------------------------ 2. 알바 목록 카드 배지 */
test('v9.55-2 알바 목록: 카드마다 복싱 감각 배지(⚡ 순발력 / 💥 파워 / 👁️ 회피) · 카드 밖/줄바꿈 없음', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => { S.age = 19; S.ap = 5; S.injury = 0; save(); UI.pickTraining(); UI.v8TrainTab('job'); });
    await p.waitForTimeout(650);
    const r = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('.v8-card.v950-jc')].map(c => {
        const badge = c.querySelector('[data-v955-badge]');
        const wrap = c.querySelector('.v955-cardcats');
        const cr = c.getBoundingClientRect(), br = badge ? badge.getBoundingClientRect() : null, wr = wrap ? wrap.getBoundingClientRect() : null;
        return {
          kind: c.getAttribute('data-v950-kind'),
          badge: badge && badge.getAttribute('data-v955-badge'),
          text: badge && badge.textContent.trim(),
          cat: !!c.querySelector('[data-v950-cardcat]'),
          inside: !!(br && br.right <= cr.right + 1 && br.bottom <= cr.bottom + 1),
          clip: c.scrollWidth <= c.clientWidth + 1,
          oneLine: !!(wr && wr.height <= 20),
          catW: wr ? Math.round(wr.width) : 0, cardW: Math.round(cr.width)
        };
      });
      const want = {};
      Object.keys(V955.BOX).forEach(k => { const b = V955.BOX[k]; want[k] = { stat: b.stat, text: b.icon + ' ' + b.badge }; });
      return { n: cards.length, cards, want };
    });
    assert.equal(r.n, 7, '한국 알바 7개');
    assert.ok(r.cards.every(c => c.cat && c.badge), '분류 칩과 복싱 배지가 모두 있다');
    assert.ok(r.cards.every(c => c.badge === r.want[c.kind].stat), '종류별 배지 스탯 일치: ' + JSON.stringify(r.cards.map(c => [c.kind, c.badge])));
    assert.ok(r.cards.every(c => c.text === r.want[c.kind].text), '배지 문구: ' + r.cards.map(c => c.text).join(' | '));
    assert.deepEqual([...new Set(r.cards.map(c => c.badge))].sort(), ['def', 'pow', 'spd'], '한국 목록에 3감각 모두');
    assert.ok(r.cards.every(c => c.inside), '배지가 카드 밖으로 넘치지 않는다');
    assert.ok(r.cards.every(c => c.clip), '카드 가로 스크롤 없음');
    assert.ok(r.cards.every(c => c.oneLine), '분류 칩+배지 한 줄: ' + JSON.stringify(r.cards.map(c => c.oneLine)));
    assert.ok(r.cards.every(c => c.catW <= c.cardW), '칩 줄 너비가 카드 안');
    /* 배지에 복싱 감각 라벨(접근성/검증용 data-v955-sense) */
    const senses = await p.evaluate(() => [...document.querySelectorAll('.v8-card [data-v955-badge]')].map(e => e.getAttribute('data-v955-sense')));
    assert.deepEqual(senses, r.cards.map(c => ({ spd: '순발력', pow: '코어·파워', def: '시야·회피' }[c.badge])));
  });
});

/* ------------------------------------------------------------------ 3. 미니게임 훈련 태그 */
test('v9.55-3 미니게임: 첫 안내·진행 화면 배너에 복싱 감각 태그(3종) · HUD/판정/스킵 버튼과 충돌 없음', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => {
      S.age = 16; S.ap = 5; S.money = 30000; S.fatigue = 0; S.injury = 0; S.v910.jobs = 0;
      S.v950.hint = {}; save();
    });
    /* 주문·서빙: 첫 안내 화면에도 태그, 시작하면 진행 화면에도 태그 */
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(100);
    const hint = await p.evaluate(() => ({
      phase: V950.job.phase,
      hasBan: !!document.querySelector('.v950-ban'),
      tag: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).getAttribute('data-v955-mtag'),
      text: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).textContent || '',
      sheetKind: document.querySelector('#v950sheet').getAttribute('data-v950-kind')
    }));
    assert.equal(hint.phase, 'hint');
    assert.equal(hint.hasBan, true);
    assert.equal(hint.text, '🥊 순발력 훈련 겸용');
    /* 안내는 배너 자체에 data-v950-kind 가 없어도 [data-v950-hint-kind] 로 읽는다 */
    assert.equal(hint.tag, 'spd');
    await p.evaluate(() => V950.hintDone());
    await p.waitForTimeout(80);
    const play = await p.evaluate(() => {
      const tag = document.querySelector('.v950-ban [data-v955-mtag]');
      const ban = document.querySelector('.v950-ban').getBoundingClientRect(), tr = tag.getBoundingClientRect();
      return {
        phase: V950.job.phase, kind: V950.job.kind, tag: tag && tag.getAttribute('data-v955-mtag'), text: tag && tag.textContent,
        inside: tr.top >= ban.top - 1 && tr.right <= ban.right + 1, n: document.querySelectorAll('[data-v955-mtag]').length,
        hud: !!document.querySelector('.v950-hud'), items: document.querySelectorAll('[data-v950-item]').length,
        skipBtn: !!document.querySelector('[data-v950-skip]')
      };
    });
    assert.equal(play.phase, 'play');
    assert.equal(play.kind, 'serve');
    assert.equal(play.tag, 'spd');
    assert.equal(play.text, '🥊 순발력 훈련 겸용');
    assert.equal(play.inside, true, '태그가 배너 안');
    assert.equal(play.n, 1, '태그 중복 없음');
    assert.equal(play.hud, true); assert.equal(play.items, 4); assert.equal(play.skipBtn, true);
    await p.evaluate(() => { V950.skipJob(); closeSheet(); S.ap = 5; S.v950.hint.timing = 1; save(); });
    /* 타이밍 작업 → 코어·파워 */
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_flyer'); });
    await p.waitForTimeout(100);
    const t = await p.evaluate(() => ({
      kind: V950.job.kind, tag: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).getAttribute('data-v955-mtag'),
      text: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).textContent || '',
      track: !!document.querySelector('.v950-track'), tap: !!document.querySelector('[data-v950-tap]')
    }));
    assert.equal(t.kind, 'timing');
    assert.equal(t.tag, 'pow');
    assert.equal(t.text, '🥊 코어·파워 훈련 겸용');
    assert.equal(t.track, true); assert.equal(t.tap, true);
    await p.evaluate(() => { V950.skipJob(); closeSheet(); S.ap = 5; S.v950.hint.sort = 1; save(); });
    /* 분류·스피드 → 시야·회피 */
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_mart'); });
    await p.waitForTimeout(100);
    const s = await p.evaluate(() => ({
      kind: V950.job.kind, tag: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).getAttribute('data-v955-mtag'),
      text: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).textContent || '',
      sides: document.querySelectorAll('[data-v950-side]').length
    }));
    assert.equal(s.kind, 'sort');
    assert.equal(s.tag, 'def');
    assert.equal(s.text, '🥊 시야·회피 훈련 겸용');
    assert.equal(s.sides, 2);
    await p.evaluate(() => { V950.skipJob(); closeSheet(); });
  });
});

/* ------------------------------------------------------------------ 4. PERFECT 서빙 → 실제 스피드 +0.3 · 영수증 일치 · 저장 */
test('v9.55-4 주문·서빙 PERFECT: S.stats.spd +0.3 실제 반영 · 영수증 "스피드 +0.3"+멘트 · 새 저장 키 0 · 새로고침 유지', async () => {
  await withGame(async (p) => {
    await boot(p);
    const keys0 = await p.evaluate(() => Object.keys(localStorage).sort());
    const v950keys0 = await p.evaluate(() => Object.keys(S.v950).sort());
    await p.evaluate(() => {
      S.age = 16; S.ap = 5; S.money = 50000; S.fatigue = 0; S.stats.spd = 10; S.v910.jobs = 0;
      S.v950.hint.serve = 1; save();
    });
    const job = await p.evaluate(() => { const j = V910.job('kr_conv'); return { pay: j.pay, fat: j.fat }; });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(100);
    const out = await p.evaluate(() => {
      let g = 0; while (V950.job && !V950.job.done && g++ < 20) V950.pick(V950.job.order);
      const l = V950.last;
      const row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      const cmt = document.querySelector('[data-v955-comment]');
      const rc = document.querySelector('.v950-rc');
      return {
        last: { grade: l.grade, hits: l.hits, n: l.n, base: l.base, bonusPct: l.bonusPct, bonus: l.bonus, pay: l.pay, extra: l.extra,
          stat: l.stat, boxing: l.boxing, moneyAfter: l.moneyAfter },
        spd: S.stats.spd, money: S.money, fatigue: S.fatigue, ap: S.ap, jobs: S.v910.jobs,
        rowAttr: row && row.getAttribute('data-v955-boxrow'), rowAdd: row && row.getAttribute('data-v955-boxadd'),
        rowText: row && row.textContent, cmtAttr: cmt && cmt.getAttribute('data-v955-comment'), cmtText: cmt && cmt.textContent.trim(),
        cmtCount: document.querySelectorAll('[data-v955-comment]').length, rowCount: document.querySelectorAll('[data-v955-boxrow]').length,
        oneLine: cmt ? cmt.querySelector('p').getBoundingClientRect().height <= 20 : false,
        receipt: !!rc, payTxt: (document.querySelector('[data-v950-pay]') || {}).textContent,
        keys: Object.keys(localStorage).sort(), v950keys: Object.keys(S.v950).sort()
      };
    });
    assert.equal(out.last.grade, 'perfect');
    assert.equal(out.last.hits, 6);
    assert.equal(out.last.bonusPct, 30, 'v9.53 서빙 팁 30% 유지');
    assert.equal(out.last.pay, job.pay + Math.round(job.pay * 30 / 100), 'v9.53 일당 계산 그대로');
    assert.equal(out.money, 50000 + out.last.pay, '복싱 보너스는 돈이 아니다');
    assert.deepEqual(out.last.stat, { tec: 0, motiv: 0 }, '서빙의 기존 stat 은 그대로');
    assert.deepEqual(out.last.boxing, {
      kind: 'serve', stat: 'spd', statName: '스피드', sense: '순발력', icon: '⚡', badge: '순발력',
      grade: 'perfect', skip: false, want: 0.3, add: 0.3, before: 10, after: 10.3,
      comment: '쟁반 균형 감각이 그대로 풋워크가 됐다!', tag: '순발력 훈련 겸용'
    });
    assert.ok(Math.abs(out.spd - 10.3) < 1e-9, '실제 스피드 +0.3: ' + out.spd);
    assert.equal(out.receipt, true);
    assert.equal(out.rowCount, 1, '영수증 복싱 줄 1개');
    assert.equal(out.rowAttr, 'spd');
    assert.equal(out.rowAdd, '0.3');
    assert.match(out.rowText, /복싱 감각/);
    assert.match(out.rowText, /순발력/);
    assert.match(out.rowText, /스피드 \+0\.3/);
    assert.equal(out.cmtAttr, 'serve:perfect');
    assert.equal(out.cmtText, '🥊쟁반 균형 감각이 그대로 풋워크가 됐다!');
    assert.equal(out.cmtCount, 1);
    assert.equal(out.oneLine, true, '복싱 멘트 1줄');
    assert.equal(out.payTxt, '+' + (out.last.pay + out.last.extra).toLocaleString('en-US') + '원', '영수증 수입 줄 유지');
    assert.deepEqual(out.keys, keys0, 'localStorage 키 변화 0');
    assert.deepEqual(out.v950keys, v950keys0, 'S.v950 새 필드 0');
    assert.deepEqual(v950keys0, ['encNext', 'encPity', 'encTotal', 'hint', 'm', 'v']);

    /* 새로고침 → 이어하기: 스탯·영수증 결과 그대로 */
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await press(p, 'UI.continueGame()'), true);
    await p.waitForTimeout(450);
    const after = await p.evaluate(() => ({ spd: S.stats.spd, keys: Object.keys(localStorage).sort(), v950: Object.keys(S.v950).sort() }));
    assert.ok(Math.abs(after.spd - 10.3) < 1e-9, '새로고침 뒤에도 스피드 10.3');
    assert.deepEqual(after.keys, keys0);
    assert.deepEqual(after.v950, v950keys0);
  });
});

/* ------------------------------------------------------------------ 5. 타이밍 → 파워 · 분류 → 디펜스(기술 유지) */
test('v9.55-5 타이밍 PERFECT → 파워 +0.3 · 분류 PERFECT → 디펜스 +0.3(+ v9.50 기술 +0.2 그대로) · 영수증 일치', async () => {
  await withGame(async (p) => {
    await boot(p);
    /* ② 타이밍 작업 (kr_flyer · 1 AP) */
    await p.evaluate(() => {
      S.age = 16; S.ap = 5; S.money = 40000; S.fatigue = 10; S.stats.pow = 22; S.v910.jobs = 0;
      S.v950.hint.timing = 1; save();
    });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_flyer'); });
    await p.waitForTimeout(100);
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction((idx) => !!(window.V950 && V950.job && !V950.job.waiting && V950.job.round === idx && Math.abs(V950.job.pos - 0.5) < 0.03), i, { timeout: 5000 });
      await p.evaluate(() => V950.tap());
      await p.waitForTimeout(60);
    }
    await p.waitForTimeout(620);
    const t = await p.evaluate(() => {
      const l = V950.last, row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      return { grade: l.grade, greats: l.greats, bonusPct: l.bonusPct, fatDelta: l.fatDelta, boxing: l.boxing, pow: S.stats.pow,
        fat: S.fatigue, rowAttr: row && row.getAttribute('data-v955-boxrow'), rowText: row && row.textContent,
        cmt: (document.querySelector('[data-v955-comment]') || {}).textContent || '',
        cmtAttr: (document.querySelector('[data-v955-comment]') || {}).getAttribute('data-v955-comment'),
        receipt: !!document.querySelector('.v950-rc') };
    });
    assert.equal(t.grade, 'perfect');
    assert.equal(t.greats, 3);
    assert.equal(t.bonusPct, 26, 'v9.53 타이밍 수당 26% 유지');
    assert.equal(t.fatDelta, -3, 'v9.50 피로 감소 유지');
    assert.equal(t.boxing.stat, 'pow');
    assert.equal(t.boxing.add, 0.3);
    assert.equal(t.boxing.statName, '파워');
    assert.equal(t.boxing.sense, '코어·파워');
    assert.equal(t.boxing.comment, '박자 맞춘 손맛, 카운터 타이밍에도 통한다!');
    assert.ok(Math.abs(t.pow - 22.3) < 1e-9, '실제 파워 +0.3: ' + t.pow);
    assert.equal(t.rowAttr, 'pow');
    assert.match(t.rowText, /코어·파워/);
    assert.match(t.rowText, /파워 \+0\.3/);
    assert.equal(t.cmtAttr, 'timing:perfect');
    assert.equal(t.cmt.trim(), '🥊박자 맞춘 손맛, 카운터 타이밍에도 통한다!');
    assert.equal(t.receipt, true);

    /* ③ 분류·스피드 (kr_mart · 2 AP) — 기존 기술(tec) +0.2 는 그대로, 회피(디펜스) +0.3 추가 */
    await p.evaluate(() => {
      closeSheet(); S.ap = 5; S.money = 30000; S.fatigue = 0; S.stats.tec = 12; S.stats.def = 8; S.motiv = 65; S.v910.jobs = 0;
      S.v950.hint.sort = 1; save();
    });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_mart'); });
    await p.waitForTimeout(100);
    const s = await p.evaluate(() => {
      let g = 0;
      while (V950.job && !V950.job.done && g++ < 40) { const it = V950.job.queue[V950.job.idx]; V950.sortSide(it.s); }
      const l = V950.last, row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      return { grade: l.grade, hits: l.hits, bonusPct: l.bonusPct, stat: l.stat, boxing: l.boxing, tec: S.stats.tec, def: S.stats.def,
        tecAttr: (document.querySelector('[data-v950-tec]') || {}).getAttribute('data-v950-tec'),
        rowAttr: row && row.getAttribute('data-v955-boxrow'), rowText: row && row.textContent,
        cmtAttr: (document.querySelector('[data-v955-comment]') || {}).getAttribute('data-v955-comment'),
        cmt: (document.querySelector('[data-v955-comment]') || {}).textContent || '',
        text: (document.querySelector('.overlay .sheet') || {}).innerText || '' };
    });
    assert.equal(s.grade, 'perfect');
    assert.equal(s.hits, 8);
    assert.equal(s.bonusPct, 26, 'v9.53 분류 수당 26% 유지');
    assert.deepEqual(s.stat, { tec: 0.2, motiv: 2 }, 'v9.50 분류 기술·동기 그대로');
    assert.ok(Math.abs(s.tec - 12.2) < 1e-9, '기존 기술 +0.2 유지');
    assert.equal(s.tecAttr, '0.2');
    assert.equal(s.boxing.stat, 'def');
    assert.equal(s.boxing.add, 0.3);
    assert.equal(s.boxing.statName, '디펜스');
    assert.equal(s.boxing.sense, '시야·회피');
    assert.equal(s.boxing.comment, '손이 먼저 반응했어. 슬립 피하는 눈이 트였다!');
    assert.ok(Math.abs(s.def - 8.3) < 1e-9, '실제 디펜스 +0.3: ' + s.def);
    assert.equal(s.rowAttr, 'def');
    assert.match(s.rowText, /시야·회피/);
    assert.match(s.rowText, /디펜스 \+0\.3/);
    assert.equal(s.cmtAttr, 'sort:perfect');
    assert.equal(s.cmt.trim(), '🥊손이 먼저 반응했어. 슬립 피하는 눈이 트였다!');
    assert.match(s.text, /기술 \+0\.2/);
    assert.match(s.text, /디펜스 \+0\.3/);
    await p.evaluate(() => closeSheet());
  });
});

/* ------------------------------------------------------------------ 6. 등급별 · 빠른 마무리 · 상한 */
test('v9.55-6 등급별: GOOD +0.1 · 아쉬움 0 · 간편히 하기 0 · 빠른 마무리 +0.1 · 100 상한 절단도 실제값=표시값', async () => {
  await withGame(async (p) => {
    await boot(p);
    /* 준비: 서빙 Xp 를 Lv.2 바로 아래로 */
    const runServe = async (hits) => {
      return await p.evaluate(({ hits }) => {
        closeSheet();
        S.age = 16; S.ap = 5; S.injury = 0; S.fatigue = 0; S.money = 50000; S.v910.jobs = 0; S.v950.hint.serve = 1; save();
        V950.setRoll(0.99); UI.v910Job('kr_conv');
        let g = 0;
        while (V950.job && !V950.job.done && g++ < 30) {
          if (V950.job.hits < hits) V950.pick(V950.job.order);
          else V950.pick(V950.job.order === 'coffee' ? 'cola' : 'coffee');
        }
        const l = V950.last, row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
        return { grade: l.grade, hits: l.hits, n: l.n, boxing: l.boxing, rowAttr: row && row.getAttribute('data-v955-boxrow'),
          rowAdd: row && row.getAttribute('data-v955-boxadd'), rowText: row && row.textContent,
          cmtAttr: (document.querySelector('[data-v955-comment]') || {}).getAttribute('data-v955-comment'),
          cmt: (document.querySelector('[data-v955-comment]') || {}).textContent || '' };
      }, { hits });
    };

    /* GOOD (4/6) → +0.1 */
    let r = await p.evaluate(() => { S.stats.spd = 30; save(); return S.stats.spd; });
    r = await runServe(4);
    assert.equal(r.grade, 'good');
    assert.equal(r.hits, 4);
    assert.equal(r.boxing.add, 0.1);
    assert.equal(r.boxing.comment, '주문 받던 손이 빨라졌어. 잽 스텝도 이 박자!');
    assert.equal(r.rowAdd, '0.1');
    assert.match(r.rowText, /스피드 \+0\.1/);
    assert.equal(r.cmtAttr, 'serve:good');
    assert.equal((await p.evaluate(() => S.stats.spd)).toFixed(1), '30.1');

    /* 아쉬움 (2/6) → +0 · 스탯 변화 없음 · 멘트는 아쉬움 줄 */
    r = await runServe(2);
    assert.equal(r.grade, 'miss');
    assert.equal(r.boxing.add, 0);
    assert.equal(r.boxing.sense, '순발력');
    assert.equal(r.boxing.comment, '조금 엎었어도 손은 바빴다. 다음엔 더 빠르게!');
    assert.equal(r.rowAdd, '0');
    assert.match(r.rowText, /스피드 0/);
    assert.equal(r.cmtAttr, 'serve:miss');
    assert.equal((await p.evaluate(() => S.stats.spd)).toFixed(1), '30.1', '아쉬움은 스탯이 오르지 않는다');

    /* 간편히 하기 → +0 · 간편 멘트 */
    const sk = await p.evaluate(() => {
      closeSheet(); S.ap = 5; S.injury = 0; S.fatigue = 0; save(); V950.setRoll(0.99); UI.v910Job('kr_conv');
      V950.skipJob();
      const l = V950.last, row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      return { skip: l.skip, grade: l.grade, boxing: l.boxing, rowAdd: row && row.getAttribute('data-v955-boxadd'),
        cmtAttr: (document.querySelector('[data-v955-comment]') || {}).getAttribute('data-v955-comment'),
        cmt: (document.querySelector('[data-v955-comment]') || {}).textContent || '', spd: S.stats.spd };
    });
    assert.equal(sk.skip, true);
    assert.equal(sk.grade, 'skip');
    assert.equal(sk.boxing.add, 0);
    assert.equal(sk.boxing.comment, '빠르게 마무리. 풋워크는 다음에 제대로.');
    assert.equal(sk.rowAdd, '0');
    assert.equal(sk.cmtAttr, 'serve:skip');
    assert.ok(Math.abs(sk.spd - 30.1) < 1e-9, '간편히 하기는 스탯이 오르지 않는다');

    /* 빠른 마무리 (숙련 Lv.2+) → GOOD 기준 +0.1 · 영수증도 +0.1 */
    const auto = await p.evaluate(() => {
      closeSheet();
      S.v950.m.serve.xp = 30; S.ap = 5; S.injury = 0; S.fatigue = 0; S.stats.spd = 40; S.v910.jobs = 0; save();
      V950.setRoll(0.99); UI.v910Job('kr_conv');
      const hasBtn = !!document.querySelector('[data-v950-auto]');
      const ok = V950.autoJob();
      const l = V950.last, row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      return { lv: V950.mastery('serve').lv, hasBtn, ok, grade: l.grade, skip: l.skip, boxing: l.boxing,
        rowAdd: row && row.getAttribute('data-v955-boxadd'), rowText: row && row.textContent,
        cmtAttr: (document.querySelector('[data-v955-comment]') || {}).getAttribute('data-v955-comment'),
        cmt: (document.querySelector('[data-v955-comment]') || {}).textContent || '', spd: S.stats.spd };
    });
    assert.equal(auto.lv, 2);
    assert.equal(auto.hasBtn, true);
    assert.equal(auto.ok, true);
    assert.equal(auto.grade, 'good', '빠른 마무리는 GOOD 등급');
    assert.equal(auto.boxing.add, 0.1, '빠른 마무리 = GOOD 기준 +0.1');
    assert.equal(auto.rowAdd, '0.1');
    assert.match(auto.rowText, /스피드 \+0\.1/);
    assert.equal(auto.cmtAttr, 'serve:good');
    assert.equal(auto.cmt.trim(), '🥊주문 받던 손이 빨라졌어. 잽 스텝도 이 박자!');
    assert.ok(Math.abs(auto.spd - 40.1) < 1e-9, '실제 스피드 +0.1: ' + auto.spd);

    /* 100 상한: 99.9 + 0.3 → 실제 100 (+0.1) · 화면도 +0.1 */
    await p.evaluate(() => { closeSheet(); S.stats.spd = 99.9; S.ap = 5; S.injury = 0; S.fatigue = 0; S.v910.jobs = 0; S.v950.hint.serve = 1; save(); V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(80);
    const cap = await p.evaluate(() => {
      let g = 0; while (V950.job && !V950.job.done && g++ < 20) V950.pick(V950.job.order);
      const l = V950.last, row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      return { grade: l.grade, want: l.boxing.want, add: l.boxing.add, before: l.boxing.before, after: l.boxing.after,
        spd: S.stats.spd, rowAdd: row && row.getAttribute('data-v955-boxadd'), rowText: row && row.textContent };
    });
    assert.equal(cap.grade, 'perfect');
    assert.equal(cap.want, 0.3);
    assert.equal(cap.add, 0.1, '100 에서 잘린 실제 증가분');
    assert.equal(cap.after, 100);
    assert.equal(cap.spd, 100);
    assert.equal(cap.rowAdd, '0.1', '표시값 = 실제 가산분');
    assert.match(cap.rowText, /스피드 \+0\.1/);
    await p.evaluate(() => closeSheet());
  });
});

/* ------------------------------------------------------------------ 7. 성인 로비 알바 + 인연 조우 유지 */
test('v9.55-7 성인 로비 알바: v9.53 최고 시급 잡 · v9.52 인연 조우 유지 · 조우 뒤 영수증에도 복싱 보너스', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(() => {
      closeSheet();
      S.age = 22; S.stage = 'adult'; S.months = 110; S.ap = 5; S.money = 100000; S.injury = 0; S.fatigue = 0;
      S.monthly = { fought: -1, worked: -1, dated: -1 }; S.stats.pow = 20;
      S.love = null; S.married = false; S.v910.jobs = 0;
      S.v950.hint.timing = 1; S.v950.m.timing.xp = 30;
      S.v950.encTotal = 0; S.v950.encPity = 0; S.v950.encNext = 0;
      save();
      V950.forceEncounter();
      V953.bestAdultJob && (window.__bestId = V953.bestAdultJob().id);
      UI.v93Work();
      const j = V950.job;
      return { picked: j && j.job && j.job.id, mode: j && j.mode, kind: j && j.kind,
        tag: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).getAttribute('data-v955-mtag'),
        text: (document.querySelector('.v950-ban [data-v955-mtag]') || {}).textContent || '',
        best: window.__bestId, before: S.stats.pow };
    });
    assert.equal(r.mode, 'adult');
    assert.equal(r.picked, r.best, 'v9.53 성인 알바 = 권역 최고 시급 잡');
    assert.equal(r.picked, 'kr_logi');
    assert.equal(r.kind, 'timing');
    assert.equal(r.tag, 'pow');
    assert.equal(r.text, '🥊 코어·파워 훈련 겸용');

    /* 빠른 마무리(Lv.2) → GOOD +0.1 → v9.52 성인 알바 인연 조우 */
    const enc = await p.evaluate(() => {
      const ok = V950.autoJob();
      const l = V950.last;
      return { ok, boxing: l.boxing, pow: S.stats.pow, enc: !!V950.enc, encId: V950.enc && V950.enc.partner.id,
        encSheet: !!document.querySelector('[data-v950-enc-sheet]'),
        encLines: V950.enc && V950.enc.lines.length, money: S.money, mode: l.mode, worked: S.monthly.worked, months: S.months };
    });
    assert.equal(enc.ok, true);
    assert.equal(enc.mode, 'adult');
    assert.equal(enc.boxing.stat, 'pow');
    assert.equal(enc.boxing.add, 0.1);
    assert.ok(Math.abs(enc.pow - 20.1) < 1e-9, '성인 알바도 복싱 파워 +0.1: ' + enc.pow);
    assert.equal(enc.enc, true, 'v9.52 성인 알바 인연 조우 유지');
    assert.ok(enc.encId);
    assert.equal(enc.encSheet, true);
    assert.equal(enc.encLines, 4);
    assert.equal(enc.worked, enc.months);

    /* 4턴 → 거절(커피값) → 확인 → 영수증에 복싱 줄·멘트·조우 칩 */
    const rcp = await p.evaluate(() => {
      V950.encTap(); V950.encTap(); V950.encTap();
      const m0 = S.money;
      const c1 = V950.encChoose(0);
      const m1 = S.money;
      V950.encDone();
      const row = document.querySelector('.v950-rc-rows [data-v955-boxrow]');
      return { c1, cash: m1 - m0, receipt: !!document.querySelector('.v950-rc'),
        rowAttr: row && row.getAttribute('data-v955-boxrow'), rowAdd: row && row.getAttribute('data-v955-boxadd'),
        rowText: row && row.textContent,
        cmtAttr: (document.querySelector('[data-v955-comment]') || {}).getAttribute('data-v955-comment'),
        cmt: (document.querySelector('[data-v955-comment]') || {}).textContent || '',
        chip: (document.querySelector('[data-v950-encchip]') || {}).textContent || '',
        rowCount: document.querySelectorAll('[data-v955-boxrow]').length,
        pow: S.stats.pow, add: V950.last.boxing.add };
    });
    assert.equal(rcp.c1, true);
    assert.equal(rcp.cash, 1000, '거절 커피값 1,000원');
    assert.equal(rcp.receipt, true);
    assert.equal(rcp.rowCount, 1, '조우 뒤 영수증에도 복싱 줄 한 번만');
    assert.equal(rcp.rowAttr, 'pow');
    assert.equal(rcp.rowAdd, '0.1');
    assert.match(rcp.rowText, /파워 \+0\.1/);
    assert.equal(rcp.cmtAttr, 'timing:good');
    assert.equal(rcp.cmt.trim(), '🥊리듬은 잡혔다. 한 번 더 맞추면 펀치에 힘이!');
    assert.match(rcp.chip, /커피값 \+1,000원/);
    assert.equal(rcp.pow, 20.1);
    assert.equal(rcp.add, 0.1);
    await p.evaluate(() => closeSheet());
  });
});
