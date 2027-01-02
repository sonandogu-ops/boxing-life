// v9.54 — 스토리 사각지대 복구: CH.5 칭호 「링 위의 계절」 · 미열림 에피소드 버그 4편(teacher · call · scholarship · partTime)
//   ① CH.5 완료(칭호·44/44)를 엔딩 카드(5-6) 수동 열람과 분리 + 기존 세이브 소급(ensure) · 엔딩 카드는 그대로 볼 수 있다
//   ② 오후 훈련(afternoon.school)이 라이브 doAction/doActionSilent 에서 S.school 을 누적하지 않던 회귀 복구 → teacher · call
//   ③ partTime — 낡은 S.job 플래그만 보던 조건에 실제 알바 횟수(trainCount.parttime ≥ 2) 인정
//   ④ v97-exam 의 '시험을 챙긴다' 선택(0·1)이 S.flags.examKept 에 쌓여 scholarship(examKept ≥ 2) 이 열릴 수 있다
//   ⑤ 나머지 분기 전용 에피소드 17편은 억지로 열지 않고, 원래 조건을 채우면 epAvail=true 인지(도달 가능) 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn, opts) {
  const g = await openGame(Object.assign({}, phone, opts || {}));
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
async function boot(p) {
  await createCharacter(p, { birth: { dec: 6 } });
  await p.waitForTimeout(300);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } try { v7CloseAct(); } catch (e) { } try { v7CloseAllScenes(); } catch (e) { } try { renderHome(); } catch (e) { } });
  await p.waitForTimeout(250);
}

