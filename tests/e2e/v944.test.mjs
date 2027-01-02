// v9.44 — 화면 마감 청소: 스태프 머리글 한국어 · 고용 알림은 시트 요약 줄 · 코너에서 COMBO 칩 숨김 · 파티클 행렬 캐시
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');

async function boot(t, opt = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(2200);                             /* 컷신이 막 끝난 뒤에는 터치가 잠깐 먹지 않는다 */
  await g.page.evaluate(() => { window.__snap = JSON.stringify(S); closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };
async function ring(p, auto = false) {
  await p.evaluate(auto => { closeSheet(); v7CloseAct(); S.flags.auto = auto; beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; G2.view = 'match'; renderMatchStart(); }, auto);
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await p.waitForTimeout(150); }
  await p.evaluate(() => { OV.innerHTML = ''; });
  await p.waitForFunction(() => V96.live, null, { timeout: 9000 });
}
const bell = p => p.evaluate(() => { V96.R.op.cd = V96.R.op.dangerAt = 1e9; V96.R.op.windup = null; V96.R.t = V96.R.dur; }).then(() => p.waitForFunction(() => M.betweenRounds));

test('v9.44-1 블록: V943 바로 뒤 한 번 · embed 멱등 · 외부 주소/저장소/캔버스/data URI 없음 · 새 저장 키 없음', () => {
  assert.match(HTML, /<!-- V943E -->\s*<!-- V944S -->/); assert.match(HTML, /<!-- V944E -->\s*(?:<!-- V945S -->[\s\S]*<!-- V945E -->\s*)?(?:<!-- V947S -->[\s\S]*<!-- V947E -->\s*)?(?:<!-- V946S -->[\s\S]*<!-- V946E -->\s*)?(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  for (const m of ['V944S', 'V944E']) assert.equal(HTML.split(`<!-- ${m} -->`).length, 2, m);
  execFileSync('python3', ['tools/v944-embed.py', '--check']);
  const b = HTML.slice(HTML.indexOf('<!-- V944S -->'), HTML.indexOf('<!-- V944E -->') + 15), n = Buffer.byteLength(b);
  assert.ok(n <= 8 * 1024, '용량 ' + n);
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image/);
  assert.equal(/\bS\.v944\b/.test(b), false, '새 저장 키 없음');
});

test('v9.44-2 스태프 시트 머리글: COACHING STAFF → 전문 코칭진 · 카드 배치는 그대로', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { closeSheet(); V943.open(); }); await p.waitForSelector('.v943-sheet'); await p.waitForTimeout(300);
  const s = await p.evaluate(() => { const b = document.querySelector('.v943-sheet'); const sm = b.querySelector('.v943-hd small'); return { small: sm.textContent, ls: getComputedStyle(sm).letterSpacing, eng: document.body.innerText.indexOf('COACHING STAFF'), h3: b.querySelector('.v943-hd h3').textContent, cards: b.querySelectorAll('.v943-card').length, fit: b.scrollHeight - b.clientHeight }; });
  assert.deepEqual(s, { small: '전문 코칭진', ls: '0.6px', eng: -1, h3: '코칭 스태프', cards: 4, fit: 0 });
  await p.tap('[data-v943-close]');
  clean(g);
});

test('v9.44-3 고용·승급·해고 알림: 떠 있는 토스트 대신 시트 요약 줄에 보이고 카드 글자를 가리지 않는다 · 2.4초 뒤 원래 줄로 돌아온다', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.money = 100000; V943.open(); }); await p.waitForSelector('.v943-sheet'); await p.waitForTimeout(300);
  await p.tap('[data-v943-hire=mitt]'); await p.waitForTimeout(250);
  const h = await p.evaluate(() => { const q = document.querySelector('.v943-sum p'), b = q.querySelector('[data-v944-msg]'), cards = [...document.querySelectorAll('.v943-card')].map(c => c.getBoundingClientRect()), r = b.getBoundingClientRect(), tb = document.getElementById('toastbox');
    return { toastOn: !!(tb && tb.classList.contains('on')), msg: b.textContent, over: b.scrollWidth - b.clientWidth, cardHit: cards.some(c => !(r.right < c.left || r.left > c.right || r.bottom < c.top || r.top > c.bottom)), fit: document.querySelector('.v943-sheet').scrollHeight - document.querySelector('.v943-sheet').clientHeight }; });
  assert.equal(h.toastOn, false, '떠 있는 토스트를 쓰지 않는다');
  assert.match(h.msg, /^한태오 미트 코치와 계약했어요 · 첫 급여는 다음 달 마감부터$/);
  assert.ok(h.over <= 0 && !h.cardHit && h.fit <= 0, JSON.stringify(h));
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => { const q = document.querySelector('.v943-sum p'); return { flash: q.getAttribute('data-v944-flash'), due: !!q.querySelector('[data-v943-due]'), t: q.textContent }; });
  assert.equal(r.flash, null); assert.equal(r.due, true); assert.match(r.t, /다음 월 마감에/);
  /* 승급 확인 알림 · 해고 알림도 같은 줄 */
  await p.evaluate(() => { S.v943.staff.mitt.months = 1; S.money = 100000; V943.open(); }); await p.waitForTimeout(200);
  await p.tap('[data-v943-promote=mitt]'); await p.tap('[data-v943-ok]'); await p.waitForTimeout(250);
  assert.match(await p.evaluate(() => (document.querySelector('[data-v944-msg]') || {}).textContent || ''), /한태오 Lv\.2 승급! 새 급여는 다음 달 마감부터/);
  await p.tap('[data-v943-fire=mitt]'); await p.tap('[data-v943-ok]'); await p.waitForTimeout(250);
  const f = await p.evaluate(() => { const q = document.querySelector('[data-v944-msg]'), tb = document.getElementById('toastbox'); return { msg: q ? q.textContent : null, toastOn: !!(tb && tb.classList.contains('on')) }; });
  assert.equal(f.toastOn, false); assert.equal(f.msg, '한태오와 계약을 끝냈어요');
  clean(g);
});

