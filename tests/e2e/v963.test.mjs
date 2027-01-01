// v9.63 — 설계 개선 1번: 「아슬아슬 패배 표시 (So Close)」
//   패배 결과 화면(KO/TKO 패배 · 판정패 모두)의 verdict 바로 아래에 한 줄 + 미니 바 하나만 얹는다.
//   · KO/TKO 패배: 상대 남은 체력 %(M.oppHp) · 25% 이하면 「아슬아슬했다!」 강조 + 얇은 잔여 바(width: oppPct%)
//   · 판정패: 3심 채점표 합계 차이(Σ M.judgeSum) · 1~3점 차면 「아슬아슬했다!」 강조 + 내/상대 점유 바
//   · 새 저장 키 0 · 새 이미지 0 · 외부 주소 0 · 기존 리포트/버튼/보상 로직 그대로
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);
const PRE957 = HTML.slice(0, HTML.indexOf('<!-- V957S -->'));
const V957JS = readFileSync('tools/v957.js', 'utf8');
const V957CSS = readFileSync('tools/v957.css', 'utf8');

async function boot(t) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(600);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(200);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };

/* ---------------------------------------------------------------- 페이지 안 도우미 */
const INSTALL = () => {
  window.__v963mk = function (o, victory) {
    const base = {
      opp: { name: '오승현', rec: { w: 3, l: 1 } }, level: 1, stage: 1, maxStage: 1,
      method: 'KO', result: 'loss', round: 2, koAt: { round: 2, clock: 45 },
      rounds: [{ r: 1, me: 12, opp: 15 }],
      judgeSum: [[0, 0], [0, 0], [0, 0]], judge: [0, 0, 0],
      stats: { landed: 14, thrown: 30, oppLanded: 21, oppThrown: 33, kd: 0 },
      perfect: 2, good: 9, miss: 12, bestCombo: 2, readWins: 1, reads: 4, special: 0,
      hpLog: { me: [62, 0], opp: [86, 14] }, rival: null, alive: true, myHp: 0, oppHp: 14
    };
    M = Object.assign(base, o || {});
    renderReportV5(victory === undefined ? false : victory, 25000, []);
  };
  window.__v963read = function () {
    const host = document.querySelector('.arena-inner');
    const c = document.querySelector('[data-v963-close]');
    const v = host && host.querySelector('.verdict');
    const kids = host ? [...host.children] : [];
    const cta = host && host.querySelector('button.cta');
    const em = c && c.querySelector('.v963-line em');
    return {
      has: !!c,
      kind: c && c.getAttribute('data-v963-close'),
      near: c && c.getAttribute('data-v963-near'),
      cls: c ? c.className : '',
      text: c ? c.innerText : '',
      title: c ? c.querySelector('.v963-title').textContent : '',
      line: c ? c.querySelector('.v963-line').textContent : '',
      em: em ? em.textContent : '',
      barW: c && c.querySelector('.v963-bar > i') ? c.querySelector('.v963-bar > i').style.width : null,
      meW: c && c.querySelector('.v963-bar i.me') ? c.querySelector('.v963-bar i.me').style.width : null,
      pctAttr: c ? c.getAttribute('data-v963-pct') : null,
      diffAttr: c ? c.getAttribute('data-v963-diff') : null,
      meAttr: c ? c.getAttribute('data-v963-me') : null,
      oppAttr: c ? c.getAttribute('data-v963-opp') : null,
      afterVerdict: !!(c && v && kids.indexOf(c) === kids.indexOf(v) + 1),
      verdictLoss: !!(host && host.querySelector('.verdict.loss')),
      verdictText: v ? v.innerText : '',
      ctaOnclick: cta ? cta.getAttribute('onclick') : '',
      prize: !!(host && host.querySelector('#prize')),
      tickets: host ? host.querySelectorAll('.ticket').length : 0,
      pills: host ? [...host.querySelectorAll('.ticket .pill')].map(e => e.textContent) : [],
      bought: host ? host.innerText : ''
    };
  };
};

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.63-0 정적: v957 embed 일치 · So Close 블록은 v957 레이어에만 · 새 저장 키/이미지/외부 주소 0', () => {
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  /* v9.63 코드는 v957 레이어 안에만 있다 — 메인 스크립트·다른 레이어는 그대로 */
  assert.ok(B957.includes('function soCloseData'), 'v957 블록에 soCloseData');
  assert.ok(B957.includes('v963-close'), 'v957 블록에 카드 CSS 클래스');
  assert.ok(B957.includes('renderReportV5'), '리포트 래퍼');
  assert.ok(!PRE957.includes('v963-close'), '메인 스크립트에는 손대지 않았다');
  assert.ok(V957CSS.includes('.v963-close'), 'v957.css 에 카드 스타일');
  assert.ok(V957JS.includes('v9.63'), 'v957.js 에 v9.63 표식');

  /* v9.63 구간만 잘라 새 저장 키·새 이미지·외부 주소·네트워크가 없음을 본다 */
  const seg = V957JS.slice(V957JS.indexOf('v9.63\n     설계 개선 1번'));
  assert.ok(seg.length > 500, 'v9.63 구간 존재');
  assert.doesNotMatch(seg, /[Ss]\.v963\b/, '새 저장 키 S.v963 없음');
  assert.doesNotMatch(seg, /localStorage|sessionStorage|fetch\(/, '저장소·네트워크 없음');
  assert.doesNotMatch(seg, /https?:|<img|assets\/|data:image|createElement\(['"]canvas/, '새 이미지·외부 주소 없음');
  assert.doesNotMatch(seg, /\bsave\w*\(/, '저장 호출 없음');
  /* 기존 리포트 본문(승리 화면)은 그대로 — 카드 클래스는 새 이름만 쓴다 */
  assert.equal((V957CSS.match(/\.v963-close\{/g) || []).length, 1, 'v963-close 규칙 한 벌');
  assert.doesNotMatch(seg, /className\s*=\s*['"]ticket/, '기존 .ticket 선택자·구조를 건드리지 않는다');
});

/* ---------------------------------------------------------------------- 1. KO/TKO 패배 */
test('v9.63-1 KO/TKO 패배: 상대 남은 체력 % + 25% 이하 강조 + 얇은 잔여 바(width: oppPct%)', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);

  /* 아슬아슬 KO 패배 — 14% */
  let r = await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 14 }); return __v963read(); });
  assert.equal(r.has, true, 'KO 패배 카드 표시');
  assert.equal(r.kind, 'ko'); assert.equal(r.near, '1');
  assert.match(r.cls, /\bnear\b/);
  assert.equal(r.title, '아슬아슬했다!');
  assert.equal(r.line, '조금만 더! 상대 체력 14% 남았어!');
  assert.equal(r.em, '14%');
  assert.equal(r.pctAttr, '14');
  assert.equal(r.barW, '14%', '잔여 바 = width: oppPct%');
  assert.ok(r.afterVerdict, 'verdict 바로 아래');
  assert.equal(r.verdictLoss, true, '기존 패배 verdict 그대로');
  assert.equal(r.ctaOnclick, 'UI.afterReport(false)', '기존 계속 버튼 그대로');
  assert.equal(r.prize, true, '보상 정산 영역 그대로');

  /* 경계: 25% 는 강조, 26% 는 일반 */
  r = await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 25 }); return __v963read(); });
  assert.equal(r.near, '1', '25% 이하 강조'); assert.equal(r.barW, '25%'); assert.match(r.line, /상대 체력 25% 남았어/);
  assert.match(r.line, /^조금만 더!/);
  r = await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 25.4 }); return __v963read(); });
  assert.equal(r.pctAttr, '25', '표시 반올림 25%'); assert.equal(r.near, '1', '표시된 % 기준 25 이하 강조');
  r = await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 26 }); return __v963read(); });
  assert.equal(r.near, '0', '26% 는 강조 없음');
  assert.ok(!/\bnear\b/.test(r.cls));
  assert.equal(r.title, '다음엔 잡자');
  assert.equal(r.line, '상대 체력 26% 남았어!');
  assert.equal(r.barW, '26%');

  /* 일반 KO 패배 — 42% */
  r = await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 42 }); return __v963read(); });
  assert.equal(r.has, true); assert.equal(r.kind, 'ko'); assert.equal(r.near, '0');
  assert.equal(r.line, '상대 체력 42% 남았어!');
  assert.equal(r.barW, '42%');

  /* TKO 패배도 체력 % 모드 (판정 점수 차 아님) */
  r = await p.evaluate(() => { __v963mk({ method: 'TKO', oppHp: 55, myHp: 8, judgeSum: [[27, 30], [27, 30], [27, 30]], rounds: [{ r: 1, me: 5, opp: 20 }, { r: 2, me: 4, opp: 20 }, { r: 3, me: 3, opp: 20 }] }); return __v963read(); });
  assert.equal(r.kind, 'ko', 'TKO 패배는 상대 체력 % 표시'); assert.equal(r.near, '0');
  assert.equal(r.line, '상대 체력 55% 남았어!'); assert.equal(r.barW, '55%');
  assert.ok(!/판정/.test(r.text), 'TKO 패배에 판정 문구 없음');
  clean(g);
});

