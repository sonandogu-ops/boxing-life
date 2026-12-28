// v9.14 P1 회귀 테스트 — 알바별 미니게임 · 감량 러닝 미니게임 · 첫 스파링 튜토리얼(+AUTO) · 코치 한마디 · 타격감
// 세이브(BOX96)·메인 스크립트·2D는 그대로. 화면에 실제로 있는 버튼/판정을 눌러서 확인한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch, landPunch } from './flow.mjs';

let G = null, ready = false;
async function game() {
  if (!G) {
    G = await openGame();
    await createCharacter(G.page);
  }
  return G;
}
test.after(async () => { if (G) await G.close(); });

const KIND_OK = ['deliver', 'counter', 'scrub', 'sort'];

test('알바 4종 매핑: 모든 나라 알바가 성격에 맞는 미니게임(배달·계산·설거지·분류)으로 간다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const out = { bad: [], n: 0, sample: {} };
    Object.keys(V910.routes).forEach((k) => {
      V910.routes[k].jobs.forEach((j) => {
        out.n++;
        const kind = V914.jobKind(j);
        if (['deliver', 'counter', 'scrub', 'sort'].indexOf(kind) < 0) out.bad.push(j.id + ':' + kind);
        out.sample[j.id] = kind;
      });
    });
    return out;
  });
  assert.ok(r.n >= 60, '알바 목록 ' + r.n + '개');
  assert.deepEqual(r.bad, [], '매핑 안 된 알바: ' + r.bad.join(','));
  assert.equal(r.sample.kr_flyer, 'deliver', '전단지 → 문 틈 배달');
  assert.equal(r.sample.jp_paper, 'deliver', '신문 배달 → 문 틈 배달');
  assert.equal(r.sample.kr_conv, 'counter', '편의점 → 계산대');
  assert.equal(r.sample.kr_dish, 'scrub', '설거지 → 거품 닦기');
  assert.equal(r.sample.kr_logi, 'sort', '상하차 → 분류');
});

test('알바 미니게임(v9.50 주문·서빙): 주문 6개를 모두 맞히면 팁 45% → 기본 일당 + 팁 · 피로는 그대로', async () => {
  const { page: p } = await game();
  const before = await p.evaluate(() => { closeSheet(); S.age = 16; S.ap = 3; S.injury = 0; S.money = 50000; S.fatigue = 0; S.v950.hint.serve = 1; save(); return { money: S.money, fat: S.fatigue }; });
  await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_conv'); });
  await p.waitForTimeout(250);
  const opened = await p.evaluate(() => ({
    kind: V950.job && V950.job.kind,
    items: document.querySelectorAll('[data-v950-item]').length,
    order: (document.querySelector('#v950ordern') || {}).textContent || '',
    title: (document.querySelector('.v950-jt') || {}).textContent || ''
  }));
  assert.equal(opened.kind, 'serve', '편의점 계산대 → 주문·서빙');
  assert.equal(opened.items, 4, '메뉴 버튼 4개');
  assert.ok(opened.order.length > 0, '주문표가 뜬다');
  assert.match(opened.title, /편의점 계산대/);
  await p.evaluate(() => { let g = 0; while (V950.job && !V950.job.done && g++ < 20) V950.pick(V950.job.order); });
  await p.waitForTimeout(250);
  const after = await p.evaluate(() => ({
    money: S.money, fat: S.fatigue, ap: S.ap,
    last: (function () { const l = V950.last; return { base: l.base, bonusPct: l.bonusPct, bonus: l.bonus, pay: l.pay, fat: l.fat, grade: l.grade }; })(),
    text: (document.querySelector('.overlay .sheet') || {}).innerText || ''
  }));
  assert.equal(after.last.grade, 'perfect');
  assert.ok(after.last.bonusPct >= 40 && after.last.bonusPct <= 45, '빠르게 6/6 → 팁 40~45%: ' + after.last.bonusPct);
  assert.equal(after.last.base, 29400, '편의점 일당 42,000 × 0.70');
  assert.equal(after.last.pay, 29400 + Math.round(29400 * after.last.bonusPct / 100));
  assert.equal(after.last.bonus, Math.round(29400 * after.last.bonusPct / 100));
  assert.equal(after.money - before.money, after.last.pay, '기본 일당 + 팁 정확');
  assert.equal(after.fat, before.fat + 10, '피로 14 × 0.70 = 10 (서빙은 피로 변화 없음)');
  assert.match(after.text, /기본 일당/);
  assert.match(after.text, new RegExp('팁 ' + after.last.bonusPct + '%'));
  await p.evaluate(() => { closeSheet(); });
});

