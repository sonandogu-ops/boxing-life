// v9.46a — 스토리 모드 분리(5장 · 33스테이지) + 스토리 검수 결함 8종·현실화 정리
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
/* 컷 스테이지: 열기 → 선택 → 계속 */
async function doCut(p, id, idx) {
  const ok = await p.evaluate(({ id, idx }) => {
    if (!V946.tap(id)) return false;
    UI.v938Cut(idx); UI.v938CutEnd();
    return true;
  }, { id, idx });
  await p.waitForTimeout(160);
  return ok;
}
/* 사건 스테이지/에피소드: 열기 → 선택 → (결과 시트의 스토리 note) → 계속 */
async function doEvent(p, id, idx) {
  const r = await p.evaluate(run => {
    const isStage = V946.stages.some(s => s.id === run.id);
    const ok = isStage ? V946.tap(run.id) : V946.ep(run.id);
    if (!ok) return { ok: false };
    const node = G2.storyNode;
    if (!node) return { ok: false, why: 'node' };
    const out = { ok: true, n: node.id, cnt: node.choices.length, who: node.who, title: node.title, stext: String(node.text()), hints: node.choices.map(c => c.hint || ''), labels: node.choices.map(c => c.label) };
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
/* 이벤트를 cond 와 무관하게 열어 선택지·본문을 본다 (실행 뒤 흔적 삭제) */
async function peek(p, id, idx) {
  const r = await p.evaluate(({ id, idx }) => {
    delete S.ev[id]; if (S.evSeq) delete S.evSeq[id]; delete S.story[id];
    showEvent(id);
    const node = G2.storyNode;
    if (!node) return { ok: false, ov: ((window.OV && OV.innerText) || '').slice(0, 80) };
    const info = { ok: true, n: node.id, title: node.title, who: node.who, text: node.text(), hints: node.choices.map(c => c.hint || ''), labels: node.choices.map(c => c.label), notes: node.choices.map(c => c.note || ''), afters: node.choices.map(c => c.after || ''), cnt: node.choices.length };
    const m0 = S.money, f0 = S.fans;
    if (idx !== undefined && idx !== null) {
      UI.chooseV5(idx);
      info.sheet = (document.querySelector('.overlay .sheet') || {}).innerText || '';
      info.dMoney = S.money - m0; info.dFans = S.fans - f0;
    }
    UI.closeSheet();
    delete S.ev[id]; if (S.evSeq) delete S.evSeq[id]; delete S.story[id];
    return info;
  }, { id, idx });
  await p.waitForTimeout(80);
  return r;
}
const snap = p => p.evaluate(() => ({
  money: S.money, fans: S.fans, shards: S.v933 && S.v933.shards, sp: S.v922 && S.v922.sp,
  clear: Object.keys(S.v946.clear).sort(), paid: Object.keys(S.v946.paid).sort(), titles: S.v946.titles.slice(),
  perm: !!S.permission, trust: S.trust,
}));
const stOf = (p, id) => p.evaluate(id => V946.state(V946.stages.find(s => s.id === id)), id);

/* ---------------------------------------------------------------------- */
test('v9.46a-1 블록: V945 → V947 → V946 순서 한 번 · embed 멱등 · 외부 주소/저장소/캔버스/data URI 없음 · V947 분리(44스테이지·48에피소드)', () => {
  assert.match(HTML, /<!-- V945E -->\s*<!-- V947S -->[\s\S]*<!-- V947E -->\s*<!-- V946S -->[\s\S]*<!-- V946E -->\s*(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  for (const m of ['V947S', 'V947E', 'V946S', 'V946E']) assert.equal(HTML.split(`<!-- ${m} -->`).length, 2, m);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  const n = Buffer.byteLength(BLOCK);
  assert.ok(n <= 70 * 1024, 'V946 블록 용량 ' + n);
  const n7 = Buffer.byteLength(B947);
  assert.ok(n7 <= 96 * 1024, 'V947 블록 용량 ' + n7);
  for (const b of [BLOCK, B947]) assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image/);
  assert.match(BLOCK, /V7SCENES\.v946story\s*=/);
  assert.match(BLOCK, /W\.v93PickMonthStory = function \(\) \{ return null; \}/, '달 흐름에서 자동 스토리 삽입 중단');
  /* v9.47a — 데이터(CH·ST·EP_CH·REMAP)는 V947DATA(V947 블록)로 분리: V946 블록에는 스테이지 리터럴이 없다 */
  assert.equal([...BLOCK.matchAll(/id: '(\d-\d+)'/g)].length, 0, 'V946 블록에 스테이지 리터럴 없음');
  assert.match(BLOCK, /W\.V947DATA/);
  assert.match(B947, /W\.V947DATA\s*=/);
  /* 스테이지 표 그대로 — 44개 · 장별 10·10·6·12·6 */
  const ids = [...B947.matchAll(/id: '(\d-\d+)'/g)].map(m => m[1]);
  assert.equal(ids.length, 44, '스테이지 44');
  assert.equal(new Set(ids).size, 44);
  assert.deepEqual([1, 2, 3, 4, 5].map(c => ids.filter(x => x.startsWith(c + '-')).length), [10, 10, 6, 12, 6]);
  /* 관장님 시험 보스 spar ×1 · REMAP 1 → 2 · 데이터 버전 2 */
  assert.match(B947, /boss: \{ type: 'spar', n: 1 \}/);
  assert.match(B947, /'1-2': '1-4'/); assert.match(B947, /'2-5': '2-9'/);
  assert.match(B947, /W\.V947DATA = \{ v: 2,/);
  /* 장 제목 5개 */
  for (const t of ['체육관 문을 연 아이', '식탁 위의 도장', '신인전의 링', '전국의 얼굴', '링 위의 계절']) assert.ok(B947.includes(t), t);
  /* 신규 사건 9편 + 컷 1편이 V947 블록에서 V5_STORIES · V938.CUTS 로 이어진다 */
  for (const id of ['rope', 'bruise', 'round3', 'dues', 'mom-worry', 'dad-silence', 'triple-life', 'weigh-first', 'first-entry']) assert.ok(B947.includes("id: '" + id + "'"), id);
  assert.match(B947, /CUTS\.shadow = SHADOW/);
  /* 추가 이미지·소리 파일 0KB — 기존 에셋만 재사용 */
  const files = execFileSync('git', ['diff', '--name-only', 'main...HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.equal(files.some(f => /\.(png|jpe?g|webp|gif|svg|mp3|wav)$/i.test(f) && !/^tests\//.test(f)), false, '이미지·소리 파일 추가 없음');
});

test('v9.46a-2 로비 [스토리] 버튼 · 메뉴 진입 · 스토리 모드 5장 44스테이지(10·10·6·12·6)·에피소드 48편 열람 · 하단 6탭/AP 5 유지', async t => {
  const g = await boot(t), p = g.page;
  /* 로비 우측 버튼 줄 [스토리] — 390×844 안에 보인다 */
  const lob = await p.evaluate(() => {
    const b = document.querySelector('[data-v946-open]'); const r = b && b.getBoundingClientRect();
    return { has: !!b, txt: b && b.innerText.replace(/\s+/g, ' '), w: r && Math.round(r.width), h: r && Math.round(r.height), right: r && Math.round(r.right), bottom: r && Math.round(r.bottom), ch: (() => { const c = document.querySelector('.v7-lobby .v93-ch'); return c && [c.getAttribute('onclick'), c.innerText.replace(/\s+/g, ' ')]; })() };
  });
  assert.equal(lob.has, true, '로비 [스토리] 버튼');
  assert.match(lob.txt, /스토리/); assert.equal(lob.w, 50); assert.equal(lob.h, 50);
  assert.ok(lob.right <= 390 && lob.bottom <= 844, '화면 안에 들어온다 ' + lob.right + ',' + lob.bottom);
  assert.equal(lob.ch[0], 'V946.open()', 'CH 띠도 스토리 모드 버튼');
  /* 탭 유지 (회귀) */
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.v930-nav button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
  assert.equal(tabs.length, 6); for (const n of ['거점', '훈련', '선수', '지도', '시합', '상점']) assert.ok(tabs.some(x => x.includes(n)), n);
  assert.equal(await p.evaluate(() => apLeft()), 5, 'AP 5칸');

  /* 버튼을 실제로 눌러 연다 */
  await p.click('[data-v946-open]');
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(250);
  const sc = await p.evaluate(() => ({
    kind: document.querySelector('.v7-scene').getAttribute('data-v930'),
    title: document.querySelector('.v7-scene-t').innerText.replace(/\s+/g, ' '),
    tabs: document.querySelectorAll('.v946-chp').length,
    page: document.documentElement.scrollWidth - window.innerWidth,
    sx: (() => { const b = document.querySelector('.v7-scene-body'); return b ? b.scrollWidth - b.clientWidth : 0; })(),
  }));
  assert.equal(sc.kind, 'v946story'); assert.match(sc.title, /스토리 모드/); assert.match(sc.title, /7장 · 75스테이지/);
  assert.equal(sc.tabs, 7); assert.equal(sc.page, 0); assert.equal(sc.sx, 0, '가로 넘침 없음');

  /* 7장을 돌며 — v9.47b: CH.6·7 은 루트 전용 칸이 숨고, 게이트 6-0 만 보인다 */
  let st = 0, boss = 0, eps = 0; const per = [];
  for (let c = 0; c < 7; c++) {
    await p.click(`[data-v946-ch="${c}"]`); await p.waitForTimeout(120);
    const n = await p.evaluate(() => ({ s: document.querySelectorAll('.v946-st, .v946-boss').length, b: document.querySelectorAll('.v946-boss').length, e: document.querySelectorAll('.v946-ep').length, on: document.querySelector('.v946-chp.on').getAttribute('data-v946-ch') }));
    assert.equal(n.on, String(c));
    per.push(n.s); st += n.s; boss += n.b; eps += n.e;
  }
  assert.deepEqual(per, [10, 10, 6, 12, 6, 1, 0]); assert.equal(st, 45); assert.equal(boss, 14); assert.equal(eps, 58);

  /* 메뉴에도 있다 */
  await p.evaluate(() => UI.v7Menu()); await p.waitForTimeout(250);
  const mi = await p.evaluate(() => { const b = document.querySelector('.v7-menu [data-v946-menu]'); return b && { txt: b.innerText.replace(/\s+/g, ' '), oc: b.getAttribute('onclick') }; });
  assert.ok(mi, '메뉴 스토리 모드'); assert.match(mi.txt, /스토리 모드/); assert.match(mi.oc, /V946\.open\(\)/);
  await p.evaluate(() => { const b = document.querySelector('.v7-menu [data-v946-menu]'); b.click(); }); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => V7.stack[V7.stack.length - 1].kind), 'v946story');
  clean(g);
});

test('v9.46a-3 스테이지 진행: CH.1 10칸(1-2→1-10 관장님 시험 spar×1) → CH.2 10칸(2-1 몰래 → 2-2 열림) · 보상 1회씩 · 칭호 · consent 실패(신뢰<20)는 도장 없이 되돌림 · 컷 다시 보기 · 보스 플래그 동기화', async t => {
  const g = await boot(t), p = g.page;
  await openStory(p);
  /* 첫 면담은 로비 자동 컷으로 이미 끝났다 — 새 인생이 레거시(-1)로 다른 스테이지까지 깨지면 안 된다 */
  let s0 = await snap(p);
  assert.deepEqual(s0.clear, ['1-1']); assert.deepEqual(s0.paid, ['1-1']);
  assert.equal(await stOf(p, '1-2'), 'open'); assert.equal(await stOf(p, '1-3'), 'lock');
  assert.equal(await stOf(p, '2-2'), 'lock'); assert.equal(await stOf(p, '3-2'), 'lock');

  /* 1-2 줄넘기 100개(+₩5,000) — 기본 출생지(목포)는 항구 동네 문장 그대로 */
  let b = await snap(p);
  let r = await doEvent(p, '1-2', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'rope'); assert.match(r.stext, /줄넘기를 백 개/);
  assert.match(r.stext, /바닷바람이 링까지 불어오는 항구 동네/);
  assert.equal(r.cnt, 2, '선택 2개(100개 / 50개)');
  let a = await snap(p);
  assert.equal(a.money - b.money, 5000); assert.equal(a.fans, b.fans);
  assert.ok(a.clear.includes('1-2') && a.paid.includes('1-2'));
  assert.equal(await stOf(p, '1-3'), 'open');

  /* 1-3 거울 앞 섀도복싱 컷(2택, +₩5,000 · 조각 +3) */
  b = await snap(p);
  assert.equal(await doCut(p, '1-3', 0), true);
  a = await snap(p);
  assert.equal(a.money - b.money, 5000); assert.equal(a.shards - b.shards, 3);
  assert.equal(await stOf(p, '1-4'), 'open');

  /* 1-4 첫 글러브(+₩10,000 · 조각 +5) */
  b = await snap(p);
  assert.equal(await doCut(p, '1-4', 0), true);
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.shards - b.shards, 5);
  assert.equal(await stOf(p, '1-5'), 'open');

  /* 1-5 첫 멍과 파스(+₩5,000) */
  b = await snap(p);
  r = await doEvent(p, '1-5', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'bruise');
  a = await snap(p);
  assert.equal(a.money - b.money, 5000);
  assert.equal(await stOf(p, '1-6'), 'open');

  /* 1-6 첫 스파링(+₩15,000 · 팬 +5) — 종이 울리자마자 */
  b = await snap(p);
  r = await doEvent(p, '1-6', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'firstSpar'); assert.match(r.stext, /종이 울리자마자/); assert.equal(r.stext.includes('공이 울리자마자'), false);
  a = await snap(p);
  assert.equal(a.money - b.money, 15000); assert.equal(a.fans - b.fans, 5);
  assert.match(r.note, /스토리 보상 · ₩15,000 · 팬 \+5/);

  /* 1-7 첫 미트(+₩10,000 · 팬 +4) */
  b = await snap(p);
  r = await doEvent(p, '1-7', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'c-mitt'); assert.match(r.who, /박 관장님/, '동적 호칭');
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.fans - b.fans, 4);
  assert.equal(await stOf(p, '1-8'), 'open');

  /* 1-8 3분 라운드 버티기(+₩10,000 · 팬 +2) */
  b = await snap(p);
  r = await doEvent(p, '1-8', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'round3'); assert.match(r.stext, /삼 분/);
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.fans - b.fans, 2);
  assert.equal(await stOf(p, '1-9'), 'open');

  /* 1-9 첫 달 회비 봉투(+₩5,000 · 조각 +3) — 기본(평범·목포 6분위)은 용돈·알바·부모님 3택 */
  b = await snap(p);
  r = await doEvent(p, '1-9', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'dues'); assert.match(r.stext, /회비/); assert.equal(r.cnt, 3);
  assert.deepEqual(r.labels, ['용돈을 모아 낸다', '주말 전단지 알바를 해 본다', '부모님께 회비를 말씀드린다']);
  a = await snap(p);
  assert.equal(a.money - b.money, 5000); assert.equal(a.shards - b.shards, 3);
  assert.equal(await stOf(p, '1-10'), 'open');

  /* 1-10 관장님 시험 — spar ×1 보스: 직접 도전 버튼 없음 · 자유 육성 스파링 횟수로 완료 */
  assert.equal(await p.evaluate(() => V946.tap('1-10')), false);
  await p.evaluate(() => V946.tab(0)); await p.waitForTimeout(200);
  const bc = await p.evaluate(() => { const b = document.querySelector('[data-v946-boss="1-10"]'); return b && b.innerText.replace(/\s+/g, ' '); });
  assert.ok(bc, '보스 카드'); assert.match(bc, /BOSS · 1-10/); assert.match(bc, /박 관장님 시험 · 스파링 3라운드/);
  assert.match(bc, /권장 OVR 조건/); assert.match(bc, /내 OVR \d/); assert.match(bc, /완료 조건 스파링 1회/); assert.match(bc, /자유 육성에서 스파링/);
  assert.match(bc, /₩20,000 · SP \+1 · 팬 \+8/);
  assert.equal(await stOf(p, '2-1'), 'lock', '1-10 전에는 2장이 잠긴다');

  /* 스파링 1회(S.sparCount) → 스토리를 열면 1-10 이 1회만 정산되고 1장 완료(칭호) */
  b = await snap(p);
  await p.evaluate(() => { S.sparCount = 1; save(); v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(200);
  await openStory(p); await p.waitForTimeout(250);
  a = await snap(p);
  assert.equal(a.money - b.money, 20000); assert.equal(a.fans - b.fans, 8); assert.equal(a.sp - b.sp, 1);
  assert.ok(a.clear.includes('1-10') && a.paid.includes('1-10'));
  assert.deepEqual(a.titles, ['체육관 문을 연 아이'], '1장 칭호');
  assert.equal(await stOf(p, '2-1'), 'open');
  /* 다시 열어도, 다시 불러도 보상은 더 안 나온다 */
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(150);
  await openStory(p); await p.waitForTimeout(200);
  const a2 = await snap(p);
  assert.equal(a2.money, a.money); assert.equal(a2.sp, a.sp);
  assert.deepEqual(await p.evaluate(() => V946.sync(true)), [], '이미 정산한 스테이지는 다시 안 준다');
  assert.equal(await p.evaluate(() => V946.grant(V946.stages.find(s => s.id === '1-10'))), null, 'grant 두 번은 null');

  /* 컷 다시 보기 — 돈은 그대로, 끝나면 스토리 화면으로 돌아온다 */
  b = await snap(p);
  const rep = await p.evaluate(() => { V946.tap('1-1'); const t = !!document.querySelector('.v938-cut, .v933-btn'); UI.v938CutEnd(); return t; });
  await p.waitForTimeout(220);
  assert.equal(rep, true, '다시 보기 컷이 열린다');
  assert.equal((await snap(p)).money, b.money, '다시 보기는 보상 없음');
  assert.equal(await p.evaluate(() => ({ scene: !!document.querySelector('.v946') }).scene), true, '다시 보기 뒤 스토리로 복귀');

  /* 완료된 사건을 누르면 '내 대답'만 보여 준다(효과 다시 없음) */
  b = await snap(p);
  await p.evaluate(() => V946.tap('1-2')); await p.waitForTimeout(120);
  const rv = await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText.replace(/\s+/g, ' '));
  assert.match(rv, /내 대답/); assert.match(rv, /보상 ₩5,000 · 받음/); assert.match(rv, /100개를 채운다/);
  await p.evaluate(() => UI.closeSheet()); await p.waitForTimeout(200);
  assert.equal((await snap(p)).money, b.money);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v946')), true, '내 대답 닫고 스토리로');

  /* 2-1 식탁 위의 동의서 — '몰래 준비하기' (idx 2) */
  b = await snap(p);
  assert.equal(await doCut(p, '2-1', 2), true);
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.shards - b.shards, 3);
  assert.equal(a.perm, false, '몰래는 허락이 아니다');
  assert.equal(await stOf(p, '2-2'), 'open', '몰래 준비했으면 엄마의 걱정이 열린다');
  assert.equal(await stOf(p, '2-3'), 'lock', '2-2 전에는 2-3이 잠긴다');
  assert.equal(await p.evaluate(() => V946.tap('2-3')), false);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v938-cut')), false);

  /* 2-2 엄마의 걱정(+₩5,000 · 팬 +2) → 2-3 아빠의 침묵(+₩5,000) → 2-4 삼중생활(+₩5,000) */
  b = await snap(p);
  r = await doEvent(p, '2-2', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'mom-worry'); assert.match(r.stext, /그냥 운동이면 안 되니/);
  a = await snap(p);
  assert.equal(a.money - b.money, 5000); assert.equal(a.fans - b.fans, 2);
  assert.equal(await stOf(p, '2-3'), 'open');

  b = await snap(p);
  r = await doEvent(p, '2-3', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'dad-silence'); assert.match(r.stext, /도장은 찍는다/);
  a = await snap(p);
  assert.equal(a.money - b.money, 5000);
  assert.equal(await stOf(p, '2-4'), 'open');

  b = await snap(p);
  r = await doEvent(p, '2-4', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'triple-life');
  a = await snap(p);
  assert.equal(a.money - b.money, 5000);
  assert.equal(await stOf(p, '2-5'), 'open');

  /* 2-5 대회 신청서(consent) — 신뢰 5 < 20: 도장 없음 · 완료 아님 · 다시 도전 가능 */
  await p.evaluate(() => { S.trust = 5; save(); });
  b = await snap(p);
  r = await doEvent(p, '2-5', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'consent');
  a = await snap(p);
  assert.equal(a.perm, false, '신뢰 부족이면 허락 없음'); assert.equal(a.trust, b.trust - 2);
  assert.equal(a.clear.includes('2-5'), false); assert.equal(a.paid.includes('2-5'), false);
  assert.match(r.note, /아직 도장은 받지 못했다/);
  assert.equal(await p.evaluate(() => !!(window.cards && cards()['parent-yes'])), false, '낮은 신뢰에는 도장 카드도 없다');
  assert.equal(await p.evaluate(() => !S.ev.consent && !S.story.consent), true, '실패는 완료로 남지 않는다');
  assert.equal(await stOf(p, '2-5'), 'open', '다시 할 수 있다');
  assert.equal(await stOf(p, '2-6'), 'lock');

  /* 신뢰 25 → 허락 받는다 */
  await p.evaluate(() => { S.trust = 25; save(); });
  b = await snap(p);
  r = await doEvent(p, '2-5', 0);
  a = await snap(p);
  assert.equal(a.perm, true); assert.equal(a.money - b.money, 5000);
  assert.equal(a.clear.includes('2-5'), true); assert.equal(a.paid.includes('2-5'), true);
  assert.equal(await p.evaluate(() => !!(window.cards && cards()['parent-yes'])), true, '허락 때만 도장 카드');
  assert.equal(await stOf(p, '2-6'), 'open');

  /* 2-6 도장 찍힌 종이(+₩15,000 · 팬 +4 · 조각 +5) */
  b = await snap(p);
  assert.equal(await doCut(p, '2-6', 0), true);
  a = await snap(p);
  assert.equal(a.money - b.money, 15000); assert.equal(a.fans - b.fans, 4); assert.equal(a.shards - b.shards, 5);
  assert.equal(await stOf(p, '2-7'), 'open');

  /* 2-7 첫 체중 체크(+₩5,000 · 조각 +3) — 게임의 실제 체중·체급을 읽는다 */
  b = await snap(p);
  r = await doEvent(p, '2-7', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'weigh-first'); assert.match(r.stext, /체급표/);
  a = await snap(p);
  assert.equal(a.money - b.money, 5000); assert.equal(a.shards - b.shards, 3);
  assert.equal(await stOf(p, '2-8'), 'open');

  /* 2-8 시험과 대회(+₩15,000) → 2-9 성장기(+₩10,000 · 팬 +3) → 2-10 첫 시합 등록(+₩10,000 · 팬 +3) → 2장 칭호 */
  b = await snap(p);
  r = await doEvent(p, '2-8', 0);
  assert.equal(r.n, 'exam');
  a = await snap(p);
  assert.equal(a.money - b.money, 15000);
  assert.equal(await stOf(p, '2-9'), 'open');

  b = await snap(p);
  r = await doEvent(p, '2-9', 0);
  assert.equal(r.n, 'growth');
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.fans - b.fans, 3);
  assert.equal(await stOf(p, '2-10'), 'open');

  b = await snap(p);
  r = await doEvent(p, '2-10', 0);
  assert.equal(r.n, 'first-entry'); assert.match(r.stext, /대진표/);
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.fans - b.fans, 3);
  assert.deepEqual(a.titles, ['체육관 문을 연 아이', '식탁 위의 도장'], '2장도 끝나 칭호');
  assert.equal(await stOf(p, '3-1'), 'open', '2장을 끝내면 3장이 열린다');

  /* 3-1 첫 공식전(+₩10,000 · 팬 +5) — 3장은 기존 6칸 그대로 */
  b = await snap(p);
  assert.equal(await doCut(p, '3-1', 0), true);
  a = await snap(p);
  assert.equal(a.money - b.money, 10000); assert.equal(a.fans - b.fans, 5);
  assert.equal(await stOf(p, '3-2'), 'open', '보스 3-2 카드가 열린다');

  /* 보스 3-2은 직접 도전 버튼이 없다 — 자유 육성의 시즌 대회 플래그로 완료 */
  assert.equal(await p.evaluate(() => V946.tap('3-2')), false);
  await p.evaluate(() => V946.tab(2)); await p.waitForTimeout(200);
  const bc2 = await p.evaluate(() => { const b = document.querySelector('[data-v946-boss="3-2"]'); return b && b.innerText.replace(/\s+/g, ' '); });
  assert.ok(bc2, '보스 카드'); assert.match(bc2, /BOSS · 3-2/); assert.match(bc2, /권장 OVR/); assert.match(bc2, /내 OVR/); assert.match(bc2, /예상 승률 \d+%/); assert.match(bc2, /자유 육성에서 도전/);
  assert.equal(await stOf(p, '3-3'), 'lock');

  /* 시즌 대회 우승 (cityChamp) → 스토리 모드를 열면 3-2가 1회만 정산된다 */
  await p.evaluate(() => { S.fights.push({ level: 1, result: '승', comp: '시·도 학생 신인 복싱대회', when: 'y' }); S.flags.cityChamp = true; save(); });
  b = await snap(p);
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(200);
  await openStory(p); await p.waitForTimeout(250);
  a = await snap(p);
  assert.equal(a.money - b.money, 20000); assert.equal(a.fans - b.fans, 10); assert.equal(a.shards - b.shards, 5); assert.equal(a.sp - b.sp, 1);
  assert.ok(a.clear.includes('3-2') && a.paid.includes('3-2'));
  assert.equal(await stOf(p, '3-3'), 'open');
  clean(g);
});

