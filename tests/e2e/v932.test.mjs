// v9.32 — 기본 바디(흰 나시 + 기본 반바지) + 완성 일러스트 의상·포즈 세트 · 우드/양피지 UI
//  1) 로비·선수·외형·시합이 assets/v932 완성 일러스트로 렌더 (v9.31 파츠 땜질 레이어 없음)
//  2) 의상 10종(base·t1~t5·s1~s4) × 피부톤 3종(lt·md·dk) 전환
//  3) 시합 포즈 전환 guard ↔ jab ↔ cross ↔ weave (실제 이미지 교체) + v931 이펙트 연동
//  4) 결정적 순간 '턱' 버튼 × COMBO 칩 겹침 0px (무대 아래 도크) · 말풍선 겹침 0 · 캐릭터 크기 유지
//  5) 우드/양피지 테마 + 둥근 게임 폰트(Jua·NanumSquareRound·Gowun Dodum) · 세이브 호환
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

const PORT = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 };
const PORT_M = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function boot(fn, opts = PORT) {
  const g = await openGame(opts);
  try { await createCharacter(g.page); await g.page.waitForTimeout(450); await fn(g.page, g); }
  finally { await g.close(); }
}
async function startLive(p) {
  await p.evaluate(() => { V926.startLive(1); });
  await p.waitForTimeout(400);
  const click = () => p.evaluate(() => { const b = document.querySelector('#mact .big-btn') || document.querySelector('#mact button'); if (b) b.click(); });
  await click();
  try { await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  catch (e) { await click(); await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  await p.evaluate(() => { V931.chanceCd = Date.now() + 1e9; });
}

/* ------------------------------------------------------------------ 1. 완성 일러스트 전신 렌더 */
test('v9.32-1 로비·선수·외형·시합 전신이 완성 일러스트(v932)로 렌더 · v9.31 파츠 레이어 없음 · 캐릭터 크기 유지 · 말풍선 겹침 0', async (t) => {
  await boot(async (p, g) => {
    await p.evaluate(() => UI.v7Talk());
    await p.waitForTimeout(350);
    const r = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      const rect = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
      const fig = q('.v7-hero .rig.art .v932-fig');
      const rig = q('.v7-hero .rig.art');
      return {
        ver: window.V932U && V932U.version,
        rig: rig ? { cls: rig.className, outfit: rig.getAttribute('data-v932-outfit'), pose: rig.getAttribute('data-v932-pose'), tone: rig.getAttribute('data-v932-tone') } : null,
        fig: fig ? { src: fig.getAttribute('src'), nw: fig.naturalWidth, nh: fig.naturalHeight, complete: fig.complete } : null,
        figRect: rect(fig), hero: rect(q('.v7-hero')), rigRect: rect(rig), stage: rect(q('.v7-stage')),
        bubble: rect(q('.v7-bubble')), bubbleOn: q('.v7-bubble') ? q('.v7-bubble').classList.contains('on') : false,
        oldLayers: document.querySelectorAll('.v7-hero .v930-lay').length,
        oldHead: !!q('.v7-hero .v925-head')
      };
    });
    assert.equal(r.ver, '9.32.0', 'v9.32 API');
    assert.ok(r.rig && /v932-rig/.test(r.rig.cls), '로비 전신 = v932 완성 일러스트 리그');
    assert.equal(r.rig.outfit, 't1', '기본 착장 t1(회색 후드)');
    assert.equal(r.rig.pose, 'idle', '로비 자세 idle');
    assert.equal(r.rig.tone, 'md', '기본 피부톤 md');
    assert.match(r.fig.src, /assets\/v932\/idle-t1-md\.webp/, 'v932 스프라이트');
    assert.equal(r.fig.complete, true); assert.equal(r.fig.nw, 241); assert.equal(r.fig.nh, 600);
    assert.equal(r.oldLayers, 0, 'v9.31 파츠 레이어(.v930-lay) 0장');
    assert.equal(r.oldHead, false, 'v925 고정틀 머리 없음(완성 일러스트 머리)');
    /* 캐릭터 크기: v9.31 기준(히어로 상자 h>=200·w>=110) 이상 유지 */
    assert.ok(r.hero && r.hero.h >= 200 && r.hero.w >= 110, '히어로 상자 크기 유지: ' + JSON.stringify(r.hero));
    assert.ok(r.figRect && r.figRect.h >= 200, '그려진 캐릭터 높이 유지(>=200px): ' + JSON.stringify(r.figRect));
    assert.ok(r.stage && r.stage.h >= 300, '무대 높이 유지(>=300px): ' + (r.stage && r.stage.h));
    /* 말풍선이 캐릭터·머리와 0px 겹침 */
    const ov = (a, c) => Math.max(0, Math.min(a.right, c.right) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y));
    assert.equal(r.bubbleOn, true, '말풍선 표시');
    assert.equal(Math.round(ov(r.bubble, r.hero) * 100) / 100, 0, '말풍선 × 히어로 상자 겹침 0px');
    assert.equal(Math.round(ov(r.bubble, r.rigRect) * 100) / 100, 0, '말풍선 × 캐릭터 겹침 0px');
    assert.equal(Math.round(ov(r.bubble, r.figRect) * 100) / 100, 0, '말풍선 × 일러스트 겹침 0px');
    assert.ok(r.bubble.y >= r.stage.y && r.bubble.bottom <= r.stage.bottom + 1, '말풍선이 무대 안');

    /* 선수 화면 */
    await p.evaluate(() => UI.go('player')); await p.waitForTimeout(650);
    const pl = await p.evaluate(() => {
      const f = document.querySelector('.v930-p-rig .v932-fig');
      return { fig: f ? f.getAttribute('src') : '', old: document.querySelectorAll('.v930-p-rig .v930-lay').length };
    });
    assert.match(pl.fig, /assets\/v932\/idle-t1-md\.webp/, '선수 화면도 v932 일러스트');
    assert.equal(pl.old, 0, '선수 화면에 옛 파츠 레이어 없음');

    /* 외형(증명사진) 화면 — 전신 미리보기 카드 + 피부톤 즉시 반영 */
    await p.evaluate(() => UI.openLook()); await p.waitForTimeout(600);
    const lk0 = await p.evaluate(() => {
      const c = document.querySelector('.v932-lookcard .v932-rig');
      const f = c ? c.querySelector('.v932-fig') : null;
      return { card: !!document.querySelector('.v932-lookcard'), src: f ? f.getAttribute('src') : '', photoHead: !!document.querySelector('#lookPh .v949-ph .v932-rig .v949-head') };
    });
    assert.equal(lk0.card, true, '외형 화면 전신 미리보기 카드');
    assert.match(lk0.src, /assets\/v932\/idle-t1-md\.webp/, '미리보기 = 저장된 톤 스프라이트');
    assert.equal(lk0.photoHead, true, '증명사진 흉상도 v9.32 헤드 파츠(v9.49)로 그린다');
    await p.evaluate(() => UI.lookPart('skin', 1)); await p.waitForTimeout(400);
    const lk1 = await p.evaluate(() => (document.querySelector('.v932-lookcard .v932-fig') || {}).getAttribute('src'));
    assert.match(lk1, /assets\/v932\/idle-t1-dk\.webp/, '피부톤을 바꾸면 전신 미리보기도 dk 로 바뀐다');
    await p.evaluate(() => UI.lookPart('skin', -1)); await p.waitForTimeout(250);
    await p.evaluate(() => UI.cancelLook()); await p.waitForTimeout(400);

    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  });
});

