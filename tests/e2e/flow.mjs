// 헤드리스 플레이 헬퍼 — 첫 화면 → 캐릭터 생성 → 로비 → 첫 대회 시합
// 게임 코드는 건드리지 않고, 화면에 보이는 버튼(onclick)을 실제로 눌러서 진행한다.
import { createRequire } from 'node:module';
import { startStaticServer } from '../../tools/static-server.mjs';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

/** 정적 서버 + 브라우저 + 페이지. 콘솔 에러·페이지 에러·4xx 응답을 모은다. */
export async function openGame({ root = '.', page = 'index.html', viewport = { width: 390, height: 844 }, deviceScaleFactor = 1, reducedMotion = 'no-preference', isMobile = false, hasTouch = false, init } = {}) {
  const server = await startStaticServer(root, 0);
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport, deviceScaleFactor, reducedMotion, isMobile, hasTouch });
  if (init) await context.addInitScript(init);
  const p = await context.newPage();
  const errors = [];
  const bad = [];
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.goto(`${server.url}/${page}`, { waitUntil: 'networkidle' });
  return {
    page: p, browser, server, errors, bad,
    async close() { await browser.close(); await server.close(); }
  };
}

/** 첫 출발(결과) 단계 — v9.48: 문항 4개를 답한 직후(8/9)에 뜬다.
 *  나라·도시·소득 분위를 정해 두고 '이 출발로 시작' (기본: 대한민국 목포 6분위 = 옛 기본값) */
export async function birthStep(p, { country = 'KOR', city = '목포', dec = 6 } = {}) {
  await p.waitForTimeout(250);
  const view = await p.evaluate(() => window.G2 && G2.view);
  if (view !== 'birth') throw new Error('첫 출발 화면이 뜨지 않음 (view=' + view + ')');
  const set = await p.evaluate(({ country, city, dec }) => {
    if (!window.UI || !UI.birthDirect) return false;
    return !!UI.birthDirect(country, city, dec);
  }, { country, city, dec });
  if (!set) throw new Error('첫 출발 화면이 뜨지 않음 (view=' + view + ')');
  await p.waitForTimeout(150);
  if (!(await press(p, 'UI.birthStart()'))) throw new Error('출발 확정 버튼을 찾지 못함');
}

export const visible = (p) => p.$$eval('[onclick]', els => [...new Set(els.filter(e => {
  const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
  return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.disabled;
}).map(e => e.getAttribute('onclick')))]);

export const press = (p, oc) => p.evaluate(oc => {
  const el = [...document.querySelectorAll('[onclick]')].reverse()
    .find(e => e.getAttribute('onclick') === oc && e.getBoundingClientRect().width > 0 && !e.disabled);
  if (el) { el.click(); return true; }
  return false;
}, oc);

/** 첫 체육관(9/9) 선택 → 오프닝 컷신 → 로비 */
export async function finishGym(p, { gym = 'daeseong', keepIntro = false } = {}) {
  await p.waitForTimeout(250);
  if (!(await press(p, `UI.pickGym('${gym}')`))) throw new Error("생성 단계 버튼을 찾지 못함: UI.pickGym('" + gym + "')");
  for (let i = 0; i < 16; i++) {
    await p.waitForTimeout(300);
    const v = await visible(p);
    if (v.includes('UI.cineEnd()')) { await press(p, 'UI.cineEnd()'); break; }
    if (v.includes('UI.cineNext()')) await press(p, 'UI.cineNext()');
  }
  await p.waitForTimeout(500);
  const view = await p.evaluate(() => window.G2 && G2.view);
  if (view !== 'game') throw new Error('로비에 도착하지 못함: view=' + view);
  if (!keepIntro) await settleLobby(p);
}

/** 첫 화면에서 '시작하기' → 내 선수 만들기(1/9) → 사진 → 특성 → 질문 4개 → 첫 출발 결과(8/9) → 첫 체육관(9/9) → 오프닝 컷신까지 */
export async function createCharacter(p, { onStep, birth = {}, keepIntro = false } = {}) {
  await p.click('text=시작하기');
  await p.waitForTimeout(400);
  if (onStep) await onStep('create');
  await completeCreate(p, { keepIntro, birth, onStep });
}

/** 내 선수 만들기(1/9)부터 이름 → 사진 → 특성 → 질문 4개 → 첫 출발(문항 결과) → 첫 체육관 → 오프닝 컷신 */
export async function completeCreate(p, { keepIntro = false, birth = {}, onStep } = {}) {
  const steps = ["UI.saveName()", "UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()",
    "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)"];
  for (const oc of steps) {
    await p.waitForTimeout(300);
    if (!(await press(p, oc))) throw new Error('생성 단계 버튼을 찾지 못함: ' + oc);
  }
  if (onStep) await onStep('birth');
  await birthStep(p, birth);
  await finishGym(p, { keepIntro });
}

