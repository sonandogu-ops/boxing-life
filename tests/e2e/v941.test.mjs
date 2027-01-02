// v9.41 — 뽑기 포털(캡슐 3종 · 확률 안내) · 4단계 폭발 연출 · 합성 트리 · 착용 글러브 색
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const DUP = { S: 50, A: 30, B: 20, C: 12, D: 8, E: 5, F: 3 };
const SAVE = 'boxing-life.save.v1';
async function boot(t, opt = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
  t.after(() => g.close());
  g.page.setDefaultTimeout(8000);
  /* 화면이 뜬 뒤 0.28초는 v9.9 의 클릭 관통 방지 잠금이 입력을 삼킨다 — 풀린 다음에 누른다 */
  const click = g.page.click.bind(g.page);
  g.page.click = async (...a) => { await g.page.waitForFunction(() => !window.V99F || performance.now() > V99F.lockUntil); return click(...a); };
  await createCharacter(g.page);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []); };
const ok = async p => { await p.waitForFunction(() => V941_REVEAL.step === 4); await p.click('[data-v941-ok]'); await p.waitForSelector('.v941-rv', { state: 'detached' }); };
const seq = (p, ...q) => p.evaluate(q => { V933.rng = () => q.length ? q.shift() : 0.5; }, q);

test('v9.41-1 블록: V940 바로 뒤 한 번 · embed 멱등 · 외부 주소/캔버스/새 저장 키 없음 · 추가 용량 120KB 이하', () => {
  const i = HTML.indexOf('<!-- V941S -->'), j = HTML.indexOf('<!-- V941E -->');
  assert.equal(HTML.split('<!-- V941S -->').length, 2); assert.equal(HTML.split('<!-- V941E -->').length, 2);
  assert.match(HTML.slice(0, i), /<!-- V940E -->\s*$/); assert.match(HTML.slice(j), /^<!-- V941E -->\s*(?:<!-- V942S -->[\s\S]*<!-- V942E -->\s*)?(?:<!-- V943S -->[\s\S]*<!-- V943E -->\s*)?(?:<!-- V944S -->[\s\S]*<!-- V944E -->\s*)?(?:<!-- V945S -->[\s\S]*<!-- V945E -->\s*)?(?:<!-- V947S -->[\s\S]*<!-- V947E -->\s*)?(?:<!-- V946S -->[\s\S]*<!-- V946E -->\s*)?(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>\s*<\/html>\s*$/);
  const b = HTML.slice(i, j);
  assert.ok(!/https?:|localStorage|sessionStorage|<canvas|createElement\('canvas'\)|data:image/.test(b));
  const kb = Buffer.byteLength(b) + ['capsule-closed.webp', 'capsule-cracked.webp', 'manifest.json'].reduce((n, f) => n + statSync('assets/v941/' + f).size, 0);
  assert.ok(kb <= 120000, '추가 용량 ' + kb);
  execFileSync('python3', ['tools/v941-embed.py', '--check']);      /* 다시 끼워 넣어도 한 글자도 달라지지 않는다 */
});

test('v9.41-2 포털: 캡슐 3종을 고르면 아우라·등급·확률·가격이 함께 바뀌고, 안내 표가 실제 확률과 같다', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.money = 1e6; V933.openBond(); });
  assert.deepEqual(await p.$$eval('.v933-tabs button', e => e.map(x => x.dataset.v933Btab)), ['wheel', 'fuse', 'dex']);
  const seen = {};
  for (const k of ['normal', 'special', 'champion']) {
    await p.click(`[data-v941-cap="${k}"]`);
    seen[k] = await p.evaluate(() => { const e = document.querySelector('.v941-p'); return { cap: e.dataset.cap, on: e.querySelector('.v941-caps .on').dataset.v941Cap, aura: getComputedStyle(e.querySelector('.au')).backgroundImage, odds: e.querySelector('.nm span').innerText.replace(/\s+/g, ' ').trim(), cost: [...e.querySelectorAll('[data-v941-pull] small')].map(x => x.textContent), counts: e.querySelector('[data-v941-count]').dataset.v941Count }; });
    assert.equal(seen[k].cap, k); assert.equal(seen[k].on, k);
    assert.equal(await p.evaluate(() => S.v941.cap), k);
  }
  assert.equal(new Set(Object.values(seen).map(x => x.aura)).size, 3, '아우라 색 3종');
  assert.deepEqual(seen.normal.cost, ['₩8,000', '₩40,000']); assert.deepEqual(seen.special.cost, ['₩18,000', '₩90,000']); assert.deepEqual(seen.champion.cost, ['₩40,000', '₩200,000']);
  assert.equal(seen.normal.odds, 'F 40% E 30% D 20% C 10%'); assert.equal(seen.special.odds, 'D 45% C 30% B 18% A 7%'); assert.equal(seen.champion.odds, 'B 62% A 30% S 8%');
  assert.deepEqual(Object.values(seen).map(x => x.counts), ['0', '0', '1']);
  assert.equal(await p.$$eval('.v933-pity', e => e.length), 1, '확정 막대는 하나');
  assert.ok(await p.evaluate(() => document.querySelector('.v7-scene-body').scrollWidth <= 390));
  /* 실제 추첨 분포 = 표 */
  const dist = await p.evaluate(() => Object.fromEntries(Object.keys(V941.CAPS).map(k => { const c = {}; for (let i = 0; i < 1000; i++) { const t = V941.drawTier(k, (i + .5) / 1000); c[t] = (c[t] || 0) + 1; } return [k, c]; })));
  assert.deepEqual(dist, { normal: { C: 100, D: 200, E: 300, F: 400 }, special: { A: 70, B: 180, C: 300, D: 450 }, champion: { S: 80, A: 300, B: 620 } });
  await p.click('[data-v941-info]');
  const T = await p.$eval('[data-v941-sheet]', e => ({ rows: [...e.querySelectorAll('[data-v941-row]')].map(r => [r.dataset.v941Row, ...[...r.children].slice(1).map(c => c.textContent)]), txt: e.innerText }));
  assert.deepEqual(T.rows, [['S', '–', '–', '8%', '2%', '+50'], ['A', '–', '7%', '30%', '5%', '+30'], ['B', '–', '18%', '62%', '10%', '+20'], ['C', '10%', '30%', '–', '14%', '+12'], ['D', '20%', '45%', '–', '18%', '+8'], ['E', '30%', '–', '–', '23%', '+5'], ['F', '40%', '–', '–', '28%', '+3']]);
  for (const x of ['₩8,000', '₩18,000', '₩40,000', '₩15,000', '₩135,000', '50번째는 반드시 S급', '100%', '친구로']) assert.ok(T.txt.includes(x), x);
  await p.click('[data-v941-x]'); assert.equal(await p.$('[data-v941-sheet]'), null);
  clean(g);
});