test('알바 미니게임(v9.50 타이밍 작업): 세 번 다 놓치면 수당 0% · 기본 일당만 (삭감 없음)', async () => {
  const { page: p } = await game();
  const before0 = await p.evaluate(() => { closeSheet(); S.age = 18; S.ap = 3; S.injury = 0; S.money = 100000; S.fatigue = 0; S.v950.hint.timing = 1; save(); return { money: S.money, fat: S.fatigue }; });
  await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_logi'); });
  await p.waitForTimeout(250);
  const opened = await p.evaluate(() => ({ kind: V950.job && V950.job.kind, track: !!document.querySelector('.v950-track'), tap: !!document.querySelector('[data-v950-tap]'), bg: V950.job && V950.job.bg }));
  assert.equal(opened.kind, 'timing', '물류 상하차 → 타이밍 작업');
  assert.equal(opened.track, true);
  assert.equal(opened.tap, true);
  assert.match(opened.bg, /assets\/v950\/bg-warehouse\.webp$/);
  /* 3라운드를 그냥 놓친다 (2.2초씩 → MISS) */
  await p.waitForFunction(() => !!(window.V950 && V950.last && V950.last.jobId === 'kr_logi'), null, { timeout: 12000 });
  await p.waitForTimeout(150);
  const r = await p.evaluate(() => ({
    money: S.money, fat: S.fatigue, ap: S.ap,
    last: (function () { const l = V950.last; return { base: l.base, bonusPct: l.bonusPct, bonus: l.bonus, pay: l.pay, fat: l.fat, grade: l.grade, greats: l.greats }; })(),
    text: (document.querySelector('.overlay .sheet') || {}).innerText || ''
  }));
  assert.equal(r.last.grade, 'miss');
  assert.equal(r.last.greats, 0);
  assert.equal(r.last.bonusPct, 0, 'MISS 3번 → 수당 0%');
  assert.equal(r.last.pay, r.last.base, '기본 일당 39,200원 그대로');
  assert.equal(r.money - before0.money, r.last.pay);
  assert.equal(r.fat, before0.fat + 18, '피로 26 × 0.70 = 18');
  assert.equal(r.ap, 1);
  assert.match(r.text, /기본 일당/);
  await p.evaluate(() => { closeSheet(); });
});

test('알바 "간편히 하기": 미니게임을 건너뛰면 일당·피로가 그대로다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); S.ap = 3; S.injury = 0; S.money = 0; S.fatigue = 0; });
  await p.evaluate(() => { UI.v910Job('kr_flyer'); });
  await p.waitForTimeout(220);
  await p.evaluate(() => V914.api.jobSkip());
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => ({ money: S.money, fat: S.fatigue, badge: !!document.querySelector('.v914-jobgrade') }));
  assert.equal(r.money, 15400, '전단지 일당 22,000 × 0.70 = 15,400원');
  assert.equal(r.fat, 6, '피로 8 × 0.70 = 6');
  assert.equal(r.badge, false, '간편 처리는 판정 뱃지 없음');
  await p.evaluate(() => { closeSheet(); });
});