/* ------------------------------------------------------------------ 2. 의상 10종 × 피부톤 3종 */
test('v9.32-2 의상 10종(base·t1~t5·s1~s4) × 피부톤 3종 스프라이트 전환 · 전 에셋 로드(404 0)', async (t) => {
  await boot(async (p, g) => {
    const r = await p.evaluate(async () => {
      const out = {};
      const robes = ['robe0', 'robe1', 'robe2', 'robe3', 'robe4', 'robe5', 'robe6', 'robe7', 'robe8'];
      const expect = ['t1', 't2', 't3', 't4', 't5', 's1', 's2', 's3', 's4'];
      const got = [];
      for (const rb of robes) {
        S.gear.robe = rb; save(); renderHome();
        const rig = document.querySelector('.v7-hero .rig.art');
        got.push({ robe: rb, outfit: rig.getAttribute('data-v932-outfit'), src: rig.querySelector('.v932-fig').getAttribute('src') });
      }
      /* 전수 로드: idle 10의상×3톤 + pose 4포즈×3의상(base·t1·t2)×3톤 */
      const urls = [];
      for (const o of ['base', 't1', 't2', 't3', 't4', 't5', 's1', 's2', 's3', 's4'])
        for (const tn of ['lt', 'md', 'dk']) urls.push(V932U.url('idle', o, tn));
      for (const o of ['base', 't1', 't2'])
        for (const po of ['guard', 'jab', 'cross', 'weave'])
          for (const tn of ['lt', 'md', 'dk']) urls.push(V932U.url(po, o, tn));
      const load = u => new Promise(res => { const im = new Image(); im.onload = () => res({ u, ok: true, w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res({ u, ok: false }); im.src = u; });
      const res = await Promise.all(urls.map(load));
      out.bad = res.filter(x => !x.ok).map(x => x.u);
      out.sizes = [...new Set(res.filter(x => x.ok).map(x => x.w + 'x' + x.h))].sort();
      out.count = res.length;
      out.got = got; out.expect = expect;
      /* 피부톤 3종 밝기 순서 (얼굴 영역 중앙값) — lt > md > dk, 색이 깨지지 않는다 */
      const med = async (u) => {
        const im = new Image(); im.src = u; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0);
        const d = ctx.getImageData(80, 120, 80, 70).data; const r = [], g = [], b = [];
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 200 && d[i] > d[i + 2] + 20) { r.push(d[i]); g.push(d[i + 1]); b.push(d[i + 2]); } }
        const m = a => { a.sort((x, y) => x - y); return a[Math.floor(a.length / 2)] || 0; };
        return [m(r), m(g), m(b)];
      };
      out.tones = { lt: await med('assets/v932/idle-base-lt.webp'), md: await med('assets/v932/idle-base-md.webp'), dk: await med('assets/v932/idle-base-dk.webp') };
      /* 포즈가 없는 의상은 idle 로 폴백 */
      out.fallback = V932U.url('guard', 't3', 'md');
      out.fallbackPose = V932U.url('jab', 's4', 'lt');
      S.gear.robe = 'robe0'; save(); renderHome();
      return out;
    });
    r.got.forEach((x, i) => {
      assert.equal(x.outfit, r.expect[i], x.robe + ' → ' + r.expect[i] + ' 의상');
      assert.match(x.src, new RegExp('assets/v932/idle-' + r.expect[i] + '-md\\.webp'), x.robe + ' 스프라이트');
    });
    assert.equal(r.count, 66, 'v932 스프라이트 총 66장(idle 30 + pose 36)');
    assert.deepEqual(r.bad, [], '전 에셋 로드 성공(404 0)');
    assert.deepEqual(r.sizes, ['241x600', '415x600'], 'idle 241×600 · pose 415×600');
    assert.ok(r.tones.lt[0] > r.tones.md[0] && r.tones.md[0] > r.tones.dk[0], '피부톤 lt > md > dk 밝기: ' + JSON.stringify(r.tones));
    assert.ok(r.tones.lt[2] > r.tones.md[2] && r.tones.md[2] > r.tones.dk[2], '피부톤 푸른 채널도 lt > md > dk: ' + JSON.stringify(r.tones));
    assert.match(r.fallback, /idle-t3-md\.webp/, '포즈 원화가 없는 의상은 idle 로 폴백');
    assert.match(r.fallbackPose, /idle-s4-lt\.webp/, '포즈 원화가 없는 의상은 idle 로 폴백(톤 유지)');
    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  });
});

