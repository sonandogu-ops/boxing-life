// v9.48 — 온보딩 순서 정상화(문항 → 나라·집안 자동 결정) + 전신 미리보기 파츠 반영 (해림 제보 IMG_1705~1708)
//  ① 새 인생은 내 선수 만들기(1/9)로 시작 → 증명사진(2/9) → 타고난 특성(3/9) → 문항 4개(4~7/9)
//     → 첫 출발(8/9, 문항 답으로 집안 자동 결정 + 나라는 세계 출생 통계) → 첫 체육관(9/9)
//  ② 문항 답 → 흙수저/평범/금수저·가구 소득 분위: 같은 답이면 늘 같은 값, 다시 뽑아도 집안은 그대로
//  ③ 결과 화면의 '집안 직접 바꾸기'는 접힌 보조 동선 · 뒤로 가면 마지막 문항으로
//  ④ 증명사진 촬영의 '전신 미리보기' — v9.32 완성 일러스트 위에 v9.25 머리 파츠를 겹쳐
//     헤어 5종 · 눈매 2종 · 피부톤 3종이 바뀔 때마다 바로 반영 (새 이미지 0장)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, press, birthStep, finishGym, createCharacter } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
const MQ_STEPS = ["UI.saveName()", "UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()"];
/** 문항 4개까지 답해 첫 출발(결과) 화면으로 — ans = [weekend, home, body, temper] */
async function answerQuiz(p, ans = [0, 0, 0, 0]) {
  for (const oc of MQ_STEPS) { await p.waitForTimeout(280); assert.ok(await press(p, oc), '생성 단계: ' + oc); }
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(280); assert.ok(await press(p, `UI.pickAnswer(${ans[i]})`), '문항 ' + (i + 1)); }
  await p.waitForTimeout(400);
}

/* ------------------------------------------------------------------ 0. 블록 */
test('v9.48-0 삽입: V946 바로 뒤 · 원본과 같다 · 외부주소/저장소/캔버스 없음 · 새 저장 키 없음', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V946E -->\s*<!-- V948S -->/);
  assert.equal(s.split('<!-- V948S -->').length, 2);
  const b = s.slice(s.indexOf('<!-- V948S -->'), s.indexOf('<!-- V948E -->'));
  assert.ok(b.includes(readFileSync('tools/v948.css', 'utf8')) && b.includes(readFileSync('tools/v948.js', 'utf8')), '임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).version, '9.30.0');
});

