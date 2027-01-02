// v9.68 — 남은 UI·자잘한 결함 정리
//   ① .v97-goldbtn CSS 부재 수정 — 인연 패널/청혼 화면 「청혼하기」 버튼이 테두리·배경 없이 글자만 보이던 문제.
//      다크 우드+브라스 톤 골드 CTA · 390×844 모바일에서 터치 44px · 어두운 각인 글자(대비 4.5:1 이상).
//      같은 누락이던 .v919-goldbtn(「마음을 전한다」)도 같은 규칙으로 정리.
//   ② v9.53-2 테스트 플레이크 수정은 tests/e2e/v953.test.mjs 안에서 처리(시즌 경계 관장님 과제 보상 혼입 제거).
//   새 저장 키 0 · V957 블록(97,792B) 무변경.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

function styleBlock(id) {
  const a = HTML.indexOf('<style id="' + id + '">'), b = HTML.indexOf('</style>', a);
  assert.ok(a >= 0 && b > a, id + ' style block');
  return HTML.slice(a, b);
}

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.68-0 정적: .v97-goldbtn · .v919-goldbtn 규칙이 각 레이어 CSS 에 있음 · V957 블록 무변경 · 새 저장 키 0', () => {
  const v97 = styleBlock('v97css'), v919 = styleBlock('v919css');
  assert.match(v97, /\.v97-goldbtn\{[^}]*display:flex[^}]*min-height:44px[^}]*border:1px solid rgba\(246,224,175,\.95\)[^}]*color:#2a1a06[^}]*font-weight:900[^}]*linear-gradient\(180deg,#fff2d2 0%,#f0cb83 54%,#d9a85a 100%\)/);
  assert.match(v919, /\.v919-goldbtn\{[^}]*display:flex[^}]*min-height:44px[^}]*border:1px solid rgba\(246,224,175,\.95\)[^}]*color:#2a1a06[^}]*font-weight:900/);
  assert.match(v97, /\.v97-goldbtn:active\{/); assert.match(v919, /\.v919-goldbtn:active\{/);
  /* 두 클래스를 쓰는 버튼 3곳은 그대로 (v97 인연 패널 · v959 파트너 카드 · v919 인연 장면) */
  assert.equal((HTML.match(/class="v97-goldbtn"/g) || []).length, 2);
  assert.equal((HTML.match(/class="v919-goldbtn"/g) || []).length, 1);
  /* V957 블록(97,792B)은 건드리지 않는다 */
  const b957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);
  assert.equal(Buffer.byteLength(b957), 97792, 'V957 블록 97,792B 그대로');
  /* 새 저장 키 없음 */
  assert.equal((HTML.match(/S\.v968\b/g) || []).length, 0);
  assert.equal((HTML.match(/v968-/g) || []).length, 0, '새 별도 레이어·클래스 없음');
});

/* ---------------------------------------------------------------------- 1. 실제 화면 */
async function openWithGame(t) {
  const g = await openGame({ ...phone });
  t.after(() => g.close());
  g.page.setDefaultTimeout(8000);
  await createCharacter(g.page, { birth: { dec: 6 } });
  await g.page.waitForTimeout(300);
  return g;
}
const styleOf = (p, sel) => p.evaluate((sel) => {
  const b = document.querySelector(sel);
  if (!b) return null;
  try { b.scrollIntoView({ block: 'center' }); } catch (e) { }
  const r = b.getBoundingClientRect(), c = getComputedStyle(b);
  const lum = (rgb) => { const m = (rgb.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  const stops = (c.backgroundImage.match(/rgb\([^)]+\)/g) || [c.backgroundColor]);
  const L = lum(c.color);
  let worst = 99;
  for (const s of stops) { const B = lum(s); worst = Math.min(worst, (Math.max(L, B) + 0.05) / (Math.min(L, B) + 0.05)); }
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 20));
  return {
    text: b.textContent.trim(), w: r.width, h: r.height, left: r.left, right: r.right, top: r.top,
    display: c.display, minHeight: c.minHeight, fontSize: c.fontSize, fontWeight: c.fontWeight, color: c.color,
    bg: c.backgroundImage, borderW: c.borderTopWidth, borderS: c.borderTopStyle, radius: c.borderTopLeftRadius, cursor: c.cursor,
    contrast: worst, hitSelf: hit === b || b.contains(hit), overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, vw: window.innerWidth
  };
}, sel);

