// v9.19 — P3. 선택에 따른 이야기 (순수 2D)
//  (1) 복싱 톡방 답장이 사람별·갈래별로 갈라지고, 즉시 답장 → 다음 달 후속 대사 → 후속 장면 → 루트로 이어진다
//  (2) 후속 장면은 고른 답에 따라 글·선택지가 달라진다
//  (3) 선수 카드에 루트 힌트가 보이고, 5개 루트마다 전용 장면이 2개씩 있으며 서로 배타적이다
//  (4) 김보라·윤서아·서도현이 실제 장면·대화로 나오고, 학생 시기에는 우정으로만 천천히 오른다
//  (5) 주요 기로(유혹·도발·진로·첫 승패 등)에 '선택의 여운' 한 단락이 남는다
//  (6) BOX96 세이브 호환: S.v919 는 없으면 만들고, 저장 형식·체크섬은 그대로다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

async function withGame(fn, opts = {}) {
  const g = await openGame(opts);
  try {
    return await fn(g.page, g);
  } finally { await g.close(); }
}

/* ------------------------------------------------------------------ (1) 채팅 분기 */
test('v9.19-1 톡방 답장이 사람별로 갈라지고, 답에 따라 즉시 답장·후속 예약·루트가 달라진다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);

    const r = await p.evaluate(() => {
      const put = (k, t) => { S.v97.talk = [{ k: k, w: '', t: t, n: S.months }]; S.v97.talkNew = 1; S.v919.chatDone = -99; };
      const out = {};
      /* 사람별 선택지가 다르다 */
      out.sets = {};
      ['co', 'rv', 'mt', 'lv'].forEach(function (k) {
        put(k, '테스트 메시지');
        out.sets[k] = V919.options().map(o => o.label);
      });
      /* 관장님: 갈래마다 답장이 다르다 */
      put('co', '오늘 진 건 기록이다');
      UI.v97Talk();
      out.domOpts = [...document.querySelectorAll('[data-v919-opt]')].map(b => b.getAttribute('data-v919-opt'));
      out.before = { truth: S.v97.tend.truth, ring: S.v97.tend.ring, show: S.v97.tend.show };
      UI.v919Reply(0);
      out.a = { chat: JSON.parse(JSON.stringify(S.v919.chat)), tend: JSON.parse(JSON.stringify(S.v97.tend)),
        back: S.v97.talk[S.v97.talk.length - 1].t, later: S.v919.later.map(x => x.k), done: S.v919.chatDone,
        res: (document.querySelector('[data-v919-res] .t') || {}).textContent || '',
        optsNow: V919.options().length };
      /* 같은 달에 또 답하지 못한다 */
      closeSheet();
      put('co', '한 번 더');
      S.v919.chatDone = S.months;              /* 이번 달 답장 완료 상태 유지 */
      out.blocked = V919.options().length;
      /* 다음 달 새 메시지가 오면 다시 답할 수 있다 */
      S.months += 1; S.v97.talk.push({ k: 'co', w: '관장님', t: '내일 아침 나와라', n: S.months });
      out.next = V919.options().length;
      /* 다른 갈래는 다른 답장·다른 성향 */
      S.v919.chatDone = -99; S.v97.tend = { study: 0, ring: 0, money: 0, show: 0, truth: 0 };
      put('co', '오늘 진 건 기록이다'); S.v919.chatDone = -99;
      UI.v919Reply(2);
      out.b = { chat: JSON.parse(JSON.stringify(S.v919.chat)), tend: JSON.parse(JSON.stringify(S.v97.tend)),
        back: S.v97.talk[S.v97.talk.length - 1].t, res: (document.querySelector('[data-v919-res] .t') || {}).textContent || '' };
      closeSheet();
      return out;
    });

    const co = r.sets.co.join('|');
    for (const k of ['rv', 'mt', 'lv']) {
      assert.notEqual(r.sets[k].join('|'), co, k + ' 답장 선택지가 관장님과 다르다: ' + r.sets[k].join(' / '));
      assert.equal(r.sets[k].length, 3, k + ' 선택지 3개');
    }
    assert.deepEqual(r.domOpts, ['honest', 'brave', 'joke'], '화면에 갈래 id가 붙은 선택지 3개');
    assert.equal(r.a.chat.co, 'honest', '고른 갈래가 기록된다');
    assert.equal(r.a.tend.truth, r.before.truth + 1, '정직 성향 +1 (루트 기울기)');
    assert.match(r.a.res, /다음 달/, '결과 안내에 후속 예고');
    assert.deepEqual(r.a.later, ['co'], '다음 달 후속 대사 예약');
    assert.equal(r.a.done, 0, '답한 달 기록');
    assert.equal(r.a.optsNow, 0, '같은 달에는 다시 답하지 않는다');
    assert.equal(r.blocked, 0, '같은 달 재답장 차단');
    assert.equal(r.next, 3, '다음 달 새 메시지에는 다시 답할 수 있다');
    assert.equal(r.b.chat.co, 'joke');
    assert.equal(r.b.tend.show, 1, '농담은 쇼맨십 +1');
    assert.notEqual(r.a.back, r.b.back, '갈래마다 즉시 답장이 다르다');
    assert.match(r.a.back, /재활/, '솔직하게 → 재활 루틴 답장');
    assert.match(r.b.back, /농담|단체/, '농담 → 단체 채팅방 답장');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (2) 후속 장면 */
test('v9.19-2 후속 장면은 고른 답에 따라 글과 선택지가 달라진다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const out = {};
      S.months = 6;
      const open = (k, id) => {
        S.v919.chat[k] = id; S.v919.chatAt = 5; S.months = 6;
        delete S.ev['v919-follow-' + k];
        const ev = EVENTS.find(e => e.id === 'v919-follow-' + k);
        const cond = ev.cond();
        showEvent('v919-follow-' + k);
        const t = (document.querySelector('.sheet .bub') || {}).textContent || '';
        const full = (document.querySelector('.sheet') || {}).innerText || '';
        const ch = [...document.querySelectorAll('.sheet .choice')].map(b => b.textContent);
        closeSheet();
        return { cond: cond, text: t, full: full, choices: ch };
      };
      out.honest = open('co', 'honest');
      out.joke = open('co', 'joke');
      out.mt = open('mt', 'rest');
      out.rv = open('rv', 'cool');
      /* 한 번 본 장면은 다시 큐에 오지 않는다 */
      out.repeat = (function () { S.v919.chat.co = 'honest'; S.months = 9; const ev = EVENTS.find(e => e.id === 'v919-follow-co'); return ev.cond(); })();
      /* 후속 대사(다음 달 메시지)가 실제로 도착한다 */
      S.months = 10; S.ap = 0;
      S.v919.later = [{ k: 'co', at: S.months, t: '다음 달 후속 대사 테스트' }];
      const n0 = S.v97.talk.length;
      endMonth();
      out.later = { pushed: S.v97.talk.length > n0 ? S.v97.talk[S.v97.talk.length - 1].t : '', left: S.v919.later.length, months: S.months };
      closeSheet();
      return out;
    });
    assert.equal(r.honest.cond, true, '답장 다음 달에 후속 장면이 열린다');
    assert.notEqual(r.honest.text, r.joke.text, '갈래마다 장면 글이 다르다');
    assert.notEqual(r.honest.choices.join('|'), r.joke.choices.join('|'), '갈래마다 선택지가 다르다');
    assert.match(r.honest.choices.join(' '), /재활/, '솔직한 답 → 재활 루틴 선택지');
    assert.match(r.joke.choices.join(' '), /회식/, '농담 → 회식 선택지');
    assert.match(r.mt.full, /김밥/, '민수 · 쉬는 쪽 장면');
    assert.match(r.rv.full, /영상/, '서도현 · 웃어넘긴 답의 장면');
    assert.equal(r.repeat, false, '같은 후속 장면이 반복되지 않는다');
    assert.match(r.later.pushed, /다음 달 후속 대사/, '예약한 후속 대사가 다음 달에 도착한다');
    assert.equal(r.later.left, 0, '도착하면 예약은 지워진다');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (3) 루트 힌트 · 전용 장면 */