/* ------------------------------------------------------------------ 1. 순서 */
test('v9.48-1 순서: 시작하기 → 내 선수 만들기(1/9) … 문항 4개(4~7/9) → 첫 출발(8/9) → 첫 체육관(9/9) · 출생 화면이 맨 앞이 아니다', async () => {
  await withGame(async p => {
    await p.click('text=시작하기'); await p.waitForTimeout(500);
    const s0 = await p.evaluate(() => ({ view: G2.view, step: G2.create.step, title: document.querySelector('.hub-date b').textContent, n: document.querySelector('.hub-date span').textContent, dots: document.querySelectorAll('.prog i').length, on: document.querySelectorAll('.prog i.on').length, birth: G2.create.birth, wrap: !!document.querySelector('.bp-wrap') }));
    assert.equal(s0.view, 'create', '첫 화면은 만들기(출생 화면이 아니다)');
    assert.equal(s0.title, '내 선수 만들기');
    assert.deepEqual([s0.n, s0.dots, s0.on], ['1 / 9', 9, 1], '9칸 중 1번째');
    assert.equal(s0.birth, null); assert.equal(s0.wrap, false);

    assert.ok(await press(p, 'UI.saveName()')); await p.waitForTimeout(350);
    const s1 = await p.evaluate(() => ({ title: document.querySelector('.hub-date b').textContent, n: document.querySelector('.hub-date span').textContent, card: !!document.querySelector('.v932-lookcard') }));
    assert.equal(s1.title, '증명사진 촬영'); assert.equal(s1.n, '2 / 9'); assert.equal(s1.card, true);

    assert.ok(await press(p, 'UI.createLookDone()')); await p.waitForTimeout(350);
    assert.deepEqual(await p.evaluate(() => [document.querySelector('.hub-date b').textContent, document.querySelector('.hub-date span').textContent]), ['타고난 특성', '3 / 9']);

    assert.ok(await press(p, "UI.pickTrait('complete')")); await p.waitForTimeout(150);
    assert.ok(await press(p, 'UI.traitDone()')); await p.waitForTimeout(350);
    const q1 = await p.evaluate(() => ({ title: document.querySelector('.hub-date b').textContent, n: document.querySelector('.hub-date span').textContent, q: (document.querySelector('.hub-card, .pcard h2') || {}).textContent || '' }));
    assert.deepEqual([q1.title, q1.n], ['나에 대한 몇 가지', '4 / 9'], '문항이 출생 화면보다 먼저');
    for (let i = 0; i < 3; i++) { assert.ok(await press(p, 'UI.pickAnswer(0)')); await p.waitForTimeout(300); }
    assert.equal(await p.evaluate(() => document.querySelector('.hub-date span').textContent), '7 / 9', '네 번째 문항 7 / 9');
    assert.equal(await p.evaluate(() => G2.view), 'create', '아직 문항 단계');
    assert.ok(await press(p, 'UI.pickAnswer(0)')); await p.waitForTimeout(500);

    const b = await p.evaluate(() => ({
      view: G2.view, step: G2.create.step,
      head: document.querySelector('.bp-kick b').textContent, sub: document.querySelector('.bp-kick span').textContent,
      dots: document.querySelectorAll('.bp-wrap .v948-prog i').length, on: document.querySelectorAll('.bp-wrap .v948-prog i.on').length,
      res: document.querySelector('[data-v948-res]').innerText,
      orgOpen: document.querySelector('.v948-org').open, orgN: document.querySelectorAll('[data-v937-origin]').length,
      acts: [...document.querySelectorAll('.bp-acts button')].map(x => x.textContent),
      go: document.querySelector('.bp-act2 .btn-go').textContent,
      dec: V99B.cur.dec, origin: V99B.cur.tier != null && V937.originOf(V99B.cur.dec), auto: G2.create.v948 && G2.create.v948.origin
    }));
    assert.deepEqual([b.view, b.step], ['birth', 7], '마지막 문항 뒤 첫 출발 결과 화면');
    assert.equal(b.head, '첫 출발'); assert.match(b.sub, /8 \/ 9/);
    assert.deepEqual([b.dots, b.on], [9, 8], '진행 바 9칸 중 8칸');
    assert.equal(b.orgOpen, false, '집안 3종은 접힌 보조 동선'); assert.equal(b.orgN, 3);
    assert.match(b.res, /네 답으로 정한 집안[\s\S]*금수저/, '학원·친척 북적 답 → 금수저');
    assert.deepEqual(b.acts, ['나라 다시 뽑기', '나라 · 도시 고르기']);
    assert.match(b.go, /이 출발로 시작/);
    assert.equal(b.auto, 'gold'); assert.equal(b.origin, 'gold'); assert.ok(b.dec >= 9 && b.dec <= 10);

    assert.ok(await press(p, 'UI.birthStart()')); await p.waitForTimeout(400);
    const g9 = await p.evaluate(() => ({ view: G2.view, title: document.querySelector('.hub-date b').textContent, n: document.querySelector('.hub-date span').textContent, dots: document.querySelectorAll('.prog i').length, on: document.querySelectorAll('.prog i.on').length }));
    assert.deepEqual(g9, { view: 'create', title: '첫 체육관', n: '9 / 9', dots: 9, on: 9 });
  });
});

