// v9.33 — 프로필(아바타·프레임) · 인연 룰렛/도감 65명 · 참고 5종 게임플레이
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { openGame, createCharacter, birthStep, completeCreate, press, goToLiveMatch, finishMatch } from './flow.mjs';
createRequire(import.meta.url)('../../platform/codec.js');
const { BoxCodec } = globalThis;

const MAN = JSON.parse(readFileSync('assets/v933/manifest.json', 'utf8'));
const HTML = readFileSync('index.html', 'utf8');
const BLOCK = HTML.slice(HTML.indexOf('<!-- V933S -->'), HTML.indexOf('<!-- V933E -->'));
const SAVE = 'boxing-life.save.v1';

async function boot(t, opts = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, ...opts });
  t.after(() => g.close());
  await createCharacter(g.page); await g.page.waitForTimeout(400);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []); };
const reload = async (p) => {
  await p.reload({ waitUntil: 'networkidle' });
  assert.ok(await press(p, 'UI.continueGame()')); await p.waitForTimeout(500);
};

/* ------------------------------------------------------------------ 데이터 (브라우저 없이) */
test('v9.33-1 manifest 정합: 인라인 상수 = manifest · 65명 등급별 인원 · 확률 합 100% · S→F 단조 증가 · 파일 실재', () => {
  const m = BLOCK.match(/<script id="v933data">window\.V933DATA=(.*);<\/script>/);
  assert.ok(m, 'index.html 에 V933DATA 상수가 있다');
  assert.deepEqual(JSON.parse(m[1]), MAN, 'manifest 를 고쳤다면 python3 tools/v933-embed.py 를 다시 돌릴 것');
  const L = MAN.lovers;
  assert.equal(L.items.length, 65);
  assert.equal(new Set(L.items.map(i => i.id)).size, 65);
  assert.deepEqual(L.tiers.map(t => t.tier), ['S', 'A', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(L.tiers.map(t => L.items.filter(i => i.tier === t.tier).length), [5, 10, 10, 10, 10, 10, 10]);
  assert.deepEqual(L.tiers.map(t => t.percent), [2, 5, 10, 14, 18, 23, 28]);
  assert.equal(L.tiers.reduce((n, t) => n + t.percent, 0), 100);
  assert.ok(Math.abs(Object.values(L.probabilityTable).reduce((a, b) => a + b, 0) - 1) < 1e-12);
  L.tiers.forEach((t, i) => {
    assert.equal(L.probabilityTable[t.tier], t.probability); assert.equal(t.probability, t.percent / 100);
    if (i) assert.ok(t.probability > L.tiers[i - 1].probability, '높은 등급일수록 확률이 낮아야 한다');
  });
  /* 등급 확률뿐 아니라 '한 사람이 나올 확률'도 높은 등급일수록 낮다 */
  L.tiers.forEach((t, i) => { if (i) assert.ok(t.probability / t.count > L.tiers[i - 1].probability / L.tiers[i - 1].count); });
  const files = [...MAN.avatars.base, ...MAN.avatars.locked, ...MAN.frames, ...L.items].map(x => x.file);
  assert.equal(files.length, 87); assert.equal(new Set(files).size, 87);
  for (const f of files) assert.ok(existsSync(MAN.basePath + f), f);
  assert.equal(readdirSync('assets/v933/lovers').length, 65);
  assert.equal(L.items.find(i => i.id === 'd-01').name, '김보라');
  assert.equal(L.items.find(i => i.id === 'b-02').name, '윤서아');
});

test('v9.33-2 금지 항목: v9.33 블록에 외부 주소·스크립트·제휴/추천 코드·새 저장 키가 없다', () => {
  assert.ok(BLOCK.length > 1000);
  assert.ok(!/https?:\/\//.test(BLOCK));
  assert.ok(!/<script[^>]+src=/.test(BLOCK));
  assert.ok(!/coupang|쿠팡|파트너스|추천인|affiliate|adsbygoogle/i.test(BLOCK));
  assert.ok(!/localStorage\s*[.[]|storageSet/.test(BLOCK), '새 값은 S.v933 안에만 둔다');
  assert.ok(!/createElement\('canvas'\)|<canvas/.test(BLOCK));
});

/* ------------------------------------------------------------------ 룰렛 · 도감 */
test('v9.33-3 룰렛: 확률 경계 · 등급 내 균등 · 50회 천장 S 확정(저장 유지) · S가 나오면 초기화 · 중복 보상', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {}, N = 100000, c = {};
    for (let i = 0; i < N; i++) { const k = V933.drawTier((i + 0.5) / N); c[k] = (c[k] || 0) + 1; }
    o.dist = c;
    /* 등급 내 균등: S(0.001) 고정, 두 번째 난수를 0~1 로 훑는다 */
    const u = {}; let q = [];
    V933.rng = () => q.shift();
    for (let i = 0; i < 500; i++) { q = [0.001, (i + 0.5) / 500]; const x = V933.pull(i ? 'shard' : 'free') || (S.v933.shards = 9999, q = [0.001, (i + 0.5) / 500], V933.pull('shard')); u[x[0].id] = (u[x[0].id] || 0) + 1; }
    o.uni = u;
    /* 천장: 난수가 늘 F 여도 50번째는 S */
    S.v933.owned = {}; S.v933.pity = 0; S.v933.pulls = 0; S.v933.shards = 0; S.money = 10e6; V933.rng = () => 0.99;
    o.first49 = []; for (let i = 0; i < 49; i++) o.first49.push(V933.pull('one')[0].tier);
    o.pity49 = S.v933.pity; o.money = 10e6 - S.money;
    return o;
  });
  assert.deepEqual(r.dist, { S: 2000, A: 5000, B: 10000, C: 14000, D: 18000, E: 23000, F: 28000 });
  assert.deepEqual(r.uni, { 's-01': 100, 's-02': 100, 's-03': 100, 's-04': 100, 's-05': 100 });
  assert.ok(r.first49.every(x => x === 'F')); assert.equal(r.pity49, 49); assert.equal(r.money, 49 * 15000);

  await reload(p);
  const a = await p.evaluate(() => {
    const o = { kept: S.v933.pity };
    V933.rng = () => 0.99;
    V933.openBond();
    o.sure = /이번 뽑기에서 S급 확정/.test(document.querySelector('.v933-pity').textContent);
    const x = V933.pull('one')[0]; o.fifty = [x.tier, x.sure, x.isNew]; o.after = S.v933.pity;
    for (let i = 0; i < 5; i++) V933.pull('one');
    o.five = S.v933.pity;
    const q = [0.001, 0]; V933.rng = () => q.shift(); const y = V933.pull('one')[0]; o.natural = [y.tier, y.sure, S.v933.pity];
    /* 중복 */
    const q2 = [0.001, 0]; V933.rng = () => q2.shift();
    const before = { sh: S.v933.shards, aff: S.v933.owned['s-01'].aff };
    const z = V933.pull('one')[0]; o.dup = [z.isNew, S.v933.shards - before.sh, S.v933.owned['s-01'].aff - before.aff, S.v933.owned['s-01'].n];
    /* 돈·조각이 모자라거나 이번 달 무료를 이미 썼으면 뽑히지 않고 아무것도 변하지 않는다 */
    S.money = 14999; S.v933.shards = 29; const snap = JSON.stringify(S.v933);
    o.none = [V933.pull('one'), V933.pull('ten'), V933.pull('shard')]; o.same = snap === JSON.stringify(S.v933) && S.money === 14999;
    V933.rng = () => 0.5; S.v933.freeAt = -99; o.free = [!!V933.pull('free'), V933.pull('free')];
    S.money = 135000; o.ten = V933.pull('ten').length; o.left = S.money;
    return o;
  });
  assert.equal(a.kept, 49, '천장 카운트가 새로고침 뒤에도 남는다'); assert.ok(a.sure);
  assert.deepEqual(a.fifty, ['S', true, true]); assert.equal(a.after, 0);
  assert.equal(a.five, 5); assert.deepEqual(a.natural, ['S', false, 0]);
  assert.deepEqual(a.dup, [false, 50, 10, 2]);
  assert.deepEqual(a.none, [null, null, null]); assert.ok(a.same);
  assert.deepEqual(a.free, [true, null]); assert.equal(a.ten, 10); assert.equal(a.left, 0);
  clean(g);
});

test('v9.33-4 룰렛 화면: 버튼 → 회전 → 결과 카드(배지·별·이름·나이·직업·태그) · 등급 색 · S 연출 / 도감은 미보유 이름을 숨기고 필터·카운트가 맞다', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { V933.openBond(); const q = [0.001, 0.3]; V933.rng = () => q.length ? q.shift() : 0.5; });
  await p.waitForTimeout(400);
  const wheel = await p.$$eval('#v933wheel path[fill^="#"]', e => e.map(x => x.getAttribute('fill')).slice(0, 7));
  assert.deepEqual(wheel, MAN.lovers.tiers.map(x => x.accent));
  assert.deepEqual(await p.$$eval('[data-v933-odds] b', e => e.map(x => x.textContent)), ['2%', '5%', '10%', '14%', '18%', '23%', '28%']);
  await p.click('[data-v933-pull="free"]');
  await p.waitForTimeout(300);
  assert.ok(await p.$('.v933-wheelbox.spin')); assert.equal(await p.$('[data-v933-result]'), null, '돌아가는 동안은 결과를 보여 주지 않는다');
  await p.waitForSelector('[data-v933-result="s-02"]', { timeout: 6000 });
  const l = MAN.lovers.items.find(i => i.id === 's-02');
  const card = await p.$eval('.v933-sheet', e => ({ t: e.innerText, s: e.classList.contains('isS'), src: e.querySelector('.ph img').getAttribute('src'), stars: e.querySelectorAll('.v933-stars .on').length, bd: getComputedStyle(e.querySelector('.ph')).borderTopColor }));
  for (const x of [l.name, l.ageLabel, l.job, l.tagline, 'NEW', ...l.tags.split(' · ')]) assert.ok(card.t.includes(x), x);
  assert.ok(card.s); assert.equal(card.src, MAN.basePath + l.file); assert.equal(card.stars, l.stars); assert.equal(card.bd, 'rgb(232, 184, 75)');
  await p.click('[data-v933-close]'); await p.waitForTimeout(200);
  await p.click('[data-v933-btab="dex"]'); await p.waitForTimeout(200);
  const d = await p.evaluate(() => {
    const body = document.querySelector('.v933-bond');
    return { n: body.querySelectorAll('[data-v933-dex]').length, own: [...body.querySelectorAll('.v933-dx.own')].map(e => e.dataset.v933Dex), q: [...body.querySelectorAll('.v933-dx:not(.own) b')].every(b => b.textContent === '???'),
      locks: body.querySelectorAll('.v933-dx:not(.own) .v933-lock').length, leak: V933.DATA.lovers.items.filter(x => !S.v933.owned[x.id] && body.innerHTML.includes(x.name)).map(x => x.name), s: body.querySelector('[data-v933-count="S"]').textContent,
      sum: V933.counts() };
  });
  assert.equal(d.n, 65); assert.deepEqual(d.own, ['s-02']); assert.ok(d.q); assert.equal(d.locks, 64); assert.deepEqual(d.leak, []); assert.equal(d.s, 'S 1/5'); assert.deepEqual(d.sum, { own: 1, all: 65 });
  await p.click('[data-v933-filter="B"]'); await p.waitForTimeout(150);
  assert.deepEqual([...new Set(await p.$$eval('[data-v933-dex]', e => e.map(x => x.dataset.tier)))], ['B']);
  assert.equal((await p.$$('[data-v933-dex]')).length, 10);
  assert.ok(await p.evaluate(() => document.querySelector('.v7-scene-body').scrollWidth <= 390));
  clean(g);
});