test('v9.46a-4 보스 완료 판정: Lv2·Lv3 준결승/결승 · Lv4 · Lv5~7 벨트 · 라이벌 1~4승', async t => {
  const g = await boot(t), p = g.page;
  const st = ids => p.evaluate(ids => ids.reduce((o, id) => (o[id] = V946.state(V946.stages.find(s => s.id === id)), o), {}), ids);
  const B = ['4-3', '4-4', '4-9', '4-10', '4-12', '5-2', '5-3', '5-5', '3-5', '4-5', '4-7', '4-8'];
  assert.deepEqual(await st(B), { '4-3': 'lock', '4-4': 'lock', '4-9': 'lock', '4-10': 'lock', '4-12': 'lock', '5-2': 'lock', '5-3': 'lock', '5-5': 'lock', '3-5': 'lock', '4-5': 'lock', '4-7': 'lock', '4-8': 'lock' });

  const put = fn => p.evaluate(fn);
  await put(() => { S.fights = [{ level: 2, result: '승', comp: '소년체전 지역 선발전' }]; save(); });
  assert.equal((await st(['4-3', '4-4']))['4-3'], 'done'); assert.notEqual((await st(['4-4']))['4-4'], 'done', '준결승 승리만으로는 결승 완료 아님');
  await put(() => { S.fights.push({ level: 2, result: '승', comp: '소년체전 지역 선발전 결승' }); save(); });
  assert.equal((await st(['4-4']))['4-4'], 'done');
  await put(() => { S.fights.push({ level: 3, result: '승', comp: '전국체전 지역 선발전' }); save(); });
  assert.equal((await st(['4-9', '4-10']))['4-9'], 'done'); assert.notEqual((await st(['4-10']))['4-10'], 'done');
  await put(() => { S.pro = true; save(); });
  assert.equal((await st(['4-10']))['4-10'], 'done', '프로 계약(S.pro)이면 결승까지');
  await put(() => { S.proDebutDone = true; save(); });
  assert.equal((await st(['4-12']))['4-12'], 'done');
  await put(() => { S.korTitle = 1; save(); }); assert.equal((await st(['5-2']))['5-2'], 'done'); assert.notEqual((await st(['5-3']))['5-3'], 'done');
  await put(() => { S.orientTitle = 1; save(); }); assert.equal((await st(['5-3']))['5-3'], 'done');
  await put(() => { S.age = 27; S.worldTitle = 0; save(); });
  assert.equal((await st(['5-6']))['5-6'], 'open', '스물일곱이면 5-6 엔딩이 열린다(5-5 전이라도)');
  await put(() => { S.worldTitle = 1; save(); }); assert.equal((await st(['5-5']))['5-5'], 'done');
  assert.equal((await st(['5-6']))['5-6'], 'open', '5-5를 깨면 엔딩 열림');

  await put(() => { S.rival = { i: 1, stage: 1, meets: 4, wins: 1, losses: 0, lastSeason: 0, last: 0 }; save(); });
  assert.equal((await st(['3-5']))['3-5'], 'done'); assert.notEqual((await st(['4-5']))['4-5'], 'done');
  await put(() => { S.rival.wins = 2; save(); }); assert.equal((await st(['4-5']))['4-5'], 'done'); assert.notEqual((await st(['4-7']))['4-7'], 'done');
  await put(() => { S.rival.wins = 3; save(); }); assert.equal((await st(['4-7']))['4-7'], 'done'); assert.notEqual((await st(['4-8']))['4-8'], 'done');
  await put(() => { S.rival.wins = 4; save(); }); assert.equal((await st(['4-8']))['4-8'], 'done');

  /* 5-1 성인 19세 게이트 */
  await put(() => { S.proDebutDone = true; S.pro = true; S.korTitle = 1; S.orientTitle = 1; S.worldTitle = 1; S.age = 18; save(); });
  assert.equal((await st(['5-1']))['5-1'], 'lock', '18세는 5-1 잠김');
  await put(() => { S.age = 19; save(); });
  assert.equal((await st(['5-1']))['5-1'], 'open', '19세 성인 + 4-12 완료 → 5-1 열림');
  clean(g);
});