/* ------------------------------------------------------------------ 2. 답 → 집안 */
test('v9.48-2 문항 답 → 집안·소득 분위: 16조합 전부 일관 · 같은 답이면 늘 같은 값 · 다시 뽑아도 집안은 그대로', async () => {
  await withGame(async p => {
    const r = await p.evaluate(() => {
      const out = { rows: [], same: true }, cnt = { dirt: 0, normal: 0, gold: 0 };
      for (let w = 0; w < 4; w++) for (let h = 0; h < 4; h++) {
        const ans = { weekend: w, home: h, body: 1, temper: 2 };
        const p1 = V948.pick(ans), p2 = V948.pick({ ...ans });
        if (p1.dec !== p2.dec || p1.origin !== p2.origin) out.same = false;
        cnt[p1.origin]++;
        out.rows.push({ w, h, s: p1.score, origin: p1.origin, dec: p1.dec, byDec: V937.originOf(p1.dec), tier: V99B.tierOf(p1.dec) });
      }
      out.cnt = cnt; return out;
    });
    assert.equal(r.same, true, '같은 답 → 같은 분위(결정적)');
    assert.equal(r.rows.length, 16);
    for (const x of r.rows) {
      assert.equal(x.origin, x.byDec, '분위가 집안과 어긋나지 않는다 ' + JSON.stringify(x));
      if (x.origin === 'dirt') assert.ok(x.dec <= 2, '흙수저 1~2분위 ' + x.dec);
      else if (x.origin === 'gold') assert.ok(x.dec >= 9, '금수저 9~10분위 ' + x.dec);
      else assert.ok(x.dec >= 3 && x.dec <= 8, '평범 3~8분위 ' + x.dec);
      if (x.w === 2 && x.h === 2) assert.equal(x.origin, 'dirt', '가게·집안일 + 부모님 늦게 = 흙수저');
      if (x.w === 1 && x.h === 1) assert.equal(x.origin, 'normal', '골목 + 조용 = 평범');
      if (x.w === 0 && x.h === 0) assert.equal(x.origin, 'gold', '학원 + 친척 북적 = 금수저');
    }
    assert.ok(r.cnt.dirt >= 2 && r.cnt.gold >= 2 && r.cnt.normal >= 6, '세 갈래 모두 나온다 ' + JSON.stringify(r.cnt));
    assert.ok(r.cnt.dirt < r.cnt.normal && r.cnt.gold < r.cnt.normal, '평범이 가장 흔하다 ' + JSON.stringify(r.cnt));
  });
});

/* ------------------------------------------------------------------ 3. 결과 화면 동선 */
test('v9.48-3 결과 화면: 문항 답으로 흙수저 → 나라 다시 뽑기(집안 유지) → 집안 직접 바꾸기(접힘) → 뒤로 가면 마지막 문항 → 저장까지', async () => {
  await withGame(async p => {
    await p.click('text=시작하기'); await p.waitForTimeout(450);
    await answerQuiz(p, [2, 2, 0, 1]);
    const b0 = await p.evaluate(() => ({ view: G2.view, origin: V937.originOf(V99B.cur.dec), dec: V99B.cur.dec, auto: G2.create.v948.origin, res: document.querySelector('[data-v948-res]').innerText, c: V99B.cur.c + V99B.cur.city }));
    assert.equal(b0.view, 'birth'); assert.equal(b0.auto, 'dirt'); assert.equal(b0.origin, 'dirt'); assert.ok(b0.dec <= 2, '흙수저 1~2분위');
    assert.match(b0.res, /네 답으로 정한 집안[\s\S]*흙수저/);

    // 나라 다시 뽑기 — 나라·도시는 바뀌고 집안(분위)은 그대로
    const seen = new Set([b0.c]);
    for (let i = 0; i < 8; i++) {
      assert.ok(await press(p, 'UI.birthRoll()')); await p.waitForTimeout(120);
      const s = await p.evaluate(() => ({ c: V99B.cur.c + V99B.cur.city, dec: V99B.cur.dec, view: G2.view, res: document.querySelector('[data-v948-res]').innerText }));
      seen.add(s.c); assert.equal(s.dec, b0.dec, '다시 뽑아도 분위 그대로'); assert.equal(s.view, 'birth'); assert.match(s.res, /흙수저/);
    }
    assert.ok(seen.size > 1, '나라·도시는 다시 뽑힌다');

    // 집안 직접 바꾸기 — 접혀 있다가 열어서 고르면 '직접 고른 집안'으로 표시
    assert.equal(await p.evaluate(() => document.querySelector('.v948-org').open), false);
    await p.waitForTimeout(400);            /* 화면이 바뀐 직후 0.28초 손가락 입력 잠금(v99fix)을 지난 뒤 */
    await p.click('.v948-org summary'); await p.waitForTimeout(150);
    await p.click('[data-v937-origin="gold"]'); await p.waitForTimeout(250);
    const g1 = await p.evaluate(() => ({ dec: V99B.cur.dec, origin: V937.originOf(V99B.cur.dec), res: document.querySelector('[data-v948-res]').innerText, card: document.querySelector('.bp-card').innerText }));
    assert.equal(g1.origin, 'gold'); assert.match(g1.res, /직접 고른 집안[\s\S]*금수저/); assert.match(g1.card, /오피스텔 전세/);

    // 뒤로 → 마지막 문항(7/9), 더 뒤로 → 첫 문항까지. 앞서 고른 답은 남아 있다
    assert.ok(await press(p, 'UI.backCreate()')); await p.waitForTimeout(350);
    const q4 = await p.evaluate(() => ({ view: G2.view, step: G2.create.step, n: document.querySelector('.hub-date span').textContent }));
    assert.deepEqual(q4, { view: 'create', step: 6, n: '7 / 9' }, '뒤로 가면 마지막 문항');
    for (let i = 0; i < 3; i++) { assert.ok(await press(p, 'UI.backCreate()')); await p.waitForTimeout(250); }
    const q1 = await p.evaluate(() => ({ step: G2.create.step, n: document.querySelector('.hub-date span').textContent, ans: { ...G2.create.ans } }));
    assert.deepEqual([q1.step, q1.n], [3, '4 / 9'], '첫 문항까지 되돌아간다');
    assert.deepEqual(q1.ans, { weekend: 2, home: 2, body: 0, temper: 1 }, '앞서 고른 답이 남는다');
    // 다시 답: 골목(1) + 조용(1) = 0 → 평범. 문항 답이 바뀌면 집안도 다시 정해진다
    for (const a of [1, 1, 0, 1]) { assert.ok(await press(p, `UI.pickAnswer(${a})`)); await p.waitForTimeout(300); }
    await p.waitForTimeout(350);
    const b2 = await p.evaluate(() => ({ view: G2.view, origin: V937.originOf(V99B.cur.dec), dec: V99B.cur.dec, res: document.querySelector('[data-v948-res]').innerText }));
    assert.equal(b2.view, 'birth'); assert.equal(b2.origin, 'normal', '골목 + 조용 → 평범'); assert.match(b2.res, /네 답으로 정한 집안[\s\S]*평범/);

    // 확정 → 첫 체육관 → 저장된 집안/용돈
    assert.ok(await press(p, 'UI.birthStart()')); await p.waitForTimeout(350);
    await finishGym(p);
    const st = await p.evaluate(() => ({ origin: S.v937.origin, dec: S.birth.dec, view: G2.view, allow: S.allowance }));
    assert.equal(st.view, 'game'); assert.equal(st.origin, 'normal'); assert.equal(st.dec, b2.dec, '답으로 정한 분위가 세이브에 들어간다');
    assert.ok(st.dec >= 3 && st.dec <= 8);
  });
});