test('v9.41-3 천장: 챔피언과 룰렛이 한 카운트를 함께 세어 50번째 S 확정 · 일반/스페셜은 세지도 지우지도 않는다 · 무료 기록 불변', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {}, d = S.v933; S.money = 1e8; d.owned = {}; d.pity = 0; d.pulls = 0; d.shards = 0; d.freeAt = -99; V933.rng = () => 0.99;
    for (let i = 0; i < 25; i++) V933.pull('one'); for (let i = 0; i < 24; i++) V941.pull('champion', 1);
    o.p49 = d.pity; const m = S.money;
    o.n = V941.pull('normal', 5).map(x => x.tier); o.s = V941.pull('special', 1)[0].tier; o.cost = m - S.money; o.kept = d.pity; o.free = d.freeAt;
    const x = V941.pull('champion', 1)[0]; o.fifty = [x.tier, x.sure, d.pity]; o.pulls = d.pulls;
    o.draw = V933.drawTier(0.99);
    const k = V941.pull('normal', 1)[0], own = d.owned[k.id]; o.dup = [k.isNew, k.shards];
    S.money = 7999; const snap = JSON.stringify(S); o.poor = [V941.pull('normal', 1), V941.pull('nope', 1), V941.pull('constructor', 1)]; o.same = snap === JSON.stringify(S);
    return o;
  });
  assert.equal(r.p49, 49); assert.deepEqual(r.n, ['F', 'F', 'F', 'F', 'F']); assert.equal(r.s, 'D'); assert.equal(r.cost, 58000);
  assert.equal(r.kept, 49); assert.equal(r.free, -99); assert.deepEqual(r.fifty, ['S', true, 0]); assert.equal(r.pulls, 56); assert.equal(r.draw, 'F', '원래 확률표를 되돌려 놓는다');
  assert.deepEqual(r.dup, [false, 3]); assert.deepEqual(r.poor, [null, null, null]); assert.ok(r.same);
  clean(g);
});

