// v9.18 — 남은 잔버그 4종 회귀 테스트 (순수 2D)
//  (1) 이전 인생 타임라인이 새 게임에 남지 않는다 (레거시 카드·옛 타임라인 포함)
//  (2) 사우나 계체 확률: 화면에 보여 준 %와 실제 판정 확률이 같은 값
//  (3) "AP가 모자라요" 연타 토스트: 쌓이지도, 표시 시간이 무한히 늘어나지도 않는다
//  (4) 시험 이벤트는 이번 시즌에 대회가 실제로 잡힐 때만 나오고, 지난 시즌의 건너뛰기 표시가 대회를 취소하지 않는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, birthStep, completeCreate } from './flow.mjs';

async function withGame(fn, opts = {}) {
  const g = await openGame(opts);
  try {
    return await fn(g.page, g);
  } finally { await g.close(); }
}

/* ------------------------------------------------------------------ (1) 타임라인 잔존 */
test('v9.18-1 새 게임을 시작하면 이전 인생 타임라인·옛 카드가 남지 않는다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    // 1회차 인생: 옛 연표 항목 하나 + 세이브
    const old = await p.evaluate(() => {
      V910.tlPush('job', '옛 인생 기록', '지난 삶의 흔적');
      S.log.push({ when: '13세 4월', text: '옛 로그' });
      save();
      return { run: S.run, tl: S.v97.tl.map(e => e.t) };
    });
    assert.equal(old.run, 1);
    assert.ok(old.tl.includes('옛 인생 기록'));

    // 런 번호가 없는 옛 형식 카드(같은 이름)도 심어 둔다 — 예전 세이브에서 새 인생 연표로 새던 것
    await p.evaluate(() => {
      const all = cards();
      all['parent-yes'] = { when: '13세 8월', name: '김도윤' };
      saveCards(all);
    });

    // 새 인생 시작 → 내 선수 만들기(1/9) → 문항 뒤 첫 출발 → 캐릭터 생성 (v9.48)
    await p.evaluate(() => UI.newLife());
    await p.waitForTimeout(450);
    assert.equal(await p.evaluate(() => G2.view), 'create');
    assert.equal(await p.evaluate(() => G2.create.step), 0, '1/9 내 선수 만들기부터');
    await completeCreate(p);

    const st = await p.evaluate(() => ({
      run: S.run, months: S.months, log: S.log.length,
      tl: S.v97.tl.map(e => ({ n: e.n, k: e.k, t: e.t })),
      first: S.v97.tl[0]
    }));
    assert.equal(st.run, 2, '2대 인생');
    assert.equal(st.log, 0, '인생 기록도 새로 시작');
    assert.ok(st.first && st.first.k === 'birth', '연표 첫 줄은 이번 출생');
    assert.ok(!st.tl.some(e => e.t === '옛 인생 기록'), '이전 인생 연표가 남지 않는다: ' + JSON.stringify(st.tl));
    assert.ok(!st.tl.some(e => e.t === '부모님의 도장'), '옛 카드가 이번 연표로 새지 않는다: ' + JSON.stringify(st.tl));
    assert.ok(st.tl.every(e => e.k === 'birth' || e.n <= st.months), '이번 인생에 오지 않은 달의 항목이 없다');

    // 화면 연표에도 남지 않는다
    await p.evaluate(() => { UI.go('rank'); });
    await p.waitForTimeout(250);
    await p.evaluate(() => UI.v7CareerTab('timeline'));
    await p.waitForTimeout(350);
    const text = await p.evaluate(() => (document.querySelector('.v97tl') || {}).innerText || '');
    assert.match(text, /출생/);
    assert.doesNotMatch(text, /옛 인생 기록/);
    assert.doesNotMatch(text, /부모님의 도장/);

    // 세이브에 섞여 들어온 경우에도 정리가 된다
    const fix = await p.evaluate(() => {
      S.v97.tl.push({ n: 30, a: 15, k: 'life', t: '미래의 옛 기록', s: '' });
      S.v97.tl.push({ n: 0, a: 13, k: 'life', t: '부모님의 도장', s: '인생 카드 · 동의서 한 장에 찍힌 도장. 그 무게를 알게 되는 데는 오래 걸리지 않았다.' });
      S.v97.tl.push({ n: 0, a: 13, k: 'life', r: 99, t: '남의 인생', s: '' });
      const changed = V918.sanitizeTimeline();
      return { changed, tl: S.v97.tl.map(e => e.t) };
    });
    assert.equal(fix.changed, true);
    assert.ok(!fix.tl.includes('미래의 옛 기록'), '이번 인생에 없는 달은 빠진다');
    assert.ok(!fix.tl.includes('부모님의 도장'), '옛 카드 줄은 빠진다');
    assert.ok(!fix.tl.includes('남의 인생'), '런 번호가 다른 줄은 빠진다');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (2) 사우나 확률 */
test('v9.18-2 사우나 성공 확률: 화면 표시 %와 실제 판정 확률이 같다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      S.body.weight = 63; S.body.cls = 2;   /* 웰터급? 라이트급 한도 61 → gap 2kg */
      S.stats.sta = 38;
      closeSheet();
      openWeighIn();
      const btn = [...document.querySelectorAll('.wopt')].find(b => (b.getAttribute('onclick') || '').indexOf("'sauna'") >= 0);
      const label = btn ? Number((btn.textContent.match(/성공\s*(\d+)%/) || [])[1]) : null;
      const c = weighCutChance();
      const gaps = [];
      const _w = S.body.weight;
      for (let gap = 1; gap <= 6; gap++) {
        for (const sta of [20, 38, 47, 66, 88]) {
          S.body.weight = 61 + gap; S.body.cls = 2; S.stats.sta = sta;
          const ch = weighCutChance();
          gaps.push({ ok: Math.abs(ch * 100 - Math.round(ch * 100)) < 1e-6, shown: Math.round(ch * 100), ch: ch });
        }
      }
      S.body.weight = _w;

      /* 경계 판정: 표시한 확률 바로 아래 굴림은 통과, 같은 값은 실패 */
      S.body.weight = 63; S.body.cls = 2; S.stats.sta = 38;
      const chance = weighCutChance();
      const _r = Math.random; const runs = [];
      try {
        Math.random = () => chance - 0.0001;
        UI.weighPick('sauna');
        runs.push({ case: 'below', pass: S.body.weight <= 61, skip: !!S.flags.skipThisComp, w: S.body.weight });
        closeSheet();
        S.body.weight = 63; S.body.cls = 2; S.stats.sta = 38; S.flags.skipThisComp = false; S.flags.lastWeigh = '';
        Math.random = () => chance;
        UI.weighPick('sauna');
        runs.push({ case: 'equal', pass: false, skip: !!S.flags.skipThisComp, w: S.body.weight });
        closeSheet();
      } finally { Math.random = _r; }
      return { label, chance, pct: Math.round(chance * 100), gaps, runs };
    });
    assert.ok(r.label != null, '사우나 버튼에 성공 % 표시');
    assert.equal(r.label, r.pct, '표시 ' + r.label + '% / 계산 ' + r.pct + '%');
    assert.equal(r.chance, r.pct / 100, '판정에 쓰는 확률 = 표시한 정수 퍼센트');
    assert.ok(r.gaps.every(x => x.ok), '모든 구간에서 확률이 정수 퍼센트 단위');
    assert.equal(r.runs[0].pass, true, '표시 확률보다 낮은 굴림은 성공');
    assert.equal(r.runs[0].skip, false);
    assert.equal(r.runs[1].skip, true, '표시 확률과 같은 굴림은 실패');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (3) AP 토스트 연타 */