test('v9.46a-5 마이그레이션: 옛 플래그에서만 멱등 · 기존 클리어는 보상 없음 · 새 클리어만 1회 지급 · 새 인생 보호', async t => {
  const g = await boot(t), p = g.page;
  /* 옛 세이브 흉내: v946 없이 진행 플래그만 (v9.47a — 새 번호 44칸 기준으로 스캔) */
  await p.evaluate(() => {
    delete S.v946;
    S.money = 500000; S.fans = 30; S.age = 13; S.months = 14; S.seasonNo = 4;
    S.permission = true; S.lied = false;
    S.v938.cut = { interview: -1, glove: -1, permit: -1, stamp: -1, firstbout: -1, city: -1, nation: -1 };
    S.story = { consent: true, 'v919-first': true, 'seo-after': true, 'c-mitt': true };
    S.ev = { firstSpar: true, exam: true };
    S.fights = [
      { level: 1, result: '승', comp: '시·도 학생 신인 복싱대회' },
      { level: 2, result: '승', comp: '소년체전 지역 선발전' },
      { level: 2, result: '승', comp: '소년체전 지역 선발전 결승' },
      { level: 3, result: '승', comp: '전국체전 지역 선발전' },
    ];
    S.flags.cityChamp = true; S.pro = false; S.proDebutDone = false; S.korTitle = 0; S.orientTitle = 0; S.worldTitle = 0;
    S.rival = { i: 1, stage: 1, meets: 4, wins: 2, losses: 1, lastSeason: 0, last: 0 };
    save();
  });
  await p.reload({ waitUntil: 'networkidle' });
  assert.equal(await press(p, 'UI.continueGame()'), true);
  await p.waitForTimeout(600);
  await p.evaluate(() => closeSheet());
  const s1 = await snap(p);
  /* v9.46b 번호 → v9.47a 번호: 1-2→1-4 · 1-3→1-6 · 1-4→1-7 · 2-2→2-5 · 2-3→2-6 · 2-4→2-8 · 2-5→2-9 (CH.3~5 그대로) */
  const want = ['1-1', '1-4', '1-6', '1-7', '2-1', '2-5', '2-6', '2-8', '3-1', '3-2', '3-3', '3-5', '3-6', '4-1', '4-2', '4-3', '4-4', '4-5', '4-9'].sort();
  assert.deepEqual(s1.clear, want, '옛 플래그에서 진행도');
  assert.deepEqual(s1.paid, want, '기존 클리어는 보상 지급 완료로 본다');
  assert.equal(s1.money, 500000, '마이그레이션은 돈을 주지 않는다');
  assert.deepEqual(s1.titles, [], '새 CH.1(10칸)·CH.2(10칸)는 아직 완주 전 — 옛 플래그만으로 칭호를 주지 않는다');
  assert.equal(await p.evaluate(() => S.v946.mig), 1);
  assert.equal(await p.evaluate(() => S.v946.v), 2, '번호 버전 1→2');
  assert.equal(await p.evaluate(() => Object.keys(S.v946).sort().join(',')), 'clear,lost,mig,paid,pick,titles,v', 'S.v946 필드는 7개만');

  /* 스토리를 열어도(동기화) 기존 클리어에 보상이 더 붙지 않는다 */
  await openStory(p); await p.waitForTimeout(250);
  assert.equal((await snap(p)).money, 500000);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v946')), true);
  /* 멱등: ensure 두 번 · 새로고침 한 번 더 */
  const j1 = await p.evaluate(() => { const a = JSON.stringify(S.v946); ensureState(S); ensureState(S); return a === JSON.stringify(S.v946); });
  assert.equal(j1, true, 'ensureState 두 번은 그대로');
  await p.evaluate(() => save());
  await p.reload({ waitUntil: 'networkidle' }); assert.equal(await press(p, 'UI.continueGame()'), true); await p.waitForTimeout(600);
  const s2 = await snap(p);
  assert.deepEqual(s2.clear, s1.clear); assert.equal(s2.money, 500000); assert.deepEqual(s2.titles, s1.titles);
  await p.evaluate(() => closeSheet());

  /* 신규 스테이지(1-2)는 옛 플래그로 자동 완료되지 않는다 — 새 클리어는 1회만 지급 */
  await openStory(p); await p.waitForTimeout(200);
  assert.equal(await stOf(p, '1-2'), 'open', '신규 스테이지는 열려 있다');
  assert.equal(await stOf(p, '1-4'), 'done', '이미 깬 1-4(옛 1-2 글러브)는 완료 표시 그대로');
  const b = await snap(p);
  const r = await doEvent(p, '1-2', 0);
  assert.equal(r.ok, true); assert.equal(r.n, 'rope');
  const a = await snap(p);
  assert.equal(a.money - b.money, 5000);
  assert.equal(a.clear.includes('1-2'), true); assert.equal(a.paid.includes('1-2'), true);
  assert.deepEqual(a.titles, [], '아직 CH.1 완주 아님');
  const again = await p.evaluate(() => V946.sync(true));
  assert.deepEqual(again, [], '동기화 중복 없음');
  assert.equal((await snap(p)).money, a.money);
  /* 저장 키는 그대로 3개 */
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1']);
  clean(g);
});