/** v9.40 — 미니게임·시합 1장 가이드는 이미 본 것으로 · 레벨업 보상도 멈춰, 다른 층의 돈·SP 계산만 보게 한다 (둘 다 v940.test.mjs 가 본다) */
export const seenGuides = p => p.evaluate(() => { if (window.V940 && S) { V940.GUIDES.forEach(k => { V940.state().guides[k] = 1; }); S.v940.paid = 99; save(); } });

/** v9.38 — 새 인생 첫 로비의 3스텝 안내를 건너뛰고 첫 면담까지 마쳐 평범한 로비로 만든다 */
export async function settleLobby(p) {
  await seenGuides(p);
  if (!(await p.evaluate(() => !!(window.V938 && S && S.v938 && S.v938.onboarded && !S.v938.tutDone)))) return;
  await p.waitForSelector('.v938-tut', { state: 'attached', timeout: 5000 });
  await press(p, 'UI.v938TutSkip()');
  await p.waitForSelector('[data-v938-cut="interview"]', { timeout: 5000 });
  /* v9.46b — 한 턴씩 탭으로 넘기므로 선택지는 'pick' 턴에서야 DOM 에 생긴다. 선택·종료는 직접 부른다 */
  await p.evaluate(() => { UI.v938Cut(2); UI.v938CutEnd(); });
}

