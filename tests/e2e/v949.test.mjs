// v9.49 — v9.32 전용 네이티브 헤어·눈매 파츠를 3피부톤(lt·md·dk) × 5헤어 × 2눈매 = 30조합으로 확장하고
//   전신 미리보기 · 증명사진 · 로비/선수 전신 · 작은 아바타를 한 벌(v9.32 화풍)로 통일한다.
//   ① tools/v949.* ≡ index.html V949 블록 (V948 바로 뒤 · 외부주소/저장소/캔버스 없음 · 새 저장 키 없음)
//   ② 에셋: assets/v932-parts/head-{tone}-h{hair}-e{eyes}.webp 30장(241×224 — 턱선·목·후드 겹침 8행) + acc-t5/s4 6장 · 500KB 미만
//   ③ 30조합 머리·눈매·피부톤이 모두 다르게 반영되고 브라우저에서 241×224 로 읽힌다 (404 0)
//   ④ 외형 화면: 전신 미리보기(.v932-lookcard)와 증명사진(#lookPh)이 같은 헤드 파츠 · 1:1 좌표 · clip-path inset(36% = 216/600행)
//   ⑤ 로비·선수·작은 아바타·악세서리(왕관 t5 · 선글라스 s4) · idle 이 아닌 포즈에서는 덮지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { openGame, press, createCharacter } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}

