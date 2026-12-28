// v9.49 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v949.mjs [출력폴더]
//   01 온보딩 외형 화면 전체(증명사진 폴라로이드 + 전신 미리보기) — 은발 언더컷(hair1) · 동그란 눈(e0) · 중간 살색(md)
//   02 증명사진 단계 뷰포트(390×844) — 같은 v9.32 헤드 파츠 컷
//   03 로비 — 같은 외형이 v9.32 전신에 그대로 (헤드 오버레이 + 작은 아바타)
//   03b 선수 탭 — 같은 외형(목표 화면)
import { mkdirSync } from 'node:fs';
import { openGame, press, birthStep, finishGym } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v949-native-shots';
mkdirSync(OUT, { recursive: true });

const V = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
async function snap(p, name, { fullPage = false, ms = 450 } = {}) {
  await p.waitForTimeout(ms);
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png', fullPage });
  console.log(name);
}
const st = p => p.evaluate(() => {
  const card = document.querySelector('.v932-lookcard');
  const hd = card && card.querySelector('.v949-head');
  const ph = document.querySelector('#lookPh .v949-head');
  return JSON.stringify({
    look: G2.create && G2.create.look, view: G2.view, step: G2.create && G2.create.step,
    cardHead: hd && hd.getAttribute('src'), photoHead: ph && ph.getAttribute('src'),
    cardFig: card && card.querySelector('.v932-fig').getAttribute('src'),
    same: !!(hd && ph && hd.getAttribute('src') === ph.getAttribute('src'))
  });
});

/* ---------- 01 · 02: 온보딩 외형(증명사진) 화면 ---------- */
{
  const g = await openGame(V), p = g.page;
  try {
    await p.click('text=시작하기'); await p.waitForTimeout(500);
    await press(p, 'UI.saveName()'); await p.waitForTimeout(450);
    /* 은발 언더컷(hair 0→1) · 동그란 눈(eyes 1→0) · 중간 살색(md) — 기본과 눈에 띄게 다른 조합 */
    await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(180);
    await p.evaluate(() => UI.lookPart('eyes', 1)); await p.waitForTimeout(180);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200);
    console.log('01 state', await st(p));
    await snap(p, '02-id-photo-match-390x844', { ms: 350 });                 // 뷰포트 390×844 (증명사진 단계 맨 위)
    await snap(p, '01-onboarding-fullbody-390x844', { fullPage: true, ms: 250 }); // 전체: 폴라로이드 + 전신 미리보기 한 장에
    console.log('errors', JSON.stringify(g.errors), 'bad', JSON.stringify(g.bad));
  } finally { await g.close(); }
}

/* ---------- 03: 같은 외형으로 로비 · 선수 탭 ---------- */
{
  const g = await openGame(V), p = g.page;
  try {
    await p.click('text=시작하기'); await p.waitForTimeout(500);
    await press(p, 'UI.saveName()'); await p.waitForTimeout(450);
    await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(180);
    await p.evaluate(() => UI.lookPart('eyes', 1)); await p.waitForTimeout(180);
    for (const oc of ['UI.createLookDone()', "UI.pickTrait('complete')", 'UI.traitDone()', 'UI.pickAnswer(0)', 'UI.pickAnswer(0)', 'UI.pickAnswer(0)', 'UI.pickAnswer(0)']) {
      await p.waitForTimeout(300); await press(p, oc);
    }
    await birthStep(p);
    await finishGym(p);
    /* 스토리 모달/튜토리얼이 있으면 닫아 깨끗한 로비로 */
    await p.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
    await p.waitForTimeout(500);
    console.log('03 lobby', JSON.stringify(await p.evaluate(() => {
      const hd = document.querySelector('.v7-hero .v949-head');
      return { look: S.look, head: hd && hd.getAttribute('src'), fig: (document.querySelector('.v7-hero .v932-fig') || {}).getAttribute('src'), av: (document.querySelector('.v7-av .v949-av') || {}).getAttribute('src') };
    })));
    await p.screenshot({ path: `${OUT}/03-lobby-or-profile-390x844.png`, type: 'png' });
    console.log('03-lobby-or-profile-390x844');
    await p.evaluate(() => UI.go('player')); await p.waitForTimeout(650);
    await snap(p, '03b-player-390x844', { ms: 200 });
    console.log('errors', JSON.stringify(g.errors), 'bad', JSON.stringify(g.bad));
  } finally { await g.close(); }
}