test('v9.19-3 선수 카드에 루트 힌트가 보이고, 루트마다 전용 장면 2개가 서로 배타적이다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    await p.evaluate(() => { S.v97.tend = { study: 1, ring: 0, money: 0, show: 0, truth: 0 }; UI.go('player'); });
    await p.waitForTimeout(500);
    const dom = await p.evaluate(() => {
      const box = document.querySelector('[data-v919-route]');
      const shown = document.querySelector('.v97rt-b b');
      return {
        has: !!box,
        attr: box && box.getAttribute('data-v919-route'),
        now: V919.routeNow(),
        meta: V919.routeMeta().n,
        shown: shown && shown.textContent,
        text: box ? box.innerText : '',
        chips: box ? [...box.querySelectorAll('.v919-route-chips span')].map(s => s.textContent) : []
      };
    });
    assert.equal(dom.has, true, '선수 카드에 루트 힌트 블록이 있다');
    assert.equal(dom.attr, dom.now, '힌트가 지금 루트를 가리킨다');
    assert.equal(dom.shown, dom.meta, 'v9.7이 보여 주는 루트 이름과 같은 값: ' + dom.shown + ' / ' + dom.meta);
    assert.match(dom.text, /이 길은 이렇게 정해져요/, '어떤 선택으로 정해지는지 설명');
    assert.match(dom.text, /가장 가까운 다른 길/, '다른 길로 기우는 힌트');
    assert.match(dom.text, /전용 장면/, '루트 전용 장면 진행도');
    assert.equal(dom.chips.length, 5, '성향 5축');

    const r = await p.evaluate(() => {
      const out = { per: {}, cross: [] };
      const routes = ['allin', 'study', 'survive', 'show', 'quiet'];
      const set = (rid) => {
        S.v97.tend = { study: 0, ring: 0, money: 0, show: 0, truth: 0 };
        S.wins = 0; S.fans = 0; S.job = false; S.independent = false; S.techs = []; S.age = 16; S.months = 60; S.stage = 'youth';
        if (rid === 'allin') S.v97.tend.ring = 6;
        if (rid === 'study') S.v97.tend.study = 6;
        if (rid === 'survive') S.v97.tend.money = 6;
        if (rid === 'show') S.v97.tend.show = 6;
      };
      const evs = V919.routeEvents();
      routes.forEach(function (rid) {
        set(rid);
        const own = evs[rid].map(id => { const e = EVENTS.find(x => x.id === id); return { id: id, on: e.cond() }; });
        out.per[rid] = { now: V919.routeNow(), ids: evs[rid].slice(), own: own };
        routes.forEach(function (other) {
          if (other === rid) return;
          evs[other].forEach(function (id) {
            const e = EVENTS.find(x => x.id === id);
            if (e.cond()) out.cross.push(rid + '→' + id);
          });
        });
      });
      /* 전용 장면 진행도 표시 */
      set('allin');
      const one = evs.allin[0];
      S.ev[one] = true;
      out.progress = V919.routeHintHTML();
      delete S.ev[one];
      return out;
    });
    for (const rid of ['allin', 'study', 'survive', 'show', 'quiet']) {
      assert.equal(r.per[rid].now, rid, rid + ' 루트 계산');
      assert.equal(r.per[rid].ids.length, 2, rid + ' 전용 장면 2개');
      assert.ok(r.per[rid].own.every(x => x.on === true), rid + ' 전용 장면 조건: ' + JSON.stringify(r.per[rid].own));
    }
    assert.deepEqual(r.cross, [], '다른 루트의 전용 장면은 열리지 않는다');
    assert.match(r.progress, /1 \/ 2/, '한 장면을 보면 1 / 2로 표시');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (4) 곁의 사람들 */
test('v9.19-4 김보라·윤서아가 실제 장면·대화로 나오고, 학생 시기에는 우정으로만 천천히 오른다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const out = {};
      S.age = 16; S.months = 8;
      const bora = EVENTS.find(e => e.id === 'v919-bora-1');
      out.cond = bora.cond();
      showEvent('v919-bora-1');
      out.text = (document.querySelector('.sheet .bub') || {}).textContent || '';
      out.choices = [...document.querySelectorAll('.sheet .choice')].map(b => b.textContent);
      UI.chooseV5(0);
      out.after = (document.querySelector('[data-v919-after] .t') || {}).textContent || '';
      out.met = S.v97.met.slice();
      out.aff1 = V919.bond('bora').aff;
      out.confessSchool = V919.canConfess('bora');
      closeSheet();

      /* 윤서아 */
      S.months = 9;
      const seoa = EVENTS.find(e => e.id === 'v919-seoa-1');
      out.seoaCond = seoa.cond();
      showEvent('v919-seoa-1');
      out.seoaText = (document.querySelector('.sheet .bub') || {}).textContent || '';
      UI.chooseV5(0);
      out.seoaAff = V919.bond('seoa').aff;
      closeSheet();

      /* 한 달에 한 번, 한 칸씩만 */
      S.months = 10;
      UI.v919Bond();
      out.sheet = (document.querySelector('.sheet') || {}).innerText || '';
      UI.v919TalkTo('bora');
      out.scene = (document.querySelector('.v919-scene .who b') || {}).textContent || '';
      const a0 = V919.bond('bora').aff;
      UI.v919TalkPick('bora', 0);
      out.gain = V919.bond('bora').aff - a0;
      try { UI.v919TalkTo('bora'); } catch (e) { }      /* 같은 달 두 번째는 막힌다 */
      out.sameMonthGain = V919.bond('bora').aff;
      out.monthTag = V919.bond('bora').at;
      closeSheet();

      /* 성인 + 충분히 가까우면 마음을 전할 수 있다 */
      S.age = 20; S.stage = 'adult'; S.months = 30;
      V919.bond('bora').aff = 45; V919.bond('bora').at = -99;
      out.confessAdult = V919.canConfess('bora');
      UI.v919Confess('bora');
      out.love = S.love && S.love.id;
      closeSheet();

      /* 서도현(라이벌)은 존중으로만 오른다 */
      const rv = EVENTS.find(e => e.id === 'v919-rv-1');
      const rvs = rivalState(); rvs.meets = 2;
      out.rvCond = rv.cond();
      showEvent('v919-rv-1');
      out.rvChoices = [...document.querySelectorAll('.sheet .choice')].map(b => b.textContent);
      UI.chooseV5(1);
      out.rvBond = JSON.parse(JSON.stringify(V919.bond('rv')));
      out.rvLabel = V919.bondLabel('rv');
      out.rvConfess = V919.canConfess('rv');
      closeSheet();
      return out;
    });
    assert.equal(r.cond, true, '학생 시기 김보라 만남 장면이 열린다');
    assert.match(r.text, /과자/, '장면 글');
    assert.equal(r.choices.length, 3, '선택지 3개');
    assert.ok(r.after.length > 5, '선택 뒤 여운 한 단락');
    assert.ok(r.met.includes('bora'), '인연 도감(만난 사람)에 들어간다');
    assert.ok(r.aff1 > 0 && r.aff1 <= 10, '한 번에 조금만 오른다: ' + r.aff1);
    assert.equal(r.confessSchool, false, '학생 시기에는 마음을 전할 수 없다');
    assert.doesNotMatch(r.text + r.choices.join(' '), /연인|고백|키스|사랑|입맞춤|데이트/, '학생 시기 장면은 연애 묘사가 없다');
    assert.equal(r.seoaCond, true, '윤서아 장면이 열린다');
    assert.match(r.seoaText, /물병/);
    assert.ok(r.seoaAff > 0 && r.seoaAff <= 10);
    assert.match(r.sheet, /곁의 사람들/, '인연 화면에 곁의 사람들 패널');
    assert.equal(r.scene, '김보라', '대화창에 그 사람이 나온다');
    assert.ok(r.gain > 0 && r.gain <= 8, '성격에 맞는 말로 한 칸(≤8): ' + r.gain);
    assert.equal(r.sameMonthGain, r.aff1 + r.gain, '같은 달에 또 오르지 않는다');
    assert.equal(r.monthTag, 10, '이야기한 달을 기록');
    assert.equal(r.confessAdult, true, '성인이면 마음을 전할 수 있다');
    assert.equal(r.love, 'bora', '마음을 전하면 곁의 사람이 된다');
    assert.equal(r.rvCond, true, '라이벌 장면도 열린다');
    assert.equal(r.rvChoices.length, 3);
    assert.ok(r.rvBond.aff > 0, '라이벌 존중이 오른다');
    assert.match(r.rvLabel, /라이벌/, '라이벌은 연인이 아니라 존중으로 표시');
    assert.equal(r.rvConfess, false, '라이벌에게 마음을 전하지 않는다');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (5) 선택의 여운 */