test('v9.33-5 미성년 서사: 18세 이하·고정 인연은 연인이 될 수 없고, 주인공이 학생이면 누구와도 연인이 되지 않는다', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const L = V933.DATA.lovers.items; L.forEach(l => { S.v933.owned[l.id] = { n: 1, aff: 0, at: 0 }; });
    S.love = null; S.age = 17; const kid = L.filter(l => V933.setPartner(l.id)).length;
    S.age = 22; const ok = [];
    L.forEach(l => { if (V933.setPartner(l.id)) { ok.push(l.id); V933.setPartner(l.id); } });
    V933.showLover('c-03'); const txt = document.querySelector('.v933-sheet').innerText, btn = !!document.querySelector('[data-v933-partner]');
    S.love = { id: 'x', aff: 10 }; const busy = V933.setPartner('s-01');
    return { kid, bad: ok.filter(i => { const l = L.find(x => x.id === i); return l.fixed || !(l.age >= 19); }), n: ok.length, want: L.filter(l => !l.fixed && l.age >= 19).length, txt, btn, busy };
  });
  assert.equal(r.kid, 0); assert.deepEqual(r.bad, []); assert.equal(r.n, r.want);
  assert.ok(r.txt.includes('친구') && !r.txt.includes('호감도')); assert.equal(r.btn, false); assert.equal(r.busy, false);
  clean(g);
});

