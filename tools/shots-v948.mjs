// v9.48 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v948.mjs [출력폴더]
//   01 문항 질문이 먼저 나오는 화면(4/9) · 02 문항 답으로 나라·집안이 정해진 결과(8/9)
//   03 블루 블랙 헤어 + 매서운 눈 선택 직후 전신 미리보기 · 03a 파츠 선택 줄(헤어 4/5 · 눈매 2/2)
import { mkdirSync } from 'node:fs';
import { openGame, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-fix-onb';
mkdirSync(OUT, { recursive: true });

const V = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
async function snap(p, name, ms = 450) {
  await p.waitForTimeout(ms);
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
}

/* ---------- 01 · 02: 문항 → 첫 출발(결과) ---------- */
{
  const g = await openGame(V), p = g.page;
  try {
    await p.click('text=시작하기'); await p.waitForTimeout(500);
    for (const oc of ['UI.saveName()', 'UI.createLookDone()', "UI.pickTrait('complete')", 'UI.traitDone()']) {
      await p.waitForTimeout(320); await press(p, oc);
    }
    await p.waitForTimeout(500);
    /* 01 — 첫 문항(4/9). 출생 화면은 아직 나오지 않는다 */
    await snap(p, '01-onboarding-quiz-first-390x844', 500);
    console.log('01 state', await p.evaluate(() => JSON.stringify({ view: G2.view, step: G2.create.step, head: document.querySelector('.hub-date b').textContent, n: document.querySelector('.hub-date span').textContent, q: (document.querySelector('.pcard h2') || {}).textContent })));

    /* 02 — 부모님 가게·집안일(2) + 부모님이 늦게(2) → 흙수저로 정해지는 답 */
    for (const a of [2, 2, 0, 1]) { await p.waitForTimeout(300); await press(p, `UI.pickAnswer(${a})`); }
    await p.waitForTimeout(700);
    await snap(p, '02-onboarding-result-origin-390x844', 400);
    console.log('02 state', await p.evaluate(() => JSON.stringify({ view: G2.view, head: document.querySelector('.bp-kick b').textContent, sub: document.querySelector('.bp-kick span').textContent, res: document.querySelector('[data-v948-res]').innerText.replace(/\n/g, ' · '), country: V99B.cur.c, city: V99B.cur.city, dec: V99B.cur.dec, origin: V937.originOf(V99B.cur.dec) })));
  } finally { await g.close(); }
}

/* ---------- 03: 증명사진 촬영 — 블루 블랙 + 매서운 눈 → 전신 미리보기 ---------- */
{
  const g = await openGame(V), p = g.page;
  try {
    await p.click('text=시작하기'); await p.waitForTimeout(500);
    await press(p, 'UI.saveName()'); await p.waitForTimeout(450);
    /* 헤어: 기본 흑발(0) → 블루 블랙(3). 눈매: 기본 매서운 눈(1) 그대로 */
    for (let i = 0; i < 3; i++) { await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(180); }
    await p.waitForTimeout(300);
    const lk = await p.evaluate(() => ({ hair: LOOK_LABEL.hair[G2.create.look.hair], eyes: LOOK_LABEL.eyes[G2.create.look.eyes], skin: LOOK_LABEL.skin[G2.create.look.skin], hairIdx: G2.create.look.hair, eyeIdx: G2.create.look.eyes }));
    console.log('03 look', JSON.stringify(lk));
    /* 03a — 파츠 선택 줄(헤어 4/5 · 눈매 2/2)이 보이게 위쪽 */
    await p.evaluate(() => { const row = [...document.querySelectorAll('.look-row')].find(r => /눈매/.test(r.innerText)); if (row) row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); });
    await snap(p, '03a-look-parts-hair3-sharp-eyes-390x844', 350);
    /* 03 — 전신 미리보기 카드 (바로 아래에 반영) */
    await p.evaluate(() => { const c = document.querySelector('.v932-lookcard'); if (c) c.scrollIntoView({ block: 'center' }); });
    await snap(p, '03-fullbody-preview-parts-390x844', 350);
  } finally { await g.close(); }
}
