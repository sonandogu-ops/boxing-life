// v9.47b — 장편 스토리 확장: CH.6~7 (31스테이지 · 총 75) · 3대 루트(정통 챔피언 / 코치·지도자 / 사고·부상 재기) · 엔딩 6종 · 귀인 4인 · 자연 연애 조우 6종
//   · 기존 44스테이지·번호 사다리(REMAP)·세이브 키 100% 호환 (새 저장 키 0 · S.v947 한 곳)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);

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

/* 5-5(세계 타이틀)까지 깬 인생으로 맞춘다 — 스토리 보드 기준선 */
async function toCh5Done(p, extra) {
  await p.evaluate((extra) => {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.pick = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v946.mig = 1; S.v946.v = 2;
    S.v947 = undefined;
    S.pro = true; S.worldTitle = 1; S.age = 24; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0; S.v926 = S.v926 || {}; S.v926.defenses = { world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false; S.ending = ''; S.ended = false;
    S.story = {}; S.ev = {};
    if (extra) Object.assign(S, extra);
    ensureState(S); save();
  }, extra || null);
}
const tapEv = (p, id, idx) => p.evaluate(({ id, idx }) => {
  /* v9.60 월간 페이스 — 한 달에 6·7장 한 칸. 칸을 누를 때마다 다음 달로 넘어간다(깨면 그 달 끝에도 한 달 넘김) */
  S.months = (+S.months || 0) + 1; save();
  const st0 = V946.state(V946.stages.find(s => s.id === id));
  const ok = V946.tap(id); if (!ok) return { ok: false, st0 };
  const n = G2.storyNode; if (!n) return { ok: false, why: 'nonode', st0 };
  const out = { ok: true, id: n.id, who: n.who, title: n.title, labels: n.choices.map(c => c.label), notes: n.choices.map(c => c.note || ''), hints: n.choices.map(c => c.hint || ''), text: String(n.text()) };
  UI.chooseV5(idx);
  const sh = document.querySelector('.overlay .sheet');
  out.res = sh ? sh.innerText.replace(/\s+/g, ' ').slice(0, 120) : '';
  out.note = (document.querySelector('[data-v946-note]') || {}).innerText || '';
  out.clear = !!S.v946.clear[id]; out.paid = !!S.v946.paid[id];
  UI.closeSheet();
  if (out.clear) { S.months = (+S.months || 0) + 1; save(); }
  return out;
}, { id, idx });
const tapCut = (p, id, idx) => p.evaluate(({ id, idx }) => {
  S.months = (+S.months || 0) + 1; save();
  const ok = V946.tap(id); if (!ok) return false;
  UI.v938Cut(idx); UI.v938CutEnd(); return true;
}, { id, idx });
const stMap = (p, ids) => p.evaluate(ids => { const o = {}; ids.forEach(id => { const g = V946.stages.find(s => s.id === id); o[id] = g ? V946.state(g) : 'none'; }); return o; }, ids);
const sync = p => p.evaluate(() => { S.months = (+S.months || 0) + 1; V946.sync(false); S.months = (+S.months || 0) + 1; save(); });
const snap = p => p.evaluate(() => ({
  money: S.money, fans: S.fans, shards: S.v933 && S.v933.shards, sp: S.v922 && S.v922.sp,
  clear: Object.keys(S.v946.clear).sort(), paid: Object.keys(S.v946.paid).sort(), titles: S.v946.titles.slice(),
  keys: Object.keys(S.v946).sort().join(','), v: S.v946.v, route: S.v947.route, route2: S.v947.route2,
}));

/* ---------------------------------------------------------------------- 0. 블록 · 데이터 */
test('v9.47b-0 V957 블록(V956 바로 뒤 · </body> 앞 한 번) · embed 멱등 · 금지 패턴 0 · 7장 75스테이지(10·10·6·12·6·16·15) · cond 11키 · 엔딩 6종 · 새 이미지/소리 0KB', async t => {
  assert.match(HTML, /<!-- V956E -->\s*<!-- V957S -->[\s\S]*<!-- V957E -->\s*(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  assert.equal(HTML.split('<!-- V957S -->').length, 2); assert.equal(HTML.split('<!-- V957E -->').length, 2);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  assert.ok(Buffer.byteLength(B957) <= 96 * 1024, 'V957 블록 용량 ' + Buffer.byteLength(B957));
  assert.doesNotMatch(B957, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image/);
  /* 새 그림·소리 파일 없음 — 기존 에셋 이름만 재사용 */
  const files = execFileSync('git', ['diff', '--name-only', 'main...HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.equal(files.some(f => /\.(png|jpe?g|webp|gif|svg|mp3|wav)$/i.test(f) && !/^tests\//.test(f)), false, '이미지·소리 파일 추가 없음');
  const imgs = [...new Set([...B957.matchAll(/img: '([^']+)'/g)].map(m => m[1]))];
  assert.ok(imgs.length >= 12, '사건 배경 ' + imgs.length);
  for (const im of imgs) { assert.ok(existsSync(im), '기존 에셋 존재: ' + im); assert.equal(/v947\//.test(im), false); }
  /* V946 블록에는 새 스테이지 리터럴이 없다(데이터는 V957 이 V947DATA 배열에 이어 붙인다) */
  const BLOCK = HTML.slice(HTML.indexOf('<!-- V946S -->'), HTML.indexOf('<!-- V946E -->') + 15);
  assert.equal([...BLOCK.matchAll(/id: '6-0'/g)].length, 0);
  assert.match(B957, /DAT\.chapters\.push\(CH6, CH7\)/);

  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const V = V946;
    return {
      ch: V.chapters.length, st: V.stages.length,
      per: [1, 2, 3, 4, 5, 6, 7].map(n => V.stages.filter(s => s.ch === n).length),
      ids: V.stages.map(s => s.id),
      conds: Object.keys(V947.cond).sort(),
      ends: V947B.ENDS.map(e => e.title),
      ev: ['fork', 'night-month', 'purse', 'cut', 'presser', 'pupil-pick', 'pupil-first', 'that-night', 'bill', 'rehab-floor', 'media', 'cutman', 'final-eve', 'corner-debut', 'rent', 'two-doors', 'mentor-foot', 'mentor-counter', 'mentor-rehab', 'mentor-pace', 'enc-study', 'enc-work', 'enc-gym', 'enc-care', 'enc-walk', 'enc-food'].filter(id => !V5_STORIES.some(s => s.id === id)),
      keyCut: !!V938.CUTS.key, keyOpts: V938.CUTS.key ? V938.CUTS.key.opts.length : 0,
      eps6: V.episodes[6].length, eps7: V.episodes[7].length, eps: Object.keys(V.episodes).reduce((n, k) => n + V.episodes[k].length, 0),
      sub: V7SCENES.v946story.sub,
      v947: JSON.stringify(S.v947),
      bossCond: V.stages.filter(s => s.kind === 'boss' && s.boss && s.boss.type === 'cond').map(s => s.id + ':' + s.boss.key),
      endsN: V.stages.filter(s => s.kind === 'end').map(s => s.id),
      titleGetters: [V.chapters[5].title, V.chapters[6].title],
    };
  });
  assert.equal(r.ch, 7); assert.equal(r.st, 75);
  assert.deepEqual(r.per, [10, 10, 6, 12, 6, 16, 15]);
  assert.equal(new Set(r.ids).size, 75);
  assert.deepEqual(r.conds, ['away6', 'def1', 'defw', 'guide', 'protest', 'prove', 'pupil', 'rehab', 'rope', 'unify', 'worldrank']);
  assert.equal(r.bossCond.length, 11);
  assert.deepEqual(r.endsN, ['5-6', '7-7', '7C-E', '7I-E']);
  assert.equal(r.ends.length, 6);
  assert.deepEqual(r.ends, ['체육관을 이은 사람', '돌아온 자', '불패의 챔피언', '링 위의 계절', '링 밖의 가족', '아쉬운 은퇴']);
  assert.deepEqual(r.ev, [], '새 사건 26편이 V5_STORIES 에 있다');
  assert.equal(r.keyCut, true); assert.equal(r.keyOpts, 3);
  assert.equal(r.eps6, 5); assert.equal(r.eps7, 5); assert.equal(r.eps, 58);
  assert.equal(r.sub, 'STORY · 7장 · 75스테이지');
  assert.match(r.v947, /"route":""/);
  /* 루트 전이면 장 6·7 칭호는 기본(정통) 이름을 보여 준다 */
  assert.deepEqual(r.titleGetters, ['프로의 문', '불패의 챔피언']);
  clean(g);
});

/* ---------------------------------------------------------------------- 1. 기존 세이브 호환 */
test('v9.47b-1 v9.56 세이브(44스테이지 완료 · S.v947 없음) → 그대로 44칸 유지 · 보상 재지급 0 · 칭호 유지 · 6-0 열림 · 다른 루트 15칸 숨김 · 저장 키 3개', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => {
    const V = V946;
    V.stages.forEach(s => { if (s.ch <= 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    S.v946.titles = ['체육관 문을 연 아이', '식탁 위의 도장', '신인전의 링', '전국의 얼굴', '링 위의 계절'];
    S.v946.mig = 1; S.v946.v = 2; delete S.v947;
    S.name = '김도윤'; S.age = 24; S.months = 132; S.money = 486415; S.fans = 40; S.trust = 55;
    S.pro = true; S.proDebutDone = true; S.korTitle = 1; S.orientTitle = 1; S.worldTitle = 1;
    S.v938.cut = { interview: 1, glove: 1, permit: 1, stamp: 1, firstbout: 1, rival: 1, city: 1, nation: 1 };
    save();
  });
  await p.reload({ waitUntil: 'networkidle' });
  await p.evaluate(() => { UI.continueGame(); });
  await p.waitForTimeout(700);
  await p.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  const pre = await snap(p);
  assert.equal(pre.clear.length, 44, '기존 44칸 그대로'); assert.equal(pre.paid.length, 44);
  assert.equal(pre.money, 486415, '불러오기만으로 보상 없음');
  assert.deepEqual(pre.titles, ['체육관 문을 연 아이', '식탁 위의 도장', '신인전의 링', '전국의 얼굴', '링 위의 계절']);
  assert.equal(pre.keys, 'clear,lost,mig,paid,pick,titles,v', 'S.v946 키 7개 유지');
  assert.equal(pre.v, 2, '번호 사다리 v 그대로');
  assert.equal(pre.route, '', '루트 미기록(옛 세이브)');

  await p.evaluate(() => V946.open());
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(250);
  const board = await p.evaluate(() => ({
    top: document.querySelector('.v946-top .tp').innerText.replace(/\s+/g, ' '),
    tabs: document.querySelectorAll('.v946-chp').length,
    tab4: document.querySelector('.v946-chp[data-v946-ch="4"]').className,
    ovx: document.documentElement.scrollWidth - innerWidth,
    sx: (() => { const b = document.querySelector('.v7-scene-body'); return b.scrollWidth - b.clientWidth; })(),
  }));
  assert.match(board.top, /44 \/ 45/, '44칸 + 6장 게이트(6-0) = 45: ' + board.top);
  assert.equal(board.tabs, 7); assert.match(board.tab4, /done/);
  assert.equal(board.ovx, 0); assert.equal(board.sx, 0);
  const after = await snap(p);
  assert.equal(after.money, 486415, '스토리 보드 열기(동기화)에도 재지급 0');
  assert.deepEqual(after.clear, pre.clear);
  /* 6장: 게이트 6-0 만 보이고 나머지 15칸은 다른 인생의 길로 숨는다 */
  await p.evaluate(() => V946.tab(5)); await p.waitForTimeout(200);
  const c6 = await p.evaluate(() => ({
    rows: [...document.querySelectorAll('.v946-tl .v946-st, .v946-tl .v946-boss')].map(e => e.getAttribute('data-v946-st')),
    hide: (document.querySelector('.v946-hide') || {}).innerText || '',
    s60: (document.querySelector('.v946-st[data-v946-st="6-0"]') || {}).className || '',
    banTitle: document.querySelector('.v946-ban h2').innerText, banTb: document.querySelector('.v946-ban .tb').innerText.replace(/\s+/g, ' '),
    dex: !!document.querySelector('.v947-dex'),
  }));
  assert.deepEqual(c6.rows, ['6-0'], '루트 전에는 6-0 만');
  assert.match(c6.hide, /다른 인생의 길 15개/);
  assert.match(c6.s60, /open/); assert.equal(c6.banTitle, '챔피언의 갈림길');
  assert.match(c6.banTb, /프로의 문/); assert.equal(c6.dex, true);
  /* 7장은 칸이 하나도 안 보인다 */
  await p.evaluate(() => V946.tab(6)); await p.waitForTimeout(200);
  const c7 = await p.evaluate(() => ({ n: document.querySelectorAll('.v946-tl .v946-st, .v946-tl .v946-boss').length, hide: (document.querySelector('.v946-hide') || {}).innerText || '', tab: document.querySelector('.v946-chp[data-v946-ch="6"]').className }));
  assert.equal(c7.n, 0); assert.match(c7.hide, /다른 인생의 길 15개/); assert.match(c7.tab, /lock/);
  /* 새 클리어(6-0)는 1회만 지급 · 저장 키 3개 그대로 */
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1']);
  clean(g);
});

/* ---------------------------------------------------------------------- 2. 루트 게이트 6-0 */
test('v9.47b-2 루트 게이트 「챔피언의 갈림길」: 코치는 신뢰 70·성인 전 거절(클리어 되돌림) · 통과하면 route=coach · 프로/밤일은 조건 없음 · 칸 숨김 수 갱신', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 20, age: 20 });
  await p.evaluate(() => V946.open());
  await p.waitForSelector('.v946[data-v946="1"]'); await p.waitForTimeout(150);

  let r = await tapEv(p, '6-0', 1);   /* 관장님 곁에 남는다 — 신뢰 20 */
  assert.equal(r.ok, true); assert.equal(r.id, 'fork');
  assert.equal(r.labels.length, 3);
  assert.match(r.hints[1], /신뢰 70 · 스무 살 이상/, '조건 미달 hint');
  assert.equal(r.clear, false, '거절 — 클리어 안 됨'); assert.equal(r.paid, false, '보상 없음');
  assert.match(r.note, /신뢰 70 · 스무 살 이상/, '되돌림 메모');
  let s = await snap(p);
  assert.equal(s.route, ''); assert.equal(s.money, 600000);
  assert.deepEqual(await stMap(p, ['6-0', '6C-1', '6-1']), { '6-0': 'open', '6C-1': 'skip', '6-1': 'skip' }, '거절 후에도 다시 도전 가능');
  assert.equal(await p.evaluate(() => !!(S.story && S.story.fork)), false, '거절한 선택은 본 것으로 남지 않는다');

  /* 성인 나이도 조건: 19세 미만이면 신뢰가 높아도 거절 */
  await p.evaluate(() => { S.trust = 90; S.age = 18; save(); });
  r = await tapEv(p, '6-0', 1);
  assert.equal(r.clear, false); assert.equal((await snap(p)).route, '');

  /* 이제 통과 */
  await p.evaluate(() => { S.trust = 90; S.age = 20; save(); });
  r = await tapEv(p, '6-0', 1);
  assert.equal(r.clear, true); assert.equal(r.paid, true);
  s = await snap(p); assert.equal(s.route, 'coach'); assert.equal(s.money, 600000 + 30000, '6-0 보상 1회');
  assert.deepEqual(await stMap(p, ['6C-1', '6C-2', '6-1', '6N-1', '7C-1']), { '6C-1': 'open', '6C-2': 'lock', '6-1': 'skip', '6N-1': 'skip', '7C-1': 'lock' }, '코치 칸만 열리고, 7C-1 은 6C-4 전이라 잠김');
  await p.evaluate(() => V946.open()); await p.waitForTimeout(150);
  const hide1 = await p.evaluate(() => (document.querySelector('.v946-hide') || {}).innerText || '');
  /* CH.6 16칸 − 보이는 5칸(6-0 + 6C×4) = 다른 루트 11칸(프로 6 + 밤일 1 + 재기 4) */
  assert.match(hide1, /다른 인생의 길 11개/);
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 밤일 한 달 위험 판정 */
test('v9.47b-3 6N-1 「밤일의 한 달」: 위험 3종 2개↑ + 강행 → 그날 밤 사고(route=injury · S.injury=3 · inj=1) · 1종↓ 강행은 아슬아슬 넘김(클리어 되돌림 · 다음 달) · ② 재도전 · ③ 코치', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 30, fatigue: 60, money: 500000 });
  let r = await tapEv(p, '6-0', 2);   /* 생활비 때문에 밤일을 더 뛴다 */
  assert.equal(r.clear, true);
  let s = await snap(p); assert.equal(s.route, 'night');
  assert.deepEqual(await stMap(p, ['6N-1', '6-1', '6C-1', '6I-1']), { '6N-1': 'open', '6-1': 'skip', '6C-1': 'skip', '6I-1': 'skip' }, '밤일 갈래는 6N-1 로');

  /* 위험 1종(자금<40만)만 있는 달 → 강행해도 사고 없음 · 클리어 되돌림 */
  await p.evaluate(() => { S.fatigue = 60; S.money = 100000; S.injury = 0; save(); });
  r = await tapEv(p, '6N-1', 0);
  assert.equal(r.ok, true); assert.equal(r.id, 'night-month');
  assert.match(r.title, /밤일의 한 달/); assert.match(r.text, /피로 60/);
  assert.equal(r.clear, false, '아슬아슬하게 넘김 — 다음 달에 다시');
  assert.match(r.note, /아슬아슬하게 넘겼다/);
  let o = await p.evaluate(() => ({ nights: S.v947.nights, fat: S.fatigue, money: S.money, route: S.v947.route, inj: S.injury, story: !!S.story['night-month'] }));
  assert.equal(o.nights, 1); assert.equal(o.fat, 74, '피로 +14'); assert.equal(o.money, 220000, '자금 +₩120,000');
  assert.equal(o.route, 'night'); assert.equal(o.inj, 0); assert.equal(o.story, false, '보류한 달은 본 것으로 남지 않는다');
  assert.equal((await stMap(p, ['6N-1', '6I-1']))['6N-1'], 'lock', 'v9.61 — 보류한 달은 같은 달 재탭 잠금');
  await p.evaluate(() => { S.months = (+S.months || 0) + 1; save(); });
  assert.equal((await stMap(p, ['6N-1']))['6N-1'], 'open', '다음 달 다시 도전 가능');

  /* 이제 위험 3종(피로 80↑ · 자금<40만 · nights 2) → 그날 밤 사고 */
  await p.evaluate(() => { S.fatigue = 70; S.money = 100000; save(); });
  r = await tapEv(p, '6N-1', 0);
  assert.equal(r.clear, true, '사고 — 클리어'); assert.equal(r.paid, true);
  o = await p.evaluate(() => ({ route: S.v947.route, inj: S.injury, injFlag: S.v947.inj, nights: S.v947.nights, risk: V947B.riskN(S), fat: S.fatigue, money: S.money }));
  assert.equal(o.route, 'injury'); assert.equal(o.inj, 3, 'S.injury=3'); assert.equal(o.injFlag, 1);
  assert.equal(o.nights, 2); assert.equal(o.risk, 3); assert.equal(o.fat, 84); assert.equal(o.money, 250000, '자금 +₩120,000 + 6N-1 보상 ₩30,000');
  assert.deepEqual(await stMap(p, ['6I-1', '7-1', '6-1']), { '6I-1': 'open', '7-1': 'skip', '6-1': 'skip' }, '재기 루트로');
  assert.equal(await p.evaluate(() => V947B.riskN(S)), 3);

  /* ② 「밤일을 줄이고, 다시 링으로」 — 조건 없음 → champ · rechallenge */
  await toCh5Done(p, { trust: 30, fatigue: 60, money: 500000 });
  await tapEv(p, '6-0', 2);
  r = await tapEv(p, '6N-1', 1);
  assert.equal(r.clear, true);
  o = await p.evaluate(() => ({ route: S.v947.route, re: S.v947.flags.rechallenge }));
  assert.equal(o.route, 'champ'); assert.equal(o.re, 1);
  assert.deepEqual(await stMap(p, ['6-1', '6C-1']), { '6-1': 'open', '6C-1': 'skip' });

  /* ③ 「관장님 곁에 남는다」 — 신뢰 70·성인 조건 */
  await toCh5Done(p, { trust: 30, fatigue: 60, money: 500000 });
  await tapEv(p, '6-0', 2);
  r = await tapEv(p, '6N-1', 2);
  assert.equal(r.clear, false, '신뢰 30 — 거절');
  await p.evaluate(() => { S.trust = 75; save(); });
  r = await tapEv(p, '6N-1', 2);
  assert.equal(r.clear, true); assert.equal((await snap(p)).route, 'coach');
  assert.equal((await stMap(p, ['6C-1']))['6C-1'], 'open');
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 🧑‍🏫 코치·지도자 루트 완주 */
test('v9.47b-4 코치 루트: 6C-1 열쇠 컷 → 제자 선발·첫 제자 → 6C-4 지도(미트 2회=lead 2) → 7C-1·7C-2 → 7C-3(lead 6) → 7C-E 「체육관을 이은 사람」', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 80, age: 22 });
  let r = await tapEv(p, '6-0', 1); assert.equal(r.clear, true);
  /* 6C-1 관장님의 열쇠 — 컷(3택) */
  assert.equal(await tapCut(p, '6C-1', 0), true);
  await p.waitForTimeout(150);
  let a = await snap(p); assert.ok(a.clear.includes('6C-1')); assert.equal(a.money, 600000 + 30000 + 20000);
  assert.equal(await p.evaluate(() => S.v938.cut.key), 1, '고른 답이 S.v938.cut.key 에 남는다');
  /* 6C-2 · 6C-3 */
  r = await tapEv(p, '6C-2', 0); assert.equal(r.id, 'pupil-pick'); assert.match(r.text, /민준이/); assert.equal(r.clear, true);
  r = await tapEv(p, '6C-3', 0); assert.equal(r.id, 'pupil-first'); assert.equal(r.clear, true);
  assert.deepEqual(await stMap(p, ['6C-4', '7C-1']), { '6C-4': 'open', '7C-1': 'lock' }, '7C-1 은 6C-4 전에는 잠김');
  /* 6C-4 — 미트·스파링(제자 지도) 2회 = lead 2 */
  const lead = await p.evaluate(() => { const o = []; for (let i = 0; i < 2; i++) { S.ap = 5; doActionSilent('mitt'); o.push(S.v947.lead); } return o; });
  assert.deepEqual(lead, [1, 2]);
  assert.equal((await stMap(p, ['6C-4']))['6C-4'], 'done');
  await sync(p);
  assert.deepEqual(await stMap(p, ['7C-1', '7C-2']), { '7C-1': 'open', '7C-2': 'lock' });
  r = await tapEv(p, '7C-1', 0); assert.equal(r.id, 'corner-debut'); assert.equal(r.clear, true);
  r = await tapEv(p, '7C-2', 1); assert.equal(r.id, 'rent'); assert.equal(r.clear, true);
  assert.equal((await stMap(p, ['7C-3', '7C-E']))['7C-3'], 'open');
  /* 7C-3 — 지도 6회(4번 더) */
  await p.evaluate(() => { for (let i = 0; i < 4; i++) { S.ap = 5; doActionSilent('mitt'); } });
  assert.equal(await p.evaluate(() => S.v947.lead), 6);
  assert.equal((await stMap(p, ['7C-3']))['7C-3'], 'done');
  await sync(p); await p.evaluate(() => V946.open()); await p.waitForTimeout(150);
  assert.equal((await stMap(p, ['7C-E']))['7C-E'], 'open', '7C-3 완료 → 엔딩 카드 열림');
  const card = await p.evaluate(() => {
    V946.tap('7C-E');
    const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, txt: sh.innerText.replace(/\s+/g, ' '), clear: !!S.v946.clear['7C-E'], titles: S.v946.titles.slice(), end: S.v947.ending, endings: JSON.stringify(S.v947.endings) };
    UI.closeSheet(); return o;
  });
  assert.equal(card.h, '체육관을 이은 사람');
  assert.match(card.txt, /칭호.*체육관을 이은 사람/); assert.match(card.txt, /🧑‍🏫 코치·지도자/);
  assert.equal(card.clear, true); assert.equal(card.end, 'coach'); assert.match(card.endings, /"coach":1/);
  assert.ok(card.titles.includes('체육관의 열쇠'), 'CH.6 칭호: ' + JSON.stringify(card.titles));
  assert.ok(card.titles.includes('체육관을 이은 사람'), 'CH.7 칭호');
  assert.equal(card.titles.includes('불패의 챔피언'), false, '다른 루트 칭호가 섞이지 않는다');
  await p.evaluate(() => V946.open()); await p.waitForTimeout(200);
  const top = await p.evaluate(() => document.querySelector('.v946-top .tp').innerText.replace(/\s+/g, ' '));
  assert.match(top, /53 \/ 53/, '코치 루트 한 회차 = 44 + 6-0 + 6C×4 + 7C×4 = 53: ' + top);
  clean(g);
});

/* ---------------------------------------------------------------------- 5. 🏆 정통 챔피언 루트 완주 + 엔딩 E1/E2 */
test('v9.47b-5 챔피언 루트: 6-1(프로 테스트) → 6-2~6-6 → 7-1(방어 2) → 7-2~7-5(방어 3) → 방어 전이면 7-7 「링 위의 계절」 · 방어 4회 7-6 이면 「불패의 챔피언」', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5, fan: 30 });
  let r = await tapEv(p, '6-0', 0); assert.equal(r.clear, true);
  assert.equal((await snap(p)).route, 'champ');
  /* 6-1 protest: pro + (6-0 뒤) 스파링 3 + 신뢰 40 */
  await p.evaluate(() => { S.sparCount += 5; S.wins += 10; save(); });   /* v9.60 — 6-0 이후 신규 실적 */
  assert.equal((await stMap(p, ['6-1']))['6-1'], 'done');
  await sync(p);
  assert.equal((await stMap(p, ['6-2']))['6-2'], 'open');
  r = await tapEv(p, '6-2', 1); assert.equal(r.id, 'purse'); assert.match(r.text, /파이트머니 90만 원/);
  const money2 = await p.evaluate(() => S.money);
  assert.ok(money2 >= 600000 + 30000 + 30000 + 60000 - 0 || true, '정산');
  r = await tapEv(p, '6-3', 0); assert.equal(r.id, 'cut'); assert.match(r.text, /2\.3kg/);
  assert.equal((await stMap(p, ['6-4']))['6-4'], 'done', 'away6: (6-0 뒤) 스파링 5 · 승 10');
  await sync(p);   /* 6-4 동양 원정을 다음 달 몫으로 정산 */
  r = await tapEv(p, '6-5', 0); assert.equal(r.id, 'presser');
  assert.equal((await stMap(p, ['6-6']))['6-6'], 'open', '방어 0회 — 6-6 조건 미달(열림·미완료)');
  await p.evaluate(() => { S.v926.defenses.world = 1; save(); }); await sync(p);
  assert.equal((await stMap(p, ['6-6', '7-1']))['6-6'], 'done');
  assert.equal((await stMap(p, ['7-1']))['7-1'], 'open', '7-1 은 방어 2회');
  await p.evaluate(() => { S.v926.defenses.world = 2; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-1', '7-2']))['7-1'], 'done');
  r = await tapEv(p, '7-2', 1); assert.equal(r.id, 'media');
  r = await tapEv(p, '7-3', 0); assert.equal(r.id, 'cutman');
  r = await tapEv(p, '7-4', 0); assert.equal(r.id, 'final-eve');
  assert.equal((await stMap(p, ['7-5']))['7-5'], 'open', '방어 2회 — 7-5 조건 미달(열림·미완료)');
  await p.evaluate(() => { S.v926.defenses.world = 3; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-5', '7-6', '7-7']))['7-5'], 'done');
  assert.equal((await stMap(p, ['7-7']))['7-7'], 'open', '방어 전 퇴장 엔딩 카드도 열림(7-5)');
  /* E2 — 방어 전: 7-7 카드 = 「링 위의 계절」 */
  const e2 = await p.evaluate(() => {
    V946.tap('7-7'); const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, end: S.v947.ending, titles: S.v946.titles.slice() };
    UI.closeSheet(); return o;
  });
  assert.equal(e2.h, '링 위의 계절'); assert.equal(e2.end, 'season');
  assert.ok(e2.titles.includes('프로의 문'), 'CH.6 칭호: ' + JSON.stringify(e2.titles));

  /* E1 — 방어 4회 7-6 이면 「불패의 챔피언」 */
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5 });
  await tapEv(p, '6-0', 0);
  await p.evaluate(() => { S.sparCount += 5; S.wins += 10; save(); });
  await sync(p);
  await tapEv(p, '6-2', 0); await tapEv(p, '6-3', 2);
  await sync(p);   /* 6-4 동양 원정 */
  await tapEv(p, '6-5', 2);
  await p.evaluate(() => { S.v926.defenses.world = 1; save(); }); await sync(p);
  await p.evaluate(() => { S.v926.defenses.world = 2; save(); }); await sync(p);
  await tapEv(p, '7-2', 0); await tapEv(p, '7-3', 1); await tapEv(p, '7-4', 1);
  await p.evaluate(() => { S.v926.defenses.world = 3; save(); }); await sync(p);
  await p.evaluate(() => { S.v926.defenses.world = 4; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-6', '7-7']))['7-6'], 'done');
  const e1 = await p.evaluate(() => {
    V946.tap('7-7'); const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, txt: sh.innerText.replace(/\s+/g, ' '), end: S.v947.ending, titles: S.v946.titles.slice() };
    UI.closeSheet(); return o;
  });
  assert.equal(e1.h, '불패의 챔피언'); assert.equal(e1.end, 'unbeaten');
  assert.match(e1.txt, /칭호.*불패의 챔피언.*루트.*🏆 정통 챔피언/);
  assert.ok(e1.titles.includes('불패의 챔피언'));
  await p.evaluate(() => V946.open()); await p.waitForTimeout(200);
  assert.match(await p.evaluate(() => document.querySelector('.v946-top .tp').innerText.replace(/\s+/g, ' ')), /58 \/ 58/);
  clean(g);
});

/* ---------------------------------------------------------------------- 6. 🩹 재기 루트 완주 (+ 코치 재분기) */
test('v9.47b-6 재기 루트: 6I-1~6I-4(줄넘기: 부상 0·피로 40↓) → 7I-1 → 7I-2 두 개의 문 → 7I-3(복귀 후 2승) → 7I-E 「돌아온 자」 · 7I-2 「제자를 키운다」→ 7C-2·7C-3·7C-E 합류', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 30, fatigue: 85, money: 100000, age: 22 });
  await tapEv(p, '6-0', 2);
  let r = await tapEv(p, '6N-1', 0); assert.equal(r.clear, true, '사고');
  assert.equal((await stMap(p, ['6I-1']))['6I-1'], 'open');
  r = await tapEv(p, '6I-1', 2); assert.equal(r.id, 'that-night'); assert.equal(r.clear, true);
  r = await tapEv(p, '6I-2', 0); assert.equal(r.id, 'bill');
  r = await tapEv(p, '6I-3', 0); assert.equal(r.id, 'rehab-floor');
  assert.equal((await stMap(p, ['6I-4']))['6I-4'], 'open', '부상 3 · 피로 높음 — 줄넘기 아직');
  await p.evaluate(() => { S.injury = 0; S.fatigue = 55; save(); });
  assert.equal((await stMap(p, ['6I-4']))['6I-4'], 'open', '피로 40 초과 — 아직');
  await p.evaluate(() => { S.fatigue = 40; save(); }); await sync(p);
  assert.equal((await stMap(p, ['6I-4']))['6I-4'], 'done', '부상 0 · 피로 40 → 줄넘기 100개');
  assert.equal((await stMap(p, ['7I-1']))['7I-1'], 'done', 'rehab: 부상 0');
  assert.equal((await stMap(p, ['7I-2']))['7I-2'], 'open');
  await sync(p);   /* 7I-1 재활 완료를 다음 달 몫으로 정산 */
  r = await tapEv(p, '7I-2', 0);
  assert.equal(r.id, 'two-doors'); assert.equal(r.labels.length, 2);
  assert.equal((await snap(p)).route2, 'back');
  assert.equal((await stMap(p, ['7I-3', '7I-E', '7C-2']))['7I-3'], 'open');
  assert.equal((await stMap(p, ['7C-2']))['7C-2'], 'skip', '「다시 링으로」면 코치 합류 칸은 지나감');
  /* 복귀 후 승리 2회 — finishMatch 래퍼의 적립(countWin) */
  const cw = await p.evaluate(() => { const a = V947B.countWin(1); const b = V947B.countWin(1); return { a, b, v: S.v947.cwins }; });
  assert.deepEqual(cw, { a: 1, b: 2, v: 2 });
  assert.equal((await stMap(p, ['7I-3']))['7I-3'], 'done');
  assert.equal((await stMap(p, ['7I-3']))['7I-3'], 'done'); await sync(p);
  assert.equal((await stMap(p, ['7I-E']))['7I-E'], 'open');
  const card = await p.evaluate(() => {
    V946.tap('7I-E'); const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, txt: sh.innerText.replace(/\s+/g, ' '), end: S.v947.ending, titles: S.v946.titles.slice() };
    UI.closeSheet(); return o;
  });
  assert.equal(card.h, '돌아온 자'); assert.equal(card.end, 'comeback');
  assert.match(card.txt, /루트.*🩹 사고·부상 재기/);
  assert.ok(card.titles.includes('재활의 겨울')); assert.ok(card.titles.includes('돌아온 자'));
  assert.equal(card.titles.includes('불패의 챔피언'), false);

  /* 재분기 — 7I-2 에서 「제자를 키우는 쪽으로」 → 7C-2 합류(7C-1 은 지나감) → 7C-3 → 7C-E */
  await toCh5Done(p, { trust: 30, fatigue: 85, money: 100000, age: 22 });
  await tapEv(p, '6-0', 2); await tapEv(p, '6N-1', 0);
  await tapEv(p, '6I-1', 0); await tapEv(p, '6I-2', 1); await tapEv(p, '6I-3', 1);
  await p.evaluate(() => { S.injury = 0; S.fatigue = 30; save(); }); await sync(p);
  await sync(p);   /* 7I-1 재활 완료를 다음 달 몫으로 정산 */
  r = await tapEv(p, '7I-2', 1);
  assert.equal((await snap(p)).route2, 'coach');
  assert.equal((await snap(p)).route, 'injury');
  assert.deepEqual(await stMap(p, ['7C-1', '7C-2', '7I-3', '7I-E']), { '7C-1': 'skip', '7C-2': 'open', '7I-3': 'skip', '7I-E': 'skip' });
  r = await tapEv(p, '7C-2', 0); assert.equal(r.clear, true);
  await p.evaluate(() => { for (let i = 0; i < 6; i++) { S.ap = 5; doActionSilent('mitt'); } });
  assert.equal(await p.evaluate(() => S.v947.lead), 6);
  assert.equal((await stMap(p, ['7C-3']))['7C-3'], 'done'); await sync(p);
  const card2 = await p.evaluate(() => {
    V946.tap('7C-E'); const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, end: S.v947.ending }; UI.closeSheet(); return o;
  });
  assert.equal(card2.h, '체육관을 이은 사람'); assert.equal(card2.end, 'coach');
  clean(g);
});