test('v9.41-4 뽑기 → 저장 먼저 → ①②③④ 순서대로 · 눌러서 건너뛰기 · 연타해도 한 번만 · 5회는 최고 등급 뒤 5장', { timeout: 90000 }, async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.money = 1e6; S.v941 = { cap: 'champion' }; V933.openBond(); window.__st = []; new MutationObserver(l => l.forEach(m => { const e = m.target.closest && m.target.closest('.v941-rv'); if (e && m.attributeName === 'data-step') __st.push(e.dataset.step); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-step'] }); });
  await seq(p, 0.001, 0.05);
  await p.click('[data-v941-pull="1"]');
  const a = await p.evaluate(K => { const e = document.querySelector('.v941-rv'), s = JSON.parse(localStorage.getItem(K)); return { step: e.dataset.step, t: e.dataset.t, role: e.getAttribute('role'), modal: e.getAttribute('aria-modal'), saved: !!s.v933.owned['s-01'], money: s.money, parts: ['.cp .cl', '.cp .cr', '.rays', '.wv', '.fl', '.v941-cd'].map(q => e.querySelectorAll(q).length), sd: e.querySelectorAll('.sd i').length, lock: getComputedStyle(document.documentElement).overflowY, z: +getComputedStyle(e).zIndex }; }, SAVE);
  assert.equal(a.t, 'S'); assert.equal(a.role, 'dialog'); assert.equal(a.modal, 'true'); assert.ok(a.saved, '연출 전에 이미 저장'); assert.equal(a.money, 960000);
  assert.deepEqual(a.parts, [1, 1, 2, 3, 1, 1]); assert.ok(a.sd >= 12 && a.sd <= 20); assert.equal(a.lock, 'hidden'); assert.ok(a.z > 140);
  await p.waitForFunction(() => V941_REVEAL.step === 4);
  assert.deepEqual((await p.evaluate(() => __st)).slice(-3), ['2', '3', '4']);
  const c = await p.$eval('.v941-rv', e => ({ t: e.innerText, nw: e.querySelector('.pt .bd').textContent, md: e.querySelector('.pt .v941-md').dataset.t, img: e.querySelector('.ph img').getAttribute('src') }));
  assert.ok(c.t.includes('백하영')); assert.equal(c.nw, 'NEW!'); assert.equal(c.md, 'S'); assert.equal(c.img, 'assets/v933/lovers/s-01.webp');
  await p.waitForFunction(() => document.activeElement && document.activeElement.matches('[data-v941-ok]'));
  await p.click('[data-v941-ok]'); await p.waitForSelector('.v941-rv', { state: 'detached' });
  assert.match(await p.innerText('[data-v933-btab="dex"]'), /1 \/ 65/, '화면이 새로 그려진다');
  /* 탭 → 바로 ④ · 재생 중에는 다시 뽑히지 않는다 */
  await seq(p, 0.99, 0.1); await p.click('[data-v941-pull="1"]');
  const n = await p.evaluate(() => [V941.draw(1), V941_REVEAL.play({ tier: 'F', title: 'x' }), document.querySelectorAll('.v941-rv').length, S.money]);
  assert.deepEqual(n, [null, false, 1, 920000]);
  await p.mouse.click(195, 700); assert.equal(await p.evaluate(() => V941_REVEAL.step), 4);
  assert.equal(await p.$eval('[data-v941-ok]', b => b.disabled), true, '건너뛴 손가락이 확인까지 누르지 않는다');
  await p.waitForFunction(() => !document.querySelector('[data-v941-ok]').disabled); await p.keyboard.press('Escape'); await p.waitForSelector('.v941-rv', { state: 'detached' });
  /* 5회: B B A B B → A 를 먼저, 확인 뒤 다섯 장 */
  await seq(p, 0.9, 0.1, 0.9, 0.2, 0.2, 0.3, 0.9, 0.4, 0.9, 0.5); await p.click('[data-v941-pull="5"]');
  await p.keyboard.press('x'); assert.equal(await p.$eval('.v941-rv', e => e.dataset.t + e.dataset.step), 'A4'); await ok(p);
  assert.equal(await p.$$eval('[data-v941-grid="5"] .v933-dx', e => e.length), 5);
  await p.click('[data-v933-close]');
  clean(g);
});

test('v9.41-5 룰렛 10회: 판 → 최고 등급 연출 → 10장 · 1회는 연출 뒤 원래 결과 카드로 이어진다', { timeout: 60000 }, async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.money = 1e6; V933.openBond(); }); await seq(p, 0.5);
  await p.evaluate(() => { V933.rng = () => 0.5; V933.spin('ten'); }); assert.ok(await p.$('.v933-wheelbox.spin'));
  await p.evaluate(() => V933.spinEnd()); await p.waitForSelector('.v941-rv'); await ok(p);
  assert.equal(await p.$$eval('.v933-ten .v933-dx', e => e.length), 10); await p.click('[data-v933-close]');
  await p.evaluate(() => { V933.spin('one'); V933.spinEnd(); }); assert.equal(await p.$('[data-v933-result]'), null); await p.waitForSelector('.v941-rv');
  await p.waitForSelector('.v933-sheet [data-v933-result]'); await p.waitForSelector('.v941-rv', { state: 'detached' }); await p.click('[data-v933-close]');
  assert.equal(await p.evaluate(() => V933.spinning), false);
  clean(g);
});