/* ------------------------------------------------------------------ 0. 블록 · 용량 */
test('v9.54-0 삽입: V953 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 15KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V953E -->\s*<!-- V954S -->/);
  assert.equal(s.split('<!-- V954S -->').length, 2);
  assert.match(s, /<!-- V954E -->\s*(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V954S -->'), s.indexOf('<!-- V954E -->'));
  assert.ok(b.includes(readFileSync('tools/v954.js', 'utf8')), 'JS 임베드가 최신 (python3 tools/v954-embed.py)');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const added = Buffer.byteLength(b, 'utf8');
  assert.ok(added <= 15 * 1024, '추가 용량 ' + added);
  execFileSync('python3', ['tools/v954-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  assert.ok(s.includes('V954 = W.V954') || s.includes('W.V954'));
});

/* ------------------------------------------------------------------ 1. CH.5 칭호 자동 해금 */
test('v9.54-1 CH.5 세계 타이틀을 깨면 엔딩 카드를 누르지 않아도 칭호 「링 위의 계절」·44/44·5장 완료 · 엔딩 카드는 그대로 볼 수 있다', async () => {
  await withGame(async p => {
    await boot(p);
    const pre = await p.evaluate(() => {
      /* 1~4장 + 5-1~5-5 클리어(5-6 만 남음) · 세계 챔피언 달성 */
      V946.stages.forEach(s => { if (s.ch < 5) S.v946.clear[s.id] = 1; });
      ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
      S.pro = true; S.proDebutDone = true; S.korTitle = 1; S.orientTitle = 1; S.worldTitle = 1;
      S.age = 23; S.months = 120; S.ended = false;
      S.v946.titles = [];
      save();
      return { state56: V946.state(V946.stages.find(s => s.id === '5-6')), titles: S.v946.titles.slice() };
    });
    assert.equal(pre.state56, 'open', '엔딩 카드는 아직 안 봤다(수동 열람 전)');
    assert.deepEqual(pre.titles, []);

    /* 스토리 화면을 열면(ensure + sync) 소급·해금 */
    await p.evaluate(() => V946.open());
    await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
    await p.evaluate(() => V946.tab(4));
    await p.waitForTimeout(200);

    const dom = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      const go = q('[data-v946-go="5-6"]');
      return {
        titles: S.v946.titles.slice(),
        top: q('.v946-top .tp').innerText.replace(/\s+/g, ' ').trim(),
        chTabDone: q('.v946-chp[data-v946-ch="4"]').className,
        bannerTitle: q('.v946-ban[data-v946-ban="5"] .tb').className + '|' + q('.v946-ban[data-v946-ban="5"] .tb').innerText.replace(/\s+/g, ' ').trim(),
        ch5Prog: q('.v946-ban[data-v946-ban="5"] .bp').innerText.replace(/\s+/g, ' ').trim(),
        row56: q('.v946-st[data-v946-st="5-6"]').className,
        btn56: go ? { txt: go.innerText.trim(), dis: go.disabled } : null,
        sub56: q('.v946-st[data-v946-st="5-6"] .v946-sub') ? q('.v946-st[data-v946-st="5-6"] .v946-sub').innerText.trim() : '',
        titlesBox: q('.v946-titles') ? q('.v946-titles').innerText.replace(/\s+/g, ' ').trim() : '',
        clear56: !!S.v946.clear['5-6'],
      };
    });
    assert.ok(dom.titles.includes('링 위의 계절'), 'CH.5 칭호 지급: ' + JSON.stringify(dom.titles));
    assert.match(dom.top, /44 \/ 45/, '전체 진행 44/45 (CH.1~5 44칸 + 6장 게이트 6-0): ' + dom.top);
    assert.match(dom.chTabDone, /\bdone\b/, '5장 탭 완료 표시');
    assert.match(dom.bannerTitle, /\bon\b/, '칭호 배지 켜짐: ' + dom.bannerTitle);
    assert.match(dom.bannerTitle, /링 위의 계절/);
    assert.match(dom.ch5Prog, /6 \/ 6/, '5장 진행 6/6: ' + dom.ch5Prog);
    assert.equal(dom.clear56, false, '엔딩 카드를 보기 전에는 clear 를 임의로 채우지 않는다');
    assert.ok(dom.btn56 && dom.btn56.txt === '보기' && dom.btn56.dis === false, '5-6 보기 버튼 그대로: ' + JSON.stringify(dom.btn56));
    assert.match(dom.sub56, /칭호 「링 위의 계절」/);
    assert.match(dom.titlesBox, /링 위의 계절/);

    /* 엔딩 카드 보기 — 수동 열람 경로가 살아 있다 */
    await p.evaluate(() => V946.tap('5-6'));
    await p.waitForTimeout(200);
    const card = await p.evaluate(() => {
      const sh = document.querySelector('.overlay .sheet');
      return { open: !!sh, h: sh ? sh.querySelector('h3').innerText.trim() : '', txt: sh ? sh.innerText.replace(/\s+/g, ' ').slice(0, 120) : '', clear56: !!S.v946.clear['5-6'], titles: S.v946.titles.slice() };
    });
    assert.equal(card.open, true, '엔딩 카드가 열린다');
    assert.equal(card.h, '링 위의 계절');
    assert.match(card.txt, /칭호/);
    assert.equal(card.clear56, true);
    assert.equal(card.titles.filter(t => t === '링 위의 계절').length, 1, '칭호 중복 없음');
  });
});

/* ------------------------------------------------------------------ 2. 기존 세이브 소급 */
test('v9.54-2 기존 세이브 호환: 이미 세계 타이틀·5-5 까지 깬 세이브를 다시 불러오면 칭호가 소급된다 · S.v946 키 7개 유지', async () => {
  await withGame(async p => {
    await boot(p);
    await p.evaluate(() => {
      V946.stages.forEach(s => { if (s.ch < 5) S.v946.clear[s.id] = 1; });
      ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
      S.pro = true; S.proDebutDone = true; S.korTitle = 1; S.orientTitle = 1; S.worldTitle = 1;
      S.age = 27; S.months = 168; S.ended = false;
      S.v946.titles = S.v946.titles.filter(t => t !== '링 위의 계절');   /* 옛 세이브: 칭호가 빠져 있다 */
      S.v946.mig = 1; save();
    });
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await press(p, 'UI.continueGame()'), true);
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({
      titles: S.v946.titles.slice(),
      keys: Object.keys(S.v946).sort().join(','),
      state56: V946.state(V946.stages.find(s => s.id === '5-6')),
    }));
    assert.ok(r.titles.includes('링 위의 계절'), '불러오기만으로 소급: ' + JSON.stringify(r.titles));
    assert.equal(r.keys, 'clear,lost,mig,paid,pick,titles,v', '새 저장 필드 없음');
    assert.equal(r.state56, 'open');
  });
});

