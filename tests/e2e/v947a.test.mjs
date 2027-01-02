// v9.47a — CH.1~2 확장(44스테이지) · V947 데이터 분리 · 출신/재력 분기 1차 · 번호 사다리(v 1→2) 마이그레이션
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, press } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const BLOCK = HTML.slice(HTML.indexOf('<!-- V946S -->'), HTML.indexOf('<!-- V946E -->') + 15);
const B947 = HTML.slice(HTML.indexOf('<!-- V947S -->'), HTML.indexOf('<!-- V947E -->') + 15);

async function boot(t, opt = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(700);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(300);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };

async function openStory(p) {
  await p.evaluate(() => V946.open());
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(150);
}
async function doCut(p, id, idx) {
  const ok = await p.evaluate(({ id, idx }) => {
    if (!V946.tap(id)) return false;
    UI.v938Cut(idx); UI.v938CutEnd();
    return true;
  }, { id, idx });
  await p.waitForTimeout(160);
  return ok;
}
async function doEvent(p, id, idx) {
  const r = await p.evaluate(run => {
    const ok = V946.tap(run.id);
    if (!ok) return { ok: false };
    const node = G2.storyNode;
    if (!node) return { ok: false, why: 'node' };
    const out = { ok: true, n: node.id, cnt: node.choices.length, who: node.who, title: node.title, stext: String(node.text()), labels: node.choices.map(c => c.label), hints: node.choices.map(c => c.hint || ''), notes: node.choices.map(c => c.note || '') };
    UI.chooseV5(run.idx);
    const sheet = document.querySelector('.overlay .sheet');
    out.sheet = sheet ? sheet.innerText : '';
    out.note = (document.querySelector('[data-v946-note]') || {}).innerText || '';
    UI.closeSheet();
    return out;
  }, { id, idx });
  await p.waitForTimeout(160);
  return r;
}
const snap = p => p.evaluate(() => ({
  money: S.money, fans: S.fans, shards: S.v933 && S.v933.shards, sp: S.v922 && S.v922.sp,
  clear: Object.keys(S.v946.clear).sort(), paid: Object.keys(S.v946.paid).sort(), titles: S.v946.titles.slice(),
  perm: !!S.permission, trust: S.trust,
}));
const stOf = (p, id) => p.evaluate(id => V946.state(V946.stages.find(s => s.id === id)), id);
const peekText = (p, id) => p.evaluate(id => {
  delete S.ev[id]; if (S.evSeq) delete S.evSeq[id]; delete S.story[id];
  showEvent(id);
  const n = G2.storyNode;
  const out = n ? { ok: true, text: n.text(), labels: n.choices.map(c => c.label), notes: n.choices.map(c => c.note || ''), hints: n.choices.map(c => c.hint || '') } : { ok: false };
  UI.closeSheet();
  delete S.ev[id]; if (S.evSeq) delete S.evSeq[id]; delete S.story[id];
  return out;
}, id);