test('v9.41-6 다른 뽑기: 성장 카드 고르기 · 리롤 · 지역 5승 상자 · 직접 호출이 모두 같은 연출을 쓴다', { timeout: 60000 }, async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { V931U.openGrowth(); S.v931.growth.pending = 1; V931U.openGrowth(); });
  await p.click('[data-v931-reroll]'); assert.equal(await p.$eval('.v941-rv', e => e.dataset.kind), 'reroll');
  await p.mouse.click(195, 300); await p.waitForSelector('.v941-rv', { state: 'detached' });
  assert.equal(await p.$$eval('.v931-gcard', e => e.length), 3, '건너뛴 탭이 카드까지 고르지 않는다'); assert.equal(await p.$eval('.v931-growth', e => e.dataset.rerolls), '1');
  const id = await p.$eval('.v931-gcard', e => e.dataset.id), nm = await p.$eval('.v931-gcard b', e => e.textContent);
  await p.click('.v931-gcard'); assert.equal(await p.$eval('.v941-rv', e => e.dataset.kind), 'growth');
  assert.ok(await p.evaluate(id => S.v931.growth.taken.includes(id), id)); await p.evaluate(() => V941_REVEAL.skip()); assert.ok((await p.innerText('.v941-cd')).includes(nm)); await ok(p);
  await p.evaluate(() => { const i = V933.regionInfo; const r = i(); const st = V930U.regionState; V930U.regionState = function () { const s = st.apply(this, arguments); s.wins = 5; return s; }; window.__m = S.money; V933.claimChest(); });
  assert.equal(await p.$eval('.v941-rv', e => e.dataset.kind), 'chest'); await p.evaluate(() => V941_REVEAL.skip());
  assert.match(await p.innerText('.v941-cd'), /보상 상자\s+₩40,000 · SP \+2/); assert.equal(await p.evaluate(() => S.money - __m), 40000); await ok(p);
  assert.equal(await p.evaluate(() => { const r = V933.claimChest(); return r || V941_REVEAL.active; }), false, '두 번 열리지 않는다');
  const d = await p.evaluate(() => { window.__d = 0; return V941_REVEAL.play({ tier: 'zzz', title: '<b>x</b>' }, { onDone: () => { __d++; } }); }); assert.equal(d, true);
  await p.evaluate(() => V941_REVEAL.skip()); assert.equal(await p.$eval('.v941-cd h3', e => e.textContent + e.children.length), '<b>x</b>0'); await ok(p); assert.equal(await p.evaluate(() => __d), 1);
  assert.deepEqual(await p.evaluate(() => V941_REVEAL.log.map(x => x.kind)), ['reroll', 'growth', 'chest', '']);
  clean(g);
});