/* ------------------------------------------------------------------ 세이브 */
test('v9.33-6 v9.32 세이브 마이그레이션: 기존 값 불변 · 저장 키 불변 · 인연 보유 전환 · 두 번 돌려도 같다 · BOX96 왕복', async (t) => {
  const g = await boot(t), p = g.page;
  const old = await p.evaluate((K) => {
    /* v9.33 이전 세이브로 되돌린다 */
    S.age = 24; S.wins = 3; S.money = 777777;
    S.love = { id: 'bora', aff: 63 }; S.v919 = S.v919 || {}; S.v919.bond = S.v919.bond || {};
    S.v919.bond.seoa = Object.assign({}, S.v919.bond.seoa, { aff: 41, met: 1 });
    const mun = V97.pool.find(x => x.name === '문아린'); S.v97.met = [mun.id];
    S.fights = [{ result: '승', method: 'KO', level: 2 }, { result: '패', method: '판정', level: 1 }, { result: '승', method: '판정', level: 1 }];
    save(); const s = JSON.parse(localStorage.getItem(K)); delete s.v933; localStorage.setItem(K, JSON.stringify(s));
    window.save = function () { };           /* 새로고침 전 자동 저장이 되살리지 않게 */
    return { s, keys: Object.keys(localStorage).sort() };
  }, SAVE);
  await reload(p);
  const r = await p.evaluate((K) => {
    save(); const s = JSON.parse(localStorage.getItem(K)); const one = JSON.stringify(S.v933);
    V933.boot(S); ensureState(S); V933.boot(S);
    return { s, keys: Object.keys(localStorage).sort(), v: S.v933, idem: one === JSON.stringify(S.v933), aff: [V933.affOf('d-01'), V933.affOf('b-02')] };
  }, SAVE);
  assert.deepEqual(r.keys, old.keys);
  for (const k of Object.keys(old.s)) if (k !== 'bubble' && k !== 'v931') assert.deepEqual(r.s[k], old.s[k], '기존 필드가 바뀜: ' + k);
  assert.ok(r.idem);
  assert.equal(r.v.avatarId, 'base-01-boyish'); assert.equal(r.v.frameId, 'f01-wood');
  assert.deepEqual(Object.keys(r.v.owned).sort(), ['a-01', 'b-02', 'd-01']);
  assert.deepEqual(r.aff, [63, 41], '기존 호감도를 그대로 보여 준다');
  assert.equal(r.v.purse, 45000 + 8000 + 25000, '옛 전적으로 통산 상금을 한 번 추정'); assert.equal(r.v.pity, 0);
  /* BOX96 코드에 실려 나갔다가 그대로 돌아온다 */
  const code = await p.evaluate(() => { S.v933.pity = 33; V933.equip('base-02-cool'); UI.v96CodeSheet(); const c = document.getElementById('v96out').value; UI.closeSheet(); return c; });
  assert.match(code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/); assert.equal(BoxCodec.CODE_KEYS.length, 8);
  const dec = JSON.parse(BoxCodec.decode(code, { strict: true }).data[SAVE]).v933;
  assert.equal(dec.pity, 33); assert.equal(dec.avatarId, 'base-02-cool'); assert.equal(Object.keys(dec.owned).length, 3);
  /* 깨진 값이 섞여 있어도 나머지는 살린다 */
  const fix = await p.evaluate(() => { const st = { fights: [], v933: { avatarId: 'zzz', frameId: 3, pity: 'x', owned: { 's-01': { n: 2, aff: 30, at: 1 } }, purse: 5, purseInit: 1 } }; V933.boot(st); return st.v933; });
  assert.equal(fix.avatarId, 'base-01-boyish'); assert.equal(fix.pity, 0); assert.equal(fix.owned['s-01'].aff, 30); assert.equal(fix.purse, 5);
  clean(g);
});