/* ---------------------------------------------------------------------- 2. 판정패 */
test('v9.63-2 판정패: 3심 채점표 합계 차이를 정확히 · 1~3점 차면 아슬아슬했다! 강조', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  const RD3 = [{ r: 1, me: 10, opp: 12 }, { r: 2, me: 11, opp: 10 }, { r: 3, me: 9, opp: 13 }];

  /* 1점 차 — 2-1 판정: 88 : 89 */
  let r = await p.evaluate((rd) => { __v963mk({ method: '2-1 판정', oppHp: 66, myHp: 30, rounds: rd, judgeSum: [[29, 30], [30, 29], [29, 30]] }); return __v963read(); }, RD3);
  assert.equal(r.has, true); assert.equal(r.kind, 'decision'); assert.equal(r.near, '1');
  assert.match(r.cls, /\bnear\b/);
  assert.equal(r.title, '아슬아슬했다!');
  assert.equal(r.line, '판정 1점 차로 아쉽게 졌어!');
  assert.equal(r.em, '1점'); assert.equal(r.diffAttr, '1');
  assert.equal(r.meAttr, '88'); assert.equal(r.oppAttr, '89');
  assert.equal(r.meW, '49.7%', '3심 합계 점유 바(88/177)');
  assert.match(r.text, /3심 합계 · 나 88/); assert.match(r.text, /상대 89/);
  assert.ok(r.afterVerdict, 'verdict 바로 아래');
  assert.equal(r.verdictLoss, true);
  assert.equal(r.ctaOnclick, 'UI.afterReport(false)');
  assert.ok(r.pills.includes('유효타형 29:30') && r.pills.includes('공격성형 30:29'), '기존 심판 채점표 pill 그대로: ' + r.pills.join(' / '));

  /* 3점 차 — 한 명 빼고 1점씩: 87 : 90 → 강조 */
  r = await p.evaluate((rd) => { __v963mk({ method: '판정', oppHp: 70, myHp: 25, rounds: rd, judgeSum: [[29, 30], [29, 30], [29, 30]] }); return __v963read(); }, RD3);
  assert.equal(r.kind, 'decision'); assert.equal(r.near, '1', '3점 차까지 강조');
  assert.equal(r.line, '판정 3점 차로 아쉽게 졌어!');
  assert.equal(r.meAttr, '87'); assert.equal(r.oppAttr, '90'); assert.equal(r.diffAttr, '3');

  /* 5점 차 — 84 : 89 → 강조 없음 */
  r = await p.evaluate((rd) => { __v963mk({ method: '만장일치 판정', oppHp: 70, myHp: 25, rounds: rd, judgeSum: [[28, 29], [28, 30], [28, 30]] }); return __v963read(); }, RD3);
  assert.equal(r.kind, 'decision'); assert.equal(r.near, '0', '5점 차는 강조 없음');
  assert.ok(!/\bnear\b/.test(r.cls));
  assert.equal(r.title, '다음엔 잡자');
  assert.equal(r.line, '판정 5점 차로 졌어!');
  assert.equal(r.diffAttr, '5'); assert.equal(r.meAttr, '84'); assert.equal(r.oppAttr, '89');

  /* 7점 차 — 82 : 89 */
  r = await p.evaluate((rd) => { __v963mk({ method: '판정', oppHp: 70, myHp: 25, rounds: rd, judgeSum: [[27, 30], [27, 30], [28, 29]] }); return __v963read(); }, RD3);
  assert.equal(r.near, '0'); assert.equal(r.line, '판정 7점 차로 졌어!');
  assert.equal(r.diffAttr, '7'); assert.equal(r.meAttr, '82'); assert.equal(r.oppAttr, '89');
  assert.equal(r.meW, Math.round(82 / 171 * 1000) / 10 + '%', '점유 바 = 내 합계 / (내+상대)');

  /* 3명 합계가 실제 채점표 pill 합과 같다 */
  const sum = await p.evaluate(() => {
    __v963mk({ method: '2-1 판정', myHp: 30, judgeSum: [[30, 29], [29, 30], [28, 30]], rounds: [{ r: 1, me: 1, opp: 2 }] });
    const r = __v963read();
    const pills = r.pills.filter(t => /\d+:\d+/.test(t));
    const sm = pills.reduce((a, t) => { const m = t.match(/(\d+):(\d+)/); a.me += +m[1]; a.op += +m[2]; return a; }, { me: 0, op: 0 });
    return { r, sm };
  });
  assert.equal(sum.sm.me, 87); assert.equal(sum.sm.op, 89);
  assert.equal(sum.r.meAttr, String(sum.sm.me)); assert.equal(sum.r.oppAttr, String(sum.sm.op));
  assert.equal(sum.r.diffAttr, '2', '87:89 = 2점 차'); assert.equal(sum.r.near, '1', '2점 차 강조');
  assert.match(sum.r.line, /^판정 2점 차로 아쉽게 졌어!$/);
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 승리·예외 */
test('v9.63-3 승리·예외: 이긴 경기엔 안 뜨고, 옛/빈 데이터·다른 결말에도 오류 없이 조용하다', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);

  /* KO 승리 */
  let r = await p.evaluate(() => { __v963mk({ method: 'KO', result: 'win', oppHp: 0, myHp: 34, victory: true }, true); return __v963read(); });
  assert.equal(r.has, false, 'KO 승리엔 카드 없음');
  assert.equal(r.verdictLoss, false);
  assert.match(r.ctaOnclick, /^UI\.afterReport\(/, '승리 리포트 CTA 그대로: ' + r.ctaOnclick);

  /* 판정 승리 */
  r = await p.evaluate(() => { __v963mk({ method: '만장일치 판정', result: 'win', oppHp: 40, myHp: 40, judgeSum: [[30, 27], [29, 28], [30, 27]] }, true); return __v963read(); });
  assert.equal(r.has, false, '판정 승리엔 카드 없음');
  assert.ok(r.pills.includes('유효타형 30:27'), '승리 채점표 그대로');

  /* M.result 는 loss 인데 victory=true 로 그려진 경우(승리 화면)도 카드 없음 */
  r = await p.evaluate(() => { __v963mk({ method: 'KO', result: 'loss', oppHp: 5 }, true); return __v963read(); });
  assert.equal(r.has, false);

  /* 옛/빈 데이터: 판정패인데 채점표 칸이 비어 있음(0:0) → 카드 없이 리포트만, 오류 0 */
  r = await p.evaluate(() => { __v963mk({ method: '판정', result: 'loss', oppHp: 50, judgeSum: [[0, 0], [0, 0], [0, 0]] }); return __v963read(); });
  assert.equal(r.has, false, '채점표가 비어 있으면 조용히 생략');
  assert.equal(r.verdictLoss, true, '리포트 자체는 그대로');

  /* 판정패인데 합계가 역전(비정상)이면 숫자 없이 한 줄만 */
  r = await p.evaluate(() => { __v963mk({ method: '판정', result: 'loss', oppHp: 50, judgeSum: [[30, 27], [30, 27], [30, 27]] }); return __v963read(); });
  assert.equal(r.has, true); assert.equal(r.kind, 'decision'); assert.equal(r.near, '0');
  assert.equal(r.diffAttr, '0'); assert.equal(r.line, '판정으로 아쉽게 졌어!');
  assert.equal(r.barW, null, '차이가 없으면 바 생략');

  /* KO·TKO·판정이 아닌 결말(PTS 등) */
  r = await p.evaluate(() => { __v963mk({ method: 'PTS', result: 'loss', oppHp: 30 }); return __v963read(); });
  assert.equal(r.has, false);

  /* 리포트를 다시 그리는 연타에도 카드는 한 장만 */
  r = await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 10 }); try { V963.inject(false); V963.inject(false); } catch (e) { } return { n: document.querySelectorAll('[data-v963-close]').length, r: __v963read() }; });
  assert.equal(r.n, 1, '카드 중복 없음');
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 390×844 레이아웃 */
test('v9.63-4 390×844: 가로 넘침 0 · verdict 바로 아래 · 한 줄 유지 · 잔여 바 비율 정확 · 기존 리포트 요소 그대로', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  const lay = () => p.evaluate(() => {
    const c = document.querySelector('[data-v963-close]');
    if (!c) return null;
    const r = c.getBoundingClientRect(), v = document.querySelector('.verdict').getBoundingClientRect();
    const line = c.querySelector('.v963-line'), lr = line.getBoundingClientRect();
    const bar = c.querySelector('.v963-bar'), br = bar.getBoundingClientRect();
    const fill = c.querySelector('.v963-bar > i'), fr = fill.getBoundingClientRect();
    const me = c.querySelector('.v963-bar i.me'), mr = me ? me.getBoundingClientRect() : null;
    return {
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: innerWidth, ih: innerHeight,
      left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, vBottom: v.bottom,
      lineOverflow: line.scrollWidth - line.clientWidth, lineH: lr.height, lineTop: lr.top, lineBottom: lr.bottom,
      barW: br.width, fillW: fr.width, meW: mr ? mr.width : 0, cardRight: r.right, lineLeft: lr.left, lineRight: lr.right
    };
  });

  /* KO 아슬아슬 패배 */
  await p.evaluate(() => { __v963mk({ method: 'KO', oppHp: 14 }); window.scrollTo(0, 0); });
  await p.waitForTimeout(120);
  let l = await lay();
  assert.equal(l.sw, l.cw, '가로 스크롤 없음'); assert.equal(l.iw, 390); assert.equal(l.ih, 844);
  assert.ok(l.left >= 0 && l.right <= 390, '카드가 화면 안: ' + JSON.stringify([l.left, l.right]));
  assert.ok(l.top >= l.vBottom - 0.5, 'verdict 와 겹치지 않음');
  assert.ok(l.lineOverflow <= 0, '한 줄 넘침 없음: ' + l.lineOverflow);
  assert.ok(l.lineH < 40, '한 줄 높이: ' + l.lineH);
  assert.ok(Math.abs(l.fillW / l.barW - 0.14) < 0.015, '잔여 바 14% 비율: ' + (l.fillW / l.barW));
  assert.ok(l.top >= 0 && l.bottom <= 844, '첫 화면 안에 보인다: ' + JSON.stringify([l.top, l.bottom]));

  /* 판정 아슬아슬 패배 */
  await p.evaluate(() => { __v963mk({ method: '2-1 판정', oppHp: 66, myHp: 30, judgeSum: [[29, 30], [30, 29], [29, 30]], rounds: [{ r: 1, me: 1, opp: 2 }, { r: 2, me: 2, opp: 2 }, { r: 3, me: 1, opp: 2 }] }); window.scrollTo(0, 0); });
  await p.waitForTimeout(120);
  l = await lay();
  assert.equal(l.sw, l.cw, '가로 스크롤 없음(판정)');
  assert.ok(l.left >= 0 && l.right <= 390, '카드가 화면 안(판정)');
  assert.ok(l.top >= l.vBottom - 0.5, '겹치지 않음(판정)');
  assert.ok(l.lineOverflow <= 0, '한 줄 넘침 없음(판정): ' + l.lineOverflow);
  assert.ok(Math.abs(l.meW / l.barW - 0.497) < 0.02, '내 점유 바 49.7%: ' + (l.meW / l.barW));
  assert.ok(l.top >= 0 && l.bottom <= 844, '첫 화면 안에 보인다(판정)');

  /* 다른 폭에서도 넘치지 않는다(작은 폭 320 · 넓은 폭 430) */
  for (const w of [320, 430]) {
    await p.setViewportSize({ width: w, height: 844 });
    await p.waitForTimeout(120);
    const s = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, c: document.querySelector('[data-v963-close]').getBoundingClientRect(), line: document.querySelector('[data-v963-close] .v963-line') }));
    assert.ok(s.sw <= s.cw, w + 'px 가로 넘침 없음: ' + s.sw + '/' + s.cw);
    assert.ok(s.c.left >= 0 && s.c.right <= w, w + 'px 카드 화면 안: ' + JSON.stringify([s.c.left, s.c.right]));
    const ov = await p.evaluate(() => { const t = document.querySelector('[data-v963-close] .v963-line'); return t.scrollWidth - t.clientWidth; });
    assert.ok(ov <= 0, w + 'px 한 줄 넘침 없음: ' + ov);
  }
  clean(g);
});