test('v9.46a-6 검수 결함: scholarship·m-hustle·m-suit 금액 일치 · rt-allin/hJudge 중복 카드 제거 · rt-survive 돈·rt-study study 제거 · f-glove/rt-show-1 중복 해소', async t => {
  const g = await boot(t), p = g.page;

  /* scholarship — 40,000원 */
  let v = await peek(p, 'scholarship', 0);
  assert.equal(v.ok, true, 'scholarship'); assert.match(v.notes[0], /장학금 40,000원/);
  assert.equal(v.dMoney, 40000, '+40,000'); assert.match(v.sheet, /4만 원/); assert.equal(v.sheet.includes('30만 원'), false);

  /* m-hustle — 2만 5천 원 · 깨진 문장($") 없음 · hint 25,000 / 15,000 */
  v = await peek(p, 'm-hustle', 0);
  assert.equal(v.ok, true, 'm-hustle'); assert.match(v.text, /2만 5천 원/); assert.equal(v.text.includes('$"'), false);
  assert.match(v.hints[0], /돈 \+25,000/); assert.match(v.hints[1], /돈 \+15,000/);
  assert.equal(v.dMoney, 25000);
  v = await peek(p, 'm-hustle', 1); assert.equal(v.dMoney, 15000);

  /* m-suit — 3만 원 / 1만 원 */
  v = await peek(p, 'm-suit', 0);
  assert.match(v.hints[0], /돈 \+30,000/); assert.match(v.hints[1], /돈 \+10,000/);
  assert.equal(v.dMoney, 30000); assert.match(v.sheet, /3만 원/);
  v = await peek(p, 'm-suit', 1);
  assert.equal(v.dMoney, 10000); assert.match(v.sheet, /1만 원/);

  /* rt-allin-1 — first-glove 중복 카드 없음 */
  let r = await p.evaluate(() => {
    delete S.ev['v919-rt-allin-1']; delete S.story['v919-rt-allin-1'];
    showEvent('v919-rt-allin-1'); const rs = G2.storyNode.choices.map(c => c.eff()); UI.closeSheet();
    delete S.ev['v919-rt-allin-1']; delete S.story['v919-rt-allin-1'];
    return { cards: rs.map(x => !!x.card), n: rs.length };
  });
  assert.ok(r.n >= 2); assert.equal(r.cards.every(x => x === false), true, 'rt-allin-1 은 카드를 겹쳐 주지 않는다');

  /* hJudge — h-oldman 중복 카드 없음, note 기술 +3 */
  v = await peek(p, 'hJudge', 0);
  assert.equal(v.ok, true, 'hJudge'); assert.match(v.notes[0], /기술 \+3/); assert.equal(v.notes[0].includes('카드'), false);
  r = await p.evaluate(() => {
    S.techs.push('shorthook'); delete S.ev.hJudge;
    showEvent('hJudge'); const x = G2.storyNode.choices[0].eff(); UI.closeSheet(); delete S.ev.hJudge;
    return !!x.card;
  });
  assert.equal(r, false, 'hJudge 는 카드를 또 주지 않는다');

  /* rt-survive-1 — 회비 미루기 선택에 돈 +40,000 이 없다 */
  v = await peek(p, 'v919-rt-survive-1');
  assert.equal(v.ok, true, 'rt-survive-1');
  assert.equal(v.hints.some(h => /40,000/.test(h)), false);
  const feeIdx = v.labels.findIndex(x => /회비를 미룬다/.test(x));
  assert.ok(feeIdx >= 0, '회비 미루기 선택지');
  v = await peek(p, 'v919-rt-survive-1', feeIdx);
  assert.equal(v.dMoney, 0, '회비 미루기는 돈을 주지 않는다');

  /* rt-study-1 — S.study 를 건드리지 않는다 */
  r = await p.evaluate(() => {
    S.study = 2; delete S.ev['v919-rt-study-1']; delete S.story['v919-rt-study-1'];
    showEvent('v919-rt-study-1'); G2.storyNode.choices[0].eff(); const x = S.study; UI.closeSheet();
    delete S.ev['v919-rt-study-1']; delete S.story['v919-rt-study-1'];
    return x;
  });
  assert.equal(r, 2, '학업 수치를 엉뚱하게 깎지 않는다');

  /* f-glove / fatherGlove — 서로 다른 장면, f-glove 는 아버지·h-father-glove 카드 없음 */
  const fg = await peek(p, 'f-glove');
  const pg = await peek(p, 'fatherGlove');
  assert.equal(fg.ok, true, 'f-glove'); assert.equal(pg.ok, true, 'fatherGlove');
  assert.notEqual(fg.title, pg.title); assert.notEqual(fg.text, pg.text);
  assert.equal(/아버지/.test(fg.who + fg.text), false, 'f-glove 는 아버지 장면이 아니다');
  assert.match(pg.title, /창고의 글러브/); assert.match(pg.text, /아버지/);
  r = await p.evaluate(() => {
    delete S.ev.fatherGlove; delete S.story.fatherGlove; showEvent('fatherGlove');
    const rs = G2.storyNode.choices.map(c => c.eff()); UI.closeSheet(); delete S.ev.fatherGlove; delete S.story.fatherGlove;
    return rs.some(x => x.card === 'h-father-glove');
  });
  assert.equal(r, true, '아버지 글러브 장면이 h-father-glove 를 준다');
  r = await p.evaluate(() => {
    delete S.story['f-glove']; showEvent('f-glove');
    const rs = G2.storyNode.choices.map(c => c.eff());
    const card = rs.some(x => /h-father-glove/.test(String(x.card))); UI.closeSheet(); delete S.story['f-glove'];
    return card;
  });
  assert.equal(r, false, 'f-glove 는 h-father-glove 를 주지 않는다');

  /* rt-show-1 / v97-mic — 겹치던 '대회장 카메라 인터뷰'를 다른 장면으로 */
  const show = await p.evaluate(() => {
    delete S.ev['v919-rt-show-1']; delete S.story['v919-rt-show-1'];
    delete S.ev['v97-mic']; delete S.story['v97-mic'];
    showEvent('v919-rt-show-1'); const xt = G2.storyNode.title, xi = G2.storyNode.img, xtext = G2.storyNode.text(); UI.closeSheet();
    showEvent('v97-mic'); const yt = G2.storyNode.title, ytext = G2.storyNode.text(); UI.closeSheet();
    delete S.ev['v919-rt-show-1']; delete S.story['v919-rt-show-1'];
    delete S.ev['v97-mic']; delete S.story['v97-mic'];
    return { xt, yt, xi, xtext, ytext };
  });
  assert.ok(show.xt && show.yt); assert.notEqual(show.xt, show.yt); assert.notEqual(show.xtext, show.ytext);
  assert.equal(show.xi, 'assets/p2/bg-street.webp', 'rt-show-1 은 다른 배경');
  assert.match(show.xtext, /방송/); assert.equal(show.xtext.includes('마이크'), false);
  clean(g);
});

