// v9.43 — 코칭 스태프 4인: 고용 · 해고 · 승급 · 월 급여, 훈련 · 미트 · 코너 · 정산에 실제로 걸리는 효과와 한마디
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const MAN = JSON.parse(readFileSync('assets/v943/manifest.json', 'utf8'));
const KEYS6 = ['boxing-life.save.v1', 'boxing-life.legacy.v1', 'boxing-life.hall.v1', 'boxing-life.lives', 'boxing-life.titles.v1', 'boxing-life.inherit.v1'];
const IDS = ['mitt', 'trainer', 'cutman', 'manager'];
const FX = {
  mitt: { score: [0.12, 0.25, 0.4], spd: [0.08, 0.15, 0.25] },
  trainer: { grow: [0.08, 0.15, 0.25], rest: [0.1, 0.2, 0.3], month: [2, 4, 6] },
  cutman: { hp: [4, 8, 12], injury: [0.2, 0.35, 0.5] },
  manager: { purse: [0.08, 0.15, 0.25], fame: [0.1, 0.2, 0.35] }
};
const near = (a, b, m, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} ≠ ${b}`);

async function boot(t, opt = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(2200);                             /* 컷신이 막 끝난 뒤에는 터치가 잠깐 먹지 않는다 */
  /* 같은 출발점으로 되돌리는 도구 */
  await g.page.evaluate(() => {
    window.__snap = JSON.stringify(S); window.__rnd = window.rnd;
    window.back = (lv = {}, o = {}) => { closeSheet(); v7CloseAct(); S = JSON.parse(__snap); window.rnd = __rnd; for (const k in lv) if (lv[k]) { V943.state().staff[k] = { lv: lv[k], since: -9, months: 9 }; } Object.assign(S, o); };
  });
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };
async function ring(p, auto = false) {
  await p.evaluate(auto => { closeSheet(); v7CloseAct(); S.flags.auto = auto; beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; G2.view = 'match'; renderMatchStart(); }, auto);
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await p.waitForTimeout(150); }
  await p.evaluate(() => { OV.innerHTML = ''; });
  await p.waitForFunction(() => V96.live, null, { timeout: 9000 });
}
/** 시계를 끝으로 밀어 진짜 라운드 종료를 지난다 */
const bell = p => p.evaluate(() => { V96.R.op.cd = V96.R.op.dangerAt = 1e9; V96.R.op.windup = null; V96.R.t = V96.R.dur; }).then(() => p.waitForFunction(() => M.betweenRounds));

test('v9.43-1 블록: V942 바로 뒤 한 번 · embed 멱등 · 60KB 이하 · 외부 주소/캔버스/data URI/새 저장 키 없음', () => {
  assert.match(HTML, /<!-- V942E -->\s*<!-- V943S -->/); assert.match(HTML, /<!-- V943E -->\s*(?:<!-- V944S -->[\s\S]*<!-- V944E -->\s*)?(?:<!-- V945S -->[\s\S]*<!-- V945E -->\s*)?(?:<!-- V947S -->[\s\S]*<!-- V947E -->\s*)?(?:<!-- V946S -->[\s\S]*<!-- V946E -->\s*)?(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  for (const m of ['V943S', 'V943E']) assert.equal(HTML.split(`<!-- ${m} -->`).length, 2, m);
  execFileSync('python3', ['tools/v943-embed.py', '--check']);
  const b = HTML.slice(HTML.indexOf('<!-- V943S -->'), HTML.indexOf('<!-- V943E -->') + 15), n = Buffer.byteLength(b);
  assert.ok(n <= 60 * 1024, '용량 ' + n);
  assert.ok(n + MAN.assets.reduce((a, x) => a + Math.ceil(x.bytes / 3) * 4, 0) <= 150 * 1024, '미니앱에 인라인해도 150KB 이하');
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(/);
  assert.deepEqual([...new Set([...b.matchAll(/\bS\.(v943\w*)/g)].map(x => x[1]))], ['v943']);
});

test('v9.43-2 에셋: 4장이 manifest 와 같고, 화면에 320×426 으로 뜬다 · 2×2 카드가 스크롤 없이 들어간다', async t => {
  assert.deepEqual(readdirSync('assets/v943').sort(), ['manifest.json', 'staff-cutman.webp', 'staff-manager.webp', 'staff-mitt.webp', 'staff-trainer.webp']);
  for (const a of MAN.assets) { const f = readFileSync('assets/v943/' + a.file); assert.equal(f.length, a.bytes, a.file); assert.equal(createHash('sha256').update(f).digest('hex'), a.sha256, a.file); }
  const g = await boot(t), p = g.page;
  assert.equal(await p.evaluate(() => 'v943' in S), false, '보기 전에는 새 값이 없다');
  await p.tap('.v7-lobby [data-v943-open]'); await p.waitForSelector('.v943-sheet');
  await p.waitForFunction(() => [...document.querySelectorAll('.v943-card img')].every(i => i.complete)); await p.waitForTimeout(500);   /* 시트가 다 올라온 뒤에 잰다 */
  const s = await p.evaluate(() => { const b = document.querySelector('.v943-sheet'); return {
    img: [...b.querySelectorAll('.v943-card img')].map(i => [i.getAttribute('src'), i.naturalWidth, i.naturalHeight, getComputedStyle(i).objectFit]),
    nm: [...b.querySelectorAll('.nm b')].map(e => e.textContent), fit: [b.scrollHeight - b.clientHeight, b.scrollWidth - b.clientWidth, document.documentElement.scrollWidth],
    box: [...b.querySelectorAll('.v943-card')].map(c => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= 390 && r.top >= 0 && r.bottom <= 844; }),
    tap: Math.min(...[...b.querySelectorAll('button')].map(x => x.getBoundingClientRect().height)), cut: [...b.querySelectorAll('.fx span,.v933-btn small,.nm small')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent), made: 'v943' in S }; });
  assert.deepEqual(s.img, IDS.map(i => [`assets/v943/staff-${i}.webp`, 320, 426, 'cover'])); assert.deepEqual(s.nm, ['한태오', '서유진', '오승민', '윤지아']);
  assert.ok(s.fit[0] <= 0 && s.fit[1] <= 0 && s.fit[2] <= 390, '스크롤 없음 ' + s.fit); assert.deepEqual(s.box, [true, true, true, true]); assert.ok(s.tap >= 44, '손가락 크기 ' + s.tap); assert.deepEqual(s.cut, [], '잘린 글자');
  assert.equal(s.made, false, '열어 보기만 해서는 저장값을 만들지 않는다');
  await p.tap('[data-v943-close]'); assert.equal(await p.$('.v943-sheet'), null);
  /* 선수 탭 입구 */
  await p.evaluate(() => UI.go('player')); await p.tap('[data-v943-open=player]'); await p.waitForSelector('.v943-sheet');
  clean(g);
});

test('v9.43-3 고용 · 승급 · 해고: 버튼으로 되고, 조건이 모자라면 이유를 보여 준다 · 카드 표기와 수치가 같다', async t => {
  const g = await boot(t), p = g.page, tap = async q => { await p.waitForTimeout(450); await p.tap(q); };   /* 시트가 다 올라온 뒤, 사람 손 속도로 */
  const card = id => p.evaluate(id => { const c = document.querySelector(`[data-v943-card=${id}]`); return { lv: c.dataset.lv, t: c.innerText, off: c.querySelector('[data-v943-promote]')?.disabled }; }, id);
  await p.evaluate(() => { S.money = 100000; V943.open(); });
  await tap('[data-v943-hire=mitt]');
  assert.deepEqual(await p.evaluate(() => [S.v943.staff.mitt, S.money, S.months]), [{ lv: 1, since: 0, months: 0 }, 100000, 0], '계약금 없음');
  let c = await card('mitt'); assert.equal(c.lv, '1'); assert.match(c.t, /Lv\.1/); assert.ok(c.off); assert.match(c.t, /근무 0\/1개월/);
  assert.equal(await p.evaluate(() => V943.promote('mitt')), false, '근무 달 수가 모자라면 거부'); assert.equal(await p.evaluate(() => V943.hire('mitt')), false, '두 번 고용 안 됨'); assert.equal(await p.evaluate(() => V943.hire('constructor')), false);
  await p.evaluate(() => { S.v943.staff.mitt.months = 1; S.money = 29999; V943.open(); }); c = await card('mitt'); assert.ok(c.off); assert.match(c.t, /₩1 부족/); assert.equal(await p.evaluate(() => V943.promote('mitt')), false);
  await p.evaluate(() => { S.money = 100000; V943.open(); });
  await tap('[data-v943-promote=mitt]'); assert.equal(await p.evaluate(() => V943.lv('mitt')), 1, '한 번 더 묻는다');
  await tap('[data-v943-no]'); assert.equal(await p.evaluate(() => S.money), 100000);
  await tap('[data-v943-promote=mitt]'); await tap('[data-v943-ok]');
  assert.deepEqual(await p.evaluate(() => [V943.lv('mitt'), S.money, V943.salary('mitt')]), [2, 70000, 39000]);
  assert.equal(await p.evaluate(() => { S.money = 1e6; return V943.promote('mitt'); }), false, 'Lv.3 은 3개월');
  assert.deepEqual(await p.evaluate(() => { S.v943.staff.mitt.months = 3; const ok = V943.promote('mitt'); return [ok, V943.lv('mitt'), S.money, V943.promote('mitt')]; }), [true, 3, 940000, false]);
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('boxing-life.save.v1')).v943.staff.mitt.lv === 3), '저장된다');
  await tap('[data-v943-fire=mitt]'); assert.ok(await p.evaluate(() => V943.hired('mitt')));
  /* 같은 자리를 연타해도 해고로 넘어가지 않는다 */
  assert.ok(await p.evaluate(() => { const b = document.querySelector('[data-v943-no]').getBoundingClientRect(), k = document.querySelector('[data-v943-ok]').getBoundingClientRect(); return b.left > k.left; }));
  await tap('[data-v943-ok]'); assert.deepEqual(await p.evaluate(() => [V943.hired('mitt'), 'mitt' in S.v943.staff, V943.bonus('mitt', 'score'), S.money]), [false, false, 0, 940000]);
  assert.equal(await p.evaluate(() => { V943.hire('mitt'); return V943.lv('mitt'); }), 1, '다시 고용하면 Lv.1');
  /* 수치표 */
  const r = await p.evaluate(ids => { const o = {}; ids.forEach(id => { o[id] = [1, 2, 3].map(l => { back({ [id]: l }); const x = { pay: V943.salary(id) }; for (const k in V943.BAL[id].fx) x[k] = V943.bonus(id, k); V943.open(); x.t = document.querySelector(`[data-v943-card=${id}]`).innerText; return x; }); }); return { o, up: ids.map(i => V943.BAL[i].up), need: V943.BAL.need }; }, IDS);
  const pay = { mitt: [12000, 39000, 72000], trainer: [14000, 45000, 82500], cutman: [16000, 51000, 93000], manager: [18000, 57000, 105000] };
  assert.deepEqual(r.up, [[30000, 60000], [34000, 68000], [38000, 76000], [42000, 86000]]); assert.deepEqual(r.need, [1, 3]);
  for (const id of IDS) for (let l = 0; l < 3; l++) { const x = r.o[id][l]; assert.equal(x.pay, pay[id][l]); assert.ok(x.t.includes('₩' + pay[id][l].toLocaleString('en-US'))); for (const k in FX[id]) { const v = FX[id][k][l]; assert.equal(x[k], v, id + k + l); assert.ok(x.t.includes((k === 'injury' ? '−' : '+') + (v < 1 ? Math.round(v * 100) + '%' : v)), `${id} Lv.${l + 1} ${k} 표기 ${x.t}`); } }
  clean(g);
});

test('v9.43-4 월 급여: 고용한 달은 무급 → 다음 달부터 차감 · 살림표와 보고서에 반영 · 승급분은 그다음 달 · 못 내면 계약 종료', async t => {
  const g = await boot(t), p = g.page;
  const month = () => p.evaluate(() => { closeSheet(); G2.queue = []; S.injury = 0; const L = v93Ledger(), a = S.money, cg = window.checkGoal; let goal = 0; window.checkGoal = function () { const x = S.money, r = cg.apply(this, arguments); goal += S.money - x; return r; }; S.ap = 0; S.flags.fast = false; endMonth(); window.checkGoal = cg; const o = { goal, d: S.money - a, net: L.net, ex: L.expense, need: V921.monthExpense(), rows: [...document.querySelectorAll('[data-v943-pay]')].map(e => e.innerText.replace(/\s+/g, ' ')), hero: (document.querySelector('.mreport-card') || {}).innerText || '', last: S.v943.lastMonth, st: JSON.parse(JSON.stringify(S.v943.staff)), money: S.money }; closeSheet(); G2.queue = []; return o; });
  const base = await p.evaluate(() => { back({}, { money: 500000 }); return v93Ledger().expense; });
  await p.evaluate(() => { V943.hire('mitt'); V943.hire('manager'); });
  let m = await month(); assert.equal(m.d, m.net); assert.equal(m.ex, base, '첫 달은 무급'); assert.deepEqual(m.rows, []); assert.equal(m.st.mitt.months, 0);
  m = await month(); assert.equal(m.ex, base + 30000); assert.equal(m.d, m.net); assert.equal(m.st.mitt.months, 1); assert.match(m.rows.join('|'), /한태오 Lv\.1 −₩12,000\|.*윤지아 Lv\.1 −₩18,000/); assert.deepEqual(m.last.paid.map(x => x.won), [12000, 18000]);
  assert.ok(m.hero.includes(Math.abs(m.d).toLocaleString('en-US')), '보고서의 이번 달 살림 = 실제 증감 ' + m.hero);
  /* 승급한 달의 마감은 옛 급여, 그다음부터 새 급여 (시즌 달이라 보고서는 없다) */
  assert.ok(await p.evaluate(() => V943.promote('mitt'))); m = await month(); assert.deepEqual(m.last.paid.map(x => x.won), [12000, 18000]);
  assert.equal(m.d, m.net + m.goal, '원래 있던 시즌 목표 보상을 빼면 살림표와 같다');
  await p.evaluate(() => { closeSheet(); G2.view = 'game'; renderHome(); }); m = await month(); assert.equal(m.last.paid[0].won, 39000); assert.equal(m.last.paid[0].lv, 2); assert.equal(m.d, m.net + m.goal); assert.equal('upAt' in m.st.mitt, false);
  /* 살림 상세에도 한 줄 */
  await p.evaluate(() => UI.v93Money()); assert.match(await p.innerText('[data-v943-pay=sum]'), /57,000/); await p.evaluate(() => closeSheet());
  /* 낼 수 있는 사람만 낸다 */
  const u = await p.evaluate(() => { back({ mitt: 1, trainer: 1, cutman: 1 }, { money: 0, fatigue: 50, months: 5 }); S.money = 29000 - V937.extraIncome().sum; V937.month(); const o = { money: S.money, last: S.v943.lastMonth, left: V943.team(), log: S.log.slice(-1)[0].text }; showMonthReport(); o.row = document.querySelector('[data-v943-pay=cutman]').innerText; closeSheet();
    back({ mitt: 1 }, { money: -5000, months: 5 }); const b = S.money + V937.extraIncome().sum; V937.month(); o.neg = [S.money === b, V943.team().length]; return o; });
  assert.equal(u.money, 3000); assert.deepEqual(u.left, ['mitt', 'trainer']); assert.deepEqual(u.last.unpaid, ['cutman']); assert.match(u.log, /오승민에게 급여를 못 줘서 계약이 끝났다/); assert.match(u.row, /계약 종료/); assert.deepEqual(u.neg, [true, 0], '빚이 더 늘지는 않는다');
  /* 서유진: 월간 회복 +2/+4/+6, 급여를 못 준 달은 없음 */
  const h = await p.evaluate(() => { const f = (l, money) => { back(l ? { trainer: l } : {}, { money, fatigue: 60, months: 5 }); V937.month(); return S.fatigue; }; const a = f(0, 1e6); return [1, 2, 3].map(l => a - f(l, 1e6)).concat(a - f(1, 100)); });
  h.forEach((v, i) => near(v, [2, 4, 6, 0][i], '월간 회복'));
  clean(g);
});

test('v9.43-5 훈련: 한태오 스피드 · 서유진 근력/스태미나/휴식 · 오승민 부상 — 카드 훈련 · 빠른 진행 · 월 정산 모두 같은 배율', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const K = ['pow', 'spd', 'sta', 'tec', 'def'], run = (how, tid, lv) => { back(lv, { fatigue: 50, injury: 0, ap: 3 }); window.rnd = () => 0.5; const a = { ...S.stats }, f = S.fatigue; let res = null; const o = window.showActionResult; if (how === 'doAction') window.showActionResult = x => { res = x; return o(x); };
      const ret = window[how](tid); window.showActionResult = o; const d = { f: S.fatigue - f, res: res && { g: res.gains, f: res.fatigue }, ret: ret && ret.gains }; K.forEach(k => d[k] = S.stats[k] - a[k]); return d; };
    const out = {}; for (const how of ['applyMonth', 'doAction', 'doActionSilent']) for (const tid of ['road', 'strength', 'rest']) out[how + tid] = [0, 1, 2, 3].map(l => run(how, tid, l ? { mitt: l, trainer: l } : {}));
    out.only = [run('applyMonth', 'road', { trainer: 3 }).spd, run('applyMonth', 'strength', { mitt: 3 }).pow]; return out; });
  for (const how of ['applyMonth', 'doAction', 'doActionSilent']) for (let l = 1; l <= 3; l++) {
    const [ro, st, re] = ['road', 'strength', 'rest'].map(x => r[how + x]);
    near(ro[l].spd / ro[0].spd, 1 + FX.mitt.spd[l - 1], how + ' 스피드', 1e-6); near(ro[l].sta / ro[0].sta, 1 + FX.trainer.grow[l - 1], how + ' 스태미나', 1e-6);
    near(st[l].pow / st[0].pow, 1 + FX.trainer.grow[l - 1], how + ' 근력', 1e-6); near(st[l].tec, st[0].tec, '기술은 그대로');
    near(re[l].f / re[0].f, 1 + FX.trainer.rest[l - 1], how + ' 휴식', 1e-6);
    if (how === 'doAction') { assert.equal(ro[l].res.g.spd, Math.round(ro[l].spd * 10) / 10, '결과 카드 숫자 = 실제 성장'); assert.equal(re[l].res.f, Math.round(-34 * (1 + FX.trainer.rest[l - 1]))); }
    if (how === 'applyMonth') near(ro[l].ret.spd, ro[l].spd, 'gains 갱신');
  }
  assert.deepEqual(r.only, [r.applyMonthroad[0].spd, r.applyMonthstrength[0].pow], '맡지 않은 능력치는 그대로');
  /* 부상: 같은 난수열에서 줄어든 비율 */
  const inj = await p.evaluate(() => { const run = (how, l) => { let s = 7, n = 0, bad = 0; const N = 3000, sv = window.save, sp = SFX.play; SFX.play = () => { }; back(l ? { cutman: l } : {}); window.save = () => { };
      const pl = window.v7PlayAction; window.v7PlayAction = () => { };
      for (let i = 0; i < N; i++) { S.injury = 0; S.injuryInfo = null; S.care = null; S.fatigue = 80; S.ap = 3; S.plan = []; S.stats.spd = 20; s = i + 1; window.rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; for (let k = 0; k < 5; k++) rnd(); const r = window[how]('road'); if (S.injury > 0) { n++; if (!S.injuryInfo || !S.care) bad++; } else if (S.injuryInfo || S.care) bad++; if (how === 'applyMonth' && !S.injury && /통증/.test(r.lines.join())) bad++; }
      window.save = sv; window.v7PlayAction = pl; SFX.play = sp; return [n, bad]; }; return { a: [0, 1, 2, 3].map(l => run('applyMonth', l)), d: [0, 1, 2, 3].map(l => run('doAction', l)) }; });
  for (const k of ['a', 'd']) { assert.ok(inj[k][0][0] > 200, '비교할 만큼 다친다 ' + inj[k]); for (let l = 1; l <= 3; l++) { near(inj[k][l][0] / inj[k][0][0], 1 - FX.cutman.injury[l - 1], k + ' 부상 비율 ' + JSON.stringify(inj), 0.08); assert.equal(inj[k][l][1], 0, '기록까지 되돌린다'); } }
  /* 막은 순간의 연출: 결과 카드에 부상 표시가 없고 오승민이 나온다 */
  await p.evaluate(() => { back({ cutman: 3 }, { fatigue: 95, ap: 3 }); window.rnd = () => 0.001; doAction('road'); }); await p.waitForSelector('.v7-res.on .v943-say');
  assert.deepEqual(await p.evaluate(() => [S.injury, !!document.querySelector('.v7-injury'), document.querySelector('.v7-res .v943-say').dataset.v943Staff]), [0, false, 'cutman']);
  /* 훈련별로 맞는 사람이 말한다 */
  for (const [tid, all, who, line] of [['road', 1, 'mitt', /발이 먼저/], ['mitt', 1, 'mitt', /발이 먼저/], ['strength', 1, 'trainer', /코어/], ['rest', 1, 'trainer', /쉬는 것도/], ['spar', 1, 'trainer', /수고했어/], ['road', 0, 'manager', /수고했어/]]) {
    const s = await p.evaluate(([tid, all]) => { back(all ? { mitt: 1, trainer: 1, cutman: 1, manager: 1 } : { manager: 1 }); const e = document.createElement('div'); e.innerHTML = v7ResHTML({ tid, grade: 'succ', gains: {}, fatigue: 0, weight: 0, lines: ['x'], ap: 1 }); const b = e.querySelectorAll('[data-v943-cue=train]'); return [b.length, b[0].dataset.v943Staff, b[0].innerText || b[0].textContent]; }, [tid, all]);
    assert.deepEqual(s.slice(0, 2), [1, who], tid); assert.match(s[2], line);
  }
  assert.equal(await p.evaluate(() => { back({ mitt: 1, trainer: 1 }); return v7ResHTML({ tid: 'talk', grade: 'succ', gains: {}, lines: ['x'], ap: 1 }).includes('v943'); }), false, '면담에는 끼어들지 않는다');
  clean(g);
});

test('v9.43-6 미트치기: 점수 +12/25/40% 가 목표 달성 · 최고 기록 · 결과 화면에 걸린다 · 가드/회피 스피드 성장', async t => {
  const g = await boot(t), p = g.page;
  const play = (l, perfect, k = 'rope') => p.evaluate(([l, perfect, k]) => { back(l ? { mitt: l } : {}, { ap: 3, fatigue: 0, injury: 0 }); V934.store().mitt = {}; const spd = S.stats.spd, sta = S.stats.sta;
    V933.startRhythm(k); if (V940.paused()) V940.closeGuide(); const rh = V933.games().rh; rh.combo = 0; cancelAnimationFrame(rh.raf);
    rh.notes.forEach((n, i) => { n.g = i < perfect ? 'perfect' : 'miss'; rh.combo = n.g === 'miss' ? 0 : rh.combo + 1; rh.best = Math.max(rh.best, rh.combo); V933.mittView.judge(rh, n, n.g, i + 1); });
    rh.done = true; V933.mittView.close(rh); const last = { ...V934.last }, r = V933.finishRhythm(k, perfect, 0, rh.best, true);
    const o = { last, best: V934.store().mitt[k], hit: !!document.querySelector('[data-v936-goal="1"]'), t: document.querySelector('.v933-res').innerText, say: document.querySelector('[data-v943-cue=mitt]')?.innerText || '', n: document.querySelectorAll('.v943-say').length, spd: S.stats.spd - spd, sta: S.stats.sta - sta, got: r.got, saved: JSON.parse(localStorage.getItem('boxing-life.save.v1')).stats.spd === S.stats.spd }; V933.stopGames(); closeSheet(); return o; }, [l, perfect, k]);
  const a = await play(0, 12); assert.equal(a.last.v943, undefined); assert.equal(a.n, 0); assert.ok(a.last.score < a.last.goal && !a.hit, '혼자서는 목표 미달 ' + a.last.score);
  for (let l = 1; l <= 3; l++) {
    const b = await play(l, 12), want = Math.round(a.last.score * (1 + FX.mitt.score[l - 1]));
    assert.equal(b.last.score, want); assert.equal(await p.evaluate(n => V943.mittScore(n), a.last.score), want); assert.equal(b.best, want); assert.ok(b.t.includes(want.toLocaleString('en-US')));
    assert.equal(b.hit, want >= a.last.goal, '목표 판정 ' + [want, a.last.goal]); assert.equal(b.n, 1); assert.match(b.say, new RegExp(`점수 \\+${Math.round(FX.mitt.score[l - 1] * 100)}%`));
    if (!b.hit) { near(b.spd / a.spd, 1 + FX.mitt.spd[l - 1], '스피드 성장', 1e-6); near(b.sta, a.sta, '스태미나는 그대로'); assert.equal(b.got[0], '스피드 +' + Math.round(b.spd * 100) / 100); } assert.ok(b.saved);
  }
  let flip = 0; for (let n = 1; n < 24; n++) { const z = await play(0, n), w = z.last.score * 1.4; if (!z.hit && w >= z.last.goal) { flip = n; break; } } assert.ok(flip, '경계를 찾는다'); assert.ok((await play(3, flip)).hit, 'Lv.3 이면 같은 손으로 목표를 넘는다'); assert.match((await play(1, 24)).say, /좋아, 그 리듬이야!/); assert.match((await play(1, 6)).say, /한 번 더 가자/);
  clean(g);
});

test('v9.43-7 코너: 오승민이 라운드마다 HP +4/8/12 · 패널에 바로 보이고 100 을 넘지 않는다 · 없으면 예전 그대로', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await ring(p); await p.evaluate(() => { M.myHp = 50; }); await bell(p);
  let c = await p.evaluate(() => ({ hp: M.myHp, n: document.querySelectorAll('.v943-say,[data-v943-cue]').length, panel: !!document.querySelector('.v9-corner') }));
  assert.deepEqual(c, { hp: 50, n: 0, panel: true }, '미고용: 회복도 DOM 도 없다');
  await p.evaluate(() => { V943.state().staff.cutman = { lv: 2, since: -9, months: 9 }; UI.nextRound(); }); await p.waitForFunction(() => V96.live); await p.evaluate(() => { M.myHp = 50; }); await bell(p);
  c = await p.evaluate(() => { const b = document.querySelector('[data-v943-cue=corner]'), r = b.getBoundingClientRect(), k = document.querySelector('.v9-corner .big-btn').getBoundingClientRect(); return { hp: M.myHp, who: b.dataset.v943Staff, t: b.innerText, s: document.querySelector('.re-s').innerText, box: r.left >= 0 && r.right <= 390 && k.bottom <= 844, w: b.querySelector('img').naturalWidth }; });
  assert.equal(c.hp, 58); assert.equal(c.who, 'cutman'); assert.match(c.t, /부은 데는 내가 보겠다/); assert.match(c.t, /HP \+8/); assert.match(c.s, /내 HP 58/); assert.ok(c.box, '화면 안'); assert.equal(c.w, 320);
  await p.tap('.v9-tac'); assert.deepEqual(await p.evaluate(() => [M.myHp, document.querySelectorAll('[data-v943-cue=corner]').length, document.querySelector('.v943-say').classList.contains('still')]), [58, 1, true], '작전을 골라도 다시 회복하지 않는다');
  /* 수치 · 100 상한 · 끝난 시합 · 연습 스파링 · 다른 스태프 */
  const r = await p.evaluate(() => { const f = (lv, o) => { back(lv); Object.assign(M, { alive: true, finished: false, tutorial: false, round: 1, betweenRounds: false, v943: null, v943said: 0, myHp: 50 }, o); endRound(); const b = document.querySelector('[data-v943-cue=corner]'); return [M.myHp, M.round < 3 && b ? b.dataset.v943Staff + ':' + b.querySelector('p').textContent : '']; };
    return { lv: [1, 2, 3].map(l => f({ cutman: l })[0]), cap: f({ cutman: 3 }, { myHp: 95 })[0], last: f({ cutman: 3 }, { round: 3 })[0], tut: f({ cutman: 3 }, { tutorial: true })[0], mitt: (document.getElementById('mact').innerHTML = '', f({ mitt: 1, manager: 1 })), tr: f({ trainer: 1 }), mg: f({ manager: 1 }) }; });
  assert.deepEqual(r.lv, [54, 58, 62]); assert.equal(r.cap, 100); assert.equal(r.last, 50, '판정으로 끝난 뒤에는 없다'); assert.equal(r.tut, 50);
  assert.deepEqual(r.mitt, [50, 'mitt:숨 고르고, 2라운드엔 원투부터 가자.']); assert.match(r.tr[1], /^trainer:어깨 힘 빼/); assert.match(r.mg[1], /^manager:관중이/);
  clean(g);
});

test('v9.43-8 정산: 윤지아가 대전료 +8/15/25% · 명성 +10/20/35% 를 정확히 한 번만 얹는다 (일반 대회 · 랭킹전)', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await ring(p);
  const run = (lv, o = {}) => p.evaluate(([lv, o]) => { back(lv, { flags: { ...JSON.parse(__snap).flags, cityChamp: true, firstMatchDone: true }, permission: true, titles: 1, fans: 1000 }); V96.live = false; window.rnd = () => 0.5; OV.innerHTML = ''; G2.queue = [];
    Object.assign(M, { result: o.loss ? 'loss' : 'win', method: 'KO', finished: true, level: 1, stage: 1, maxStage: 2, perfect: 3, rival: null, tutorial: false, ranked: o.rank ? { belt: 'rookie', kind: 'rank', rankBefore: 8 } : null, __v940: 1 }); V926.lastRanked = null;
    const m = S.money, f = S.fans, pu = S.v933.purse; window.finishMatch(); const b = document.querySelector('[data-v943-cue=settle]'); return { m: S.money - m, f: S.fans - f, prize: S.lastFightPrize, pu: S.v933.purse - pu, rk: V926.lastRanked && V926.lastRanked.gained.money, who: b && b.dataset.v943Staff, t: b ? b.innerText : '', n: document.querySelectorAll('.v943-say').length, belt: !!V926.lastBelt, last: V943.lastSettle }; }, [lv, o]);
  for (const o of [{}, { loss: 1 }, { rank: 1 }]) {
    const a = await run({}, o); assert.equal(a.n, 0); assert.equal(a.belt, false); if (o.rank) assert.equal(a.rk, 25000);
    for (let l = 1; l <= 3; l++) {
      const b = await run({ manager: l }, o), x = FX.manager.purse[l - 1], y = FX.manager.fame[l - 1];
      const money = Math.round(a.prize * (1 + x)) - a.prize + (o.rank ? Math.round(25000 * x) : 0), fans = a.f > 0 ? Math.round(a.f * y) : 0;
      assert.equal(b.m - a.m, money, JSON.stringify([o, l, a, b])); assert.equal(b.f - a.f, fans, '명성'); assert.equal(b.pu - a.pu, money, '통산 상금도 같이'); assert.deepEqual(b.last, { money, fans });
      assert.equal(b.who, 'manager'); assert.equal(b.n, 1); assert.ok(b.t.includes('+₩' + money.toLocaleString('en-US')), b.t); if (fans) assert.ok(b.t.includes('명성 +' + fans));
    }
  }
  const c = await run({ cutman: 1, mitt: 1 }); assert.equal(c.who, 'cutman'); assert.match(c.t, /다친 데 없지/); const a = await run({}); assert.deepEqual([c.m, c.f], [a.m, a.f], '다른 스태프는 돈을 바꾸지 않는다');
  /* 지도의 예상 상금도 실제와 같은 배율 */
  assert.deepEqual(await p.evaluate(() => { M.ranked = null; back({}); const a = prizeFor(4, true); back({ manager: 3 }); return [Math.round(a * 1.25), prizeFor(4, true)]; }).then(x => x[0] === x[1]), true);
  clean(g);
});

test('v9.43-9 옛 세이브: S.v943 이 없거나 깨져 있어도 열리고 저장 6키 그대로 · 미고용이면 화면이 그대로다', async t => {
  const g = await boot(t), p = g.page;
  assert.equal(await p.$('.v943-say'), null); assert.equal(await p.evaluate(() => 'v943' in S), false);
  await p.evaluate(() => { S.ap = 0; S.flags.fast = false; endMonth(); }); assert.equal(await p.evaluate(() => 'v943' in S || !!document.querySelector('[data-v943-pay]')), false, '고용한 적 없으면 월 마감에도 흔적이 없다');
  const r = await p.evaluate(() => { const o = []; for (const x of [undefined, 3, [], { staff: 7 }, { staff: { mitt: null, constructor: { lv: 2 }, cutman: { lv: 9, months: 'x' } }, lastMonth: 1, log: {} }]) { back(); if (x === undefined) delete S.v943; else S.v943 = x; renderHome(); V943.open(); V943.close(); v93Ledger(); V937.month(); o.push(V943.team().join() + V943.lv('cutman')); } return o; });
  assert.deepEqual(r, ['0', '0', '0', '0', 'cutman3']);
  await p.evaluate(() => { back({ mitt: 2 }); save(); }); const keys = await p.evaluate(() => Object.keys(localStorage).sort());
  await p.reload({ waitUntil: 'networkidle' }); await press(p, 'UI.continueGame()'); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => V943.lv('mitt')), 2, '불러와도 이어진다'); assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), keys); assert.ok(keys.every(k => !/v943/.test(k))); assert.ok(KEYS6.includes('boxing-life.save.v1') && keys.includes('boxing-life.save.v1'));
  /* 저장 6키에 남의 값이 들어 있어도 건드리지 않는다 */
  assert.deepEqual(await p.evaluate(ks => { ks.slice(1).forEach(k => { if (localStorage.getItem(k) === null) localStorage.setItem(k, '"keep"'); }); const a = ks.slice(1).map(k => localStorage.getItem(k)); V943.hire('cutman'); V943.fire('cutman'); return JSON.stringify(a) === JSON.stringify(ks.slice(1).map(k => localStorage.getItem(k))); }, KEYS6), true);
  clean(g);
});

test('v9.43-10 회귀 · AUTO: 스태프 넷을 데리고도 시합이 정상으로 끝나고 이전 화면 요소가 살아 있다 · 움직임 줄이기', { timeout: 150000 }, async t => {
  const g = await boot(t, { reducedMotion: 'reduce' }), p = g.page;
  await p.evaluate(() => { back({ mitt: 1, trainer: 1, cutman: 1, manager: 1 }); S.gear.robe = 'robe0'; S.gear.glove = 'glove1'; renderHome(); });
  const l = await p.evaluate(() => ({ house: !!document.querySelector('.v937-chip'), ic: document.querySelectorAll('.v932-fb .v934-ic').length, xp: !!document.querySelector('.v940-xp'), hid: typeof V938.fx, gacha: typeof V941.capKey, sp: document.querySelector('.v943-fb i').textContent, box: (r => r.top > 95 && r.right <= 390)(document.querySelector('.v943-fb').getBoundingClientRect()) }));
  assert.deepEqual(l, { house: true, ic: 3, xp: true, hid: 'function', gacha: 'function', sp: '4', box: true });
  await ring(p, true); await p.waitForSelector('#fme .v941-gl', { state: 'attached' }); assert.ok(await p.$('#v940hud')); assert.equal(await p.evaluate(() => typeof V96.hk.hint), 'function');
  /* 세 라운드를 실제 종으로 넘긴다. 맞는 HP 와 섞이지 않게 회복만 따로 적는다 */
  await p.evaluate(() => { window.__h = []; const o = window.endRound; window.endRound = function () { const a = M.myHp, r = o.apply(this, arguments); __h.push([M.round, M.myHp - a, !!document.querySelector('[data-v943-cue=corner]')]); return r; }; window.__k = setInterval(() => { if (V96.live && !M.finished) { M.oppHp = Math.max(M.oppHp, 60); M.myHp = Math.min(80, Math.max(M.myHp, 60)); if (V96.R.t > 1.5) V96.R.t = Math.max(V96.R.t, V96.R.dur - 0.3); } }, 60); });
  await p.waitForFunction(() => M.finished, null, { timeout: 60000 });
  const h = await p.evaluate(() => { clearInterval(__k); return __h; }); assert.deepEqual(h.map(x => [x[0], Math.round(x[1] * 1e6) / 1e6]), [[1, 4], [2, 4], [3, 0]]); assert.ok(h[0][2] && h[1][2]);
  const n = await p.evaluate(() => S.wins + S.losses); await p.waitForFunction(() => document.querySelector('.arena .big-btn')); await p.evaluate(() => UI.finishMatch()); await p.waitForFunction(n => S.wins + S.losses === n + 1, n);
  await p.waitForSelector('[data-v943-cue=settle]'); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.v943-say')).animationName), 'none');
  clean(g);
});