/* ---------------------------------------------------------------------- 5. 실제 시합 흐름 — KO 패배 */
test('v9.63-5 실제 시합(KO 패배): 엔진이 남긴 oppHp 로 카드가 뜨고 리포트·정산은 그대로', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } V926.startLive(1); });
  await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 8000 });
  const end = await p.evaluate(() => {
    window.__rnd963 = window.rnd;
    window.rnd = () => 0.99;           /* 내 펀치는 전부 빗나가고 상대 타격만 들어오게 */
    M.myHp = 0.5; M.oppHp = 14;        /* 상대가 14% 남은 채 KO 패배 */
    UI.skipRound();
    return { fin: M.finished, result: M.result, method: M.method, oppHp: Math.round(M.oppHp), myHp: M.myHp };
  });
  assert.equal(end.fin, true, '경기 종료'); assert.equal(end.result, 'loss'); assert.equal(end.method, 'KO');
  assert.equal(end.oppHp, 14, '상대 잔여 체력 14%');
  await p.waitForTimeout(200);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const o = __v963read(); window.rnd = window.__rnd963; delete window.__rnd963; return Object.assign(o, { last: S.fights[S.fights.length - 1] }); });
  assert.equal(r.has, true, '실제 KO 패배 리포트에 카드');
  assert.equal(r.kind, 'ko'); assert.equal(r.near, '1');
  assert.equal(r.title, '아슬아슬했다!');
  assert.equal(r.line, '조금만 더! 상대 체력 14% 남았어!');
  assert.equal(r.barW, '14%');
  assert.ok(r.afterVerdict, 'verdict 바로 아래');
  assert.equal(r.verdictLoss, true, '패배 verdict'); assert.match(r.verdictText, /패배/); assert.match(r.verdictText, /KO/);
  assert.equal(r.ctaOnclick, 'UI.afterReport(false)', '계속 버튼 그대로');
  assert.equal(r.prize, true, '보상 영역 그대로');
  assert.match(r.bought, /경기 종료/); assert.match(r.bought, /KO승/);
  assert.equal(r.last.result, '패', '전적에 패배 1건 기록');
  await p.evaluate(() => { try { UI.afterReport(false); } catch (e) { } });
  await p.waitForTimeout(500);
  clean(g);
});

