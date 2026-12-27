// v9.47a 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v947a.mjs [출력폴더]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v947a-shots';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
async function snap(name, ms = 450) {
  await wait(ms);
  await ev(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
}
/* 보드 한 장에 10칸을 다 담으려고 캡처 동안만 축소(zoom)한다 — 화면 크기는 390×844 그대로 */
async function zoom(z) { await ev(z => { const b = document.querySelector('.v7-scene-body') || document.body; b.style.zoom = z; }, z); await wait(60); }

await createCharacter(p);
await wait(700);
await ev(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
await wait(300);

/* 01 — CH.1 10스테이지 보드: 1-1~1-4 완료 · 1-5 지금 (10칸 전부가 한 화면에) */
await ev(() => {
  const v = S.v946; ['1-1', '1-2', '1-3', '1-4'].forEach(id => { v.clear[id] = 1; v.paid[id] = 1; });
  S.v938.cut = { interview: 1, glove: 1 }; S.money = 120000; save();
  V946.open(); V946.tab(0);
});
await p.waitForSelector('.v946[data-v946="1"]');
await zoom(0.47);
await snap('01-ch1-10stages-map-390x844', 600);
await zoom('');

/* 02 — CH.2 10스테이지 보드: CH.1 완주(2장 열림) · 2-1 지금 */
await ev(() => {
  const v = S.v946; V946.stages.filter(s => s.ch === 1).forEach(s => { v.clear[s.id] = 1; v.paid[s.id] = 1; });
  if (v.titles.indexOf('체육관 문을 연 아이') < 0) v.titles.push('체육관 문을 연 아이');
  S.v938.cut = { interview: 1, glove: 1, permit: 0 }; S.money = 150000; save();
  V946.tab(1); v7Refresh();
});
await wait(300);
await zoom(0.47);
await snap('02-ch2-10stages-map-390x844', 600);
await zoom('');
await g.close();

/* 03 — 금수저 출생 분기: 1-9 첫 달 회비 봉투(실제 이벤트) — 부모님 카드로 낸다 / 새 글러브까지 바꾼다 */
const g3 = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p3 = g3.page; const ev3 = (f, a) => p3.evaluate(f, a), snap3 = async (name, ms = 450) => { await p3.waitForTimeout(ms); await ev3(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0)))); await p3.screenshot({ path: `${OUT}/${name}.png`, type: 'png' }); console.log(name); };
await createCharacter(p3, { birth: { country: 'KOR', city: '목포', dec: 10 } });
await p3.waitForTimeout(700);
await ev3(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
await p3.waitForTimeout(300);
const org = await ev3(() => {
  const v = S.v946; ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8'].forEach(id => { v.clear[id] = 1; v.paid[id] = 1; });
  S.money = 150000; S.fans = 30; S.trust = 30; S.motiv = 50; S.fatigue = 20; save();
  V946.open(); V946.tab(0);
  return { origin: S.v937 && S.v937.origin, birth: S.birth && S.birth.dec };
});
console.log('03 origin', JSON.stringify(org));
await p3.waitForSelector('.v946[data-v946="1"]');
await ev3(() => V946.tap('1-9'));
await p3.waitForSelector('.overlay .sheet');
await p3.waitForTimeout(500);
await ev3(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
/* 시트가 주기적으로 다시 그려져 스크롤이 0으로 돌아가므로, 찍는 동안만 맨 아래로 계속 붙여 둔다 */
const scTop = await ev3(() => {
  const pin = () => { const s = document.querySelector('.overlay .sheet'); if (s) s.scrollTop = s.scrollHeight; };
  pin(); window.__pinT = setInterval(pin, 25);
  const s = document.querySelector('.overlay .sheet');
  return { top: s.scrollTop, sh: s.scrollHeight, ch: s.clientHeight };
});
console.log('03 scroll', JSON.stringify(scTop));
await p3.screenshot({ path: `${OUT}/03-origin-branch-event-390x844.png`, type: 'png' });
await ev3(() => clearInterval(window.__pinT));
console.log('03-origin-branch-event-390x844');
console.log('03 errors', g3.errors, g3.bad);
await g3.close();

/* 04 — 컷신 제목 줄 sticky: 대화 6줄 + 선택지 3개, 시트를 끝까지 내려도 'CH.1 첫 면담' 이 맨 위에 붙어 있다 */
const g4 = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p4 = g4.page; const ev4 = (f, a) => p4.evaluate(f, a), snap4 = async (name, ms = 450) => { await p4.waitForTimeout(ms); await ev4(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0)))); await p4.screenshot({ path: `${OUT}/${name}.png`, type: 'png' }); console.log(name); };
await createCharacter(p4);
await p4.waitForTimeout(700);
await ev4(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
await p4.waitForTimeout(300);
await ev4(() => {
  S.v938.cut = {}; S.v946 = { v: 2, mig: 1, clear: {}, paid: {}, pick: {}, lost: {}, titles: [] };
  S.money = 50000; S.fans = 10; S.trust = 20; S.motiv = 40; S.fatigue = 30; save();
  V946.open(); V946.tab(0);
});
await p4.waitForSelector('.v946[data-v946="1"]');
await ev4(() => V946.tap('1-1'));
await p4.waitForSelector('.v938-cut[data-v938-cut="interview"]');
const cnt = () => ev4(() => document.querySelectorAll('.v938-cut .ls > p').length + document.querySelectorAll('[data-v938-opt]').length);
let taps = 0, guard = 0;
while (!(await p4.locator('[data-v938-opt]').count()) && guard < 20) {
  const b4 = await cnt(); await p4.click('.v938-cut .hd'); await p4.waitForTimeout(60); guard++;
  if ((await cnt()) > b4) taps++;
}
console.log('04 taps', taps);
await p4.waitForTimeout(200);
const sticky = await ev4(() => {
  const cut = document.querySelector('.v938-cut'), hd = cut.querySelector('.hd');
  cut.scrollTop = cut.scrollHeight;
  const r = { pos: getComputedStyle(hd).position, top: Math.round(hd.getBoundingClientRect().top), cutTop: Math.round(cut.getBoundingClientRect().top), st: Math.round(cut.scrollTop), opts: document.querySelectorAll('[data-v938-opt]').length, hd: hd.innerText.replace(/\s+/g, ' ') };
  document.querySelector('.v938-cut').scrollTop = document.querySelector('.v938-cut').scrollHeight;
  return r;
});
console.log('04 sticky', JSON.stringify(sticky));
await snap4('04-cutscene-sticky-header-390x844', 450);
console.log('04 errors', g4.errors, g4.bad);
await g4.close();