/* ------------------------------------------------------------------ 3. afternoon → S.school → teacher · call */
test('v9.54-3 오후 훈련이 S.school 을 누적한다(doAction·doActionSilent) → teacher(3)·call(5) 에피소드가 자연히 열린다', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      S.school = 0; S.fatigue = 0; S.injury = 0; S.ap = 5;
      out.t0 = V946.epAvail('teacher');
      doAction('road'); closeSheet();
      out.roadSchool = S.school;                       /* 학교와 무관한 훈련은 그대로 0 */
      S.ap = 5; doAction('afternoon'); closeSheet();
      out.after1 = S.school;
      S.ap = 5; doActionSilent('afternoon');
      out.after2 = S.school;
      out.teacher2 = V946.epAvail('teacher');
      S.ap = 5; doAction('afternoon'); closeSheet();
      out.after3 = S.school; out.teacher3 = V946.epAvail('teacher'); out.call3 = V946.epAvail('call');
      /* AP 가 모자라 실행되지 않은 호출은 세지 않는다 */
      S.ap = 0; doAction('afternoon'); closeSheet();
      out.noAp = S.school;
      S.ap = 5; doAction('afternoon'); closeSheet();
      S.ap = 5; doAction('afternoon'); closeSheet();
      out.after5 = S.school; out.call5 = V946.epAvail('call');
      return out;
    });
    assert.equal(r.t0, false);
    assert.equal(r.roadSchool, 0);
    assert.equal(r.after1, 1);
    assert.equal(r.after2, 2);
    assert.equal(r.teacher2, false);
    assert.equal(r.after3, 3);
    assert.equal(r.teacher3, true, 'teacher: 수업 3번 빠짐에서 열림');
    assert.equal(r.call3, false);
    assert.equal(r.noAp, 3, 'AP 0 이면 안 늘어난다');
    assert.equal(r.after5, 5);
    assert.equal(r.call5, true, 'call: 수업 5번 빠짐에서 열림');
  });
});

/* ------------------------------------------------------------------ 4. partTime — 실제 알바 횟수 인정 */
test('v9.54-4 partTime: 새 알바(V910.doJob)를 두 번 뛰고 피로 70 초과면 S.job 없이도 열린다', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      S.job = false; S.trainCount.parttime = 0; S.fatigue = 10; S.ap = 5; S.age = 15; S.money = 100000; S.injury = 0;
      const job = V910.route().jobs[0];
      V910.doJob(job.id);
      out.after1 = { n: S.trainCount.parttime, avail: V946.epAvail('partTime') };
      S.ap = 5; S.fatigue = 75;
      V910.doJob(job.id);
      out.after2 = { n: S.trainCount.parttime, fat: S.fatigue, job: !!S.job, avail: V946.epAvail('partTime') };
      S.fatigue = 60;
      out.lowFat = V946.epAvail('partTime');
      S.fatigue = 80; S.ev.partTime = true;
      out.seen = V946.epAvail('partTime');
      delete S.ev.partTime;
      /* 옛 편의점 플래그(S.job) 경로도 그대로 */
      S.trainCount.parttime = 0; S.job = true; S.fatigue = 75;
      out.legacyJob = V946.epAvail('partTime');
      return out;
    });
    assert.equal(r.after1.n, 1);
    assert.equal(r.after1.avail, false, '한 번은 아직');
    assert.equal(r.after2.n, 2);
    assert.equal(r.after2.job, false, 'S.job 은 켜지 않는다(월수입·루트 영향 없음)');
    assert.equal(r.after2.avail, true, '알바 2회 + 피로 75 → 열림');
    assert.equal(r.lowFat, false, '피로 70 이하면 안 열림');
    assert.equal(r.seen, false, '이미 본 뒤에는 다시 안 뜬다');
    assert.equal(r.legacyJob, true, '옛 S.job 경로 유지');
  });
});