test('감량 러닝: 줄넘기 대신 러닝 페이스 미니게임이 열리고, 판정이 훈련 보너스로 이어진다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); S.ap = 3; S.injury = 0; S.fatigue = 0; S.flags.mgRest = -1; });
  await p.evaluate(() => UI.v7Run('cut'));
  await p.waitForTimeout(350);
  const open = await p.evaluate(() => ({
    title: (document.querySelector('#v914sheet .v914mg-t') || {}).textContent || '',
    line: !!document.querySelector('.v914-line'),
    track: !!document.querySelector('.v914-track'),
    pace: (document.getElementById('v914runpace') || {}).textContent || '',
    jump: !!document.querySelector('#v93stage')
  }));
  assert.match(open.title, /감량 러닝/);
  assert.equal(open.track, true, '트랙');
  assert.equal(open.line, true, '초록 스텝 라인');
  assert.match(open.pace, /PACE \d'\d\d" \/km/);
  assert.equal(open.jump, false, '줄넘기 판(v93stage)이 아니어야 함');

  // 비트가 라인(21%)에 가까울 때 실제로 탭한다 — 시트가 닫힐 때까지(최대 ~20초)
  const apBefore = await p.evaluate(() => S.ap);
  for (let i = 0; i < 620; i++) {
    const closed = await p.evaluate(() => {
      if (!document.getElementById('v914sheet')) return true;
      const bs = [...document.querySelectorAll('.v914-beat')].map(b => parseFloat(b.style.left) || 100);
      if (bs.some(x => x > 17 && x < 27)) { const b = document.getElementById('v914tap'); if (b && !b.disabled) b.click(); }
      return false;
    });
    if (closed) break;
    await p.waitForTimeout(28);
  }
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => ({
    ap: S.ap,
    badge: (document.querySelector('.v93mg-badge') || {}).textContent || '',
    text: document.body.innerText || '',
    mul: (V93.game || {}).mul || null
  }));
  assert.ok(r.ap < apBefore, 'AP 1칸 사용: ' + apBefore + ' → ' + r.ap);
  assert.match(r.badge, /미니훈련/, '훈련 결과에 미니 판정 배지: ' + r.badge);
  assert.match(r.text, /보너스 ×1\./, '러닝 판정 보너스 표시');
});