/* ------------------------------------------------------------------ 3. 시합 포즈 전환 */
test('v9.32-3 시합 포즈 전환: guard(대기) ↔ jab(잽) ↔ cross(훅·어퍼) ↔ weave(회피) 실제 이미지 교체 + v931 이펙트 연동', async (t) => {
  await boot(async (p, g) => {
    await startLive(p);
    const rect = () => p.evaluate(() => {
      const f = document.querySelector('#fme .v932-fig');
      return { src: f ? f.getAttribute('src') : '', pose: document.querySelector('#fme .v932-rig').getAttribute('data-v932-pose'),
        tr: f ? getComputedStyle(f).transform : '', layers: document.querySelectorAll('#fme .v930-lay').length };
    });
    const a = await rect();
    assert.match(a.src, /assets\/v932\/guard-t1-md\.webp/, '대기 = 가드 포즈');
    assert.equal(a.pose, 'guard');
    assert.equal(a.layers, 0, '시합 파이터에도 옛 파츠 레이어 없음');

    /* 잽 */
    await p.evaluate(() => { const R = V96.R; R.op.x = R.me.x + 10; R.me.cd = 0; R.me.punch = null; R.op.cd = R.w + 3; V932U.resetPoseLog(); V931.fxLog.length = 0; V96.api.punch('jab'); });
    await p.waitForTimeout(110);
    const j = await rect();
    assert.match(j.src, /assets\/v932\/jab-t1-md\.webp/, '잽 → jab 스프라이트');
    assert.equal(j.pose, 'jab');
    const logJ = await p.evaluate(() => V932U.poseLog().map(x => x.pose));
    assert.ok(logJ.includes('jab'), '포즈 로그에 jab: ' + logJ.join(','));
    await p.waitForTimeout(650);
    assert.equal((await rect()).pose, 'guard', '잽 후 가드 복귀');

    /* 훅 = cross(뒷손 스트레이트) */
    await p.evaluate(() => { const R = V96.R; R.op.x = R.me.x + 10; R.me.cd = 0; R.me.punch = null; R.op.cd = R.w + 3; V96.api.punch('hook'); });
    await p.waitForTimeout(110);
    const c = await rect();
    assert.match(c.src, /assets\/v932\/cross-t1-md\.webp/, '훅 → cross 스프라이트');
    await p.waitForTimeout(150);
    const fx = await p.evaluate(() => ({ log: V931.fxLog.map(x => x.k), arc: (document.querySelector('#stage .v931-arc') || {}).getAttribute ? document.querySelector('#stage .v931-arc').getAttribute('data-v931-arc') : null,
      cv: !!document.querySelector('#stage .v931-fxlayer canvas.v931-fxcv') }));
    assert.ok(fx.log.includes('lunge') || fx.log.includes('arc'), 'v931 돌진·아크 이펙트 연동: ' + fx.log.join(','));
    assert.equal(fx.arc, 'hook', 'v931 아크 마커 hook');
    assert.equal(fx.cv, true, 'v931 이펙트 캔버스 유지');
    await p.waitForTimeout(700);
    assert.equal((await rect()).pose, 'guard', '훅 후 가드 복귀');

    /* 어퍼도 cross */
    await p.evaluate(() => { const R = V96.R; R.op.x = R.me.x + 10; R.me.cd = 0; R.me.punch = null; R.op.cd = R.w + 3; V96.api.punch('upper'); });
    await p.waitForTimeout(110);
    assert.equal((await rect()).pose, 'cross', '어퍼 → cross');
    await p.waitForTimeout(750);

    /* 위빙(회피) — 아래로 스웨이프/키 S */
    await p.evaluate(() => { V96.keys['s'] = true; });
    await p.waitForTimeout(130);
    const w = await rect();
    assert.match(w.src, /assets\/v932\/weave-t1-md\.webp/, '회피 → weave 스프라이트');
    assert.equal(w.pose, 'weave');
    await p.evaluate(() => { V96.keys['s'] = false; });
    await p.waitForTimeout(450);
    assert.equal((await rect()).pose, 'guard', '회피 후 가드 복귀');

    /* 잘라서 회전시키는 파츠 모션이 아니다 — 이미지 자체는 회전 0 (transform 은 scale 만) */
    const tr = await p.evaluate(() => { const t = getComputedStyle(document.querySelector('#fme .v932-fig')).transform; return t; });
    assert.ok(tr === 'none' || /^matrix\(-?[\d.]+,\s*0,\s*0,\s*-?[\d.]+/.test(tr), '포즈 이미지는 회전 없이 통째로 교체: ' + tr);

    const poses = await p.evaluate(() => V932U.poseLog().map(x => x.pose));
    assert.ok(poses.includes('guard') && poses.includes('jab') && poses.includes('cross') && poses.includes('weave'), '4포즈 모두 기록: ' + poses.join(','));
    assert.deepEqual(g.errors, []);
  });
});

test('v9.32-3b 대표 의상 t2(파란 탱크) 시합 포즈도 t2 스프라이트로 전환 · 포즈 원화 없는 의상은 idle 폴백', async (t) => {
  await boot(async (p, g) => {
    await p.evaluate(() => { S.gear.robe = 'robe1'; save(); });
    await startLive(p);
    const a = await p.evaluate(() => (document.querySelector('#fme .v932-fig') || {}).getAttribute('src'));
    assert.match(a, /assets\/v932\/guard-t2-md\.webp/, 't2 가드 스프라이트');
    await p.evaluate(() => { const R = V96.R; R.op.x = R.me.x + 10; R.me.cd = 0; R.me.punch = null; R.op.cd = R.w + 3; V96.api.punch('jab'); });
    await p.waitForTimeout(110);
    assert.match(await p.evaluate(() => document.querySelector('#fme .v932-fig').getAttribute('src')), /assets\/v932\/jab-t2-md\.webp/, 't2 잽 스프라이트');

    /* 포즈 원화가 없는 t3 로 바꾸면 idle 폴백(에러 없이 계속 진행) */
    await p.evaluate(() => { S.gear.robe = 'robe2'; save(); });
    await p.evaluate(() => { v7CloseAllScenes(); }); await p.waitForTimeout(200);
    await startLive(p);
    await p.waitForTimeout(200);
    const f = await p.evaluate(() => document.querySelector('#fme .v932-fig').getAttribute('src'));
    assert.match(f, /assets\/v932\/idle-t3-md\.webp/, '포즈 없는 의상은 idle 스프라이트로 폴백');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 4. 겹침 0px — 턱 버튼 × COMBO 칩 */
test('v9.32-4 결정적 순간 \'턱\' 버튼 × COMBO 칩 겹침 0px (무대 아래 도크) · 칩은 무대 밖', async (t) => {
  await boot(async (p, g) => {
    await startLive(p);
    /* 콤보 칩을 띄운 뒤 결정적 순간(턱 약점)을 연다 */
    const r = await p.evaluate(async () => {
      const st = document.getElementById('stage');
      popText(st, '-7', '', 64, 60); popText(st, '-9', '', 64, 60);
      await new Promise(res => setTimeout(res, 60));
      V931.chance = null; V931.chanceCd = 0;
      const c = V931U.triggerChance('chin');
      await new Promise(res => setTimeout(res, 120));
      const q = s => document.querySelector(s);
      const rc = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
      const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y));
      const chip = q('.v931-combochip'); const stage = rc(q('#stage')); const cr = rc(chip);
      const zones = [...document.querySelectorAll('.v931-zone')].map(z => ({ k: z.getAttribute('data-v931-zone'), hit: cr ? Math.round(ov(cr, z.getBoundingClientRect()) * 100) / 100 : 0 }));
      const dec = q('#stage .v931-decide-h'); const dr = rc(dec);
      return {
        weak: c && c.weak, zones: zones.map(z => z.k).sort(),
        chipInStage: !!q('#stage .v931-combochip'), chipInDock: !!q('#v932dock .v931-combochip'),
        chipOn: !!(chip && chip.classList.contains('on')), chipText: chip ? chip.innerText.replace(/\s+/g, ' ') : '',
        chip: cr, stage, dock: rc(q('#v932dock')), hits: zones,
        chipBelowStage: !!(cr && stage && cr.y >= stage.bottom - 0.5),
        decOverClock: (() => { const ck = q('#v96clock'); if (!ck) return 0; return Math.round(ov(dr, ck.getBoundingClientRect()) * 100) / 100; })(),
        clockOpacity: (() => { const ck = q('#v96clock'); return ck ? getComputedStyle(ck).display : null; })()
      };
    });
    assert.equal(r.weak, 'chin');
    assert.deepEqual(r.zones, ['body', 'chin', 'gap', 'temple'], '4부위 그대로');
    assert.equal(r.chipInStage, false, 'COMBO 칩은 #stage 안에 없다');
    assert.equal(r.chipInDock, true, 'COMBO 칩은 무대 아래 도크(#v932dock)에 있다');
    assert.equal(r.chipOn, true, '콤보 칩 표시');
    assert.match(r.chipText, /COMBO ×2/);
    assert.equal(r.chipBelowStage, true, '칩이 무대 아래에 있다: chip ' + JSON.stringify(r.chip) + ' stage ' + JSON.stringify(r.stage));
    for (const h of r.hits) assert.equal(h.hit, 0, h.k + ' 버튼과 COMBO 칩 겹침 ' + h.hit + 'px');
    assert.equal(r.decOverClock, 0, '결정적 순간 패널 × 라운드 시계 겹침 0px');
    assert.equal(r.clockOpacity, 'none', '결정적 순간 동안 시계는 숨김(display:none)');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 5. 우드/양피지 + 폰트 + 세이브 호환 */
test('v9.32-5 우드/양피지 테마 + 둥근 게임 폰트(Jua·NanumSquareRound·Gowun Dodum) 로드 + 세이브 5키·BOX96·S.v931 그대로', async (t) => {
  await boot(async (p, g) => {
    const r = await p.evaluate(async () => {
      const cs = s => { const e = document.querySelector(s); return e ? getComputedStyle(e) : null; };
      /* 웹폰트 실제 로드 */
      const loads = {};
      for (const [fam, txt] of [['Jua', '가나다 ABC'], ['Gowun Dodum', '가나다 ABC'], ['NanumSquareRound', '가나다 ABC']]) {
        try { await document.fonts.load('16px "' + fam + '"', txt); loads[fam] = document.fonts.check('16px "' + fam + '"', txt); } catch (e) { loads[fam] = false; }
      }
      const faceRules = [...document.styleSheets].reduce((n, sh) => { try { return n + [...sh.cssRules].filter(r => r.type === 5).length; } catch (e) { return n; } }, 0);
      const hud = cs('.v7-hud'), nav = cs('.v930-nav'), resbar = cs('.v931-resbar'), bubble = cs('.v7-bubble');
      const snap = {
        hudBg: hud ? hud.backgroundImage : '', navBg: nav ? nav.backgroundImage : '',
        resbarBg: resbar ? resbar.backgroundImage : '', bubbleBg: bubble ? bubble.backgroundImage : ''
      };
      const keys = Object.keys(localStorage).sort();
      UI.v96CodeSheet();
      const code = document.getElementById('v96out').value;
      UI.closeSheet();
      return {
        fontsLoaded: document.fonts.status, loads, faceRules, ...snap,
        bodyFont: getComputedStyle(document.body).fontFamily,
        voiceVar: getComputedStyle(document.documentElement).getPropertyValue('--voice'),
        displayVar: getComputedStyle(document.documentElement).getPropertyValue('--display'),
        keys, newKeys: keys.filter(k => /v932/i.test(k)),
        hasV932: Object.keys(S).some(k => /^v932$/i.test(k)),
        v931: S.v931 ? Object.keys(S.v931).sort() : [], code
      };
    });
    assert.equal(r.fontsLoaded, 'loaded', '웹폰트 로드 완료');
    assert.deepEqual(r.loads, { 'Jua': true, 'Gowun Dodum': true, 'NanumSquareRound': true }, 'Jua·Gowun Dodum·NanumSquareRound 실제 로드');
    assert.ok(r.faceRules >= 6, '@font-face 규칙 6개 이상: ' + r.faceRules);
    assert.match(r.displayVar, /Jua/, '--display Jua 우선');
    assert.match(r.voiceVar, /Jua/, '--voice Jua 우선');
    assert.match(r.bodyFont, /Gowun Dodum/, '본문 Gowun Dodum');
    assert.match(r.hudBg, /linear-gradient\(.*rgb\(130, 89, 47\)|rgb\(122, 82, 48\)|rgb\(106, 68, 35\)/, '상단 HUD 나무 우드 톤: ' + r.hudBg);
    assert.match(r.navBg, /rgb\(125, 85, 48\)/, '하단 6탭 나무 우드 톤: ' + r.navBg);
    assert.match(r.resbarBg, /linear-gradient/, '거처 바 양피지 그라데이션');
    assert.match(r.bubbleBg, /linear-gradient/, '말풍선 양피지 그라데이션');
    assert.equal(r.newKeys.length, 0, '새 localStorage 키 없음');
    assert.equal(r.hasV932, false, 'S.v932 새 세이브 필드 없음(표시 전용)');
    assert.ok(r.v931.includes('res') && r.v931.includes('growth') && !r.v931.includes('idle'), 'S.v931 그대로(부재중 필드 없음)');
    assert.match(r.code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/, 'BOX96 형식 유지');
    assert.deepEqual(g.errors, []);
    assert.deepEqual(g.bad, []);
  });
});