/* ------------------------------------------------------------------ 5. scholarship — examKept 2회 */
test('v9.54-5 scholarship: exam(2-8) + v97-exam 의 시험 선택으로 examKept 2 가 되어 열린다 · 대회 선택은 세지 않는다', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      S.school = 0; S.ev = {}; S.story = {}; S.flags.examKept = 0;
      out.before = V946.epAvail('scholarship');
      showEvent('exam'); UI.chooseV5(0); closeSheet();
      out.kept1 = S.flags.examKept; out.sch1 = V946.epAvail('scholarship');
      showEvent('v97-exam'); UI.chooseV5(0); closeSheet();
      out.kept2 = S.flags.examKept; out.sch2 = V946.epAvail('scholarship');
      /* 대회에 모든 걸 건다(2)는 시험을 안 지키므로 세지 않는다 */
      delete S.ev['v97-exam']; delete S.story['v97-exam']; S.flags.examKept = 1;
      showEvent('v97-exam'); UI.chooseV5(2); closeSheet();
      out.keptRing = S.flags.examKept; out.schRing = V946.epAvail('scholarship');
      /* 수업을 빠진 적이 있으면(S.school > 0) 장학금 조건 밖 */
      delete S.ev.scholarship; delete S.ev['v97-exam']; delete S.story['v97-exam']; S.flags.examKept = 1;
      S.school = 1; showEvent('v97-exam'); UI.chooseV5(1); closeSheet();
      out.keptBoth = S.flags.examKept; out.schSchool1 = V946.epAvail('scholarship');
      S.school = 0; out.schSchool0 = V946.epAvail('scholarship');
      return out;
    });
    assert.equal(r.before, false);
    assert.equal(r.kept1, 1);
    assert.equal(r.sch1, false);
    assert.equal(r.kept2, 2);
    assert.equal(r.sch2, true, '시험 두 번을 지키고 수업 0 → 장학금 열림');
    assert.equal(r.keptRing, 1);
    assert.equal(r.schRing, false);
    assert.equal(r.keptBoth, 2);
    assert.equal(r.schSchool1, false, '수업을 빠지면 안 열림');
    assert.equal(r.schSchool0, true);
  });
});

/* ------------------------------------------------------------------ 6. 분기 전용 17편: 억지로 열지 않고, 조건을 채우면 닿는다 */
test('v9.54-6 분기 전용 에피소드 17편: 기본 상태에선 잠김 · 원래 조건을 채우면 도달 가능(epAvail=true)', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = { base: {}, reach: {} };
      const BR = ['fatherGlove', 'hJudge', 'slump-night', 'v97-exam', 'v919-bora-2', 'v919-seoa-2', 'v919-rv-2',
        'v919-follow-co', 'v919-follow-rv', 'v919-follow-mt', 'v919-follow-lv',
        'v919-rt-study-1', 'v919-rt-study-2', 'v919-rt-survive-1', 'v919-rt-survive-2', 'v919-rt-show-1', 'v919-rt-show-2', 'v919-rt-quiet-2'];
      BR.forEach(id => { out.base[id] = V946.epAvail(id); });
      const setTend = o => { S.v97.tend = Object.assign({ study: 0, ring: 0, money: 0, show: 0, truth: 0 }, o); };
      /* 출생 특성 */
      S.fatherSports = true; S.age = 16; out.reach.fatherGlove = V946.epAvail('fatherGlove'); S.fatherSports = false;
      /* 다리 밑 노인 3번 인사 → shorthook */
      S.techs.push('shorthook'); out.reach.hJudge = V946.epAvail('hJudge'); S.techs.pop();
      /* 슬럼프 동기 40 미만 */
      const m0 = S.motiv; S.motiv = 30; out.reach['slump-night'] = V946.epAvail('slump-night'); S.motiv = m0;
      /* 학업 성향 2 + 시즌 경계(15개월) + 허락 + 무부상 */
      S.months = 15; S.age = 16; S.permission = true; S.injury = 0; setTend({ study: 2 });
      out.reach['v97-exam'] = V946.epAvail('v97-exam'); setTend({});
      /* 곁의 사람 호감 */
      const b0 = JSON.parse(JSON.stringify(S.v919.bond));
      S.v919.bond.bora = { aff: 8, met: 1, at: -99, seen: 0 }; out.reach['v919-bora-2'] = V946.epAvail('v919-bora-2');
      S.v919.bond.seoa = { aff: 10, met: 1, at: -99, seen: 0 }; out.reach['v919-seoa-2'] = V946.epAvail('v919-seoa-2');
      S.v919.bond.rv = { aff: 6, met: 1, at: -99, seen: 0 }; out.reach['v919-rv-2'] = V946.epAvail('v919-rv-2');
      S.v919.bond = b0;
      /* 톡방 답장 → 다음 달 후속 장면 */
      S.v919.chatAt = S.months - 1;
      ['co', 'rv', 'mt', 'lv'].forEach(k => { S.v919.chat[k] = 'x'; out.reach['v919-follow-' + k] = V946.epAvail('v919-follow-' + k); S.v919.chat[k] = undefined; });
      /* 길 전용 장면 */
      setTend({ study: 4 }); S.months = 9; out.reach['v919-rt-study-1'] = V946.epAvail('v919-rt-study-1');
      S.months = 18; out.reach['v919-rt-study-2'] = V946.epAvail('v919-rt-study-2');
      setTend({ money: 4 }); S.months = 9; out.reach['v919-rt-survive-1'] = V946.epAvail('v919-rt-survive-1');
      S.months = 18; out.reach['v919-rt-survive-2'] = V946.epAvail('v919-rt-survive-2');
      setTend({ show: 4 }); S.months = 12; out.reach['v919-rt-show-1'] = V946.epAvail('v919-rt-show-1');
      S.months = 20; out.reach['v919-rt-show-2'] = V946.epAvail('v919-rt-show-2');
      setTend({}); S.months = 16; out.reach['v919-rt-quiet-2'] = V946.epAvail('v919-rt-quiet-2');
      return out;
    });
    for (const [id, v] of Object.entries(r.base)) assert.equal(v, false, '기본 상태에선 잠김: ' + id);
    for (const [id, v] of Object.entries(r.reach)) assert.equal(v, true, '조건을 채우면 열림: ' + id);
  });
});