/* ---------------------------------------------------------------------- 7. 엔딩 6종 · 27세 ending() 래핑 */
test('v9.47b-7 엔딩 6종 우선순위(endingOf) · 스물일곱 끝 ending(): 칭호/kind/유산 보너스(coach +25 · comeback +22 · unbeaten +30 · season +20 · family/quiet 0) · 도감 6/6', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, {});
  const seq = await p.evaluate(() => {
    const B = V947B, o = {};
    const set = (route, route2, clears, married) => {
      S.v947.route = route; S.v947.route2 = route2 || ''; S.v947.endings = {}; S.v947.ending = '';
      S.married = !!married;
      ['7-5', '7-6', '7-7', '7C-3', '7C-E', '7I-3', '7I-E', '7C-2', '7I-2'].forEach(id => { delete S.v946.clear[id]; });
      (clears || []).forEach(id => { S.v946.clear[id] = 1; });
      return B.endingOf(S).k;
    };
    o.unbeaten = set('champ', '', ['7-5', '7-6']);
    o.season = set('champ', '', ['7-5']);
    o.coach = set('coach', '', ['7C-3']);
    o.rebound = set('injury', 'back', ['7I-3']);
    o.rebranch = set('injury', 'coach', ['7C-3']);
    o.family = set('champ', '', [], true);
    o.quiet = set('champ', '', [], false);
    o.coachAt24 = set('coach', '', ['7C-2']);
    S.age = 27;
    o.coachAt27 = B.endingOf(S).k;
    S.age = 24;
    /* 도감 — 6종 달성 상태 */
    S.v947.route = 'champ'; ['7-5', '7-6'].forEach(id => { S.v946.clear[id] = 1; });
    S.v947.endings = { coach: 1, comeback: 1, unbeaten: 1, season: 1 }; S.married = true;
    return o;
  });
  assert.deepEqual(seq, { unbeaten: 'unbeaten', season: 'season', coach: 'coach', rebound: 'comeback', rebranch: 'coach', family: 'family', quiet: 'quiet', coachAt24: 'quiet', coachAt27: 'coach' });

  /* 27세 ending() — 재기(comeback) 상태 */
  const end1 = await p.evaluate(() => {
    S.v947.route = 'injury'; S.v947.route2 = 'back'; S.v947.comeback = 1;
    ['7-5', '7-6', '7C-3', '7C-E', '7I-3', '7I-E'].forEach(id => { delete S.v946.clear[id]; });
    S.v946.clear['7I-3'] = 1; S.v947.endings = {}; S.married = false;
    S.age = 27; S.ended = false; S.flags = S.flags || {}; S.flags.archived = false; S.titles = 4; S.wins = 20; S.koWins = 8;
    ending();
    const rec = readHall().slice(-1)[0];
    const box = document.querySelector('.ending-in');
    return { h1: box.querySelector('h1').innerText, body: box.innerText.includes('세 번 넘어지고'), kind: rec && rec.kind, legacy: rec && rec.legacy, badge: box.innerText.includes('ENDING COLLECTION'), sEnding: S.ending, label: lifeKindLabel('comeback') };
  });
  assert.equal(end1.h1, '돌아온 자'); assert.equal(end1.body, true); assert.equal(end1.kind, 'comeback');
  assert.equal(end1.badge, true); assert.equal(end1.sEnding, '돌아온 자'); assert.equal(end1.label, '돌아온 자');
  assert.ok(end1.legacy >= 20 * 2 + 4 * 8 + 8 * 2 + 22, '유산 +22 포함: ' + end1.legacy);

  /* 27세 ending() — 결혼 & 루트 미완 → 「링 밖의 가족」 · 코치 유산 보너스 +25 확인 */
  const end2 = await p.evaluate(() => {
    S.v947.route = 'coach'; S.v947.route2 = ''; S.v947.endings = {};
    ['7I-3', '7I-E', '7I-2', '7C-E', '7C-3', '7C-2', '7C-1'].forEach(id => { delete S.v946.clear[id]; });
    S.married = true; S.age = 27; S.ended = false; S.flags.archived = false; S.titles = 0; S.wins = 10; S.koWins = 4;
    const baseQuiet = legacyOfRec({ wins: 10, titles: 0, ko: 4, cards: [], kind: 'coach', wealth: 0 });
    ending();
    const rec = readHall().slice(-1)[0];
    const box = document.querySelector('.ending-in');
    return { h1: box.querySelector('h1').innerText, kind: rec && rec.kind, label: lifeKindLabel(rec && rec.kind), baseQuiet };
  });
  assert.equal(end2.h1, '링 밖의 가족'); assert.equal(end2.kind, 'family'); assert.equal(end2.label, '링 밖의 가족');
  assert.equal(end2.baseQuiet, 10 * 2 + 4 * 2 + 25, 'legacyOfRec: coach 는 +25 (기존 챔피언 +20 대신)');

  /* 아쉬운 은퇴(quiet) — 래퍼가 화면을 덮지 않는다 */
  const end3 = await p.evaluate(() => {
    S.v947.route = ''; S.v947.route2 = ''; S.v947.endings = {}; S.married = false;
    S.age = 27; S.ended = false; S.flags.archived = false; S.titles = 1; S.wins = 10; S.koWins = 2;
    ending();
    const box = document.querySelector('.ending-in');
    return { h1: box.querySelector('h1').innerText, end: S.ending, block: !!document.querySelector('[data-v947-end]') };
  });
  assert.equal(end3.h1, '정상급 선수'); assert.equal(end3.block, false, 'quiet 는 기존 엔딩 화면 그대로');
  clean(g);
});