test('v9.33-7 새 인생: 도감·천장·꾸미기는 이어지고, 관계는 새로 시작한다', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.age = 25; S.v933.owned['s-01'] = { n: 1, aff: 88, at: 0 }; S.v933.partner = 's-01'; S.v933.pity = 17; S.v933.shards = 9; S.v933.unlock['f02-bronze'] = 1; V933.equip('f02-bronze'); S.v933.staff.mitt = { lv: 1 }; save(); window.confirm = () => true; UI.newLife(); });
  await p.waitForTimeout(400);
  const live = await p.evaluate(() => !!window.S);
  assert.equal(live, false, '새 인생을 누르면 이전 세이브는 비워진다');
  /* 만드는 도중 새로고침해도 이어진다 */
  await p.reload({ waitUntil: 'networkidle' }); await p.evaluate(() => UI.startCreate ? UI.startCreate() : startCreate()); await p.waitForTimeout(300);
  await birthStep(p); await p.waitForTimeout(300); await completeCreate(p);
  const d = await p.evaluate(() => S.v933);
  assert.deepEqual(d.owned['s-01'], { n: 1, aff: 0, at: 0 }); assert.equal(d.pity, 17); assert.equal(d.shards, 9); assert.equal(d.frameId, 'f02-bronze');
  assert.equal(d.partner, ''); assert.deepEqual(d.staff, {}); assert.equal(d.purse, 0);
  clean(g);
});

/* ------------------------------------------------------------------ 프로필 */
test('v9.33-8 프로필: 기본 즉시 착용·HUD 실시간 반영·새로고침 유지 / 잠금은 착용 불가 + 조건 바·진행도 / 클린 로비 유지', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.wins = 3; S.fights = Array.from({ length: 3 }, () => ({ result: '승' })); save(); renderHome(); });
  await p.waitForTimeout(300);
  const hud = await p.evaluate(() => {
    const e = document.querySelector('.v933-hud'), a = e.querySelector('.av'), i = a.querySelector('img'), r = a.getBoundingClientRect(), c = getComputedStyle(i), st = document.querySelector('.v7-stage').getBoundingClientRect();
    return { w: r.width, h: r.height, rad: getComputedStyle(a).borderRadius, fit: c.objectFit, pos: c.objectPosition, stage: st.height / 844, hudH: document.querySelector('.v7-hud').getBoundingClientRect().height, fb: document.querySelectorAll('.v932-fb').length };
  });
  assert.deepEqual([hud.w, hud.h, hud.rad, hud.fit, hud.pos], [38, 38, '50%', 'cover', '50% 26%']);
  assert.ok(hud.stage >= 0.54, '무대 비율 ' + hud.stage); assert.equal(hud.hudH, 54); assert.equal(hud.fb, 3);
  await p.click('.v933-hud'); await p.waitForTimeout(400);
  assert.deepEqual(await p.$$eval('[data-v933-tab]', e => e.map(x => x.textContent)), ['아바타', '아바타 프레임']);
  assert.equal(await p.$$eval('[data-v933-item]', e => e.length), 12);
  assert.equal(await p.$$eval('.v933-tile.locked .v933-lock', e => e.length), 6);
  await p.click('[data-v933-item="base-05-glasses"]'); await p.waitForTimeout(150);
  assert.equal(await p.$eval('.v933-tile.worn', e => e.dataset.v933Item), 'base-05-glasses');
  await p.click('[data-v933-item="lock-04-lightning-footwork"]'); await p.waitForTimeout(150);
  const cond = await p.$eval('[data-v933-cond]', e => { const r = e.getBoundingClientRect(); return { t: e.innerText, in: r.top > 0 && r.bottom <= 844 - 60 }; });
  assert.ok(cond.t.includes('번개 풋워크') && cond.t.includes('통산 20승 달성') && cond.t.includes('3 / 20승'), cond.t); assert.ok(cond.in, '조건 바가 하단 메뉴에 가리지 않는다');
  assert.equal(await p.evaluate(() => S.v933.avatarId), 'base-05-glasses', '잠금은 착용되지 않는다');
  await p.click('[data-v933-tab="frame"]'); await p.waitForTimeout(150);
  assert.equal(await p.$$eval('[data-v933-item]', e => e.length), 10);
  assert.ok(await p.$$eval('.v933-tile.isf', e => e.every(x => x.querySelector('.av img').getAttribute('src').includes('base-05') && x.querySelector('img.fr'))), '프레임 타일은 내 아바타 위에 겹쳐 보인다');
  const dim = await p.$eval('.v933-tile.isf.locked', e => [getComputedStyle(e.querySelector('.av img')).filter, getComputedStyle(e.querySelector('.fr')).filter]);
  assert.ok(dim[0].includes('brightness')); assert.equal(dim[1], 'none', '잠금은 아바타만 어둡다');
  await p.click('[data-v933-item="f07-sapphire"]'); await p.waitForTimeout(150);
  assert.equal(await p.$eval('[data-v933-preview]', e => e.dataset.v933Preview), 'base-05-glasses|f07-sapphire');
  await p.click('[data-v933-item="f02-bronze"]'); await p.waitForTimeout(150);
  await reload(p);
  const s = await p.evaluate(() => ({ a: S.v933.avatarId, f: S.v933.frameId, src: [...document.querySelectorAll('.v933-hud img')].map(i => i.getAttribute('src')) }));
  const file = id => MAN.basePath + [...MAN.avatars.base, ...MAN.frames].find(x => x.id === id).file;
  assert.deepEqual(s, { a: 'base-05-glasses', f: 'f02-bronze', src: [file('base-05-glasses'), file('f02-bronze')] });
  clean(g);
});