/* ------------------------------------------------------------------ 4. 전신 미리보기 파츠 */
test('v9.48-4 전신 미리보기: 증명사진에서 고른 헤어·눈매·피부톤이 바로 반영된다 (v9.32 그림 + v9.25 파츠 · 새 이미지 0장)', async () => {
  await withGame(async p => {
    await p.click('text=시작하기'); await p.waitForTimeout(450);
    assert.ok(await press(p, 'UI.saveName()')); await p.waitForTimeout(400);
    const read = () => p.evaluate(() => {
      const box = document.querySelector('.v932-lookcard .v948-lookhead');
      const head = box && box.querySelector('.v925-head');
      const vis = head ? [...head.querySelectorAll('.lay')].filter(l => getComputedStyle(l).display !== 'none').map(l => (l.style.backgroundImage.match(/assets\/v925\/([a-z0-9-]+)\.png/) || [])[1]) : [];
      const fig = document.querySelector('.v932-lookcard .v932-fig');
      const rect = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
      return {
        look: { ...G2.create.look }, vis, eyeLook: head && head.getAttribute('data-eyelook'), eyes: head && head.getAttribute('data-eyes'), brow: head && head.getAttribute('data-brow'),
        fig: fig && fig.getAttribute('src'), box: box && rect(box), head: head && rect(head), rig: rect(document.querySelector('.v932-lookcard-rig')),
        cap: document.querySelector('.v932-lookcard-t').innerText
      };
    });
    const a0 = await read();
    assert.equal(!!a0.box, true, '전신 미리보기에 머리 파츠 판'); assert.equal(!!a0.head, true, 'v9.25 머리 파츠(v925-head)');
    assert.deepEqual(a0.vis.sort(), ['brow-normal', 'eyes-sharp', 'hair0', 'mouth-smile', 'skin1'], '기본 = 흑발·매서운 눈·중간 살색');
    assert.equal(a0.fig, 'assets/v932/idle-t1-md.webp');
    assert.match(a0.cap, /헤어·눈매·피부톤 반영/);
    /* 판 위치: v9.32 그림 상자(가운데·높이 100%)에 맞추고, 머리 파츠가 원래 머리(얼굴)를 덮는다 */
    assert.ok(Math.abs((a0.box.x + a0.box.w / 2) - (a0.rig.x + a0.rig.w / 2)) < 1.5, '가운데 정렬');
    assert.ok(Math.abs(a0.box.h - a0.rig.h) < 1.5, '그림과 같은 높이');
    assert.ok(a0.head.x < a0.box.x && a0.head.y < a0.box.y, '머리 파츠 판이 얼굴·머리 위로');
    assert.ok(a0.head.w > a0.box.w, '머리 파츠가 그림 머리보다 넓게 덮는다');
    /* 머리 위치·크기 보정(v9.48-lookhead): 판을 스프라이트 241×600 의 0.52배(266px)로 줄이고 턱 끝을 옛 턱선·목선(y217)에 내림.
       원래 그려진 머리는 clip-path 로 목선 위만 가리고, 그림자(drop-shadow)는 가린 뒤 .art-anim 에만 건다 */
    assert.ok(Math.abs(a0.head.w / a0.box.w - 110.473 / 100) < 0.01, '머리 판 폭 = 스프라이트 266px(110.5%) ' + (a0.head.w / a0.box.w));
    assert.ok(Math.abs(a0.head.h / a0.box.h - 44.373 / 100) < 0.01, '머리 판 높이 = 스프라이트 266px(44.4%) ' + (a0.head.h / a0.box.h));
    const chinY = a0.head.y + a0.head.h * 434 / 512, collarY = a0.rig.y + a0.rig.h * 217 / 600;
    assert.ok(Math.abs(chinY - collarY) < 1.5, '턱 끝이 목선에 닿는다 ' + chinY.toFixed(1) + ' vs ' + collarY.toFixed(1));
    const fit = await p.evaluate(() => {
      const f = document.querySelector('.v932-lookcard .v932-fig');
      return { clip: getComputedStyle(f).clipPath, filter: getComputedStyle(f).filter, anim: getComputedStyle(f.closest('.art-anim')).filter };
    });
    assert.match(fit.clip, /^polygon\(/, '옛 머리는 clip-path 로 가린다');
    assert.equal(fit.filter, 'none', '그림 그림자는 끄고');
    assert.match(fit.anim, /drop-shadow/, '가린 뒤 .art-anim 에만 그림자');

    /* 헤어 3번(블루 블랙)까지 — 바로 반영 */
    for (let i = 0; i < 3; i++) { await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(100); }
    const a1 = await read();
    assert.equal(a1.look.hair, 3); assert.ok(a1.vis.includes('hair3'), '블루 블랙 = hair3.png: ' + a1.vis.join(','));
    assert.equal(a1.vis.includes('hair0'), false);

    /* 눈매: 매서운 눈(1) ↔ 동그란 눈(0) — 눈·눈썹 레이어가 함께 바뀐다 */
    await p.evaluate(() => UI.lookPart('eyes', 1)); await p.waitForTimeout(150);
    const a2 = await read();
    assert.deepEqual([a2.look.eyes, a2.eyeLook, a2.eyes, a2.brow], [0, 'round', 'round', 'soft']);
    assert.ok(a2.vis.includes('eyes-round') && a2.vis.includes('brow-soft') && !a2.vis.includes('eyes-sharp'), a2.vis.join(','));
    await p.evaluate(() => UI.lookPart('eyes', 1)); await p.waitForTimeout(150);
    const a3 = await read();
    assert.deepEqual([a3.look.eyes, a3.eyeLook, a3.eyes, a3.brow], [1, 'sharp', 'sharp', 'normal']);
    assert.ok(a3.vis.includes('eyes-sharp') && a3.vis.includes('brow-normal') && !a3.vis.includes('eyes-round'), a3.vis.join(','));

    /* 피부톤: 1 → 2(구릿빛) — v9.32 그림(dk)과 머리 파츠(skin2)가 함께 바뀐다 */
    await p.evaluate(() => UI.lookPart('skin', 1)); await p.waitForTimeout(150);
    const a4 = await read();
    assert.equal(a4.look.skin, 2); assert.equal(a4.fig, 'assets/v932/idle-t1-dk.webp'); assert.ok(a4.vis.includes('skin2') && !a4.vis.includes('skin1'), a4.vis.join(','));

    /* 5종 헤어 × 2눈매 × 3피부톤 모두 이 구조로 반영된다 (에셋 5+2+3장, 추가 이미지 0장) */
    const all = await p.evaluate(async () => {
      const out = { cls: {}, err: 0 };
      for (let h = 0; h < 5; h++) {
        for (let e = 0; e < 2; e++) {
          const html = V948.lookHeadHTML({ hair: h, eyes: e, skin: 0, face: 1, nose: 1 });
          const d = document.createElement('div'); d.innerHTML = html;
          const head = d.querySelector('.v925-head');
          out.cls[h + ':' + e] = head.getAttribute('data-eyelook') + '/' + [...head.querySelectorAll('.lay')].map(l => (l.style.backgroundImage.match(/v925\/([a-z0-9-]+)\.png/) || [])[1]).filter(x => x === 'hair' + h || x === (e ? 'eyes-sharp' : 'eyes-round')).join('+');
        }
      }
      return out;
    });
    for (let h = 0; h < 5; h++) for (let e = 0; e < 2; e++) assert.equal(all.cls[h + ':' + e], (e ? 'sharp' : 'round') + '/' + (e ? 'eyes-sharp' : 'eyes-round') + '+hair' + h, h + ':' + e);
  });
});

/* ------------------------------------------------------------------ 5. 프로필 외형 편집에서도 */
test('v9.48-5 프로필 외형 편집(openLook)에서도 전신 미리보기가 고른 헤어·눈매를 따라간다 · 저장하면 로비 그림은 그대로', async () => {
  await withGame(async p => {
    await createCharacter(p, { birth: { dec: 6 } });
    await p.evaluate(() => UI.openLook()); await p.waitForTimeout(500);
    const r0 = await p.evaluate(() => {
      const vis = () => { const h = document.querySelector('.v932-lookcard .v925-head'); return h ? [...h.querySelectorAll('.lay')].filter(l => getComputedStyle(l).display !== 'none').map(l => (l.style.backgroundImage.match(/v925\/([a-z0-9-]+)\.png/) || [])[1]) : []; };
      return { view: G2.view, card: !!document.querySelector('.v932-lookcard'), head: !!document.querySelector('.v948-lookhead'), vis: vis(), fig: document.querySelector('.v932-lookcard .v932-fig').getAttribute('src') };
    });
    assert.equal(r0.view, 'look'); assert.equal(r0.card, true); assert.equal(r0.head, true);
    assert.ok(r0.vis.includes('hair0') && r0.vis.includes('eyes-sharp'));
    /* 프로필 편집의 헤어 화살표는 보유한 헤어만 돈다 — 5종 반영은 lookTmp 를 바꿔 다시 그려 확인 */
    await p.evaluate(() => { G2.lookTmp.look.hair = 4; renderLook(); }); await p.waitForTimeout(200);
    await p.evaluate(() => UI.lookPart('eyes', 1)); await p.waitForTimeout(150);      // 1 → 0 (동그란 눈)
    const r1 = await p.evaluate(() => {
      const h = document.querySelector('.v932-lookcard .v925-head');
      return { look: { ...G2.lookTmp.look }, vis: [...h.querySelectorAll('.lay')].filter(l => getComputedStyle(l).display !== 'none').map(l => (l.style.backgroundImage.match(/v925\/([a-z0-9-]+)\.png/) || [])[1]) };
    });
    assert.deepEqual([r1.look.hair, r1.look.eyes], [4, 0]);
    assert.ok(r1.vis.includes('hair4') && r1.vis.includes('eyes-round') && r1.vis.includes('brow-soft'), r1.vis.join(','));
    await p.evaluate(() => UI.cancelLook()); await p.waitForTimeout(300);
    const lobby = await p.evaluate(() => ({ head: !!document.querySelector('.v7-hero .v925-head'), v932: !!document.querySelector('.v7-hero .v932-rig'), look: S.look.hair }));
    assert.deepEqual(lobby, { head: false, v932: true, look: 0 }, '로비 그림(v9.32)은 그대로 · 취소했으니 외형도 그대로');
  });
});