/* ---------------------------------------------------------------------- */
test('v9.47a-1 V947 블록: V945 바로 뒤·V946 바로 앞 한 번 · V946 70KB 여유 확보(V947 분리) · V947 96KB 이하 · 금지 패턴 0 · 데이터 44스테이지·REMAP v2', () => {
  assert.match(HTML, /<!-- V945E -->\s*<!-- V947S -->[\s\S]*<!-- V947E -->\s*<!-- V946S -->[\s\S]*<!-- V946E -->\s*(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  for (const m of ['V947S', 'V947E', 'V946S', 'V946E']) assert.equal(HTML.split(`<!-- ${m} -->`).length, 2, m);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  const n9 = Buffer.byteLength(BLOCK), n7 = Buffer.byteLength(B947);
  assert.ok(n9 <= 70 * 1024, 'V946 블록 용량 ' + n9);
  /* v9.47b — V946 엔진에 루트 게이트(when)·엔딩 카드(endWhen)·다른 루트 숨김 훅이 들어와 여유 기준을 4KB 로 조정(70KB 상한은 그대로) */
  assert.ok(70 * 1024 - n9 >= 4000, 'V946 70KB 상한 여유 >= 4KB (남은 ' + (70 * 1024 - n9) + 'B)');
  assert.ok(n7 <= 96 * 1024, 'V947 블록 용량 ' + n7);
  for (const b of [BLOCK, B947]) assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image/);
  /* 데이터 분리: V947DATA 는 V947 블록에, V946 엔진은 이를 읽는다 */
  assert.match(B947, /W\.V947DATA = \{ v: 2, chapters: CH, stages: ST, episodes: EP_CH, remap: REMAP \}/);
  assert.match(BLOCK, /var DAT = W\.V947DATA \|\| \{\}/);
  assert.equal([...BLOCK.matchAll(/id: '(\d-\d+)'/g)].length, 0, 'V946 블록에 스테이지 리터럴 없음');
  const ids = [...B947.matchAll(/id: '(\d-\d+)'/g)].map(m => m[1]);
  assert.equal(ids.length, 44); assert.equal(new Set(ids).size, 44);
  assert.deepEqual([1, 2, 3, 4, 5].map(c => ids.filter(x => x.startsWith(c + '-')).length), [10, 10, 6, 12, 6]);
  /* 신규 스테이지 ID — CH.1 6개 · CH.2 5개 */
  for (const id of ['1-2', '1-3', '1-5', '1-8', '1-9', '1-10', '2-2', '2-3', '2-4', '2-7', '2-10']) assert.ok(ids.includes(id), id);
  /* 번호 사다리 — v9.47a 는 CH.1·2 7개 옛 ID 만 옮긴다 */
  assert.match(B947, /1: \{ '1-2': '1-4', '1-3': '1-6', '1-4': '1-7', '2-2': '2-5', '2-3': '2-6', '2-4': '2-8', '2-5': '2-9' \}/);
  assert.match(BLOCK, /while \(v\.v < DVER\) \{ remapStep\(v, v\.v\); v\.v\+\+; \}/);
  /* 추가 이미지·소리 0KB — 기존 에셋 이름만 재사용 */
  const files = execFileSync('git', ['diff', '--name-only', 'main...HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.equal(files.some(f => /\.(png|jpe?g|webp|gif|svg|mp3|wav)$/i.test(f) && !/^tests\//.test(f)), false, '이미지·소리 파일 추가 없음');
  const imgs = [...new Set([...B947.matchAll(/img: '([^']+)'/g)].map(m => m[1]))];
  assert.ok(imgs.length >= 5);
  for (const im of imgs) {
    assert.ok(B947.includes(im.split('/').pop()), im);
    assert.equal(/v947\//.test(im), false, 'v947 전용 신규 자산 경로 없음');
  }
});

test('v9.47a-2 v9.46b 세이브(S.v946 v=1) 번호 사다리: 옛 ID 7개 → 새 ID · titles 유지 · pick 이주 · 보상 재지급 0 · 멱등', async t => {
  const g = await boot(t), p = g.page;
  /* v9.46b 에서 CH.1·2 기존 9칸을 다 깬 세이브 흉내 (2-1 몰래 → 2-2 허락까지 받음) */
  await p.evaluate(() => {
    S.money = 300000; S.fans = 40; S.permission = true; S.lied = true; S.trust = 30;
    S.v938.cut = { interview: 1, glove: 2, permit: 3, stamp: 1 };
    const old = ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '2-4', '2-5'];
    const clear = {}, paid = {};
    old.forEach(id => { clear[id] = 1; paid[id] = 1; });
    S.v946 = { v: 1, mig: 1, clear, paid, pick: { '2-2': { i: 0, l: '관장님께 같이 말씀해 달라고 부탁한다' }, '1-3': { i: 0, l: '한 판 더 할게요' } }, lost: {}, titles: ['체육관 문을 연 아이', '식탁 위의 도장'] };
    save();
  });
  await p.reload({ waitUntil: 'networkidle' });
  assert.equal(await press(p, 'UI.continueGame()'), true);
  await p.waitForTimeout(600);
  await p.evaluate(() => closeSheet());
  const s1 = await snap(p);
  const want = ['1-1', '1-4', '1-6', '1-7', '2-1', '2-5', '2-6', '2-8', '2-9'].sort();
  assert.deepEqual(s1.clear, want, '옛 번호 → 새 번호');
  assert.deepEqual(s1.paid, want, 'paid 도 같이 옮겨진다(보상 재지급 없음)');
  assert.equal(s1.money, 300000, '마이그레이션은 돈을 주지 않는다');
  assert.deepEqual(s1.titles, ['체육관 문을 연 아이', '식탁 위의 도장'], '칭호는 지우지 않는다');
  assert.equal(await p.evaluate(() => S.v946.v), 2, 'v 1→2');
  assert.equal(await p.evaluate(() => Object.keys(S.v946).sort().join(',')), 'clear,lost,mig,paid,pick,titles,v', 'S.v946 키 7개 그대로');
  assert.deepEqual(await p.evaluate(() => Object.keys(S.v946.clear).filter(k => ['1-2', '1-3', '2-2', '2-3', '2-4'].includes(k))), [], '옛 번호 clear 키는 남지 않는다');
  const pk = await p.evaluate(() => S.v946.pick);
  assert.ok(pk['2-5'] && /부탁한다/.test(pk['2-5'].l), 'pick 2-2 → 2-5'); assert.ok(pk['1-6'], 'pick 1-3 → 1-6'); assert.equal(pk['2-2'], undefined);

  /* 스토리 보드: 이미 깬 1-4·1-6·1-7 은 완료 표시 그대로, 새 스테이지(1-2)가 다음으로 열린다 */
  await openStory(p); await p.waitForTimeout(250);
  assert.equal((await snap(p)).money, 300000, '동기화해도 보상이 더 붙지 않는다');
  assert.equal(await stOf(p, '1-2'), 'open', 'CH.1 신규 스테이지는 1-1 다음에 열린다');
  assert.equal(await stOf(p, '1-4'), 'done'); assert.equal(await stOf(p, '1-6'), 'done'); assert.equal(await stOf(p, '1-7'), 'done');
  assert.equal(await stOf(p, '1-10'), 'lock', '1-10 관장님 시험은 아직');
  assert.equal(await stOf(p, '2-2'), 'open', '2-1 몰래 → 새 2-2 엄마의 걱정이 열린다');
  assert.deepEqual(await p.evaluate(() => V946.sync(true)), [], '이미 정산한 스테이지는 다시 안 준다');
  assert.equal(await p.evaluate(() => V946.grant(V946.stages.find(s => s.id === '2-6'))), null, '옮겨진 paid 로 grant 두 번은 null');
  /* 옮겨진 pick — 완료된 2-5(옛 2-2) '내 대답' 이 옛 선택을 그대로 보여 준다 */
  await p.evaluate(() => V946.tap('2-5')); await p.waitForTimeout(120);
  const rv = await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText.replace(/\s+/g, ' '));
  assert.match(rv, /내 대답/); assert.match(rv, /관장님께 같이 말씀해 달라고 부탁한다/); assert.match(rv, /보상 ₩5,000 · 받음/);
  await p.evaluate(() => UI.closeSheet()); await p.waitForTimeout(150);

  /* 멱등: ensure 두 번 · 새로고침 한 번 더 */
  const j1 = await p.evaluate(() => { const a = JSON.stringify(S.v946); ensureState(S); ensureState(S); return a === JSON.stringify(S.v946); });
  assert.equal(j1, true, 'ensureState 두 번은 그대로');
  await p.evaluate(() => save());
  await p.reload({ waitUntil: 'networkidle' }); assert.equal(await press(p, 'UI.continueGame()'), true); await p.waitForTimeout(600);
  const s2 = await snap(p);
  assert.deepEqual(s2.clear, want); assert.equal(s2.money, 300000); assert.deepEqual(s2.titles, s1.titles);
  assert.equal(await p.evaluate(() => S.v946.v), 2);
  await p.evaluate(() => closeSheet());

  /* 새 클리어(1-2)는 1회만 지급 */
  await openStory(p); await p.waitForTimeout(200);
  const b = await snap(p);
  const r = await doEvent(p, '1-2', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'rope');
  const a = await snap(p);
  assert.equal(a.money - b.money, 5000);
  assert.equal(a.clear.includes('1-2'), true); assert.equal(a.paid.includes('1-2'), true);
  assert.deepEqual(await p.evaluate(() => V946.sync(true)), [], '동기화 중복 없음');
  assert.equal((await snap(p)).money, a.money);
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1'], '저장 키 3개 그대로');
  clean(g);
});

test('v9.47a-3 실제 세이브(김도윤 · 13세 · 8개월차 · 486,415원) 마이그레이션: 에러 0 · 잃는 진행도 0 · 멱등 · 중복 보상 0', async t => {
  const g = await boot(t), p = g.page;
  /* 폰 미니앱의 실제 세이브와 같은 모양(v9.46a 이전: v946 없음 · v938 컷 기록만 · 두 판 승 · cityChamp) */
  await p.evaluate(() => {
    delete S.v946; delete S.v937; delete S.v910;
    S.name = '김도윤'; S.age = 13; S.months = 8; S.seasonNo = 2; S.money = 486415; S.fans = 100; S.trust = 35;
    S.permission = true; S.lied = false; S.titles = 1; S.wins = 2; S.losses = 0;
    S.v938 = { v: 1, tutDone: true, cut: { interview: -1, glove: -1, permit: -1, stamp: -1, firstbout: -1, rival: -1, city: -1 }, from: 'local', hidden: null, tn: 10, streak: 0 };
    S.story = { firstSpar: true, dinner: true, 'v919-seoa-1': true, 'v919-rt-quiet-1': true, 'v919-bora-1': true, 'v919-bora-2': true };
    S.ev = { firstSpar: true, dinner: true, 'v919-seoa-1': true, 'v919-rt-quiet-1': true, 'v919-bora-1': true, 'v919-bora-2': true };
    S.fights = [
      { opp: '임태경', comp: '지역 신인 랭킹전 · #7 도전', result: '승', method: 'KO', when: '13세 8월', level: 1, rival: '' },
      { opp: '서도준', comp: '시·도 학생 신인 복싱대회', result: '승', method: 'KO', when: '13세 9월', level: 1, rival: '' }
    ];
    S.flags.cityChamp = true; S.rival = { i: 0, stage: 0, meets: 0, wins: 0, losses: 0, lastSeason: 0, last: '' };
    save();
  });
  await p.reload({ waitUntil: 'networkidle' });
  assert.equal(await press(p, 'UI.continueGame()'), true);
  await p.waitForTimeout(600);
  await p.evaluate(() => closeSheet());
  const s1 = await snap(p);
  const want = ['1-1', '1-4', '1-6', '2-1', '2-6', '3-1', '3-2', '3-4', '4-1'].sort();
  assert.deepEqual(s1.clear, want, '옛 플래그에서 진행도');
  assert.deepEqual(s1.paid, want, '기존 클리어는 보상 지급 완료');
  assert.equal(s1.money, 486415, '중복 보상 0');
  assert.deepEqual(s1.titles, [], '새 기준 CH.1·CH.2(10칸) 완주 전 — 칭호는 완주 때');
  assert.equal(await p.evaluate(() => S.v946.v), 2);
  assert.equal(await p.evaluate(() => S.v946.mig), 1);
  assert.equal(await p.evaluate(() => Object.keys(S.v946).sort().join(',')), 'clear,lost,mig,paid,pick,titles,v');

  /* 스토리 보드 열기: 진행도·잠금 충돌 없음 — 1-2 가 다음, 이미 깬 1-4·1-6 은 완료 그대로 */
  await openStory(p); await p.waitForTimeout(250);
  assert.equal((await snap(p)).money, 486415, '스토리 열기(동기화)에 보상 없음');
  assert.equal(await stOf(p, '1-2'), 'open');
  assert.equal(await stOf(p, '1-3'), 'lock', '1-2 전에는 1-3 이 잠긴다');
  assert.equal(await stOf(p, '1-4'), 'done'); assert.equal(await stOf(p, '1-5'), 'open', '이미 깬 1-4 다음 새 스테이지가 열린다');
  assert.equal(await stOf(p, '1-6'), 'done'); assert.equal(await stOf(p, '1-7'), 'open', '이미 깬 1-6 다음 새(옛 1-4 미트)가 열린다');
  assert.equal(await stOf(p, '2-1'), 'done'); assert.equal(await stOf(p, '2-2'), 'skip', '이미 허락받아 지나간 2-2');
  assert.equal(await stOf(p, '2-3'), 'open', '2-2 지나감 → 2-3 열림');
  assert.equal(await stOf(p, '2-6'), 'done', '옛 2-3 도장 → 2-6');
  assert.equal(await stOf(p, '3-2'), 'done', '옛 cityChamp → 3-2');
  assert.equal(await stOf(p, '3-4'), 'done', '옛 rival 컷 → 3-4');
  assert.equal(await stOf(p, '4-1'), 'done');
  const board = await p.evaluate(() => ({
    top: document.querySelector('.v946-top').innerText.replace(/\s+/g, ' '),
    ovx: document.documentElement.scrollWidth - innerWidth, sx: (() => { const b = document.querySelector('.v7-scene-body'); return b.scrollWidth - b.clientWidth; })(),
    mini: document.querySelectorAll('.v946-chp .mp i.f').length
  }));
  assert.match(board.top, /10 \/ 45/, '완료 9 + 지나감 1(2-2) = 10 (분모 45 = 44 + 6장 게이트 6-0)'); assert.equal(board.ovx, 0); assert.equal(board.sx, 0);
  assert.equal(board.mini, 3, 'CH.1 미니 진행칸 1-1·1-4·1-6 = 3');
  assert.deepEqual(await p.evaluate(() => V946.sync(true)), []);
  /* 다시 열기·새로고침에도 그대로(멱등) */
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(150);
  await openStory(p); await p.waitForTimeout(200);
  assert.deepEqual((await snap(p)).clear, want); assert.equal((await snap(p)).money, 486415);
  await p.evaluate(() => save());
  await p.reload({ waitUntil: 'networkidle' }); assert.equal(await press(p, 'UI.continueGame()'), true); await p.waitForTimeout(600);
  assert.deepEqual((await snap(p)).clear, want); assert.equal((await snap(p)).money, 486415);
  await p.evaluate(() => closeSheet());
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1']);
  clean(g);
});

test('v9.47a-4 출신(국내 지방·서울/수도권·해외·멕시코시티 고지대)·재력(흙수저·평범·금수저·집 분위) 분기 — 1-2 도입 · 1-4 첫 글러브 · 1-9 회비 봉투 · 2-1~2-3 부모님 대사', async t => {
  const g = await boot(t), p = g.page;
  /* --- 1-2 줄넘기 100개: 출생지별 도입 문장 */
  const B = (cc, city, c) => ({ cc, city, c, dec: 6, tier: 2, t: '06:00', p: 0.1 });
  const rope = async (b) => { await p.evaluate(b => { S.birth = b; }, b); const r = await peekText(p, 'rope'); assert.equal(r.ok, true); return r.text; };
  let tx = await rope(B('KOR', '목포', '대한민국'));
  assert.match(tx, /자전거로 이십 분/); assert.match(tx, /바닷바람이 링까지 불어오는 항구 동네/); assert.match(tx, /박 관장님이 스톱워치를 흔들었다/);
  tx = await rope(B('KOR', '부산', '대한민국'));   /* 광역시 → 국내 지방 */
  assert.match(tx, /자전거로 이십 분/); assert.match(tx, /파도와 불빛, 가장 시끄러운 링/);
  tx = await rope(B('KOR', '서울', '대한민국'));
  assert.match(tx, /지하철로 세 정거장/); assert.match(tx, /강 위로 다리가 걸린, 가장 큰 링이 있는 도시/);
  tx = await rope(B('KOR', '수원', '대한민국'));   /* 수도권 */
  assert.match(tx, /지하철로 세 정거장/); assert.match(tx, /성곽을 따라 걷는 동네/);
  tx = await rope(B('JPN', '도쿄', '일본'));
  assert.match(tx, /태어난 곳은 도쿄/); assert.match(tx, /벚꽃과 강, 그리고 가장 오래된 복싱 성지/); assert.match(tx, /바닷가 동네의 좁은 골목 끝 체육관/);
  tx = await rope(B('MEX', '멕시코시티', '멕시코'));
  assert.match(tx, /태어난 곳은 멕시코시티/); assert.match(tx, /해발 2,240m/); assert.match(tx, /고지대에서 뛰던 폐/);
  tx = await rope(B('IND', '델리', '인도'));       /* FOREIGN_LINE 밖 나라도 문장이 깨지지 않는다 */
  assert.match(tx, /태어난 곳은 델리/); assert.match(tx, /인도의 다른 하늘 아래 도시/);

  /* --- 1-9 회비 봉투: 재력(origin)에 따라 선택지 세트·본문이 통째로 달라진다 */
  await p.evaluate(() => { S.birth = { cc: 'KOR', city: '목포', c: '대한민국', dec: 6, tier: 2, t: '06:00', p: 0.1 }; S.gym = 'daeseong'; S.home = '보통'; });
  let d = await p.evaluate(() => { S.v937.origin = 'dirt'; return null; }), r = await peekText(p, 'dues');
  assert.deepEqual(r.labels, ['알바 자리를 알아본다', '박 관장님께 한 달만 미뤄 달라고 한다', '점심을 줄여 회비를 만든다']);
  assert.match(r.hints[0], /자립/); assert.match(r.text, /회비 ₩20,000/); assert.match(r.text, /집에 말할 생각부터 접었다/);
  await p.evaluate(() => { S.v937.origin = 'normal'; }); r = await peekText(p, 'dues');
  assert.deepEqual(r.labels, ['용돈을 모아 낸다', '주말 전단지 알바를 해 본다', '부모님께 회비를 말씀드린다']);
  assert.match(r.text, /용돈을 아껴 둔 게 있어서/); assert.equal(r.hints[0], '');
  await p.evaluate(() => { S.v937.origin = 'gold'; }); r = await peekText(p, 'dues');
  assert.deepEqual(r.labels, ['부모님 카드로 낸다', '내 용돈으로 낸다', '새 글러브까지 바꾼다']);
  assert.match(r.text, /신용카드를 내밀었다/);
  await p.evaluate(() => { S.v937.origin = 'normal'; S.gym = 'school'; }); r = await peekText(p, 'dues');
  assert.match(r.text, /여기는 회비가 없었다/);
  await p.evaluate(() => { S.gym = 'daeseong'; });

  /* --- 1-4 첫 글러브: 금수저는 '새 글러브를 산다'(₩40,000) 선택지가 하나 더 열리고, 형편마다 받은 글러브 묘사가 다르다 */
  await p.evaluate(() => { S.v938.cut = {}; S.v937.origin = 'normal'; S.money = 200000; });
  assert.equal(await p.evaluate(() => V938.CUTS.glove.opts.length), 3, '기본 3택 그대로');
  let cutInfo = await p.evaluate(() => {
    V938.openCut('glove', 'story');
    const o = { opts: V938.CUTS.glove.opts.length, act1: V938.CUTS.glove.act[1][1](), title: document.querySelector('.v938-cut .hd').innerText.replace(/\s+/g, ' ') };
    UI.v938CutEnd();
    return o;
  });
  assert.equal(cutInfo.opts, 3); assert.match(cutInfo.act1, /안쪽에 오래된 땀 냄새가 났다/); assert.match(cutInfo.title, /CH\.1\s*첫 글러브/);
  await p.waitForTimeout(120);
  const dirtGlove = await p.evaluate(() => { S.v937.origin = 'dirt'; return V938.CUTS.glove.act[1][1](); });
  assert.match(dirtGlove, /안쪽 천이 다 닳아 있었다/);
  await p.evaluate(() => { S.v937.origin = 'gold'; S.money = 200000; S.v938.cut.glove = 0; });
  const goldCut = await p.evaluate(() => {
    const before = { money: S.money, pow: S.stats.pow, def: S.stats.def };
    V938.openCut('glove', 'story');
    const opts = V938.CUTS.glove.opts.map(o => o.t);
    const act1 = V938.CUTS.glove.act[1][1]();
    UI.v938Cut(3);
    const after = { money: S.money, pow: S.stats.pow, def: S.stats.def, cut: S.v938.cut.glove };
    UI.v938CutEnd();
    return { opts, act1, before, after };
  });
  assert.deepEqual(goldCut.opts, ['몰래 줄넘기하기', '거울 앞에서 박자 세기', '글러브 말려 두기', '새 글러브를 산다']);
  assert.match(goldCut.act1, /집에 새 글러브가 있어도, 이게 먼저 눈에 들어왔다/);
  assert.equal(goldCut.after.money, goldCut.before.money - 40000, '새 글러브 ₩40,000');
  assert.equal(goldCut.after.cut, 4, '4번째 선택'); assert.ok(goldCut.after.pow > goldCut.before.pow && goldCut.after.def > goldCut.before.def);
  await p.waitForTimeout(150);
  const goldReplay = await p.evaluate(() => {
    V938.openCut('glove', 'replay');
    let k = 0; while (!document.querySelector('.v938-end button') && k < 20) { UI.v938CutNext(); k++; }
    const txt = document.querySelector('.v938-cut').innerText.replace(/\s+/g, ' ');
    UI.v938CutEnd(); closeSheet(); return txt;
  });
  assert.match(goldReplay, /내 대답.*새 글러브를 산다/); assert.match(goldReplay, /사만 원짜리 새 글러브/);
  /* 금수저가 아니면 다시 3택 — origin 을 되돌리고 열면 4번째 선택지가 사라진다 */
  const backNormal = await p.evaluate(() => { S.v937.origin = 'normal'; S.v938.cut.glove = 0; V938.openCut('glove', 'story'); const n = V938.CUTS.glove.opts.length; UI.v938CutEnd(); return n; });
  assert.equal(backNormal, 3);
  await p.waitForTimeout(150);

  /* --- 2-1 식탁 위의 동의서: 아빠 대사·식탁 풍경·선택 반응이 형편에 따라 달라진다 */
  const permitPick = await p.evaluate(() => {
    const C = V938.CUTS.permit, out = {};
    ['dirt', 'normal', 'gold'].forEach(o => {
      S.v937.origin = o;
      out[o] = { a0: C.act[0][1](), a4: C.act[4][1](), r0: C.opts[0].re[1][1](), r1: C.opts[1].re[3][1]() };
    });
    return out;
  });
  assert.match(permitPick.dirt.a4, /돈이 어디 있냐/); assert.match(permitPick.dirt.a0, /반찬은 두 가지뿐/);
  assert.match(permitPick.dirt.r0, /병원비는 네가 알아서 해라/); assert.match(permitPick.dirt.r1, /구겨진 만 원 한 장/);
  assert.match(permitPick.normal.a4, /병원비는 누가 내고/); assert.match(permitPick.normal.a0, /가방 안의 접힌 종이가 자꾸 신경 쓰였다/);
  assert.equal(permitPick.normal.r0, '…도장은 찍는다.'); assert.match(permitPick.normal.r1, /지갑에서 만 원을 쥐여 주셨다/);
  assert.match(permitPick.gold.a4, /좋은 데로 가면 된다/); assert.match(permitPick.gold.a0, /배달 음식 냄새/); assert.match(permitPick.gold.r1, /식탁 위에 올려놓았다/);
  /* 실제 컷 화면에서도 그 줄이 보인다 (dirt: 5번째 턴 = 아빠 대사) */
  await p.evaluate(() => { S.v937.origin = 'dirt'; S.v938.cut.permit = 0; V938.openCut('permit', 'story'); });
  await p.waitForSelector('.v938-cut[data-v938-cut="permit"]');
  let hp = 1;
  for (let guard = 0; guard < 14 && hp < 5; guard++) {
    await p.click('.v938-cut .hd'); await p.waitForTimeout(40);
    hp = await p.evaluate(() => document.querySelectorAll('.v938-cut .ls > p').length);   /* 첫 클릭이 씹히면 다시 */
  }
  assert.equal(hp, 5, '5번째 턴까지 (아빠 대사)');
  const pTxt = await p.evaluate(() => document.querySelector('.v938-cut .ls').innerText.replace(/\s+/g, ' '));
  assert.match(pTxt, /돈이 어디 있냐\. 병원비는 누가 내고/);
  await p.evaluate(() => { UI.v938CutEnd(); closeSheet(); if (S.v938 && S.v938.cut) S.v938.cut.permit = 0; });
  await p.waitForTimeout(150);

  /* --- 2-2 엄마의 걱정 · 2-3 아빠의 침묵: 집 분위(빠듯/보통/넉넉) · 해외 출생 분기 */
  await p.evaluate(() => { S.v937.origin = 'normal'; S.birth = { cc: 'KOR', city: '목포', c: '대한민국', dec: 6, tier: 2, t: '06:00', p: 0.1 }; });
  await p.evaluate(() => { S.home = '빠듯'; }); let mw = await peekText(p, 'mom-worry');
  assert.match(mw.text, /좁은 거실/); assert.match(mw.text, /파스 값도 만만찮은데/); assert.match(mw.text, /아껴 두었던 파스 한 통/);
  await p.evaluate(() => { S.home = '넉넉'; }); mw = await peekText(p, 'mom-worry');
  assert.match(mw.text, /넓은 거실 소파/); assert.match(mw.text, /굳이 맞으러 다녀야 해/);
  await p.evaluate(() => { S.home = '보통'; }); mw = await peekText(p, 'mom-worry');
  assert.match(mw.text, /거실 형광등 아래/); assert.match(mw.text, /엄마가 못 견디겠다/); assert.match(mw.text, /입이 먼저 나갔다/);
  assert.equal(mw.labels.length, 3);

  await p.evaluate(() => { S.home = '빠듯'; }); let ds = await peekText(p, 'dad-silence');
  assert.match(ds.text, /계단에 걸터앉아 휴대폰 계산기를 두드렸다/); assert.match(ds.text, /도장은 찍는다/);
  await p.evaluate(() => { S.home = '넉넉'; }); ds = await peekText(p, 'dad-silence');
  assert.match(ds.text, /학원을 더 보내 줄까/);
  await p.evaluate(() => { S.home = '보통'; }); ds = await peekText(p, 'dad-silence');
  assert.match(ds.text, /무릎을 몇 번 두드리다/);
  await p.evaluate(() => { S.birth = { cc: 'JPN', city: '도쿄', c: '일본', dec: 6, tier: 2, t: '06:00', p: 0.1 }; }); ds = await peekText(p, 'dad-silence');
  assert.match(ds.text, /휴대폰 번역기에 "보호자 동의서"를 검색/); assert.match(ds.text, /도장은 찍는다/);
  clean(g);
});

test('v9.47a-5 허락 선택 분기: 2-1 에서 허락을 받으면 2-2 엄마의 걱정 · 2-5 대회 신청서를 건너뛰고(skip) 2-3·2-6 으로 이어 간다 · skip 도 완주로 센다', async t => {
  const g = await boot(t), p = g.page;
  await openStory(p);
  /* CH.1 은 이미 다 깼다고 두고 2-1 부터 */
  await p.evaluate(() => {
    V946.stages.filter(s => s.ch === 1).forEach(s => { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; });
    S.v946.titles.push('체육관 문을 연 아이'); S.money = 100000; save(); V946.tab(0); v7Refresh();
  });
  await p.waitForTimeout(150);
  assert.equal(await stOf(p, '2-1'), 'open');
  /* 2-1 식탁 위의 동의서 — 당당하게 말하기(idx 0) → 허락 */
  assert.equal(await doCut(p, '2-1', 0), true);
  assert.equal(await p.evaluate(() => !!S.permission), true, '허락 받음');
  assert.equal(await stOf(p, '2-2'), 'skip', '허락받은 인생은 엄마의 걱정을 지나간다');
  assert.equal(await stOf(p, '2-3'), 'open');
  assert.equal(await p.evaluate(() => V946.tap('2-2')), false, 'skip 스테이지는 열리지 않는다');
  let r = await doEvent(p, '2-3', 0); assert.equal(r.ok, true); assert.equal(r.n, 'dad-silence');
  assert.equal(await stOf(p, '2-4'), 'open');
  r = await doEvent(p, '2-4', 0); assert.equal(r.ok, true); assert.equal(r.n, 'triple-life');
  assert.equal(await stOf(p, '2-5'), 'skip', '허락받았으면 대회 신청서(consent)도 건너뛴다');
  assert.equal(await stOf(p, '2-6'), 'open', '바로 도장 찍힌 종이로');
  assert.equal(await p.evaluate(() => V946.tap('2-5')), false);

  /* 보드에 지나감 표시 2칸(2-2 · 2-5) */
  await p.evaluate(() => V946.tab(1)); await p.waitForTimeout(180);
  const sk = await p.evaluate(() => ({
    n: document.querySelectorAll('.v946-st.skip').length,
    ids: [...document.querySelectorAll('.v946-st.skip')].map(e => e.getAttribute('data-v946-st')),
    btn: [...document.querySelectorAll('.v946-st.skip .v946-btn')].map(e => e.innerText.trim()),
    sub: [...document.querySelectorAll('.v946-st.skip .v946-sub')].map(e => e.innerText.trim())
  }));
  assert.equal(sk.n, 2); assert.deepEqual(sk.ids, ['2-2', '2-5']); assert.deepEqual(sk.btn, ['지나감', '지나감']);
  assert.ok(sk.sub.every(x => /이번 생은 허락을 받아 지나갔어요/.test(x)));

  /* 2-6 ~ 2-10 을 끝내면 skip 2칸을 포함해 2장 완료 + 칭호 */
  assert.equal(await doCut(p, '2-6', 0), true);
  for (const id of ['2-7', '2-8', '2-9', '2-10']) {
    const e = await doEvent(p, id, 0);
    assert.equal(e.ok, true, id + ' ' + JSON.stringify(e));
  }
  const a = await snap(p);
  assert.ok(a.clear.includes('2-10')); assert.equal(await stOf(p, '3-1'), 'open', '2장 완주 → 3장 열림');
  assert.ok(a.titles.includes('식탁 위의 도장'), 'skip 두 칸을 지나감으로 세어 2장 칭호');
  assert.equal(await p.evaluate(() => V946.state(V946.stages.find(s => s.id === '2-10'))), 'done');
  clean(g);
});

test('v9.47a-6 컷신 제목 줄 sticky 고정: 대화 6줄 + 선택지 3개에서 시트를 끝까지 내려도 맨 위 제목 줄(CH.1 첫 면담)이 화면 위로 밀려 올라가지 않는다', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => {
    S.v938.cut = {}; S.v946 = { v: 2, mig: 1, clear: {}, paid: {}, pick: {}, lost: {}, titles: [] };
    S.money = 50000; S.fans = 10; S.trust = 20; S.motiv = 40; S.fatigue = 30; save();
    V946.open();
  });
  await p.waitForSelector('.v946[data-v946="1"]');
  await p.evaluate(() => V946.tap('1-1'));
  await p.waitForSelector('.v938-cut[data-v938-cut="interview"]');
  const cnt = () => p.evaluate(() => document.querySelectorAll('.v938-cut .ls > p').length + document.querySelectorAll('[data-v938-opt]').length);
  let taps = 0, guard = 0;
  while (!(await p.locator('[data-v938-opt]').count()) && guard < 20) {
    const b4 = await cnt();
    await p.click('.v938-cut .hd'); await p.waitForTimeout(60); guard++;
    if ((await cnt()) > b4) taps++;       /* 첫 클릭이 씹히면 같은 탭을 다시 (진행한 턴만 센다) */
  }
  assert.equal(taps, 6, '인트로 6턴 뒤 선택지 3개');
  const m = await p.evaluate(() => {
    const cut = document.querySelector('.v938-cut'), hd = cut.querySelector('.hd');
    const top0 = Math.round(hd.getBoundingClientRect().top), ct0 = Math.round(cut.getBoundingClientRect().top);
    const pos = getComputedStyle(hd).position, z = +getComputedStyle(hd).zIndex;
    cut.scrollTop = cut.scrollHeight;
    const top1 = Math.round(hd.getBoundingClientRect().top), ct1 = Math.round(cut.getBoundingClientRect().top);
    return {
      pos, z, top0, ct0, top1, ct1, st: Math.round(cut.scrollTop), sh: cut.scrollHeight, ch: cut.clientHeight,
      opts: document.querySelectorAll('[data-v938-opt]').length, lines: document.querySelectorAll('.v938-cut .ls > p').length,
      hdTxt: hd.innerText.replace(/\s+/g, ' '), hdBg: getComputedStyle(hd).backgroundImage,
      titleInView: hd.getBoundingClientRect().top >= cut.getBoundingClientRect().top - 1 && hd.getBoundingClientRect().bottom <= innerHeight,
    };
  });
  assert.equal(m.pos, 'sticky', '제목 줄 .hd position:sticky'); assert.ok(m.z >= 1);
  assert.equal(m.opts, 3); assert.equal(m.lines, 6, '대화 6줄');
  assert.ok(m.sh > m.ch, '내용이 넘쳐 시트가 스크롤된다'); assert.ok(m.st > 0);
  assert.ok(Math.abs(m.top1 - m.ct1) <= 3, '스크롤 뒤에도 제목 줄이 시트 맨 위에 붙어 있다: ' + m.top1 + '/' + m.ct1 + ' (처음 ' + m.top0 + '/' + m.ct0 + ')');
  assert.ok(Math.abs(m.top1 - m.top0) <= 1, '스크롤 전후 제목 줄 위치 같음');
  assert.match(m.hdTxt, /CH\.1\s*첫 면담/); assert.match(m.hdBg, /gradient/, '스크롤 글자가 비치지 않는 불투명 배경');
  assert.equal(m.titleInView, true);
  /* 원래 v9.46b 동작 회귀: 선택지 클릭 → 반응 (sticky CSS 가 컷 조작을 막지 않는다) */
  await p.click('[data-v938-opt="0"]'); await p.waitForTimeout(80);
  assert.equal(await p.evaluate(() => S.v938.cut.interview), 1);
  clean(g);
});