test('v9.33-9 선택 테두리는 이름 글자와 4px 이상 떨어진다 (두 탭 · 모든 타일 실측)', async (t) => {
  const g = await boot(t), p = g.page;
  for (const tab of ['avatar', 'frame']) {
    const rows = await p.evaluate((tab) => {
      V933.openProfile(tab);
      return [...document.querySelectorAll('[data-v933-item]')].map(e => e.dataset.v933Item).map(id => {
        V933.pick(id);
        const e = document.querySelector('[data-v933-item="' + id + '"]'), b = e.querySelector('.box'), rg = document.createRange();
        rg.selectNodeContents(e.querySelector('.nm'));
        const ring = Math.max(...(getComputedStyle(b).boxShadow.match(/-?[\d.]+px/g) || ['0']).map(parseFloat));
        return { id, sel: e.classList.contains('sel'), ring, gap: rg.getBoundingClientRect().top - (b.getBoundingClientRect().bottom + ring), clip: getComputedStyle(b).overflow };
      });
    }, tab);
    assert.equal(rows.length, tab === 'avatar' ? 12 : 10);
    for (const r of rows) { assert.ok(r.sel); assert.equal(r.ring, 3); assert.equal(r.clip, 'visible'); assert.ok(r.gap >= 4, `${r.id} 간격 ${r.gap}px`); }
  }
  clean(g);
});

test('v9.33-10 해금 판정 15종이 실제 기록과 이어지고, 한 번 열면 기록이 내려가도 유지된다', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const ids = [...V933.DATA.avatars.locked, ...V933.DATA.frames].map(x => x.id).filter(i => i !== 'f01-wood');
    const reset = () => { S.wins = S.koWins = 0; S.fights = []; S.flags.cityChamp = 0; S.korTitle = S.orientTitle = S.worldTitle = null; S.love = null; S.v933.purse = 0; S.v933.unlock = {}; S.v933.owned = {}; if (S.life) S.life.retired = 0; };
    const open = () => ids.filter(i => V933.progress(i).ok);
    const streak = n => Array.from({ length: n }, () => ({ result: '승' }));
    reset(); const o = { none: open(), n: ids.length };
    const run = (k, f) => { reset(); f(); o[k] = open(); };
    run('city', () => { S.flags.cityChamp = 1; });
    run('s4', () => { S.fights = [...streak(4), { result: '패' }, ...streak(4)]; });
    run('s5', () => { S.fights = [...streak(5), { result: '패' }]; });
    run('s10', () => { S.fights = streak(10); });
    run('belt1', () => { S.korTitle = 1; }); run('belt2', () => { S.korTitle = 1; S.worldTitle = 1; });
    run('w1', () => { S.wins = 1; }); run('w20', () => { S.wins = 20; }); run('w30', () => { S.wins = 30; });
    run('ko20', () => { S.koWins = 20; }); run('purse', () => { S.v933.purse = 1e6; });
    run('love', () => { S.love = { id: 'bora', aff: 100 }; });
    run('partner', () => { S.v933.owned['s-01'] = { n: 1, aff: 100 }; }); run('friend', () => { S.v933.owned['a-01'] = { n: 1, aff: 100 }; });
    run('retired', () => { S.life = S.life || {}; S.life.retired = 1; });
    reset(); S.wins = 1; V933.syncUnlock(); S.wins = 0; o.kept = open(); o.eq = V933.equip('f02-bronze'); o.no = V933.equip('f03-silver'); o.worn = S.v933.frameId;
    reset(); for (const k of STAT_KEYS) S.stats[k] = 99; o.rank = open();
    return o;
  });
  assert.equal(r.n, 15); assert.deepEqual(r.none, []);
  assert.deepEqual(r.city, ['lock-01-rookie-king']); assert.deepEqual(r.s4, []); assert.deepEqual(r.s5, ['lock-02-flame-ace']);
  assert.deepEqual(r.s10, ['lock-02-flame-ace', 'f05-flame']);
  assert.deepEqual(r.belt1, ['lock-03-cold-champion']); assert.deepEqual(r.belt2, ['lock-03-cold-champion', 'f08-royal']);
  assert.deepEqual(r.w1, ['f02-bronze']); assert.deepEqual(r.w20, ['lock-04-lightning-footwork', 'f02-bronze', 'f03-silver']);
  assert.deepEqual(r.w30, ['lock-04-lightning-footwork', 'f02-bronze', 'f03-silver', 'f04-goldring']);
  assert.deepEqual(r.ko20, ['f06-emerald']); assert.deepEqual(r.purse, ['lock-05-gold-tiger']);
  assert.deepEqual(r.love, ['f09-cherry']); assert.deepEqual(r.partner, ['f09-cherry']); assert.deepEqual(r.friend, []);
  assert.deepEqual(r.retired, ['lock-06-legend-king', 'f10-legend']); assert.deepEqual(r.rank, ['f07-sapphire']);
  assert.deepEqual([r.kept, r.eq, r.no, r.worn], [['f02-bronze'], true, false, 'f02-bronze']);
  clean(g);
});