function checkGold(m, label, minW = 260) {
  assert.ok(m, label + ' 버튼이 렌더된다');
  assert.equal(m.display, 'flex', label + ' display:flex');
  assert.ok(m.h >= 43.5, label + ' 터치 높이 ≥44 (실측 ' + Math.round(m.h * 100) / 100 + ')');
  assert.ok(m.h <= 48.5, label + ' 높이 과대 아님 (' + m.h + ')');
  assert.ok(m.w >= minW && m.right <= m.vw && m.left >= 0, label + ' 폭·가로 위치 (' + m.w + ' · ' + m.left + '~' + m.right + ')');
  assert.equal(m.fontSize, '13px', label + ' 가독성 글자 13px (inline 11.5px 덮음)');
  assert.equal(m.fontWeight, '900', label + ' 굵기 900');
  assert.equal(m.color, 'rgb(42, 26, 6)', label + ' 어두운 각인 글자 #2a1a06');
  assert.match(m.bg, /linear-gradient\(.*255, 242, 210.*240, 203, 131.*217, 168, 90/);
  assert.equal(m.borderW, '1px'); assert.equal(m.borderS, 'solid'); assert.equal(m.radius, '12px');
  assert.ok(m.contrast >= 4.5, label + ' 대비 ≥4.5 (실측 ' + Math.round(m.contrast * 100) / 100 + ')');
  assert.ok(m.hitSelf, label + ' 버튼이 다른 요소에 가리지 않는다');
  assert.equal(m.overflowX, false, label + ' 가로 넘침 0');
}

test('v9.68-1 인연 패널 · v959 파트너 카드 「청혼하기」(.v97-goldbtn) — 골드 버튼 스타일 · 터치 44px · 실제 클릭 결혼', async t => {
  const g = await openWithGame(t), p = g.page;
  /* A. S.love 인연 패널 */
  await p.evaluate(() => {
    try { closeSheet(); v7CloseAct && v7CloseAct(); v7CloseAllScenes && v7CloseAllScenes(); } catch (e) { }
    S.love = { id: 'seoa', aff: 75 }; S.married = false; if (S.v933) S.v933.partner = '';
    S.age = 22; S.house = 2; S.independent = true; S.money = 800000; S.months = 150;
    UI.v97Love();
  });
  await p.waitForTimeout(300);
  const a = await styleOf(p, '.v97-goldbtn');
  assert.equal(a && a.text, '청혼하기');
  checkGold(a, 'v97 인연 패널');
  const clickA = await p.evaluate(() => { S.money = 800000; const ok = UI.marry(); return { ok, married: S.married, money: S.money }; });
  assert.equal(clickA.ok, true, '청혼 버튼 → UI.marry 동작'); assert.equal(clickA.married, true);
  assert.equal(clickA.money, 500000, '결혼비 30만 게임 머니');

  /* B. v959 파트너 카드 (S.v933.partner) */
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.love = null; S.married = false; ensureState(S);
    S.v933.partner = 'a-01'; S.v933.owned = S.v933.owned || {};
    S.v933.owned['a-01'] = Object.assign({ aff: 80, at: 0 }, S.v933.owned['a-01'] || {});
    S.age = 22; S.house = 2; S.independent = true; S.money = 800000;
    UI.v97Love();
  });
  await p.waitForTimeout(300);
  const b = await styleOf(p, '.v97-goldbtn[data-v959-propose]');
  assert.equal(b && b.text, '청혼하기');
  checkGold(b, 'v959 파트너 카드');
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
});

/* ---------------------------------------------------------------------- 2. 같은 누락이던 v919 */
test('v9.68-2 인연 장면 「마음을 전한다」(.v919-goldbtn) — 같은 골드 CTA · 터치 44px · 320/430 폭도 넘침 0', async t => {
  const g = await openWithGame(t), p = g.page;
  const open = async () => {
    await p.evaluate(() => {
      try { closeSheet(); } catch (e) { }
      S.age = 16; S.months = 8;
      try { showEvent('v919-bora-1'); UI.chooseV5(0); closeSheet(); } catch (e) { }
      S.age = 20; S.stage = 'adult'; S.months = 30;
      try { V919.bond('bora').aff = 45; V919.bond('bora').at = -99; } catch (e) { }
      UI.v919TalkTo('bora');
    });
    await p.waitForTimeout(300);
  };
  await open();
  const c = await styleOf(p, '.v919-goldbtn');
  assert.equal(c && c.text, '마음을 전한다');
  checkGold(c, 'v919 인연 장면');
  assert.equal(c.fontSize, '13px');
  for (const w of [320, 430]) {
    await p.setViewportSize({ width: w, height: 844 });
    await open();
    const m = await styleOf(p, '.v919-goldbtn');
    checkGold(m, 'v919 ' + w + 'px', w - 64);
    assert.ok(m.w <= w - 10, w + 'px 폭 안에 들어온다 (' + m.w + ')');
  }
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
});