/* ------------------------------------------------------------------ 7. 스토리 화면 에피소드 목록에 실제 반영 */
test('v9.54-7 스토리 화면 2장 에피소드 목록: 오후 훈련 3·5회 → teacher·call / 알바 2회 → partTime / 시험 2회 → scholarship 이 열림으로 표시', async () => {
  await withGame(async p => {
    await boot(p);
    await p.evaluate(() => {
      S.age = 16; S.months = 15; S.injury = 0; S.fatigue = 80; S.job = false; S.school = 0; S.ev = {}; S.story = {};
      S.v946.clear['1-1'] = 1; S.v946.paid['1-1'] = 1;
      S.trainCount.parttime = 2; S.flags.examKept = 2;
      save();
      V946.epToggle(true);
      V946.open(); V946.tab(1);
    });
    await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
    await p.waitForTimeout(250);
    const a = await p.evaluate(() => {
      const row = id => { const e = document.querySelector('.v946-ep[data-v946-ep="' + id + '"]'); return e ? e.className.replace('v946-ep ', '') : null; };
      return { partTime: row('partTime'), scholarship: row('scholarship'), teacher: row('teacher'), call: row('call'), summary: document.querySelector('.v946-eps summary .rt').innerText.replace(/\s+/g, ' ').trim() };
    });
    assert.equal(a.partTime, 'open');
    assert.equal(a.scholarship, 'open');
    assert.equal(a.teacher, 'lock', '수업을 안 빠졌으니 teacher 는 잠김');
    assert.equal(a.call, 'lock');
    assert.match(a.summary, /열림/);
    /* 오후 훈련 5회 → teacher·call 열림(수업을 빠졌으니 scholarship 은 잠김) */
    await p.evaluate(() => { closeSheet(); S.school = 5; S.flags.examKept = 2; save(); V946.epToggle(true); V946.open(); V946.tab(1); });
    await p.waitForTimeout(250);
    const b = await p.evaluate(() => {
      const row = id => { const e = document.querySelector('.v946-ep[data-v946-ep="' + id + '"]'); return e ? e.className.replace('v946-ep ', '') : null; };
      return { teacher: row('teacher'), call: row('call'), scholarship: row('scholarship') };
    });
    assert.equal(b.teacher, 'open');
    assert.equal(b.call, 'open');
    assert.equal(b.scholarship, 'lock');
  });
});