test('v9.19-5 유혹·도발·시험·첫 승패 같은 기로에 선택의 여운이 남는다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const out = {};
      const pick = (id, i) => {
        delete S.ev[id];
        showEvent(id);
        const before = (document.querySelector('.sheet .body') || {}).textContent || '';
        UI.chooseV5(i);
        const after = (document.querySelector('[data-v919-after] .t') || {}).textContent || '';
        closeSheet();
        return { before: before, after: after };
      };
      out.exam0 = pick('exam', 0);
      out.exam1 = pick('exam', 1);
      out.night0 = pick('v97-night', 0);
      out.night2 = pick('v97-night', 2);
      out.seo0 = pick('seo-meet', 0);
      out.allin0 = pick('v97-allin', 0);
      out.mic2 = pick('v97-mic', 2);
      /* 첫 승 · 첫 패 */
      S.months = 6;
      S.fights = [{ m: 1, result: '승', method: '판정' }];
      delete S.ev['v919-first'];
      const ev = EVENTS.find(e => e.id === 'v919-first');
      out.firstWinCond = ev.cond();
      showEvent('v919-first');
      out.firstWinText = (document.querySelector('.sheet .bub') || {}).textContent || '';
      out.firstWinChoices = [...document.querySelectorAll('.sheet .choice')].map(b => b.textContent);
      UI.chooseV5(0);
      out.firstWinAfter = (document.querySelector('[data-v919-after] .t') || {}).textContent || '';
      closeSheet();
      S.fights = [{ m: 1, result: '패', method: 'KO' }];
      delete S.ev['v919-first'];
      showEvent('v919-first');
      out.firstLoseText = (document.querySelector('.sheet .bub') || {}).textContent || '';
      out.firstLoseChoices = [...document.querySelectorAll('.sheet .choice')].map(b => b.textContent);
      closeSheet();
      return out;
    });
    assert.ok(r.exam0.after.length > 5 && r.exam1.after.length > 5, '시험/대회 양쪽에 여운');
    assert.notEqual(r.exam0.after, r.exam1.after, '고른 답마다 다른 여운');
    assert.match(r.night0.after, /봉투/, '유혹 수락의 여운');
    assert.match(r.night2.after, /계단/, '유혹 거절의 여운');
    assert.match(r.seo0.after, /손바닥|땀/, '라이벌 도발의 여운');
    assert.match(r.allin0.after, /체육관|방과 후/, '진로 선택의 여운');
    assert.match(r.mic2.after, /관장님/, '인터뷰 선택의 여운');
    assert.equal(r.firstWinCond, true, '첫 경기 뒤 장면');
    assert.match(r.firstWinText, /이겼다/, '첫 승 글');
    assert.match(r.firstLoseText, /졌다/, '첫 패 글');
    assert.notEqual(r.firstWinChoices.join('|'), r.firstLoseChoices.join('|'), '승/패에 따라 선택지가 다르다');
    assert.ok(r.firstWinAfter.length > 5, '첫 승에도 여운');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ (6) BOX96 호환 */