test('v9.46a-7 검수 결함: consent 실제 거절 · call/v97-exam skipComp · 둘 다 승패 분기 · rv-1/seo-after 실제 승패 · canConfess mv 제외 · oldMan 3회 · hint출력 · 동적 호칭 · 라이벌 소속 분기', async t => {
  const g = await boot(t), p = g.page;

  /* --- consent: 신뢰<20 브랜치에 setPermission 없음 --- */
  let r = await p.evaluate(() => {
    S.trust = 5; delete S.ev.consent; delete S.story.consent; S.permission = false;
    const c = EVENTS.find(e => e.id === 'consent');
    const out = c.choices[0].eff();
    return { sp: !!out.setPermission, txt: out.text };
  });
  assert.equal(r.sp, false, '신뢰 부족 분기는 허락이 아니다');
  assert.equal(r.txt.includes('도장은 다음 시즌에'), false);
  assert.match(r.txt, /도장은 받지 못했다/);

  /* --- call: trust<35 · 한 시즌 쉰다 → 실제 skipComp --- */
  r = await p.evaluate(() => {
    S.trust = 10; S.flags.skipThisComp = false; delete S.ev.call; delete S.story.call;
    showEvent('call');
    const n = G2.storyNode; const t0 = n.choices[0].eff();
    UI.closeSheet();
    return { t0: t0.text, l0: n.choices[0].label };
  });
  assert.equal(r.t0.includes('한 시즌 복싱을 쉬었다'), false, '쉬지 않았는데 쉬었다고 하지 않는다');
  assert.match(r.t0, /며칠 체육관에 가지 않고/);
  r = await p.evaluate(() => {
    S.trust = 10; S.flags.skipThisComp = false; delete S.ev.call; delete S.story.call; S.fatigue = 50;
    showEvent('call'); UI.chooseV5(1);
    const sheet = document.querySelector('.overlay .sheet').innerText; UI.closeSheet();
    return { skip: S.flags.skipThisComp, fat: S.fatigue, sheet };
  });
  assert.equal(r.skip, true, '한 시즌 쉰다 → 이번 시즌 대회 불참');
  assert.match(r.sheet, /이번 시즌 대회 접수는 넘겼다/);
  assert.ok(r.fat <= 50, '실제로 쉰다(피로 감소)');

  /* --- v97-exam: 시험 먼저 → skipComp · 둘 다 → 마지막 시합 승패 분기 --- */
  r = await p.evaluate(() => {
    S.flags.skipThisComp = false; delete S.ev['v97-exam'];
    showEvent('v97-exam'); UI.chooseV5(0); UI.closeSheet();
    return S.flags.skipThisComp;
  });
  assert.equal(r, true, '시험 먼저 → 대회 불참');
  r = await p.evaluate(() => {
    S.fights = [{ level: 2, result: '패', comp: '소년체전 지역 선발전' }];
    delete S.ev['v97-exam']; showEvent('v97-exam'); UI.chooseV5(1); const lose = (document.querySelector('.overlay .sheet') || {}).innerText; UI.closeSheet();
    S.fights.push({ level: 2, result: '승', comp: '소년체전 지역 선발전 결승' });
    delete S.ev['v97-exam']; showEvent('v97-exam'); UI.chooseV5(1); const win = (document.querySelector('.overlay .sheet') || {}).innerText; UI.closeSheet();
    return { lose, win };
  });
  assert.match(r.lose, /경기는 졌다/); assert.equal(r.lose.includes('경기는 이겼다'), false);
  assert.match(r.win, /경기는 이겼다/);

  /* --- v919-rv-1 악수: 실제 라이벌 승패에 따라 --- */
  r = await p.evaluate(() => {
    S.fights = [{ level: 2, result: '승', rival: 'seo', comp: '소년체전 지역 선발전' }];
    S.v919 = S.v919 || {}; try { const b = V919.bond('rv'); b.met = 1; b.aff = 5; } catch (e) { }
    showEvent('v919-rv-1'); const win = G2.storyNode.text(); UI.closeSheet();
    S.fights.push({ level: 2, result: '패', rival: 'seo', comp: '소년체전 지역 선발전' });
    showEvent('v919-rv-1'); const lose = G2.storyNode.text(); UI.closeSheet();
    return { win, lose };
  });
  assert.match(r.win, /오늘은 네가 빨랐어/);
  assert.equal(r.lose.includes('빨랐어'), false, '패배 뒤에는 승리 대사를 하지 않는다');
  assert.match(r.lose, /아직 안 썼어/);

  /* --- seo-after: 전체 마지막 시합이 아니라 '서도현과의 마지막 시합' 기준 --- */
  r = await p.evaluate(() => {
    S.fights = [{ level: 2, result: '패', rival: 'seo', comp: 'x' }, { level: 2, result: '승', rival: null, comp: '소년체전 결승' }];
    delete S.story['seo-after']; showEvent('seo-after'); const lose = G2.storyNode.text(); UI.closeSheet();
    S.fights.push({ level: 3, result: '승', rival: 'seo', comp: 'y' });
    delete S.story['seo-after']; showEvent('seo-after'); const win = G2.storyNode.text(); UI.closeSheet();
    return { lose, win };
  });
  assert.match(r.lose, /아직 안 썼어/); assert.match(r.win, /오늘은 네가 빨랐어/);

  /* --- canConfess: 동기 민수(mv)·라이벌(rv) 제외 --- */
  r = await p.evaluate(() => {
    S.age = 19; S.love = null;
    const out = {};
    ['mv', 'rv', 'bora', 'seoa'].forEach(id => { const b = V919.bond(id); b.met = 1; b.aff = 60; out[id] = V919.canConfess(id); });
    return out;
  });
  assert.equal(r.mv, false, '동기 민수는 마음을 전할 수 없다'); assert.equal(r.rv, false);
  assert.equal(r.bora, true, '보라는 된다(19세·호감 40+)');

  /* --- oldMan 3회 인사 → 숏 훅 · h-oldman · 서만석 공개까지 --- */
  r = await p.evaluate(() => {
    S.gym = 'daeseong'; S.seasonNo = 6; S.flags.roadStreak = 3; S.greetOldMan = 0; delete S.ev.oldMan; delete S.ev.oldManDone;
    S.techs = S.techs.filter(x => x !== 'shorthook'); if (S.traits) { }
    const log = [];
    for (let k = 0; k < 3; k++) {
      const ok = V946.ep('oldMan'); const n = G2.storyNode; const tx = n ? n.text() : '';
      UI.chooseV5(0); const res = (document.querySelector('.overlay .sheet') || {}).innerText; UI.closeSheet();
      log.push({ ok, greet: S.greetOldMan, techs: S.techs.slice(), tx, res, done: !!S.ev.oldManDone });
    }
    return { log, after: V946.epAvail('oldMan'), title: V946.epHint('oldMan') };
  });
  assert.equal(r.log[0].ok, true); assert.equal(r.log[0].greet, 1);
  assert.match(r.log[0].res, /인사를 했다/);
  assert.equal(r.log[0].done, false);
  assert.equal(r.log[1].greet, 2); assert.equal(r.log[2].greet, 3);
  assert.ok(r.log[2].techs.includes('shorthook'), '3번째에 숏 훅');
  assert.equal(r.log[2].done, true, '구석의 노인 완료');
  assert.match(r.log[2].res, /서만석/); assert.match(r.log[2].res, /박 관장님께/);
  assert.equal(r.after, false, '완료 후에는 에피소드가 닫힌다');

  /* --- 선택지 hint 출력 + 읽히는 색 --- */
  r = await p.evaluate(() => {
    delete S.ev['v97-exam']; showEvent('v97-exam');
    const hs = [...document.querySelectorAll('.overlay .choice .ch-hint')];
    const out = { n: hs.length, t: hs.map(e => e.textContent), col: hs[0] && getComputedStyle(hs[0]).color, src: G2.storyNode.choices.map(c => c.hint) };
    UI.closeSheet(); return out;
  });
  assert.equal(r.n, 3); assert.deepEqual(r.t, r.src); assert.equal(r.col, 'rgb(255, 217, 138)');

  /* --- 동적 호칭: 학교 복싱부(오 감독님)·라이즈(최 코치님) --- */
  r = await p.evaluate(() => {
    const out = {};
    S.gym = 'school'; showEvent('c-mitt'); out.schoolWho = document.querySelector('.overlay .story-who').textContent; out.schoolBody = document.querySelector('.overlay .sheet').innerText; UI.closeSheet();
    S.gym = 'rise'; showEvent('c-mitt'); out.riseWho = document.querySelector('.overlay .story-who').textContent; out.riseBody = document.querySelector('.overlay .sheet').innerText; UI.closeSheet();
    S.gym = 'daeseong'; showEvent('c-mitt'); out.daeWho = document.querySelector('.overlay .story-who').textContent; UI.closeSheet();
    return out;
  });
  assert.equal(r.schoolWho, '오 감독님'); assert.equal(r.schoolBody.includes('관장님'), false, '학교 복싱부에는 관장님이 없다'); assert.match(r.schoolBody, /오 감독님/);
  assert.equal(r.riseWho, '최 코치님'); assert.equal(r.riseBody.includes('관장님'), false);
  assert.equal(r.daeWho, '박 관장님');
  /* firstSpar '종이 울리자마자' */
  r = await p.evaluate(() => { S.gym = 'daeseong'; delete S.ev.firstSpar; showEvent('firstSpar'); const t = G2.storyNode.text(); UI.closeSheet(); return t; });
  assert.match(r, /종이 울리자마자/); assert.equal(r.includes('공이 울리자마자'), false);

  /* --- 라이벌 소속 분기: 내 체육관이 라이즈/강철이면 --- */
  r = await p.evaluate(() => {
    const out = {};
    S.gym = 'rise';
    out.seoName = rivalGymName('seo'); out.yuName = rivalGymName('yu');
    out.city = makeRivalOpp(RIVALS[0]).city;
    out.cutTitle = V938.CUTS.rival.title;
    out.cutLines = V938.CUTS.rival.lines().map(x => x[1]).join(' ');
    delete S.story['seo-meet']; showEvent('seo-meet'); out.meet = document.querySelector('.overlay .sheet').innerText; out.meetTitle = G2.storyNode.title; UI.closeSheet(); delete S.story['seo-meet'];
    delete S.story['v919-rv-2']; showEvent('v919-rv-2'); out.rv2 = document.querySelector('.overlay .sheet').innerText; UI.closeSheet();
    S.gym = 'steel';
    out.yuName2 = rivalGymName('yu'); out.seoName2 = rivalGymName('seo');
    delete S.story['yu-meet']; showEvent('yu-meet'); out.yuMeet = document.querySelector('.overlay .sheet').innerText; UI.closeSheet();
    S.gym = 'daeseong';
    out.defSeo = rivalGymName('seo'); out.defYu = rivalGymName('yu');
    showEvent('seo-meet'); out.daeMeet = G2.storyNode.text(); UI.closeSheet();
    return out;
  });
  assert.equal(r.seoName, '한빛 복싱 클럽'); assert.equal(r.yuName, '강철 복싱 체육관', '겹치지 않는 라이벌은 그대로');
  assert.equal(r.city, '한빛');
  assert.equal(r.cutTitle, '한빛의 아이');
  assert.equal(r.cutLines.includes('라이즈'), false); assert.match(r.cutLines, /한빛 유니폼/);
  assert.match(r.meetTitle, /한빛의 아이/); assert.match(r.meet, /한빛 복싱 클럽/); assert.equal(r.meet.includes('라이즈'), false);
  assert.match(r.rv2, /한빛 복싱 클럽 문 앞/); assert.match(r.rv2, /우리 관장님이/);
  assert.equal(r.yuName2, '백호 복싱 체육관'); assert.equal(r.seoName2, '라이즈 복싱 클럽');
  assert.match(r.yuMeet, /백호 복싱 체육관/); assert.equal(r.yuMeet.includes('강철'), false);
  assert.equal(r.defSeo, '라이즈 복싱 클럽'); assert.equal(r.defYu, '강철 복싱 체육관');
  assert.match(r.daeMeet, /라이즈 복싱 클럽/);
  clean(g);
});

