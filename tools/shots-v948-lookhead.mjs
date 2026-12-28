// v9.48 전신 미리보기 머리 위치·크기 보정 캡처 — node tools/shots-v948-lookhead.mjs [출력폴더]
//   증명사진 촬영 화면(2/9)의 전신 미리보기 카드를 헤어 5종 × 눈매 2종 · 피부톤 3종으로 캡처한다.
//   모두 @3x (카드 150×232 · 전체 화면 390×844 논리 픽셀).
import { mkdirSync } from 'node:fs';
import { openGame, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-lookhead-fix';
mkdirSync(OUT, { recursive: true });

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const g = await openGame(phone);
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);

await p.click('text=시작하기'); await wait(500);
if (!(await press(p, 'UI.saveName()'))) throw new Error('이름 저장 버튼을 찾지 못함');
await wait(500);

async function setLook(hair, eyes, skin) {
  await ev(({ hair, eyes, skin }) => {
    G2.create.look.hair = hair; G2.create.look.eyes = eyes; G2.create.look.skin = skin;
    renderCreate();
  }, { hair, eyes, skin });
  await wait(220);
  await ev(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  await wait(120);
}
const cardShot = async (name) => {
  const el = await p.$('.v932-lookcard');
  if (!el) throw new Error('전신 미리보기 카드 없음: ' + name);
  await el.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
};

/* 헤어 5종 × 눈매 2종 (매서운 눈=1 · 둥근 눈=0) */
for (let h = 0; h < 5; h++) {
  for (const e of [1, 0]) {
    await setLook(h, e, 1);
    await cardShot(`card-h${h}-e${e === 1 ? 'sharp' : 'round'}`);
  }
}
/* 피부톤 3종 */
for (const s of [0, 1, 2]) {
  await setLook(0, 1, s);
  await cardShot(`card-skin${s}`);
}
/* 기본 상태 전체 화면 390×844 (@3x) */
await setLook(0, 1, 1);
await p.screenshot({ path: `${OUT}/screen-390x844.png`, type: 'png' });
console.log('screen-390x844');

await g.close();
if (g.errors.length) { console.error('콘솔 에러:', g.errors); process.exitCode = 1; }
if (g.bad.length) { console.error('빠진 파일:', g.bad); process.exitCode = 1; }