/* ------------------------------------------------------------------ 게임플레이 */
test('v9.33-11 관장 면담: 스타일 효과가 표시대로 실제 능력치에 반영·변경·저장 / 오늘 하루는 표시한 만큼만, 한 달에 한 번', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { for (const k of STAT_KEYS) S.stats[k] = 40; S.fatigue = 40; S.motiv = 50; S.trust = 30; V933.openTalk(); });
  await p.waitForTimeout(350);
  const st = () => p.evaluate(() => effStats());
  const base = await st();
  for (const k of ['inf', 'out', 'cnt', 'sw']) {
    await p.click(`[data-v933-style="${k}"]`); await p.waitForTimeout(120);
    const now = await st(), fx = await p.evaluate(k => V933.STY[k].fx, k);
    for (const s of Object.keys(base)) assert.ok(Math.abs(now[s] - base[s] - (fx[s] || 0)) < 1e-9, k + ' ' + s);
    assert.equal(await p.$eval('.v933-sty.on', e => e.dataset.v933Style), k);
  }
  assert.ok((await p.$$('.v933-bub.me')).length >= 1);
  await p.click('[data-v933-style="cnt"]'); await p.waitForTimeout(120);
  const day = async (k) => p.evaluate((k) => {
    S.v933.dayAt = -99; S.fatigue = 40; S.motiv = 50; S.trust = 30; v7Refresh();
    const see = {}; document.querySelectorAll('[data-v933-day="' + k + '"] [data-fx]').forEach(e => { const [a, b] = e.dataset.fx.split(':'); see[a] = +b; });
    const snap = () => ({ hp: hpOf(), motiv: motivOf(), trust: S.trust, ...S.stats }), a = snap();
    document.querySelector('[data-v933-day="' + k + '"]').click(); const b = snap(), got = {};
    for (const x in a) if (Math.abs(b[x] - a[x]) > 1e-9) got[x] = Math.round((b[x] - a[x]) * 100) / 100;
    return { see, got, again: V933.pickDay('rest') };
  }, k);
  for (const k of ['train', 'rest', 'people']) { const r = await day(k); assert.ok(Object.keys(r.see).length >= 3); assert.deepEqual(r.got, r.see, k); assert.equal(r.again, false); }
  await reload(p);
  assert.equal(await p.evaluate(() => S.v933.style), 'cnt');
  clean(g);
});

test('v9.33-12 선수 탭: 능력치 막대 5개와 활성/잠금 패시브가 한 화면에 · 기존 3탭으로 돌아갈 수 있다', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { V933.setStyle('inf'); UI.go('player'); }); await p.waitForTimeout(400);
  await p.click('[data-v933-ptab="abil"]'); await p.waitForTimeout(250);
  const r = await p.evaluate(() => ({ bars: [...document.querySelectorAll('[data-v933-bar]')].map(e => [e.dataset.v933Bar, +e.querySelector('b').textContent, e.querySelector('.tr .b').getBoundingClientRect().width > 0]), eff: effStats(), on: document.querySelectorAll('.v933-ps.on').length, off: document.querySelectorAll('.v933-ps:not(.on) .v933-lock').length, sum: document.querySelector('[data-v933-passives]').dataset.v933Passives, tabs: document.querySelectorAll('.v930-ptab.on').length, wide: document.querySelector('.v7-scene-body').scrollWidth }));
  assert.equal(r.bars.length, 5);
  for (const [k, v, w] of r.bars) { assert.ok(Math.abs(v - r.eff[k]) < 0.06, k); assert.ok(w); }
  assert.ok(r.on >= 1 && r.off >= 1); assert.equal(r.sum, r.on + '/' + (r.on + r.off)); assert.equal(r.tabs, 0); assert.ok(r.wide <= 390);
  await p.evaluate(() => V930U.setPTab('skill')); await p.waitForTimeout(200);
  assert.equal(await p.$('[data-v933-abil]'), null); assert.equal((await p.$$('.v930-ptab.on')).length, 1);
  clean(g);
});