/* ------------------------------------------------------------------ 0. 블록·에셋 */
test('v9.49-0 삽입: V948 바로 뒤 · 원본과 같다 · 외부주소/저장소/캔버스 없음 · 헤드 30장 + 악세서리 6장 · 500KB 미만', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V948E -->\s*<!-- V949S -->/);
  assert.equal(s.split('<!-- V949S -->').length, 2);
  assert.match(s, /<!-- V949E -->\s*<!-- V950S -->[\s\S]*<!-- V950E -->\s*(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V949S -->'), s.indexOf('<!-- V949E -->'));
  assert.ok(b.includes(readFileSync('tools/v949.css', 'utf8')) && b.includes(readFileSync('tools/v949.js', 'utf8')), '임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).version, '9.30.0');
  /* 옛 v9.25 스티커(.v948-lookhead · 98점 폴리곤 clip-path)는 걷어 냈다 */
  const b48 = s.slice(s.indexOf('<!-- V948S -->'), s.indexOf('<!-- V948E -->'));
  assert.equal(b48.includes('v925HeadHTML'), false, 'v948 스티커 스크립트 제거');
  assert.equal(b48.includes('v948-lookhead{'), false, 'v948 스티커 스타일 제거');
  assert.equal(b48.includes('V.lookHeadHTML'), false, 'v948 스티커 export 제거');
  assert.equal(b.includes('polygon('), false, '폴리곤 clip-path 없음');

  const dir = 'assets/v932-parts';
  const files = readdirSync(dir);
  const heads = files.filter(f => /^head-(lt|md|dk)-h[0-4]-e[01]\.webp$/.test(f));
  const accs = files.filter(f => /^acc-(t5|s4)-(lt|md|dk)\.webp$/.test(f));
  assert.equal(heads.length, 30, '헤드 30장 (3피부톤 × 5헤어 × 2눈매)');
  assert.equal(accs.length, 6, '악세서리 6장 (t5 왕관 · s4 선글라스 × 3피부톤)');
  assert.equal(files.length, 36, 'v932-parts 파일은 36장만');
  let total = 0;
  for (const f of files) total += statSync(dir + '/' + f).size;
  assert.ok(total < 500 * 1024, 'v932-parts 합계 < 500KB: ' + total);
});

/* ------------------------------------------------------------------ 1. 30조합 */
test('v9.49-1 30조합: 3피부톤 × 5헤어 × 2눈매가 모두 다른 헤드 파츠로 있고 241×224 WebP 로 읽힌다', async () => {
  await withGame(async p => {
    const r = await p.evaluate(async () => {
      const out = { srcs: [], bad: [], sizes: {}, attrs: [] };
      for (let sk = 0; sk < 3; sk++) for (let h = 0; h < 5; h++) for (let e = 0; e < 2; e++) {
        const look = { face: 1, eyes: e, nose: 1, hair: h, skin: sk };
        const html = V932U.sprite({ look: look, gear: { robe: 'robe0' }, shadow: false });
        const head = (html.match(/class="v949-head"[^>]*src="([^"]+)"/) || [])[1] || '';
        const attrs = (html.match(/data-v949-tone="([^"]+)" data-v949-hair="([^"]+)" data-v949-eyes="([^"]+)"/) || []).slice(1);
        out.srcs.push(head); out.attrs.push(attrs.join(':'));
      }
      await Promise.all(out.srcs.map(s => new Promise(res => {
        const im = new Image();
        im.onload = () => { out.sizes[s] = [im.naturalWidth, im.naturalHeight]; res(); };
        im.onerror = () => { out.bad.push(s); res(); };
        im.src = s;
      })));
      return out;
    });
    assert.equal(r.srcs.length, 30);
    assert.equal(new Set(r.srcs).size, 30, '서로 다른 조합 = 서로 다른 파일');
    assert.equal(r.srcs[0], 'assets/v932-parts/head-lt-h0-e0.webp', 'skin0=lt · hair0 · eyes0=round=e0');
    assert.equal(r.attrs[0], 'lt:0:0');
    assert.ok(r.srcs.includes('assets/v932-parts/head-md-h4-e1.webp'), 'md · hair4(골드블론드) · eyes1(매서운 눈)=e1');
    assert.ok(r.srcs.includes('assets/v932-parts/head-dk-h3-e0.webp'), 'dk · hair3(블루블랙) · e0');
    assert.deepEqual(r.bad, [], '빠진 파일 0 (404 0)');
    for (const s of r.srcs) assert.deepEqual(r.sizes[s], [241, 224], s);
  });
});

/* ------------------------------------------------------------------ 2. 외형 화면: 전신 미리보기 ↔ 증명사진 */
test('v9.49-2 외형 화면: 전신 미리보기와 증명사진이 같은 v9.32 헤드 파츠를 1:1로 쓰고, 30조합 전부 바로 반영된다', async () => {
  await withGame(async p => {
    await p.click('text=시작하기'); await p.waitForTimeout(450);
    assert.ok(await press(p, 'UI.saveName()')); await p.waitForTimeout(450);
    const read = () => p.evaluate(() => {
      const rect = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
      const card = document.querySelector('.v932-lookcard .v932-rig');
      const cov = card.querySelector('.v949-ov'), chead = card.querySelector('.v949-head'), cfig = card.querySelector('.v932-fig');
      const ph = document.querySelector('#lookPh .v949-ph');
      const prig = ph && ph.querySelector('.v932-rig'), phead = ph && ph.querySelector('.v949-head'), pfig = ph && ph.querySelector('.v932-fig');
      const pin = ph && ph.querySelector('.v923-ph-in');
      return {
        look: { ...G2.create.look },
        card: { src: chead.getAttribute('src'), tone: chead.getAttribute('data-v949-tone'), hair: chead.getAttribute('data-v949-hair'), eyes: chead.getAttribute('data-v949-eyes'), fig: cfig.getAttribute('src'),
          ov: rect(cov), head: rect(chead), rig: rect(card), ovDisp: getComputedStyle(cov).display, clip: getComputedStyle(cfig).clipPath, filter: getComputedStyle(cfig).filter, animFilter: getComputedStyle(card.querySelector('.art-anim')).filter },
        ph: { root: !!ph, src: phead && phead.getAttribute('src'), figSrc: pfig && pfig.getAttribute('src'), tone: ph && ph.getAttribute('data-v949-tone'), hair: ph && ph.getAttribute('data-v949-hair'), eyes: ph && ph.getAttribute('data-v949-eyes'),
          box: rect(ph), pin: rect(pin), pinOff: [pin.offsetWidth, pin.offsetHeight], pinAspect: getComputedStyle(pin).aspectRatio, pinTop: getComputedStyle(pin).top, headRect: phead && rect(phead), figRect: pfig && rect(pfig), headOff: phead && [phead.offsetWidth, phead.offsetHeight, phead.offsetTop, phead.offsetLeft], figOff: pfig && [pfig.offsetWidth, pfig.offsetHeight, pfig.offsetTop, pfig.offsetLeft],
          overflow: getComputedStyle(ph).overflow, headDisp: phead && getComputedStyle(phead).display },
        old: document.querySelectorAll('.v948-lookhead, .v925-head').length
      };
    });
    const r0 = await read();
    assert.equal(r0.old, 0, '옛 v9.25 스티커·고정틀 머리 없음');
    assert.equal(r0.card.src, 'assets/v932-parts/head-md-h0-e1.webp');
    assert.equal(r0.ph.src, r0.card.src, '증명사진과 전신 미리보기는 같은 헤드 파츠');
    assert.equal(r0.ph.figSrc, r0.card.fig, '같은 몸통 스프라이트(idle-t1-md)');
    /* 1:1 좌표: 오버레이 상자 = 스프라이트 상자와 같은 높이·가운데·241:600 비율 */
    assert.equal(r0.card.ovDisp, 'block');
    assert.ok(Math.abs(r0.card.ov.y - r0.card.rig.y) < 0.8 && Math.abs(r0.card.ov.h - r0.card.rig.h) < 1.0);
    assert.ok(Math.abs((r0.card.ov.x + r0.card.ov.w / 2) - (r0.card.rig.x + r0.card.rig.w / 2)) < 0.8);
    assert.ok(Math.abs(r0.card.ov.w / r0.card.ov.h - 241 / 600) < 0.004);
    assert.ok(Math.abs(r0.card.head.h / r0.card.ov.h - 224 / 600) < 0.006, '헤드 이미지는 캔버스 위 224행(턱·목·후드 겹침 포함)');
    assert.match(r0.card.clip, /^inset\(36% 0px 0px\)$/, '원본 머리 가리기 = 직사각형 inset clip-path (36% = 216행부터)');
    assert.equal(r0.card.filter, 'none');
    assert.match(r0.card.animFilter, /drop-shadow/, '그림자는 합친 뒤 .art-anim 에 한 번만');
    /* 증명사진 = 같은 241×600 캔버스를 위에서부터 머리·어깨 컷 (폭 100% · 241/600 · top 0 · overflow hidden) */
    assert.equal(r0.ph.overflow, 'hidden');
    assert.equal(r0.ph.pinTop, '0px');
    assert.match(r0.ph.pinAspect.replace(/\s/g, ''), /^241\/(600|241)$/);
    assert.ok(Math.abs(r0.ph.pinOff[0] / r0.ph.pinOff[1] - 241 / 600) < 0.01, '증명사진 안 스프라이트 = 241:600 비율 그대로 ' + r0.ph.pinOff.join('x'));
    assert.equal(r0.ph.headDisp, 'block');
    assert.ok(Math.abs(r0.ph.headOff[0] - r0.ph.figOff[0]) < 0.5, '증명사진 헤드 폭 = 몸통 폭 ' + r0.ph.headOff + ' / ' + r0.ph.figOff);
    assert.ok(Math.abs(r0.ph.headOff[1] - r0.ph.figOff[0] * 224 / 241) < 0.8, '증명사진 헤드 높이 = 캔버스 위 224행 ' + r0.ph.headOff);
    /* 헤드 판(224행)이 원본 가리기 시작 행(216행)을 8행 넘어 덮는다 → 턱선·목 이음새 겹침 */
    assert.ok(r0.ph.headOff[1] >= r0.ph.figOff[1] * 0.36, '증명사진 헤드 판이 clip 경계(36%)를 덮는다');
    assert.ok(Math.abs(r0.ph.headOff[2] - r0.ph.figOff[2]) < 0.5 && Math.abs(r0.ph.headOff[3] - r0.ph.figOff[3]) < 0.5, '증명사진 헤드 위치 = 몸통과 같음');

    /* 3피부톤 × 5헤어 × 2눈매 = 30조합 전부: 미리보기·증명사진이 같은 헤드 파츠로 바로 바뀐다 */
    const seen = new Set();
    for (let sk = 0; sk < 3; sk++) {
      for (let h = 0; h < 5; h++) {
        for (let e = 0; e < 2; e++) {
          await p.evaluate(({ sk, h, e }) => { const t = lookTarget(); t.look.skin = sk; t.look.hair = h; t.look.eyes = e; renderCreate(); }, { sk, h, e });
          await p.waitForTimeout(25);
          const st = await read();
          const tone = ['lt', 'md', 'dk'][sk];
          const want = 'assets/v932-parts/head-' + tone + '-h' + h + '-e' + e + '.webp';
          assert.equal(st.card.src, want, 'lookcard ' + tone + ' h' + h + ' e' + e);
          assert.equal(st.ph.src, want, 'photo ' + tone + ' h' + h + ' e' + e);
          assert.equal(st.card.fig, 'assets/v932/idle-t1-' + tone + '.webp');
          assert.deepEqual([st.card.tone, st.card.hair, st.card.eyes], [tone, '' + h, '' + e]);
          seen.add(st.card.src);
        }
      }
    }
    assert.equal(seen.size, 30, '30조합 모두 실제로 반영');
  });
});

/* ------------------------------------------------------------------ 3. 로비·선수·아바타·악세서리 */
test('v9.49-3 로비·선수·작은 아바타·악세서리(t5 왕관 · s4 선글라스) · idle 아닌 포즈에서는 덮지 않는다', async () => {
  await withGame(async p => {
    await createCharacter(p, { birth: { dec: 6 } });
    const read = () => p.evaluate(() => {
      const rect = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
      const hero = document.querySelector('.v7-hero .v932-rig');
      const ov = hero && hero.querySelector('.v949-ov'), hd = hero && hero.querySelector('.v949-head'), acc = hero && hero.querySelector('.v949-acc'), fig = hero && hero.querySelector('.v932-fig');
      const av = document.querySelector('.v7-av .v949-av');
      return {
        hero: hero ? { cls: hero.className, outfit: hero.getAttribute('data-v932-outfit'), tone: hero.getAttribute('data-v932-tone'), pose: hero.getAttribute('data-v932-pose'),
          fig: fig.getAttribute('src'), head: hd && hd.getAttribute('src'), acc: acc && acc.getAttribute('src'), ov: rect(ov), rig: rect(hero), headRect: rect(hd), ovDisp: getComputedStyle(ov).display, clip: getComputedStyle(fig).clipPath, animFilter: getComputedStyle(hero.querySelector('.art-anim')).filter } : null,
        av: av ? av.getAttribute('src') : ''
      };
    });
    const r0 = await read();
    /* 기본 look: hair0 · eyes1(매서운 눈) · md · 기본 후드(t1) */
    assert.equal(r0.hero.head, 'assets/v932-parts/head-md-h0-e1.webp');
    assert.equal(r0.hero.fig, 'assets/v932/idle-t1-md.webp');
    assert.equal(r0.hero.acc, null);
    assert.equal(r0.av, r0.hero.head, '작은 아바타 같은 헤드 파츠');
    assert.equal(r0.hero.ovDisp, 'block');
    assert.ok(Math.abs(r0.hero.ov.h - r0.hero.rig.h) < 1.0 && Math.abs((r0.hero.ov.x + r0.hero.ov.w / 2) - (r0.hero.rig.x + r0.hero.rig.w / 2)) < 0.8, '로비 히어로도 1:1 가운데 정렬');
    assert.match(r0.hero.clip, /^inset\(36% 0px 0px\)$/);
    assert.ok(r0.hero.headRect.h / r0.hero.ov.h > 0.36, '로비 헤드 판이 clip 경계(36%)를 넘어 덮는다');
    assert.match(r0.hero.animFilter, /drop-shadow/);

    /* 외형 변경 → 로비·아바타 즉시 반영 (골드블론드 hair4 · 동그란 눈 e0 · 구릿빛 dk) */
    await p.evaluate(() => { S.look = { face: 1, eyes: 0, nose: 1, hair: 4, skin: 2 }; save(); renderHome(); });
    await p.waitForTimeout(400);
    const r1 = await read();
    assert.equal(r1.hero.head, 'assets/v932-parts/head-dk-h4-e0.webp');
    assert.equal(r1.hero.fig, 'assets/v932/idle-t1-dk.webp');
    assert.equal(r1.hero.tone, 'dk');
    assert.equal(r1.av, r1.hero.head);

    /* 선수 화면(.v930-p-rig)도 같은 오버레이 */
    await p.evaluate(() => UI.go('player')); await p.waitForTimeout(550);
    const pl = await p.evaluate(() => {
      const rig = document.querySelector('.v930-p-rig .v932-rig');
      const ov = rig && rig.querySelector('.v949-ov'), hd = rig && rig.querySelector('.v949-head'), fig = rig && rig.querySelector('.v932-fig');
      const r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; };
      return { head: hd && hd.getAttribute('src'), ovDisp: ov && getComputedStyle(ov).display, clip: fig && getComputedStyle(fig).clipPath,
        ov: ov && r(ov), headR: hd && r(hd), figR: fig && r(fig) };
    });
    assert.equal(pl.head, 'assets/v932-parts/head-dk-h4-e0.webp');
    assert.equal(pl.ovDisp, 'block');
    assert.match(pl.clip, /^inset\(36% 0px 0px\)$/);
    assert.ok(Math.abs(pl.headR[2] - pl.figR[3] * 241 / 600) < 0.6, '선수 화면 헤드 폭 = 스프라이트가 그려진 폭');
    /* v9.49fix: 선수 탭(.v930-p-rig)은 .v932-fig 와 .v949-ov 둘 다 translateY(-10px) — 헤드 판 y 가 스프라이트와 같아야 한다
       (전에는 특이도에 져 헤드 판만 10px 아래 → 턱선이 후드 위에서 수평으로 잘렸다) */
    assert.ok(Math.abs(pl.ov[1] - pl.figR[1]) < 0.8, '선수 화면 헤드 판 tops = 스프라이트 top (10px 어긋남 0): ' + JSON.stringify([pl.ov[1], pl.figR[1]]));
    assert.ok(pl.headR[1] + pl.headR[3] >= pl.figR[1] + pl.figR[3] * 0.36 - 0.05, '선수 화면 헤드 판이 clip 경계를 덮는다');

    /* 악세서리 의상: t5(챔피언 골드, 로브 robe4)=왕관 · s4(다크 레전드, robe8)=선글라스 · t2(robe1)=없음 */
    await p.evaluate(() => { UI.go('home'); }); await p.waitForTimeout(400);
    for (const [rb, outfit, acc] of [['robe4', 't5', 'assets/v932-parts/acc-t5-dk.webp'], ['robe8', 's4', 'assets/v932-parts/acc-s4-dk.webp'], ['robe1', 't2', null]]) {
      await p.evaluate((rb) => { S.gear.robe = rb; S.gearOwned[rb] = 1; save(); renderHome(); }, rb);
      await p.waitForTimeout(350);
      const o = await read();
      assert.equal(o.hero.outfit, outfit, rb + ' → ' + outfit);
      assert.equal(o.hero.acc, acc, rb + ' 악세서리 오버레이');
      assert.equal(o.hero.head, 'assets/v932-parts/head-dk-h4-e0.webp', '옷을 바꿔도 같은 헤드 파츠');
    }

    /* idle 이 아닌 포즈(시합 가드 등)에서는 헤드 오버레이를 숨기고 원본 머리를 자르지 않는다 */
    await p.evaluate(() => { const rig = document.querySelector('.v7-hero .v932-rig'); rig.setAttribute('data-v932-pose', 'guard'); });
    await p.waitForTimeout(60);
    const gd = await read();
    assert.equal(gd.hero.ovDisp, 'none', 'guard 자세에서는 헤드 오버레이 숨김');
    assert.equal(gd.hero.clip, 'none', 'guard 자세에서는 clip-path 없음');
    await p.evaluate(() => { const rig = document.querySelector('.v7-hero .v932-rig'); rig.setAttribute('data-v932-pose', 'idle'); });
    await p.waitForTimeout(60);
    const id = await read();
    assert.equal(id.hero.ovDisp, 'block', 'idle 로 돌아오면 다시 표시');
  });
});
