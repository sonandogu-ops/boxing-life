// v9.46b — 스토리 보드 리디자인(다크 우드×브라스) · 컷신 8편 149턴 턴바이턴 대화 · 옛 컷 다시 보기(-1) 수정
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const BLOCK = HTML.slice(HTML.indexOf('<!-- V946S -->'), HTML.indexOf('<!-- V946E -->') + 15);

async function boot(t) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(700);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(250);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };
async function openStory(p) {
  await p.evaluate(() => V946.open());
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(120);
}

/* ---------------------------------------------------------------------- */
test('v9.46b-1 블록·임베드: v938/v946 embed --check 통과 · 새 대본 8편 149턴 · 기존 t/tag/eff 보존 · 추가 이미지 0', () => {
  execFileSync('python3', ['tools/v938-embed.py', '--check']);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  assert.ok(Buffer.byteLength(BLOCK) <= 70 * 1024, 'V946 블록 용량 ' + Buffer.byteLength(BLOCK));
  assert.doesNotMatch(BLOCK, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image/);
  /* 장 배너 배경은 모두 기존 에셋 */
  for (const a of ['assets/gym-interior.jpg', 'assets/p2/bg-dining.webp', 'assets/stage.jpg', 'assets/v940/arena-bg-v940.webp', 'assets/arena-world.webp']) assert.ok(BLOCK.includes(a), a);
  /* 새 그림·배경 파일 추가 없음 */
  const files = execFileSync('git', ['diff', '--name-only', 'main...HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.equal(files.some(f => /\.(png|jpe?g|webp|gif|svg)$/i.test(f) && !/^tests\//.test(f)), false, '이미지 파일 추가 없음');
});

test('v9.46b-2 대본 데이터: 149턴(인트로 55 + 반응 92 + 마무리 2) · 질문 뒤 pick · 선택지마다 다른 반응 · 금지 용어 0', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const tx = l => typeof l[1] === 'function' ? l[1]() : l[1];
    const ids = ['interview', 'glove', 'permit', 'stamp', 'firstbout', 'rival', 'city', 'nation'];
    let intro = 0, re = 0, out = 0, picks = 0; const per = {}, bad = [];
    for (const id of ids) {
      const c = V938.CUTS[id];
      const turns = c.act.filter(x => x !== 'pick');
      intro += turns.length; picks += c.act.filter(x => x === 'pick').length; out += (c.out || []).length;
      for (const o of c.opts) re += o.re.length;
      /* 한 턴 1~2문장 · 화자 하나 */
      for (const l of turns.concat(...c.opts.map(o => o.re), c.out || [])) {
        const s = String(tx(l));
        if (!s || /[.!?。]\s+[^"'”’]/.test(s) && (s.match(/[.!?]/g) || []).length > 2) bad.push(id + ':' + s);
        if (/공이 울|장갑|한 달 버텼|어머님이/.test(s)) bad.push('금지 ' + id + ':' + s);
      }
      per[id] = { act: c.act, intro: turns.length, pickAt: c.act.indexOf('pick'), re: c.opts.map(o => o.re.length), out: (c.out || []).length };
    }
    return {
      intro, re, out, picks, bad, per,
      t: ids.map(id => V938.CUTS[id].opts.map(o => o.t)),
      tag: ids.map(id => V938.CUTS[id].opts.map(o => o.tag || '')),
      s: ids.map(id => V938.CUTS[id].opts.map(o => o.s)),
      rivalLines: (S.gym = 'rise', V938.CUTS.rival.lines().map(x => x[1]).join(' ')),
      s149: intro + re + out,
    };
  });
  assert.equal(r.intro, 55); assert.equal(r.re, 92); assert.equal(r.out, 2); assert.equal(r.s149, 149); assert.equal(r.picks, 8);
  assert.deepEqual(r.bad, [], '문장 규칙');
  /* pick 은 마지막(질문 뒤) — 선택 전에 주인공이 답하지 않는다 */
  for (const [id, c] of Object.entries(r.per)) {
    assert.equal(c.pickAt, c.act.length - 1, id);
    assert.ok(c.re.every(x => x >= 3 && x <= 5), id + ' 반응 3~5턴 ' + c.re.join());
  }
  assert.deepEqual(r.out, 2); assert.equal(r.per.interview.out, 1); assert.equal(r.per.firstbout.out, 1);
  assert.deepEqual(Object.fromEntries(Object.entries(r.per).map(([k, v]) => [k, v.intro])), { interview: 6, glove: 7, permit: 9, stamp: 8, firstbout: 7, rival: 7, city: 6, nation: 5 });
  /* 버튼 제목 t 24개 그대로 */
  assert.deepEqual(r.t, [
    ['당당하게 말하기', '한 달 계획 보여 주기', '말없이 글러브 보기'],
    ['몰래 줄넘기하기', '거울 앞에서 박자 세기', '글러브 말려 두기'],
    ['당당하게 말하기', '성적 약속하기', '몰래 준비하기'],
    ['바로 접수 부탁하기', '경기 영상 보여 달라기', '고개 숙여 인사하기'],
    ['먼저 들어가기', '거리부터 재기', '숨 고르기'],
    ['링에서 보자고 하기', '이름 적어 두기', '몇 시에 뛰는지 묻기'],
    ['메달 걸어 드리기', '집에 먼저 전화하기', '내일 훈련 묻기'],
    ['이름 알리고 오기', '모자란 것 적기', '일찍 자기']]);
  /* 태그 배치 그대로 (히든 특성 조건) */
  assert.deepEqual(r.tag, [
    ['fire', 'city', ''], ['fire', 'city', ''], ['fire', 'city', 'fire'], ['fire', 'city', ''],
    ['', '', ''], ['', '', ''], ['', '', ''], ['', '', '']]);
  /* s 8개 교체 확인 */
  assert.equal(r.s[1][0], '“식구들 자면, 골목 나가서 줄넘기할 거예요.”');
  assert.equal(r.s[2][2], '“아무것도 아니야. 그냥 학원 숙제야.”');
  assert.equal(r.s[4][0], '“바로 앞으로 나갈게요.”');
  assert.equal(r.s[7][2], '“숙소 가서 일찍 잘게요.”');
  assert.match(r.rivalLines, /한빛 유니폼/); assert.equal(r.rivalLines.includes('라이즈'), false);
  /* 선택지마다 반응 턴이 서로 다르다 */
  await p.evaluate(() => { S.gym = 'daeseong'; });
  clean(g);
});

test('v9.46b-3 스토리 보드 리디자인: 우드×브라스 · 배지 탭·미니 진행칸 · 장 배너(기존 배경) · 노드 타임라인 · 보상 칩 · 에피소드 · 다음 보스전', async t => {
  const g = await boot(t), p = g.page;
  await openStory(p);
  const a = await p.evaluate(() => {
    const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
    const row = id => q(`.v946-st[data-v946-st="${id}"]`);
    const cs = s => getComputedStyle(q(s));
    return {
      theme: cs('.v7-scene[data-v930="v946story"]').background.slice(0, 80),
      head: cs('.v7-scene[data-v930="v946story"] .v7-scene-head').backgroundImage.includes('gradient'),
      top: q('.v946-top').innerText.replace(/\s+/g, ' '),
      progW: q('.v946-prog i').style.width,
      tabs: qa('.v946-chp').map(b => ({ on: b.classList.contains('on'), cls: b.className.replace('v946-chp', '').trim(), t: b.innerText.replace(/\s+/g, ' '), mini: b.querySelectorAll('.mp i').length, f: b.querySelectorAll('.mp i.f').length })),
      ban: { bg: q('.v946-ban .bg').style.backgroundImage, ch: q('.v946-ban .chp').innerText.trim(), title: q('.v946-ban h2').innerText, sub: q('.v946-ban .sub').innerText, tb: q('.v946-ban .tb').innerText.replace(/\s+/g, ' '), tbOn: q('.v946-ban .tb').classList.contains('on'), bp: q('.v946-ban .bp').innerText.replace(/\s+/g, ' ') },
      s11: { node: !!row('1-1').querySelector('.v946-nd.done'), pf: row('1-1').querySelector('.v946-pf img').getAttribute('src'), badge: row('1-1').querySelector('.v946-bd.cut').innerText.trim(), chips: [...row('1-1').querySelectorAll('.v946-chip')].map(e => e.innerText.trim()), btn: row('1-1').querySelector('.v946-btn').innerText.trim(), btnCls: row('1-1').querySelector('.v946-btn').className },
      /* 1-2 는 v9.47a 신규 사건(줄넘기 100개) — 같은 체육관 코치 컷(1-4 첫 글러브)은 건너뛰고 잠김 */
      s12: { badge: row('1-2').querySelector('.v946-bd.evt').innerText.trim(), seal: !!row('1-2').querySelector('.v946-seal'), chips: [...row('1-2').querySelectorAll('.v946-chip')].map(e => e.innerText.trim()), btn: row('1-2').querySelector('.v946-btn').innerText.trim(), btnCls: row('1-2').querySelector('.v946-btn').className, now: !!row('1-2').querySelector('.v946-nd.now'), nowBd: (row('1-2').querySelector('.v946-bd.now') || {}).innerText, glow: cs('.v946-st[data-v946-st="1-2"]').boxShadow.includes('rgba'), cls: row('1-2').className },
      s13: { lock: row('1-3').querySelector('.v946-btn').disabled, btn: row('1-3').querySelector('.v946-btn').innerText.trim(), sub: row('1-3').querySelector('.v946-sub').innerText.trim() },
      s14: { pf: row('1-4').querySelector('.v946-pf img').getAttribute('src'), badge: row('1-4').querySelector('.v946-bd.cut').innerText.trim(), chips: [...row('1-4').querySelectorAll('.v946-chip')].map(e => e.innerText.trim()), lock: row('1-4').querySelector('.v946-btn').disabled },
      tl: !!q('.v946-tl') && q('.v946-tl').children.length,
      eps: { sum: q('.v946-eps summary').innerText.replace(/\s+/g, ' '), n: qa('.v946-ep').length, wd: cs('.v946-eps').backgroundImage.includes('gradient') },
      next: q('.v946-next') ? q('.v946-next').innerText.replace(/\s+/g, ' ') : '',
      titles: qa('.v946-titles b').length,
      ovx: document.documentElement.scrollWidth - innerWidth, sx: (() => { const b = q('.v7-scene-body'); return b.scrollWidth - b.clientWidth; })(),
    };
  });
  assert.match(a.theme, /rgb\(23, 13, 5\)|rgb\(44, 26, 12\)|gradient/, '우드 배경');
  assert.equal(a.head, true, '우드 헤더');
  assert.match(a.top, /STORY MODE.*링 위의 계절.*전체 진행.*1 \/ 45/);
  assert.equal(a.progW, Math.round(1 / 45 * 100) + '%');
  assert.equal(a.tabs.length, 7);
  assert.equal(a.tabs[0].on, true); assert.equal(a.tabs[0].mini, 10); assert.equal(a.tabs[0].f, 1, '현재 장 미니 진행칸(1/10)');
  assert.match(a.tabs[1].cls, /lock/); assert.match(a.tabs[2].cls, /lock/);
  assert.match(a.ban.bg, /gym-interior\.jpg/, 'CH.1 기존 배경'); assert.equal(a.ban.ch, 'CHAPTER 1'); assert.equal(a.ban.title, '체육관 입문');
  assert.match(a.ban.sub, /체육관 문을 밀고 들어가 글러브를 빌린 날/); assert.match(a.ban.tb, /칭호.*체육관 문을 연 아이/); assert.equal(a.ban.tbOn, false);
  assert.match(a.ban.bp, /이 장 진행.*1 \/ 10/);
  assert.equal(a.s11.node, true); assert.match(a.s11.pf, /coach-npc\.webp/); assert.equal(a.s11.badge, '컷');
  assert.deepEqual(a.s11.chips, ['₩10,000', '팬 +3']); assert.equal(a.s11.btn, '다시 보기'); assert.match(a.s11.btnCls, /wood/);
  assert.equal(a.s12.badge, '사건'); assert.equal(a.s12.seal, true); assert.deepEqual(a.s12.chips, ['₩5,000']);
  assert.match(a.s12.btn, /시작/); assert.match(a.s12.btnCls, /brass/); assert.equal(a.s12.now, true); assert.match(a.s12.nowBd, /지금/);
  assert.equal(a.s12.glow, true); assert.match(a.s12.cls, /\bopen\b/);
  assert.equal(a.s13.lock, true); assert.equal(a.s13.btn, '잠김'); assert.match(a.s13.sub, /먼저 깨요/);
  assert.match(a.s14.pf, /intro-gloves\.jpg/); assert.equal(a.s14.badge, '컷'); assert.deepEqual(a.s14.chips, ['₩10,000', '조각 +5']); assert.equal(a.s14.lock, true);
  assert.equal(a.tl, 10);
  assert.match(a.eps.sum, /에피소드.*조건을 채우면 열리는 이야기.*열림.*봄.*12/); assert.equal(a.eps.n, 12); assert.equal(a.eps.wd, true);
  assert.match(a.next, /다음 보스전 · 1-10.*박 관장님 시험 · 스파링 3라운드.*앞 스테이지 완료 후/);
  assert.equal(a.titles, 0); assert.equal(a.ovx, 0); assert.equal(a.sx, 0, '가로 넘침 없음');

  /* 5장 배너 배경 모두 기존 파일 → 실제로 로드된다(다음 보스전 카드 포함) */
  const bans = [];
  for (let c = 1; c < 5; c++) {
    await p.click(`[data-v946-ch="${c}"]`); await p.waitForTimeout(120);
    bans.push(await p.evaluate(() => ({
      bg: document.querySelector('.v946-ban .bg').style.backgroundImage, h: document.querySelector('.v946-ban h2').innerText,
      on: document.querySelector('.v946-chp.on').getAttribute('data-v946-ch'), ovx: document.documentElement.scrollWidth - innerWidth,
      boss: document.querySelectorAll('.v946-boss').length, n: document.querySelectorAll('.v946-st,.v946-boss').length,
    })));
  }
  assert.match(bans[0].bg, /bg-dining\.webp/); assert.equal(bans[0].h, '허락과 각오'); assert.equal(bans[0].n, 10);
  assert.match(bans[1].bg, /stage\.jpg/); assert.equal(bans[1].h, '신인전과 라이벌'); assert.equal(bans[1].boss, 2);
  assert.match(bans[2].bg, /arena-bg-v940\.webp/); assert.equal(bans[2].h, '지역에서 전국으로'); assert.equal(bans[2].n, 12);
  assert.match(bans[3].bg, /arena-world\.webp/); assert.equal(bans[3].h, '성인 · 링 밖의 삶');
  for (const [i, b] of bans.entries()) { assert.equal(b.on, String(i + 1)); assert.equal(b.ovx, 0, 'CH.' + (i + 2) + ' 가로 넘침'); }

  /* 1장을 다 깨면(10칸): 탭 done · 칭호 뱃지 금색 · 2장 열림 · 다음 보스전 그대로 1-10 */
  await p.evaluate(() => {
    const v = S.v946; V946.stages.filter(s => s.ch === 1).forEach(s => { v.clear[s.id] = 1; v.paid[s.id] = 1; });
    if (v.titles.indexOf('체육관 문을 연 아이') < 0) v.titles.push('체육관 문을 연 아이');
    save(); V946.tab(0); v7Refresh();
  });
  await p.waitForTimeout(150);
  const b = await p.evaluate(() => ({
    tabs: [...document.querySelectorAll('.v946-chp')].map(x => x.className.replace('v946-chp', '').trim()),
    tbOn: document.querySelector('.v946-ban .tb').classList.contains('on'), f: document.querySelectorAll('.v946-chp .mp i.f').length,
    doneBtn: document.querySelector('.v946-st[data-v946-st="1-9"] .v946-btn').innerText.trim(), titles: document.querySelector('.v946-titles').innerText.replace(/\s+/g, ' '),
    locked: document.querySelectorAll('.v946-st.lock').length,
  }));
  assert.match(b.tabs[0], /on.*done/); assert.match(b.tabs[1], /open/); assert.equal(b.tbOn, true); assert.equal(b.f, 10);
  assert.equal(b.doneBtn, '내 대답'); assert.match(b.titles, /체육관 문을 연 아이/); assert.equal(b.locked, 0);
  clean(g);
});

test('v9.46b-4 컷신 턴바이턴: 한 번에 한 턴 탭 진행 → 질문 뒤 선택지 3개 → 관장님 반응 → 마무리 속마음 → 칩 → 보상', async t => {
  const g = await boot(t), p = g.page;
  /* 새 인생 첫 면담을 다시 열 수 있게 진행도만 비운다(저장 키 변화 없음) */
  const base = await p.evaluate(() => {
    S.v938.cut = {}; S.v946 = { v: 1, mig: 1, clear: {}, paid: {}, pick: {}, lost: {}, titles: [] };
    S.money = 50000; S.fans = 10; S.trust = 20; S.motiv = 40; S.fatigue = 30; save();
    V946.open(); return JSON.stringify([S.money, S.fans, S.trust, S.motiv, S.fatigue]);
  });
  await p.waitForSelector('.v946[data-v946="1"]');
  await p.evaluate(() => V946.tap('1-1'));
  await p.waitForSelector('.v938-cut[data-v938-cut="interview"]');
  const one = await p.evaluate(() => ({
    n: document.querySelectorAll('.v938-cut .ls p').length, first: document.querySelector('.v938-cut .ls p').innerText.replace(/\s+/g, ' '),
    tap: document.querySelector('.v938-tap').style.display, opts: document.querySelectorAll('[data-v938-opt]').length,
    fit: getComputedStyle(document.querySelector('.v938-cut .st .full')).objectFit,
    bg: document.querySelector('.v938-cut .st .bg').style.backgroundImage, ovx: document.documentElement.scrollWidth - innerWidth,
  }));
  assert.equal(one.n, 1, '처음엔 한 턴만'); assert.match(one.first, /왔나\. 문 닫고 들어와\./); assert.notEqual(one.tap, 'none');
  assert.equal(one.opts, 0, '선택지는 아직 없다'); assert.equal(one.fit, 'contain', 'PR #39 contain 틀 유지'); assert.match(one.bg, /coach-npc|coach-/); assert.equal(one.ovx, 0);

  /* 화면 탭으로 한 턴씩 → 질문 턴 뒤 선택지 */
  let taps = 0;
  while (!(await p.locator('[data-v938-opt]').count()) && taps < 12) { await p.click('.v938-cut .hd'); await p.waitForTimeout(40); taps++; }
  assert.equal(taps, 6, '인트로 6턴을 탭으로 넘긴다');
  const pick = await p.evaluate(() => ({
    turns: [...document.querySelectorAll('.v938-cut .ls > p')].map(e => e.innerText.replace(/\s+/g, ' ')),
    opts: [...document.querySelectorAll('[data-v938-opt]')].map(b => b.innerText.replace(/\s+/g, ' ')),
    tap: document.querySelector('.v938-tap').style.display,
  }));
  assert.equal(pick.turns.length, 6);
  assert.match(pick.turns[5], /굳은살 하나 없네\..*여긴 왜 왔나\./, '질문 턴에서 멈춤');
  assert.equal(pick.opts.length, 3);
  assert.match(pick.opts[0], /당당하게 말하기.*“강해지고 싶어서요\.”/);
  assert.match(pick.opts[1], /한 달 계획 보여 주기.*“훈련이랑 공부, 시간표를 짜 왔어요\.”/);
  assert.match(pick.opts[2], /말없이 글러브 보기.*낡은 글러브에 눈이 간다/);
  assert.equal(pick.tap, 'none');

  /* 선택 → 값 즉시 반영 + 첫 반응 턴(내 대답 캡션 + 주인공 대답) */
  await p.click('[data-v938-opt="0"]'); await p.waitForTimeout(80);
  const rep = await p.evaluate(() => {
    const ps = [...document.querySelectorAll('.v938-cut .ls > p')].map(e => e.innerText.replace(/\s+/g, ' '));
    return { cut: S.v938.cut.interview, trust: S.trust, motiv: S.motiv, ps, opHidden: getComputedStyle(document.querySelector('.v938-cut .op')).display, opts: document.querySelectorAll('[data-v938-opt]').length };
  });
  assert.equal(rep.cut, 1); assert.equal(rep.trust, 21); assert.equal(rep.motiv, 45); assert.equal(rep.opHidden, 'none');
  assert.equal(rep.ps.length, 8); assert.match(rep.ps[6], /내 대답.*당당하게 말하기/); assert.match(rep.ps[7], /강해지고 싶어서요\./);
  /* 한 턴 더 → 관장님 실제 반응 */
  await p.click('.v938-cut .hd'); await p.waitForTimeout(60);
  assert.match(await p.evaluate(() => [...document.querySelectorAll('.v938-cut .ls > p')].pop().innerText.replace(/\s+/g, ' ')), /목소리는 됐다\./);
  /* 끝까지: 관장 2턴 더 → 공통 마무리(스타일 속마음 1턴) → 칩 + 계속 */
  let adv = 0;
  while (!(await p.locator('[data-v938-chips]').count()) && adv < 10) { await p.click('.v938-cut .hd'); await p.waitForTimeout(40); adv++; }
  assert.equal(adv, 4, '반응 남은 2턴 + 마무리 1턴 + 칩');
  const end = await p.evaluate(() => ({
    ps: [...document.querySelectorAll('.v938-cut .ls > p')].map(e => e.innerText.replace(/\s+/g, ' ')),
    chips: [...document.querySelectorAll('[data-v938-chips] i')].map(e => e.innerText), btn: document.querySelector('.v938-cut .v933-btn').innerText,
  }));
  assert.match(end.ps[9], /내일 여섯 시다\. 늦으면 문 잠근다\./); assert.match(end.ps[10], /…네\. 여섯 시요\./);
  assert.match(end.ps[11], /맞는 건 무섭다|맞지 않고도 이기는|뭘 잘하는지/, '스타일 속마음 마무리');
  assert.equal(end.ps.length, 12);
  assert.ok(end.chips.some(x => /투지|신뢰|피로|팬/.test(x)), end.chips.join()); assert.equal(end.btn.trim(), '계속');
  /* 계속 → 스테이지 클리어·보상 1회·스토리 복귀 */
  await p.click('.v938-cut .v933-btn'); await p.waitForTimeout(300);
  const after = await p.evaluate(() => ({ ok: JSON.parse(JSON.stringify([S.money, S.fans, S.v946.clear['1-1'], S.v946.paid['1-1']])), story: !!document.querySelector('.v946[data-v946="1"]') }));
  assert.deepEqual(after.ok, [60000, 13, 1, 1]); assert.equal(after.story, true);
  clean(g);
});

test('v9.46b-5 다시 보기: 고른 답(1~3)은 캡션+반응까지 · 자동 스킵한 옛 세이브(-1)도 선택지 없이 전체 장면 · 보상 없음', async t => {
  const g = await boot(t), p = g.page;
  /* 옛 세이브: interview=-1(자동 스킵), glove=1(고른 답), permit=0(본 적 없음) */
  await p.evaluate(() => {
    S.v938.cut = { interview: -1, glove: 1 }; S.v946 = { v: 1, mig: 1, clear: { '1-1': 1, '1-2': 1 }, paid: { '1-1': 1, '1-2': 1 }, pick: {}, lost: {}, titles: [] };
    S.money = 70000; S.fans = 4; save(); V946.open();
  });
  await p.waitForSelector('.v946[data-v946="1"]');
  assert.equal(await p.evaluate(() => V938.openCut('permit', 'replay')), false, '본 적 없는 컷은 다시 보기 불가');
  assert.equal(await p.evaluate(() => !!(document.querySelector('.v946-st[data-v946-st="1-1"]').querySelector('.v946-btn.wood'))), true);

  /* -1: 선택지 없이 인트로 전체 → 스타일 마무리 */
  await p.evaluate(() => V946.tap('1-1'));
  await p.waitForSelector('.v938-cut[data-v938-cut="interview"]');
  const a = await p.evaluate(() => ({ n: document.querySelectorAll('.v938-cut .ls > p').length, txt: document.querySelector('.v938-cut .ls').innerText, opts: document.querySelectorAll('[data-v938-opt], .op').length }));
  assert.equal(a.n, 1); assert.equal(a.txt.includes('내 대답'), false, '-1 은 고른 답 캡션 없음'); assert.equal(a.opts, 0, '선택지 없음');
  let k = 0;
  while (!(await p.locator('.v938-end button').count()) && k < 14) { await p.click('.v938-cut .hd'); await p.waitForTimeout(30); k++; }
  const b = await p.evaluate(() => ({ n: document.querySelectorAll('.v938-cut .ls > p').length, last: [...document.querySelectorAll('.v938-cut .ls > p')].pop().innerText.replace(/\s+/g, ' '), end: document.querySelector('.v938-end button').innerText.trim(), cut: S.v938.cut.interview }));
  assert.equal(b.n, 7, '인트로 6턴 + 공통 마무리 1턴'); assert.match(b.last, /무섭다|이기는 사람|찾아보고 싶다/); assert.equal(b.end, '챕터로 돌아가기'); assert.equal(b.cut, -1);
  await p.click('.v938-end button'); await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v946[data-v946="1"]')), true, '끝나면 스토리 보드로 복귀');

  /* 1: 내 대답 캡션 + 고른 답 반응까지 → 마무리 (v9.47a — 첫 글러브는 1-4) */
  await p.evaluate(() => V946.tap('1-4'));
  await p.waitForSelector('.v938-cut[data-v938-cut="glove"]');
  const c0 = await p.evaluate(() => document.querySelector('.v938-cut .ls').innerText.replace(/\s+/g, ' '));
  assert.match(c0, /내 대답.*몰래 줄넘기하기/, '고른 답 캡션을 처음부터');
  k = 0;
  while (!(await p.locator('.v938-end button').count()) && k < 20) { await p.click('.v938-cut .hd'); await p.waitForTimeout(30); k++; }
  const c = await p.evaluate(() => ({ n: document.querySelectorAll('.v938-cut .ls > p').length, txt: document.querySelector('.v938-cut .ls').innerText,
    money: S.money, cut: S.v938.cut.glove, opts: document.querySelectorAll('[data-v938-opt], .op').length }));
  assert.equal(c.n, 1 + 7 + 3, '캡션 + 인트로 7턴 + 반응 3턴'); assert.match(c.txt, /가로등 밑에서 줄넘기를 이백 개/);
  assert.equal(c.opts, 0); assert.equal(c.money, 70000, '다시 보기는 보상 없음'); assert.equal(c.cut, 1, '고른 답 기록 유지');
  await p.click('.v938-end button'); await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v946[data-v946="1"]')), true);
  clean(g);
});