test('v9.41-7 합성: 겹침 3 + 조각이 차야 열리고, 위 등급이 도감에 남는다 · 천장·뽑기 수 불변 · 새로고침 뒤에도 그대로', { timeout: 60000 }, async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { const o = S.v933.owned = {}; S.v933.shards = 29; S.v933.pity = 17; S.v933.pulls = 40; o['b-01'] = { n: 3, aff: 40, at: 1 }; o['b-03'] = { n: 2, aff: 20, at: 1 }; o['f-01'] = { n: 3, aff: 10, at: 1 }; V933.openBond('fuse'); });
  assert.deepEqual(await p.$$eval('[data-v941-node]', e => e.map(x => x.dataset.v941Node)), ['A', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(await p.evaluate(() => ['A', 'B', 'C', 'D', 'E', 'F'].map(t => V941.fuseInfo(t).cost)), [DUP.S, DUP.A, DUP.B, DUP.C, DUP.D, DUP.E]);
  assert.equal(await p.evaluate(() => V941.fuseInfo('S')), null, 'S 는 합성 대상이 아니다');
  assert.ok(await p.$('[data-v941-fuse="B"]:disabled'), '조각이 하나 모자라다'); assert.equal(await p.evaluate(() => V941.fuse('B') || V941.fuse('F') || V941.fuse('S')), null);
  await p.evaluate(() => { S.v933.shards = 35; V933.setBond('fuse'); }); await seq(p, 0.5, 0.05);
  await p.click('[data-v941-fuse="B"]'); assert.equal(await p.$eval('.v941-rv', e => e.dataset.kind + e.dataset.t), 'fusionA');
  const a = await p.evaluate(() => ({ o: S.v933.owned, sh: S.v933.shards, pity: S.v933.pity, pulls: S.v933.pulls, f: S.v941.fusion, m: S.months }));
  assert.deepEqual(a.o['a-01'], { n: 1, aff: 10, at: a.m }); assert.equal(a.o['b-01'].n + a.o['b-03'].n, 2); assert.equal(a.o['b-01'].aff, 40); assert.deepEqual([a.sh, a.pity, a.pulls, a.f], [5, 17, 40, 1]);
  await ok(p); assert.ok(await p.$('[data-v941-fuse="B"]:disabled'));
  /* 이미 있는 사람이면 +10 · 중복 조각 */
  const b = await p.evaluate(() => { S.v933.owned['b-01'].n = 4; S.v933.shards = 30; const q = [0.5, 0.05]; V933.rng = () => q.shift(); const r = V941.fuse('B'); return [r.isNew, S.v933.owned['a-01'].n, S.v933.owned['a-01'].aff, S.v933.shards]; });
  assert.deepEqual(b, [false, 2, 20, 30]); await p.evaluate(() => V941_REVEAL.skip()); assert.match(await p.innerText('.v941-cd'), /다시 만남/); await ok(p);
  const snap = await p.evaluate(() => JSON.stringify([S.v933, S.v941])), keys = await p.evaluate(() => Object.keys(localStorage).sort());
  await p.reload({ waitUntil: 'networkidle' }); await press(p, 'UI.continueGame()'); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => JSON.stringify([S.v933, S.v941])), snap); assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), keys, '저장 키는 그대로');
  await p.evaluate(() => { V933.openBond('dex'); }); assert.ok(await p.$('.v933-dx.own[data-v933-dex="a-01"]'));
  clean(g);
});