test('첫 스파링 튜토리얼: 로비에서 열리고, 3라운드 조작 안내 + AUTO 옵션이 있다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); renderHome(); });
  await p.waitForTimeout(300);
  const hasBtn = await p.evaluate(() => !!document.querySelector('.v914-tutbtn'));
  assert.equal(hasBtn, true, '로비에 첫 스파링 버튼');
  await p.evaluate(() => document.querySelector('.v914-tutbtn').click());
  await p.waitForTimeout(250);
  const sheet = await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText || '');
  assert.match(sheet, /첫 스파링/);
  assert.match(sheet, /AUTO로 보기/);
  assert.match(sheet, /3라운드/);

  const fights0 = await p.evaluate(() => (S.fights || []).length);
  await p.evaluate(() => V914.startTutorial(true));
  await p.waitForTimeout(3000);
  const r = await p.evaluate(() => ({
    tutorial: !!(M && M.tutorial),
    comp: (document.querySelector('.arena-comp') || {}).textContent || '',
    card: !!document.getElementById('v914tut'),
    auto: (document.getElementById('v914auto') || {}).textContent || '',
    flag: !!S.flags.auto,
    live: !!(window.V96 && V96.live),
    panel: !!document.querySelector('.v96-panel'),
    fights: (S.fights || []).length
  }));
  assert.equal(r.tutorial, true, '튜토리얼 시합으로 표시');
  assert.match(r.comp, /첫 스파링/, '무대 이름: ' + r.comp);
  assert.equal(r.card, true, '조작 안내 카드');
  assert.match(r.auto, /AUTO ON/, 'AUTO 옵션: ' + r.auto);
  assert.equal(r.flag, true, 'AUTO 플래그');
  assert.equal(r.live, true, '실시간 조작 시합이 돌아간다');
  assert.equal(r.panel, true, '조작 패널');
  assert.equal(r.fights, fights0, '아직 공식 전적에는 안 들어감');

  // AUTO 끄고 켜기
  const t1 = await p.evaluate(() => { V914.sparAuto(); return { flag: S.flags.auto, label: (document.getElementById('v914auto') || {}).textContent }; });
  assert.equal(t1.flag, false);
  assert.match(t1.label, /AUTO OFF/);

  // 경기 종료 → 튜토리얼 리포트 (공식 전적·상금 없음)
  const trust0 = await p.evaluate(() => S.trust);
  await p.evaluate(() => { M.result = 'win'; M.method = 'KO'; M.finished = true; finishMatch(); });
  await p.waitForTimeout(500);
  const rep = await p.evaluate(() => ({
    text: document.getElementById('app').innerText,
    tutSpar: !!(S.v914 && S.v914.tutSpar),
    fights: (S.fights || []).length,
    trust: S.trust,
    spar: S.sparCount || 0
  }));
  assert.match(rep.text, /첫 스파링 · 연습 상대/, '튜토리얼 리포트');
  assert.match(rep.text, /코치 한마디/);
  assert.equal(rep.tutSpar, true, 'S.v914.tutSpar 기록');
  assert.equal(rep.fights, fights0, '공식 전적 그대로');
  assert.ok(rep.trust > trust0, '관장님 신뢰 상승: ' + trust0 + ' → ' + rep.trust);
  assert.ok(rep.spar >= 1, '스파링 횟수 기록');

  await p.evaluate(() => V914.tutDone());
  await p.waitForTimeout(400);
  const lobby = await p.evaluate(() => ({ view: G2.view, btn: !!document.querySelector('.v914-tutbtn') }));
  assert.equal(lobby.view, 'game', '로비 복귀');
  assert.equal(lobby.btn, false, '끝난 뒤엔 로비 버튼이 사라진다');
});

test('코치 한마디 확장: 승/패 · KO/판정 · 경기 내용에 맞는 대사가 나온다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = M;
    const mk = (o) => Object.assign({
      opp: { name: '상대', rec: { w: 0, l: 0 } }, level: 1, stage: 1, maxStage: 1, round: 3,
      result: 'win', method: '만장일치 판정', judgeSum: [[30, 27], [29, 28], [30, 27]], judge: [1, 1, 1],
      stats: { landed: 20, thrown: 30, oppLanded: 8, oppThrown: 30, kd: 0 }, perfect: 3, good: 8, miss: 5,
      bestCombo: 3, readWins: 0, reads: 0, special: 0, hpLog: { me: [80, 60, 50], opp: [70, 40, 20] }, alive: true
    }, o);
    const out = {};
    M = mk({}); out.win = { sit: V914.coachSituation(), line: coachLineV5(true) };
    M = mk({ result: 'win', method: 'KO', stats: { landed: 9, thrown: 14, oppLanded: 12, oppThrown: 20, kd: 2 } });
    out.ko = { sit: V914.coachSituation(), line: coachLineV5(true), pool: V914.coachPool('ko-win') };
    M = mk({ result: 'loss', method: '판정' }); out.loss = { sit: V914.coachSituation(), line: coachLineV5(false) };
    M = mk({ result: 'loss', method: 'KO', myHp: 0 }); out.koloss = { sit: V914.coachSituation(), line: coachLineV5(false) };
    M = keep;
    return out;
  });
  assert.equal(r.win.sit, 'win');
  assert.ok(r.win.line.length > 8, '승리 대사: ' + r.win.line);
  assert.equal(r.ko.sit, 'ko-win');
  assert.ok(r.ko.line.length > 8);
  assert.equal(r.loss.sit, 'loss');
  assert.equal(r.koloss.sit, 'ko-loss');
  assert.equal(r.ko.pool.length >= 3, true, 'KO승 전용 대사 풀');
});