test('v9.19-6 S.v919 는 옛 세이브에 없으면 만들고, BOX96 저장 형식·체크섬은 그대로다', async () => {
  await withGame(async (p, g) => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const out = {};
      /* 1) 칸이 없으면 만든다 + 두 번 불러도 같은 객체 (멱등) */
      delete S.v919;
      ensureState(S);
      const first = S.v919;
      out.made = !!first;
      out.shape = { chat: typeof first.chat, later: Array.isArray(first.later), bonds: Object.keys(first.bond).sort() };
      ensureState(S);
      out.idempotent = (S.v919 === first);
      /* 2) 옛 세이브(v97·v919 없음)도 열린다 */
      const st = JSON.parse(JSON.stringify(S));
      delete st.v919; delete st.v97; delete st.v914; delete st.birth;
      const back = ensureState(st);
      out.old = { v919: !!(back.v919 && back.v919.bond && back.v919.bond.bora), v97tend: !!(back.v97 && back.v97.tend), birth: back.birth === null };
      /* 3) 새 값이 저장되고 코드(BOX96)로 나간다 */
      S.v919.chat.co = 'honest';
      V919.bond('bora').aff = 12; V919.bond('bora').met = 1;
      save();
      const raw = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
      out.saved = raw.v919 && raw.v919.chat && raw.v919.chat.co;
      out.saveKeys = Object.keys(raw).length;
      return out;
    });
    assert.equal(r.made, true, '옛 세이브에 S.v919 를 만든다');
    assert.equal(r.shape.chat, 'object');
    assert.equal(r.shape.later, true);
    assert.deepEqual(r.shape.bonds, ['bora', 'mv', 'rv', 'seoa'], '곁의 사람 4명 칸');
    assert.equal(r.idempotent, true, 'ensureState 는 멱등');
    assert.equal(r.old.v919, true, 'v9.7 이전 세이브에도 v919 칸이 생긴다');
    assert.equal(r.old.v97tend, true, 'v97 성향 칸도 함께 채워진다');
    assert.equal(r.old.birth, true, 'birth 는 null 로 채운다(기존 규칙)');
    assert.equal(r.saved, 'honest', '고른 갈래가 세이브에 남는다');
    assert.ok(r.saveKeys > 10, '세이브 필드 수: ' + r.saveKeys);

    /* 4) 실제 BOX96 코드 왕복 */
    const code = await p.evaluate(async () => {
      UI.v96CodeSheet();
      return document.getElementById('v96out').value;
    });
    assert.match(code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/, 'BOX96 접두사·체크섬 형식 그대로');
    assert.doesNotMatch(code, /v919/, '본문은 인코딩되어 평문으로 새지 않는다');
    const dec = await p.evaluate(async (c) => {
      const d = window.BoxCodec ? BoxCodec.decode(c, { strict: true }) : null;
      return d ? { keys: d.keys, body: d.data['boxing-life.save.v1'] || '' } : null;
    }, code);
    if (dec) {
      assert.equal(dec.keys, 8, 'CODE_KEYS 8개 그대로');
      assert.match(dec.body, /"v919"/, '복원한 세이브 본문에 v919 가 들어 있다');
    }
    assert.deepEqual(g.errors, []);
  });
});