test('v9.41-8 옛 세이브: S.v941 이 없거나 깨져 있어도 열리고, 보기만 해서는 새 값을 만들지 않는다 · 학생은 친구로만', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => { delete S.v941; const o = [], b = JSON.stringify(S.v933); V933.openBond(); V941.info(); closeSheet(); V933.setBond('fuse'); o.push(S.v941 === undefined, JSON.stringify(S.v933) === b);
    for (const x of [3, [], { cap: 'constructor', fusion: 'x' }]) { S.v941 = x; V933.setBond('wheel'); V933.setBond('fuse'); o.push(V941.capKey()); }
    const it = id => V941.item({ id, tier: 'S', isNew: true, shards: 0 }).note; S.age = 16; o.push(it('s-01')); S.age = 22; o.push(it('s-01'), it('c-03')); return o; });
  assert.deepEqual(r.slice(0, 5), [true, true, 'normal', 'normal', 'normal']); assert.match(r[5], /친구/); assert.match(r[6], /인연$/); assert.match(r[7], /친구/);
  clean(g);
});

test('v9.41-9 움직임 줄이기: ①~③ 없이 결과 카드만', async (t) => {
  const g = await boot(t, { reducedMotion: 'reduce' }), p = g.page;
  await p.evaluate(() => { S.money = 1e6; V933.openBond(); }); await seq(p, 0.5, 0.5); await p.click('[data-v941-pull="1"]');
  const r = await p.$eval('.v941-rv', e => ({ step: e.dataset.step, fx: e.querySelectorAll('.cp,.rays,.wv,.sd').length, vis: getComputedStyle(e.querySelector('.v941-cd')).visibility, an: e.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length }));
  assert.deepEqual(r, { step: '4', fx: 0, vis: 'visible', an: 0 }); await ok(p);
  assert.equal(await p.evaluate(() => { let n = 0; V941_REVEAL.play({ tier: 'B' }, { handoff: true, onDone: () => n++ }); return n + '' + V941_REVEAL.active; }), '1false');
  clean(g);
});

/* 화면에서 글러브 자리와 그 밖(얼굴 · 옷)의 평균색을 읽는다 */
async function colors(p, sel, pts) {
  const b = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel), out = [];
  const png = (await p.screenshot()).toString('base64'), q = await p.context().newPage();
  const v = await q.evaluate(async ([png, b, pts]) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return pts.map(([u, w]) => { const d = x.getImageData(Math.round(b.x + b.w * u) - 2, Math.round(b.y + b.h * w) - 2, 5, 5).data; let s = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) s[j] += d[k + j] / 25; return s.map(Math.round); }); }, [png, b, pts]);
  await q.close(); return v;
}
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 6);
const isBlue = c => c[2] > c[0] + 60 && c[2] > c[1] + 30, isGold = c => c[0] > c[2] + 70 && c[1] > c[2] + 40 && c[0] - c[1] < 80, isRed = c => c[0] > c[1] + 70 && c[0] > c[2] + 70;