test('v9.33-13 리듬 훈련: 키보드·터치 판정, 콤보·정확도 보상, AP·HP 소모 / 조건이 안 되면 연습만', async (t) => {
  const g = await boot(t), p = g.page;
  /* 키보드(F·J)로 앞 절반, 화면 버튼으로 뒤 절반을 박자에 맞춰 친다 */
  const play = (mode, auto) => p.evaluate(({ mode, auto }) => new Promise(res => {
    V933.lastRhythm = null; V933.startRhythm(mode);
    const loop = () => {
      const r = V933.games().rh;
      if (!r) { const w = () => V933.lastRhythm ? res(V933.lastRhythm) : setTimeout(w, 30); return w(); }
      const el = performance.now() - r.t0;
      if (auto) r.notes.forEach((n, i) => {
        if (n.g || el < n.at - 10) return;
        if (i < 12) document.dispatchEvent(new KeyboardEvent('keydown', { code: mode === 'rope' ? 'Space' : n.ln ? 'KeyJ' : 'KeyF', bubbles: true, cancelable: true }));
        else document.querySelector('[data-v933-pad="' + n.ln + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      });
      requestAnimationFrame(loop);
    };
    loop();
  }), { mode, auto });
  await p.evaluate(() => { S.fatigue = 10; S.ap = 3; for (const k of STAT_KEYS) S.stats[k] = 30; V933.openRhythm(); });
  assert.equal((await p.$$('[data-v933-rh]')).length, 2);
  const a = await play('bag', true);
  const s = await p.evaluate(() => ({ ap: S.ap, hp: hpOf(), pow: S.stats.pow, tec: S.stats.tec, spd: S.stats.spd, best: S.v933.rhythm.bag, box: !!document.querySelector('[data-v933-rhrank]') }));
  assert.equal(a.perfect + a.good + a.miss, 24); assert.ok(a.perfect + a.good >= 20, JSON.stringify(a)); assert.ok(a.paid);
  assert.equal(s.ap, 2); assert.equal(s.hp, 82); assert.ok(s.pow > 30.5 && s.tec > 30.2 && s.pow - 30 > s.tec - 30); assert.equal(s.spd, 30); assert.equal(s.best, a.best); assert.ok(s.box);
  /* 잘할수록 많이 오른다 */
  const gain = await p.evaluate(() => [V933.rhGain(24, 0, 24).main, V933.rhGain(12, 6, 10).main, V933.rhGain(0, 0, 0).main]);
  assert.ok(gain[0] > gain[1] && gain[1] > gain[2]);
  /* 연습: AP 0 */
  const pr = await p.evaluate(() => { S.ap = 0; V933.openRhythm(); const t = document.querySelector('[data-v933-rhcost]').textContent; const b = JSON.stringify([S.stats, S.fatigue]); V933.startRhythm('rope'); const paid = V933.games().rh.paid; V933.stopGames(); V933.finishRhythm('rope', 24, 0, 24, paid); return [t.includes('연습'), paid, b === JSON.stringify([S.stats, S.fatigue]), S.ap]; });
  assert.deepEqual(pr, [true, false, true, 0]);
  /* 도중에 그만두면 아무것도 쓰지 않는다 */
  const q = await p.evaluate(() => { S.ap = 2; V933.startRhythm('rope'); document.querySelector('.v933-game .q').click(); return [S.ap, V933.games().rh]; });
  assert.deepEqual(q, [2, null]);
  clean(g);
});

test('v9.33-14 승급 심사: 연타 성공 시에만 승급·보상, 시간 초과면 HP 고갈 연출 / 조건 미달이면 모의 심사', async (t) => {
  const g = await boot(t), p = g.page;
  const mock = await p.evaluate(() => { V933.openTrial(); const b = document.querySelector('[data-v933-trial]').textContent, t0 = S.tier; V933.startTrial(); V933.stopGames(); const h = hpOf(); V933.finishTrial(false, 3, 30, false); return [b, hpOf() === h, tierNext().idx, t0 === S.tier]; });
  assert.deepEqual([mock[0], mock[1], mock[3]], ['모의 심사', true, true]);
  await p.evaluate(() => { tierNext().req.forEach(r => { }); S.trust = 90; for (const k of STAT_KEYS) S.stats[k] = 60; S.wins = 12; S.losses = 1; S.fights = Array.from({ length: 13 }, (_, i) => ({ result: i ? '승' : '패', level: 1 })); S.fatigue = 10; S.motiv = 60; });
  assert.equal(await p.evaluate(() => tierReady()), true);
  const idx = await p.evaluate(() => tierNext().idx);
  /* 실패: 아무것도 치지 않고 시간을 넘긴다 */
  const fail = await p.evaluate(() => new Promise(res => { UI.promote(); document.querySelector('[data-v933-trial]').click(); const r = V933.games().tr; r.t0 = performance.now() - r.ms + 60; const m = S.money, w = () => document.querySelector('[data-v933-fail]') ? res([hpOf(), S.motiv, tierNext().idx, S.money === m]) : setTimeout(w, 30); w(); }));
  assert.deepEqual(fail, [65, 55, idx, true]);
  /* 성공: 실제 터치 + 키보드 연타 */
  const win = await p.evaluate(() => {
    V933.startTrial(); V933.trTap(); const early = V933.games().tr.n; V933.games().tr.t0 = performance.now() - 5;
    const need = V933.games().tr.need, bag = document.querySelector('#v933bag'), before = { m: S.money, st: { ...S.stats } };
    for (let i = 0; i < need; i++) { if (i % 2) bag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); else document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true })); }
    const n = tierNext();
    return { early, idx: n ? n.idx : 99, money: S.money - before.m, up: STAT_KEYS.every(k => S.stats[k] > before.st[k]), wins: S.v933.trial.wins };
  });
  assert.equal(win.early, 0, '시작 전 연타는 세지 않는다'); assert.equal(win.idx, idx + 1); assert.ok(win.money > 0); assert.ok(win.up); assert.equal(win.wins, 1);
  clean(g);
});