const SKIP = /v9Bgm|sound|help|v7Menu|openAPInfo|openMoney|go\('|v7Talk|v93Chapters|v7Mission|openMatchDetail|v7CoachClose|v7CoachGo|replay|Gallery|Cards|Hall|v938Tut/;
const PRI = [
  /weighPick\('sauna'\)/, /weighDone/, /v94ScoutSkip/,
  /chooseV5\(0\)|pickAnswer\(0\)/,
  /v938Cut\(0\)|v938CutEnd/,
  /cineNext|cineEnd|finishSummary|closeSheet|v93AfterMonth/,
  /advance/,
  /* v9.45 — [다음 진행] 없이: 훈련 탭 → 활동 → 결과 닫기 → 5칸을 다 쓰면 저절로 월말 결산 */
  /^UI\.afterAction\(\)$/, /v93MiniQuit/, /V926\.skipTrainGame\(\)/, /V914\.skipRun\(\)/, /V914\.skipJob\(\)/, /UI\.v7Run\(/, /UI\.v8TrainTab\('rest'\)/, /pickTraining\(\)/
];

/** v9.46a — 달 흐름의 스토리 자동 삽입이 꺼졌으니, 허락(S.permission)은 스토리 모드에서 받는다.
 *  v9.47a — CH.1 이 10스테이지(1-2 ~ 1-10 관장님 시험 spar×1)로 늘어 1-1 다음부터 차례로 깨고,
 *  2-1 식탁 위의 동의서에서 '당당하게 말하기'(0)로 도장을 받는다. */
export async function storyPermit(p) {
  await p.evaluate(() => {
    if (!window.S || S.permission || !window.V946) return;
    const V = V946;
    const st = id => V.state(V.stages.find(s => s.id === id));
    const cut = (id, i) => { if (V.tap(id)) { UI.v938Cut(i); UI.v938CutEnd(); } };
    const ev = (id, i) => { if (V.tap(id)) { UI.chooseV5(i); UI.closeSheet(); } };
    try { closeSheet(); v7CloseAllScenes(); } catch (e) { }
    V.ensure(S);
    /* 1-10 관장님 시험은 자유 육성 스파링 1회(S.sparCount)로 완료된다 → 스파링을 한 번 한 것으로 둔다 */
    if (st('1-10') !== 'done' && !(S.sparCount > 0)) { S.sparCount = 1; V.sync(false); save(); }
    for (let n = 0; n < 24 && !S.permission; n++) {
      const stg = V.stages.find(x => (x.kind === 'cut' || x.kind === 'event') && V.state(x) === 'open');
      if (!stg) break;
      if (stg.kind === 'cut') cut(stg.id, 0); else ev(stg.id, 0);
      try { closeSheet(); } catch (e) { }
    }
    try { closeSheet(); v7CloseAllScenes(); renderHome(); } catch (e) { }
  });
  await p.waitForTimeout(250);
}

/** 로비에서 한 달씩 진행해 첫 대회 시합(실시간)이 열릴 때까지 */
export async function goToLiveMatch(p, { maxSteps = 480 } = {}) {   /* v9.47a — CH.1·2 확장으로 달 수·보상·사건이 늘어 넉넉히 */
  let last = null;
  for (let i = 0; i < maxSteps; i++) {
    const st = await p.evaluate(() => ({ live: !!(window.V96 && V96.live), view: G2.view, ov: !!(window.OV && OV.innerHTML), ovt: (window.OV && OV.innerHTML ? (OV.innerText || '').replace(/\s+/g, ' ').slice(0, 70) : ''), ap: (window.S ? apLeft() : -1), months: (window.S ? S.months : -1), inj: (window.S ? S.injury : 0), perm: (window.S ? !!S.permission : false), stack: (window.V7 && V7.stack || []).map(x => x.kind) }));
    if (st.live) return i;
    /* v9.46a — 허락은 스토리 모드에서 (예전에는 달 마감 때 컷이 자동으로 떴다) */
    if (!st.perm && st.months >= 5) { await storyPermit(p); continue; }
    /* 활동 결과 연출(.v7-act)이 떠 있으면 먼저 결과 카드를 띄워 '다음 · AP' 버튼을 누른다 */
    const act = await p.evaluate(() => {
      const lay = document.querySelector('.v7-act'); if (!lay) return '';
      const c = lay.querySelector('.v7-cta');
      if (c) { c.click(); return 'cta'; }
      lay.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return 'settle';
    });
    if (act) { await p.waitForTimeout(act === 'cta' ? 260 : 120); continue; }
    const v = (await visible(p)).filter(o => !SKIP.test(o));
    let oc = null;
    /* v9.45 — 훈련 화면이면 추천 행동(HP 낮으면 휴식)을 먼저 누른다. 부상으로 시합이 막히지 않게.
       v9.47a — 추천이 다른 탭(감량 등)에 있으면 그 탭부터 연다(체중이 넘쳐 계체에서 막히지 않게). */
    if (st.stack.includes('train') && !st.ov) {
      const rr = await p.evaluate(() => {
        try {
          let id = (S.injury > 0) ? 'rest' : recommendedTraining();
          if (apCost(id) > apLeft()) id = 'rest';
          const gp = (typeof v8GroupOf === 'function') ? (v8GroupOf(id) || '') : '';
          return { id, gp, tab: (window.V8 && V8.trainTab) || '' };
        } catch (e) { return { id: '', gp: '', tab: '' }; }
      });
      oc = v.find(o => o === `UI.v7Run('${rr.id}')`) || null;
      if (!oc && rr.gp && rr.gp !== rr.tab) oc = v.find(o => o === `UI.v8TrainTab('${rr.gp}')`) || null;   /* 같은 탭이면 더 누르지 않는다(무한 방지) */
    }
    if (!oc) for (const re of PRI) { oc = v.find(o => re.test(o)); if (oc) break; }
    if (!oc && st.view === 'match') { await p.waitForTimeout(300); continue; }
    /* PRI가 모르는 시트(결산·안내 등)가 떠 있으면 그 시트의 버튼을 누른다 */
    if (!oc && st.ov) {
      oc = await p.evaluate(() => {
        const els = [...document.querySelectorAll('.overlay .sheet button, .overlay .sheet [onclick]')];
        const e = els.find(x => !x.disabled && x.getBoundingClientRect().width > 0 && x.getAttribute('onclick'));
        return e ? e.getAttribute('onclick') : '';
      }) || null;
    }
    if (!oc) throw new Error('진행 버튼 없음: ' + JSON.stringify(st) + ' ' + v.join(','));
    last = { i, st, oc };
    await press(p, oc);
    await p.waitForTimeout(220);
  }
  throw new Error('시합까지 가지 못함: ' + JSON.stringify(last));
}

/** 주먹이 닿는 거리로 붙인 뒤 키보드로 친다 (시합 판정 로직은 원본 그대로) */
export async function landPunch(p, key = 'j', { setup } = {}) {
  await p.evaluate((setup) => {
    const R = V96.R;
    // 상대 이동 범위(54~84)·내 범위(14~48) 안에서 12만큼 붙인다. 범위 밖에 두면 상대 경직이 풀리는 순간
    // 54로 밀려나 헛스윙이 되는데, 그게 프레임 속도(=CPU 부하)에 따라 갈려 간헐 실패가 났다.
    R.op.x = Math.min(84, Math.max(54, R.me.x + 12)); R.me.x = Math.max(14, Math.min(48, R.op.x - 12));
    R.me.cd = 0; R.me.punch = null; R.me.stunT = 0;
    // 촬영·테스트 재현성: 이 순간만 상대의 선공을 묶는다 (판정 로직은 그대로)
    R.op.windup = null; R.op.cd = R.w + 1.2;
    if (setup === 'guardbreak') { R.op.guardT = R.w + 30; R.op.streak = 2; }
    if (setup === 'ko') { M.oppHp = 0.5; }
    if (setup === 'counter') { R.me.counterUntil = R.w + 5; }
  }, setup || '');
  await p.keyboard.press(key);
}

/** 오토로 한 판 끝까지 (최대 waitMs) → '경기 종료/판정 듣기' 버튼까지 */
export async function finishMatch(p, { waitMs = 150000 } = {}) {
  const v = await visible(p);
  if (v.includes('UI.toggleAuto()')) await press(p, 'UI.toggleAuto()');
  const t0 = Date.now();
  while (Date.now() - t0 < waitMs) {
    const done = await p.evaluate(() => !!(window.M && M.finished));
    if (done) break;
    await p.waitForTimeout(500);
  }
  return p.evaluate(() => ({ finished: !!M.finished, result: M.result, method: M.method }));
}