test('v9.41-10 착용 글러브 색: glove1 블루 · glove4 골드가 로비와 시합에 보이고, 얼굴·옷 색은 그대로다', { timeout: 90000 }, async (t) => {
  const g = await boot(t, { deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = g.page;
  const lobby = async id => { await p.evaluate(id => { S.gear.robe = 'robe0'; S.gear.glove = id; closeSheet(); renderHome(); }, id); await p.waitForTimeout(500);
    /* 원화(241×600) 좌표: 왼손 · 뺨 · 후드 · 바지 */
    const r = await p.evaluate(() => { const i = document.querySelector('.v7-hero .v932-fig').getBoundingClientRect(), k = Math.min(i.width / 241, i.height / 600), x = i.x + (i.width - 241 * k) / 2, y = i.bottom - 600 * k; let m = document.getElementById('tbox'); if (!m) { m = document.createElement('i'); m.id = 'tbox'; document.body.append(m); } m.style.cssText = `position:fixed;pointer-events:none;left:${x}px;top:${y}px;width:${241 * k}px;height:${600 * k}px`; return document.querySelectorAll('.v7-hero .v941-gl').length; });
    return { n: r, c: await colors(p, '#tbox', [[32 / 241, 394 / 600], [120 / 241, 182 / 600], [90 / 241, 290 / 600], [120 / 241, 405 / 600]]) }; };
  const red = await lobby('glove0'), blue = await lobby('glove1'), gold = await lobby('glove4');
  assert.equal(red.n, 0); assert.equal(blue.n, 1); assert.equal(gold.n, 1);
  assert.ok(isRed(red.c[0]), 'red ' + red.c[0]); assert.ok(isBlue(blue.c[0]), 'blue ' + blue.c[0]); assert.ok(isGold(gold.c[0]), 'gold ' + gold.c[0]);
  for (const i of [1, 2, 3]) { assert.ok(near(red.c[i], blue.c[i]), `${red.c[i]} / ${blue.c[i]}`); assert.ok(near(red.c[i], gold.c[i])); }
  /* 9종 × 의상 9종 모두 얹힌다. 상점 미리보기(gear 인자)도 같다 */
  assert.deepEqual(await p.evaluate(() => { const bad = []; for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const h = artOf({ gear: { robe: 'robe' + r, glove: 'glove' + i } }), n = (h.match(/data-v941-glove="(\w+)"/) || [])[1] || ''; if (n !== (i ? 'glove' + i : '')) bad.push(r + ':' + i + n); } return bad; }), []);
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('.v941-gl')].every(e => document.querySelector(e.querySelector('g').getAttribute('clip-path').slice(4, -1)) && document.querySelector(e.querySelector('image').getAttribute('filter').slice(4, -1)))), true);
  /* 시합 */
  await p.evaluate(() => { S.v940.guides = { match: 1, job: 1, mini: 1, mitt: 1, trial: 1 }; S.gear.glove = 'glove1'; beginMatch(makeOpponent(1), 1); G2.view = 'match'; renderMatchStart(); });
  for (let i = 0; i < 40 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await p.waitForTimeout(150); }
  await p.waitForFunction(() => V96.live); await p.evaluate(() => { OV.innerHTML = ''; V96.R.op.cd = V96.R.op.dangerAt = 1e9; });
  await p.waitForFunction(() => document.querySelectorAll('#fme .v940-rig .v941-gl').length === 4);
  const fight = async id => { await p.evaluate(id => { S.gear.glove = id; }, id); await p.waitForTimeout(400);
    return colors(p, '#fme .v940-rig .lay[data-p="guard"]', [[185 / 415, 225 / 600], [235 / 415, 175 / 600], [185 / 415, 330 / 600]]); };
  const fr = await fight('glove0'), fb = await fight('glove1'), fg = await fight('glove4');
  assert.ok(isRed(fr[0]), 'red ' + fr[0]); assert.ok(isBlue(fb[0]), 'blue ' + fb[0]); assert.ok(isGold(fg[0]), 'gold ' + fg[0]);
  assert.ok(near(fr[2], fb[2]) && near(fr[2], fg[2]), '옷은 그대로');
  assert.equal(await p.$('#fopp .v941-gl'), null, '상대 글러브는 건드리지 않는다');
  clean(g);
});