test('v9.46a-8 달 흐름 자동 스토리 중단(시즌 대회·계체는 유지) · v93PickMonthStory 자체는 보존 · 저장 키 3개 · 기존 회귀(AP5·스태프·글러브·컨디션)', async t => {
  const g = await boot(t), p = g.page;

  /* buildSeasonQueue: 스토리 없음 · 계체·대회·결산 있음 */
  let r = await p.evaluate(() => {
    S.permission = true; S.story = S.story || {}; S.months = 6; S.seasonNo = 2; S.injury = 0;
    buildSeasonQueue();
    return { types: G2.queue.map(q => q.type), ids: G2.queue.filter(q => q.type === 'story').map(q => q.id) };
  });
  assert.equal(r.types.includes('story'), false, '시즌 큐에 스토리 없음');
  assert.ok(r.types.includes('weigh') && r.types.includes('comp') && r.types.includes('summary'), '계체·대회·결산은 그대로: ' + r.types.join(','));

  /* v93PickMonthStory 자체는 살아 있다 (기존 테스트·직접 호출용) */
  r = await p.evaluate(() => {
    S.months = 5; S.permission = false; S.v938.cut = { interview: 3, glove: 3 }; S.ev = { firstSpar: true }; S.story = {};
    S.trainCount = S.trainCount || {}; S.trainCount.road = 12; S.flags.v93Last = 1; S.seasonNo = 2;
    return v93PickMonthStory(true);
  });
  assert.equal(r, 'v938:permit');

  /* v93MonthRollover 는 자동 스토리를 넣지 않는다 */
  r = await p.evaluate(() => {
    S.months = 5; S.permission = true; S.story = {}; G2.queue = [];
    v93MonthRollover(false);
    return G2.queue.filter(q => q.type === 'story').length;
  });
  assert.equal(r, 0, '월 롤오버에서 스토리 자동 삽입 없음');

  /* 실제로 한 달을 넘겨도 스토리 시트가 자동으로 뜨지 않는다 */
  await p.evaluate(() => { closeSheet(); G2.queue = []; v7CloseAllScenes(); renderHome(); S.permission = true; S.story = {}; S.ev = { firstSpar: true }; S.months = 3; S.seasonNo = 2; S.ap = 0; S.fatigue = 20; save(); });
  await p.evaluate(() => endMonth());
  await p.waitForTimeout(800);
  const q1 = await p.evaluate(() => ({ story: (G2.queue || []).filter(q => q.type === 'story').length, q: (G2.queue || []).map(q => q.type), ov: (document.querySelector('.overlay .sheet') || {}).innerText.slice(0, 60) }));
  assert.equal(q1.story, 0, '월말 결산 큐에도 스토리 없음');
  assert.ok(!/^STORY/.test(q1.ov), '스토리 시트가 먼저 뜨지 않는다');

  /* 기존 회귀: 저장 키 3개 · S.v946 필드 7개 · AP 5칸 · 스태프/글러브/컨디션 시스템 존재 */
  r = await p.evaluate(() => ({
    ls: Object.keys(localStorage).sort(),
    v946keys: Object.keys(S.v946).sort(),
    ap: [apLeft(), apMax(), AP_BAL],
    systems: [typeof V943 !== 'undefined' && typeof V943.open, typeof V922 !== 'undefined' && typeof V922.api.grant, typeof V938 !== 'undefined' && !!V938.CUTS.glove, typeof condOf],
  }));
  assert.deepEqual(r.ls, ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1']);
  assert.deepEqual(r.v946keys, ['clear', 'lost', 'mig', 'paid', 'pick', 'titles', 'v']);
  assert.deepEqual(r.ap, [5, 5, 0.70]);
  assert.deepEqual(r.systems, ['function', 'function', true, 'function']);
  /* 저장 한 번 더 — 다시 불러도 v946 그대로 */
  await p.evaluate(() => save());
  const before = await p.evaluate(() => JSON.stringify(S.v946));
  await p.reload({ waitUntil: 'networkidle' }); assert.equal(await press(p, 'UI.continueGame()'), true); await p.waitForTimeout(500);
  await p.evaluate(() => closeSheet());
  assert.equal(await p.evaluate(() => JSON.stringify(S.v946)), before, '저장 왕복에도 v946 그대로');
  clean(g);
});