test('v9.18-3 "AP가 모자라요" 토스트: 연타해도 쌓이지 않고 표시 시간이 무한히 늘지 않는다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    await p.evaluate(() => {
      S.stage = 'adult'; S.age = 19; S.months = 24; save(); renderHome();
    });
    await p.waitForTimeout(250);
    /* v9.45 — AP 0으로 로비를 그리면 저절로 월말 마감되므로, 토스트 시험은 로비를 그린 뒤 AP를 0으로 둔다 */
    await p.evaluate(() => { S.ap = 0; });
    // 첫 탭
    await p.evaluate(() => { const b = document.querySelector('.v93-acts button'); b && b.click(); });
    await p.waitForTimeout(180);
    const first = await p.evaluate(() => {
      const t = document.getElementById('toastbox');
      return { on: !!(t && t.classList.contains('on')), txt: t ? t.textContent : '', boxes: document.querySelectorAll('.toast').length };
    });
    assert.equal(first.on, true, '첫 탭에서는 토스트가 뜬다');
    assert.match(first.txt, /AP가 모자라요/);
    assert.equal(first.boxes, 1, '토스트 상자는 하나');

    // 2.5초 동안 ~110ms 간격으로 연타
    for (let i = 0; i < 21; i++) {
      await p.evaluate(() => { const b = document.querySelector('.v93-acts button'); b && b.click(); });
      await p.waitForTimeout(110);
    }
    const during = await p.evaluate(() => {
      const t = document.getElementById('toastbox');
      return { on: !!(t && t.classList.contains('on')), boxes: document.querySelectorAll('.toast').length, txt: t ? t.textContent : '' };
    });
    assert.equal(during.boxes, 1, '연타해도 토스트는 한 상자');
    assert.equal(during.on, false, '연타로 표시 시간이 무한히 늘어나지 않는다 (첫 표시 2.1초 뒤 숨김)');

    // 손을 멈추고 잠시 뒤 다시 누르면 정상적으로 다시 뜬다
    await p.waitForTimeout(700);
    await p.evaluate(() => { const b = document.querySelector('.v93-acts button'); b && b.click(); });
    await p.waitForTimeout(120);
    const again = await p.evaluate(() => {
      const t = document.getElementById('toastbox');
      return { on: !!(t && t.classList.contains('on')), txt: t ? t.textContent : '' };
    });
    assert.equal(again.on, true, '연타를 멈추면 다시 뜬다');
    assert.match(again.txt, /AP가 모자라요/);

    // 다른 메시지는 바로 갈아 끼운다
    await p.evaluate(() => toast('다른 안내'));
    const other = await p.evaluate(() => ({ txt: document.getElementById('toastbox').textContent, boxes: document.querySelectorAll('.toast').length }));
    assert.equal(other.txt, '다른 안내');
    assert.equal(other.boxes, 1);
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (4) 시험 이벤트 · 대회 취소 */
test('v9.18-4 시험 이벤트는 대회가 잡힌 시즌에만 나오고, 지난 시즌 건너뛰기 표시가 대회를 취소하지 않는다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      S.stage = 'youth'; S.age = 15; S.permission = true; S.injury = 0;
      S.trainCount = S.trainCount || {}; S.trainCount.road = 40;
      const ev = EVENTS.find(e => e.id === 'exam');
      const out = {};
      // 겨울 시즌 경계: 대회 없음 → 시험 이벤트 안 나옴
      S.months = 24; S.seasonNo = 8; S.ev = {}; S.flags.skipThisComp = false; delete S.flags.skipCompSeason;
      out.winter = { due: V918.compDueThisSeason(), exam: ev.cond() };
      // 비시즌 달: 대회 없음 → 안 나옴
      S.months = 26; out.mid = { due: V918.compDueThisSeason(), exam: ev.cond() };
      // 봄 시즌 경계: 대회 있음 → 나옴
      S.months = 27; S.seasonNo = 9; out.spring = { due: V918.compDueThisSeason(), exam: ev.cond() };
      // 성인기: 시즌 대회 없음 → 안 나옴
      S.stage = 'adult'; out.adult = { due: V918.compDueThisSeason(), exam: ev.cond() };
      S.stage = 'youth';

      // 겨울 시즌 큐: 옛 세이브의 건너뛰기 표시가 남아 있어도 지워지고 대회가 없다
      S.months = 24; S.seasonNo = 8; S.flags.skipThisComp = true; S.flags.skipCompSeason = 5;
      G2.queue = []; buildSeasonQueue();
      out.winterQueue = { skip: !!S.flags.skipThisComp, q: G2.queue.map(x => x.type + (x.id ? ':' + x.id : '')) };

      // 봄 시즌 큐: 앞선 등뼈 이야기들은 이미 본 상태 → 대회와 함께 이번 시즌 시험 이야기가 잡힌다
      S.months = 27; S.seasonNo = 9; S.flags.skipThisComp = false; delete S.flags.skipCompSeason;
      S.ev = { firstSpar: true, dinner: true, consent: true, oldMan: true, teacher: true, partTime: true, fatherGlove: true, hJudge: true, growth: true, scholarship: true, call: true };
      G2.queue = []; buildSeasonQueue();
      out.springQueue = { q: G2.queue.map(x => x.type + (x.id ? ':' + x.id : '')) };
      return out;
    });
    assert.equal(r.winter.due, false, '겨울엔 대회 없음');
    assert.equal(r.winter.exam, false, '겨울엔 시험 이벤트가 안 나온다');
    assert.equal(r.mid.due, false);
    assert.equal(r.mid.exam, false, '비시즌 달엔 시험 이벤트가 안 나온다');
    assert.equal(r.spring.due, true, '봄 시즌엔 대회가 잡힌다');
    assert.equal(r.spring.exam, true, '봄 시즌엔 시험 이벤트가 나올 수 있다');
    assert.equal(r.adult.due, false, '성인기는 시즌 대회 없음');
    assert.equal(r.adult.exam, false);
    assert.equal(r.winterQueue.skip, false, '지난 시즌 건너뛰기 표시는 새 시즌 큐에서 지워진다');
    assert.ok(!r.winterQueue.q.some(x => x === 'story:exam'), '겨울 큐에 시험 이야기가 없다: ' + r.winterQueue.q.join(','));
    assert.ok(!r.springQueue.q.includes('story:exam'), 'v9.46a — 달 흐름의 스토리 자동 삽입 중단: 봄 시즌 큐에 시험 이야기를 넣지 않는다: ' + r.springQueue.q.join(','));
    assert.equal(await p.evaluate(() => V946.stages.some(s => s.id === '2-8' && s.src === 'exam')), true, '시험 이야기는 스토리 모드 2-8(구 2-4) 스테이지로 옮겨졌다');
    assert.ok(r.springQueue.q.includes('comp'), '봄 시즌 큐에 대회: ' + r.springQueue.q.join(','));

    // 선택에 따른 대회 건너뛰기 — 이번 시즌 것만 유효
    const flow = await p.evaluate(() => {
      const _bb = window.beginBout; let started = 0;
      window.beginBout = function () { started++; };
      const res = {};
      try {
        // 지난 시즌 표시가 남은 경우 → 대회는 진행
        S.months = 27; S.seasonNo = 9; S.stage = 'youth'; S.permission = true; S.injury = 0;
        S.flags.skipThisComp = true; S.flags.skipCompSeason = 8; G2.queue = [];
        startComp(); res.staleStarted = started; res.staleAfter = !!S.flags.skipThisComp;
        started = 0;

        // 이번 시즌 시험 이벤트에서 "시험을 본다"(0번) → 이번 시즌 대회만 건너뜀
        S.months = 27; S.seasonNo = 9; S.ev = {}; S.flags.skipThisComp = false; delete S.flags.skipCompSeason; G2.queue = [];
        buildSeasonQueue();
        const idx = G2.queue.findIndex(x => x.type === 'story' && x.id === 'exam');
        G2.queue.splice(idx); /* 앞 이야기들은 건너뛰고 시험만 */
        showEvent('exam');
        UI.choose(0); /* 시험을 본다 */
        res.skipFlag = { skip: !!S.flags.skipThisComp, season: S.flags.skipCompSeason };
        // 같은 시즌 대회 차례
        startComp();
        res.thisSeasonStarted = started;
        res.skipAfter = !!S.flags.skipThisComp;
        started = 0;

        // 다음 시즌에 시험에서 "대회에 나간다"(1번)를 고르면 대회 진행
        S.months = 30; S.seasonNo = 10; S.ev = {}; S.flags.skipThisComp = false; delete S.flags.skipCompSeason; G2.queue = [];
        buildSeasonQueue();
        showEvent('exam');
        UI.choose(1);
        res.goFlag = !!S.flags.skipThisComp;
        startComp();
        res.goStarted = started;
      } finally { window.beginBout = _bb; }
      return res;
    });
    assert.equal(flow.staleStarted, 1, '지난 시즌 표시로는 대회가 취소되지 않는다');
    assert.equal(flow.staleAfter, false, '묵은 표시는 지워진다');
    assert.equal(flow.skipFlag.skip, true, '"시험을 본다" → 이번 시즌 대회 건너뛰기');
    assert.equal(flow.skipFlag.season, 9, '건너뛰기 표시에 시즌 기록');
    assert.equal(flow.thisSeasonStarted, 0, '고른 대로 이번 시즌 대회는 건너뛴다');
    assert.equal(flow.skipAfter, false, '건너뛴 뒤 표시는 소모된다');
    assert.equal(flow.goFlag, false);
    assert.equal(flow.goStarted, 1, '"대회에 나간다"면 대회가 열린다');
    assert.deepEqual(g.errors, []);
  });
});