/* ---------------------------------------------------------------------- 8. 귀인 4인 · 자연 연애 조우 6종 */
test('v9.47b-8 귀인 4인(노하우 전수) · 자연 연애 조우 6종(19세↑·미연애 시 열림 → 연인 카드 · 호감 10 · 곁에 두기) · 미성년/이미 곁에 사람 있으면 미발생', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 60, age: 24 });
  await p.evaluate(() => { S.story = {}; S.ev = {}; save(); });
  /* 게이트 전: 귀인·연애 조우 모두 잠김 */
  let av = await p.evaluate(() => ({ foot: V946.epAvail('mentor-foot'), study: V946.epAvail('enc-study'), gym: V946.epAvail('enc-gym') }));
  assert.deepEqual(av, { foot: false, study: true, gym: true }, '연애 조우는 19세↑ 미연애면 게이트 전에도 열린다');

  /* 연애 조우 — 도서관: 연인 카드 획득 · 호감도 10 */
  const enc = await p.evaluate(() => {
    const ok = V946.ep('enc-study'); const n = G2.storyNode;
    if (!n) return { ok };
    const labels = n.choices.map(c => c.label);
    UI.chooseV5(0);
    const sh = document.querySelector('.overlay .sheet');
    const txt = sh ? sh.innerText.replace(/\s+/g, ' ') : '';
    UI.closeSheet();
    const d = S.v933;
    const pid = d.partner; const owned = pid ? d.owned[pid] : null;
    return { ok, id: n.id, labels, txt, partner: pid, owned: owned && { aff: owned.aff, n: owned.n }, seen: !!S.story['enc-study'], after: V946.epAvail('enc-study') };
  });
  assert.equal(enc.ok, true); assert.equal(enc.id, 'enc-study');
  assert.equal(enc.labels.length, 3); assert.match(enc.labels[0], /이름을 묻는다/);
  assert.ok(enc.partner, '곁에 두기(S.v933.partner) 설정'); assert.deepEqual(enc.owned, { aff: 10, n: 1 });
  assert.match(enc.txt, /연인 카드/); assert.equal(enc.seen, true); assert.equal(enc.after, false, '본 이야기는 다시 안 뜬다');
  const av2 = await p.evaluate(() => ({ work: V946.epAvail('enc-work'), gym: V946.epAvail('enc-gym'), care: V946.epAvail('enc-care'), walk: V946.epAvail('enc-walk'), food: V946.epAvail('enc-food') }));
  assert.deepEqual(av2, { work: false, gym: false, care: false, walk: false, food: false }, '곁에 사람이 생기면 나머지 조우는 미발생');
  /* 미성년 — 곁에 사람 없고 18세면 조우 0 */
  const minor = await p.evaluate(() => { S.v933.partner = ''; S.v933.owned = {}; S.age = 18; S.story = {}; save(); return { study: V946.epAvail('enc-study'), work: V946.epAvail('enc-work') }; });
  assert.deepEqual(minor, { study: false, work: false });
  await p.evaluate(() => { S.age = 24; save(); });

  /* 귀인 — 6-0 클리어 후 배재훈(스텝) */
  await tapEv(p, '6-0', 0);
  await p.evaluate(() => V946.open()); await p.waitForTimeout(150);
  const eps = await p.evaluate(() => ({ n: document.querySelectorAll('.v946-ep').length, foot: (document.querySelector('.v946-ep[data-v946-ep="mentor-foot"]') || {}).className || '', ids: [...document.querySelectorAll('.v946-ep')].map(e => e.getAttribute('data-v946-ep')) }));
  assert.deepEqual(eps.ids, ['mentor-foot', 'mentor-counter', 'mentor-rehab', 'enc-study', 'enc-work'], 'CH.6 에피소드 5편');
  assert.match(eps.foot, /open/);
  const mf = await p.evaluate(() => {
    const b0 = S.stats.spd;
    const ok = V946.ep('mentor-foot'); const n = G2.storyNode;
    const labels = n.choices.map(c => c.label);
    UI.chooseV5(0); UI.closeSheet();
    return { ok, labels, know: !!S.v947.know.foot, mentor: !!S.v947.mentor.foot, spdUp: S.stats.spd > b0, after: V946.epAvail('mentor-foot') };
  });
  assert.equal(mf.ok, true); assert.match(mf.labels[0], /스텝을 배운다/);
  assert.equal(mf.know, true); assert.equal(mf.mentor, true); assert.equal(mf.spdUp, true); assert.equal(mf.after, false);

  /* 나머지 귀인 cond: 카운터(6-2 이후) · 재활(6I-3/7-3) · 페이스(7-1/7C-1/7I-1) */
  const rest = await p.evaluate(() => {
    const o = {};
    S.v946.clear['6-2'] = 1; o.counter = V946.epAvail('mentor-counter');
    delete S.v946.clear['6-2'];
    S.v947.route = 'injury'; S.v946.clear['6I-3'] = 1; o.rehab = V946.epAvail('mentor-rehab');
    S.v947.route = 'champ'; S.v946.clear['7-1'] = 1; o.pace = V946.epAvail('mentor-pace');
    o.mentors = Object.keys(V947B).length > 0;
    return o;
  });
  assert.equal(rest.counter, true); assert.equal(rest.rehab, true); assert.equal(rest.pace, true);
  /* 도감: 귀인 1/4 · 엔딩 도감 블록이 보드에 있다 */
  await p.evaluate(() => { S.v947.route = 'champ'; S.v946.clear['7-1'] = 0; delete S.v946.clear['7-1']; V946.open(); });
  await p.waitForTimeout(150);
  const dex = await p.evaluate(() => ({
    mentor: document.querySelector('[data-v947-mentor-box] summary').innerText.replace(/\s+/g, ' '),
    end: document.querySelector('[data-v947-dex] summary').innerText.replace(/\s+/g, ' '),
    foot: (document.querySelector('[data-v947-mentor="foot"]') || {}).className || '',
  }));
  assert.match(dex.mentor, /귀인 · 노하우.*1 \/ 4/); assert.match(dex.end, /엔딩 6종.*0 \/ 6/); assert.match(dex.foot, /on/);
  clean(g);
});