test('v9.44-4 코너: 직전 COMBO ×8 칩이 코너 패널 라운드 안내·코치 한마디를 가리지 않는다', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await ring(p);
  await p.evaluate(() => { V943.state().staff.cutman = { lv: 1, since: -9, months: 9 }; });
  const pre = await p.evaluate(() => { const st = document.getElementById('stage'); for (let i = 0; i < 8; i++) V931.popCombo(st, 4, i + 1, (i + 1) * 4); const c = document.querySelector('.v932-dock .v931-combochip'), r = c.getBoundingClientRect(); return { on: c.classList.contains('on'), tray: document.querySelector('.arena.v940').getAttribute('data-v940-tray'), w: r.width, h: r.height, t: c.innerText }; });
  assert.equal(pre.on, true); assert.equal(pre.tray, 'pad'); assert.ok(pre.w > 0 && pre.h > 0); assert.match(pre.t, /COMBO ×8/);
  await p.evaluate(() => { M.myHp = 62; }); await bell(p); await p.waitForTimeout(600);
  const c = await p.evaluate(() => { const ch = document.querySelector('.v932-dock .v931-combochip'), cs = getComputedStyle(ch), r = ch.getBoundingClientRect(), say = document.querySelector('.v943-say[data-v943-cue=corner]'); const sr = say.getBoundingClientRect(); const top = document.elementFromPoint(sr.left + sr.width / 2, sr.top + 6); return { on: ch.classList.contains('on'), display: cs.display, rect: [r.width, r.height], tray: document.querySelector('.arena.v940').getAttribute('data-v940-tray'), say: !!say, hit: top && top.closest ? !!top.closest('.v931-combochip') : false, corner: !!document.querySelector('.v9-corner') }; });
  assert.equal(c.tray, 'free'); assert.equal(c.on, false, '코너가 열리면 이전 콤보 칩을 바로 끈다'); assert.equal(c.display, 'none'); assert.deepEqual(c.rect, [0, 0]); assert.equal(c.say, true); assert.equal(c.hit, false); assert.equal(c.corner, true);
  clean(g);
});

test('v9.44-5 파티클 얼굴 가리기 캐시: 파티클마다 getTransform 을 다시 읽지 않는다 (그림·좌표는 그대로)', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await ring(p);
  await p.waitForTimeout(400);
  await p.evaluate(() => { V98.setQuality('high'); const cv = document.querySelector('#stage .v98-fx'); const x = cv.getContext('2d');
    window.__gt = 0; window.__fr = 0; const gt = x.getTransform.bind(x); const fr = x.fillRect;
    x.getTransform = function () { window.__gt++; return gt(); }; x.fillRect = function () { window.__fr++; return fr.apply(this, arguments); };
    const st = document.getElementById('stage'); for (let i = 0; i < 3; i++) v8Hit(st, 64, 64, 'hook', 'perfect'); });
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => ({ gt: window.__gt, fr: window.__fr, spawned: V98.stats.spawned, parts: V98._debug().parts, frames: V98.stats.frames }));
  assert.ok(r.fr > 40, '파티클이 그려진다 ' + JSON.stringify(r));
  assert.ok(r.gt > 0 && r.gt * 2 < r.fr, '파티클(그리기)보다 getTransform 이 훨씬 적어야 한다 ' + JSON.stringify(r));
  await p.waitForFunction(() => V98._debug().parts === 0, null, { timeout: 5000 });
  clean(g);
});