test('v9.33-15 지도: 지역을 고르면 보상·난이도·해금 조건 패널이 바뀌고, 5승 보상 상자는 한 번만 열린다', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => v7Open('map')); await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const q = () => { const e = document.querySelector('.v933-region'); return { c: e.dataset.v933Region, t: e.innerText }; };
    const a = q(), i = V933.regionInfo(), d = V930U.regionsData(), other = d.cities.find(c => c !== a.c);
    V930U.pickRegion(other); const b = q();
    const early = V933.claimChest(), s = V930U.regionState(other), nm = s.peers[0].name;
    S.fights = Array.from({ length: 5 }, () => ({ result: '승', opp: nm, level: 1 })); v7Refresh();
    const m = S.money, sp = V922.sp(); document.querySelector('[data-v933-chest]').click();
    return { a, win: i.win, other, b, early, dm: S.money - m, dsp: V922.sp() - sp, again: V933.claimChest(), btn: !!document.querySelector('[data-v933-chest]') };
  });
  assert.notEqual(r.a.c, r.other); assert.equal(r.b.c, r.other);
  for (const x of ['난이도', '승리 상금', '예상 승률', '해금 조건', '시합 입장', '보상 상자']) assert.ok(r.b.t.includes(x), x);
  assert.ok(r.a.t.includes(r.win.toLocaleString('en-US')));
  assert.deepEqual([r.early, r.dm, r.dsp, r.again, r.btn], [false, 100000, 2, false, false]);
  clean(g);
});

test('v9.33-16 코치 영입: 거처·시설 조건 · 오프라인 최대 8시간 · 시계 되돌림 방어 · 월 마감 성장 · 코치 없으면 그대로', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {}; S.money = 5e6; S.gymInvest = 0; S.v931.res = 0; for (const k of STAT_KEYS) S.stats[k] = 30;
    o.none = V933.settle(Date.now() + 9e7);
    o.locked = [V933.hire('road'), V933.hire('film')]; const m = S.money; o.hire = V933.hire('mitt'); o.cost = m - S.money; o.cap = V933.hire('mitt');
    const T = Date.now(), run = (h, res, gym) => { S.v931.res = res; S.gymInvest = gym; S.stats.pow = 30; S.v933.staffAt = T; V933.settle(T + h * 3600e3); return Math.round((S.stats.pow - 30) * 1e4) / 1e4; };
    o.h1 = run(1, 0, 0); o.h4 = run(4, 0, 0); o.h8 = run(8, 0, 0); o.h100 = run(100, 0, 0); o.boost = run(1, 2, 2);
    S.v933.staffAt = T; const p0 = S.stats.pow; V933.settle(T - 5e6); o.back = S.stats.pow - p0; o.backAt = S.v933.staffAt === T - 5e6;
    o.open = [V933.hire('road'), V933.hire('film'), V933.hire('mitt')]; o.lv = S.v933.staff.mitt.lv;
    V933.openStaff(); o.rows = document.querySelectorAll('[data-v933-staff]').length;
    return o;
  });
  assert.equal(r.none, null); assert.deepEqual(r.locked, [false, false]); assert.equal(r.hire, true); assert.equal(r.cost, 60000); assert.equal(r.cap, false);
  assert.ok(r.h1 > 0); assert.ok(Math.abs(r.h4 / r.h1 - 4) < 0.05); assert.equal(r.h100, r.h8, '8시간까지만 쌓인다'); assert.ok(r.boost > r.h1 * 1.15, '거처·시설이 좋을수록 빠르다');
  assert.equal(r.back, 0); assert.ok(r.backAt); assert.deepEqual(r.open, [true, true, true]); assert.equal(r.lv, 2); assert.equal(r.rows, 5);
  /* 앱을 껐다 켠 경우 */
  await p.evaluate(() => { S.stats.pow = 30; S.v933.staffAt = Date.now() - 3 * 3600e3; save(); window.save = () => { }; });
  await reload(p);
  const off = await p.evaluate(() => [S.stats.pow, S.v933.staffLast.h]);
  assert.ok(off[0] > 30.1); assert.equal(off[1], 3);
  const mon = await p.evaluate(() => { const a = S.stats.pow, m = S.months; S.ap = 0; endMonth(); return [S.months - m, S.v933.staffLast.h, S.stats.pow - a]; });
  assert.equal(mon[0], 1); assert.equal(mon[1], 2);
  clean(g);
});

test('v9.33-17 실제 시합 상금이 통산 상금(골드 타이거 조건)에 쌓이고, 새 레이어가 시합을 막지 않는다', async (t) => {
  const g = await boot(t), p = g.page;
  await goToLiveMatch(p);
  await p.evaluate(() => { for (const k of STAT_KEYS) M.me && (M.me[k] = 90); M.oppHp = 1; });
  const f = await finishMatch(p, { waitMs: 60000 });
  assert.ok(f.finished);
  const r = await p.evaluate(() => { const m = S.money, a = S.v933.purse, n = S.fights.length; window.finishMatch(); return { dm: S.money - m, dp: S.v933.purse - a, n: S.fights.length - n }; });
  assert.equal(r.n, 1); assert.ok(r.dm > 0); assert.equal(r.dp, r.dm);
  clean(g);
});