test('타격감 보강: 강타에 임팩트 파문·카메라 킥, 큰 데미지 숫자, 가드 손맛', async () => {
  const { page: p } = await game();
  await goToLiveMatch(p);
  await p.waitForTimeout(400);
  await p.evaluate(() => { const R = V96.R; if (R) { R.op.stunT = 0; R.op.cd = R.w + 1.2; } });
  const before = await p.evaluate(() => V914.api.fx());
  const h0 = await p.evaluate(() => V99FX._debug().stats.hits);
  await landPunch(p, 'k');
  await p.waitForFunction((n) => V99FX._debug().stats.hits > n, h0, { timeout: 3000 });
  await p.waitForTimeout(60);
  const hit = await p.evaluate(() => ({
    fx: V914.api.fx(),
    shock: !!document.querySelector('.v914-shock'),
    kick: document.getElementById('stage').classList.contains('v914-kick'),
    canvases: document.querySelectorAll('#stage canvas').length,
    fxcv: !!document.querySelector('#stage canvas.v931-fxcv')
  }));
  assert.ok(hit.fx.heavy > before.heavy, '강타 카운트: ' + before.heavy + ' → ' + hit.fx.heavy);
  assert.equal(hit.shock, true, '임팩트 파문');
  assert.equal(hit.kick, true, '카메라 킥');
  /* v9.31: 아크·충격파·스파크를 그리는 전용 캔버스 1장 추가 (v98 파티클 + v99 스미어 + v931 fx) */
  assert.equal(hit.canvases, 3, '캔버스 3장(v98·v99·v931 fx)만');
  assert.equal(hit.fxcv, true, 'v9.31 이펙트 캔버스 재사용');

  // 가드 손맛 — 막았을 때 파문이 뜨고 카운트가 오른다
  const g0 = await p.evaluate(() => V914.api.fx().block + V914.api.fx().guard);
  await p.evaluate(() => { try { popText(document.getElementById('stage'), '막았다', 'sm', 32, 26); } catch (e) { } });
  await p.waitForTimeout(80);
  const g1 = await p.evaluate(() => ({ n: V914.api.fx().block + V914.api.fx().guard, ring: !!document.querySelector('.v914-guard') }));
  assert.ok(g1.n > g0, '가드 피드백 카운트');
  assert.equal(g1.ring, true, '가드 파문');

  // 큰 데미지 숫자는 sm(18px)이 아니라 기본(27px)으로
  const big = await p.evaluate(() => {
    const b0 = V914.api.fx().big;
    popText(document.getElementById('stage'), '-14', 'sm', 64, 60);
    const pops = [...document.querySelectorAll('#stage .pop')];
    const last = pops[pops.length - 1];
    return { before: b0, after: V914.api.fx().big, cls: last ? last.className : '' };
  });
  assert.ok(big.after > big.before, '큰 데미지 카운트');
  assert.ok(!/sm/.test(big.cls), '12 이상 데미지는 큰 글씨: ' + big.cls);
  await p.waitForTimeout(300);
});

test('세이브 호환: v9.14 필드는 옛 세이브에 없으면 만들고, 저장 형식(BOX96)은 그대로다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    delete S.v914;
    ensureState(S);
    const madeAuto = !!S.v914;
    S.v914.tutSpar = 1;
    save();
    const raw = window.localStorage.getItem('boxing-life.save.v1');
    const parsed = JSON.parse(raw);
    return {
      madeAuto, hasKey: !!raw, v914: parsed.v914 || null,
      saveKeys: Object.keys(parsed).length
    };
  });
  assert.equal(r.madeAuto, true, '옛 세이브에 S.v914 를 만든다');
  assert.equal(r.hasKey, true, '세이브 키 그대로');
  assert.equal(r.v914 && r.v914.tutSpar, 1, 'v914 기록이 저장에 남는다');
  assert.ok(r.saveKeys > 10, '세이브 필드 수: ' + r.saveKeys);
});