/* ---------------------------------------------------------------------- 6. 실제 시합 흐름 — 판정패 */
test('v9.63-6 실제 시합(판정패): 3라운드 판정 후 채점표 합계 차이를 카드가 그대로 읽는다', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } V926.startLive(1); });
  await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 8000 });
  await p.evaluate(() => { window.__rnd963 = window.rnd; window.rnd = () => 0.5; });
  for (let r = 1; r <= 3; r++) {
    const st = await p.evaluate(() => {
      if (M && V96.live) { M.oppHp = 100; M.myHp = 100; M.roundMe = 0; M.roundOpp = 300; UI.skipRound(); }
      return { round: M.round, between: M.betweenRounds, fin: M.finished, method: M.method, result: M.result };
    });
    if (st.fin) break;
    assert.equal(st.between, true, 'R' + r + ' 종료 → 코너');
    await p.evaluate(() => UI.nextRound());
    for (let i = 0; i < 45; i++) {
      const ok = await p.evaluate(() => ({ live: !!(window.V96 && V96.live), fin: !!(window.M && M.finished) }));
      if (ok.live || ok.fin) break;
      await p.waitForTimeout(120);
    }
  }
  const end = await p.evaluate(() => ({ fin: M.finished, result: M.result, method: M.method, js: M.judgeSum, roundMe: M.roundMe, roundOpp: M.roundOpp }));
  assert.equal(end.fin, true, '3라운드 종료'); assert.equal(end.result, 'loss');
  assert.equal(end.method, '판정', '판정패 (TKO 아님): myHp·oppHp 조건 아님');
  const js = end.js, me = js.reduce((a, x) => a + x[0], 0), op = js.reduce((a, x) => a + x[1], 0);
  assert.ok(op > me, '채점표 합계 상대 우세: ' + me + ':' + op);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const o = __v963read(); window.rnd = window.__rnd963; delete window.__rnd963; return Object.assign(o, { last: S.fights[S.fights.length - 1], js: M.judgeSum }); });
  const diff = op - me;
  assert.equal(r.has, true, '실제 판정패 리포트에 카드');
  assert.equal(r.kind, 'decision');
  assert.equal(r.diffAttr, String(diff), '실제 채점표 합계 차: ' + diff);
  assert.equal(r.meAttr, String(me)); assert.equal(r.oppAttr, String(op));
  assert.equal(r.near, diff <= 3 ? '1' : '0', '1~3점 차만 강조');
  assert.equal(r.line, (diff <= 3 ? '판정 ' + diff + '점 차로 아쉽게 졌어!' : '판정 ' + diff + '점 차로 졌어!'));
  assert.equal(r.title, diff <= 3 ? '아슬아슬했다!' : '다음엔 잡자');
  assert.ok(r.afterVerdict, 'verdict 바로 아래');
  assert.equal(r.verdictLoss, true); assert.equal(r.ctaOnclick, 'UI.afterReport(false)');
  assert.ok(r.pills.some(x => /27:30|28:30|29:30/.test(x)), '기존 심판 채점표 pill 그대로: ' + r.pills.join(' / '));
  assert.equal(r.last.result, '패');
  await p.evaluate(() => { try { UI.afterReport(false); } catch (e) { } });
  await p.waitForTimeout(500);
  clean(g);
});
