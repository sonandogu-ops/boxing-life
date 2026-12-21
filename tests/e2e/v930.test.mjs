// v9.30 — P4: 전신 고정틀 클린 파츠 · 가로 힐링 톤 레이아웃 · 하단 6탭 ·
//          선수 3탭/능력치·장비 보너스·레이더 · 지도 별점·게이지·승률·시합 입장 ·
//          시합 색깔 큰 타격 숫자 + ▶▶ x2 실제 전투 루프 배속 · 세이브/BOX96 호환 ·
//          타이틀 소리 버튼 잔버그 수정
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, press } from './flow.mjs';

const LAND = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const PC = { width: 1280, height: 800 };
const PORT = { viewport: { width: 390, height: 844 } };

async function withLand(fn, opts = LAND) {
  const g = await openGame(opts);
  try { await createCharacter(g.page); await g.page.waitForTimeout(350); await fn(g.page, g); }
  finally { await g.close(); }
}

/* 브라우저 안에서 PNG 픽셀 읽기 (테스트 전용 헬퍼) */
const PAGE_HELPERS = () => {
  window.__v930h = {
    load(url) {
      return new Promise((res, rej) => {
        const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('img ' + url)); im.src = url;
      });
    },
    async img(url) {
      const im = await this.load(url);
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      const ctx = cv.getContext('2d'); ctx.drawImage(im, 0, 0);
      return { w: im.naturalWidth, h: im.naturalHeight, data: ctx.getImageData(0, 0, cv.width, cv.height).data };
    },
    px(im, rx, ry) {
      const K = 512 / 360;
      const cx = Math.round((rx + 30) * K), cy = Math.round((ry + 10) * K);
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= im.w || y >= im.h) continue;
        const i = (y * im.w + x) * 4; r += im.data[i]; g += im.data[i + 1]; b += im.data[i + 2]; a += im.data[i + 3]; n++;
      }
      return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n), Math.round(a / n)] : [0, 0, 0, 0];
    },
    medianLit(im) {
      const arr = [];
      for (let i = 0; i < im.data.length; i += 4) {
        if (im.data[i + 3] > 250) arr.push([im.data[i], im.data[i + 1], im.data[i + 2]]);
      }
      arr.sort((p, q) => (p[0] + p[1] + p[2]) - (q[0] + q[1] + q[2]));
      const lit = arr.slice(Math.floor(arr.length / 2));
      const med = j => { const s = lit.map(p => p[j]).sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
      return [med(0), med(1), med(2)];
    },
    countBand(im, y0, y1, x0, x1, x2, x3) { /* rig y0..y1, x in [x0,x1] out of x2..x3 */
      const K = 512 / 360; let n = 0;
      for (let cy = 0; cy < im.h; cy++) {
        const ry = cy / K - 10; if (ry < y0 || ry >= y1) continue;
        for (let cx = 0; cx < im.w; cx++) {
          const rx = cx / K - 30; if (rx < x0 || rx > x1 || (rx >= x2 && rx <= x3)) continue;
          if (im.data[(cy * im.w + cx) * 4 + 3] > 40) n++;
        }
      }
      return n;
    }
  };
};

/* ------------------------------------------------------------------ 1. 전신 고정틀 파츠 */
test('v9.30-1 전신 고정틀 파츠: 공통 512×768 캔버스·(0,0) 원점·v925 팔레트 Δ0·머리 v925 그대로', async (t) => {
  const g = await openGame({ ...LAND });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p); await p.waitForTimeout(400);
  await p.evaluate(PAGE_HELPERS);
  const r = await p.evaluate(async () => {
    const rig = document.querySelector('.v7-hero .rig.art');
    const layers = [...rig.querySelectorAll('.v930-lay')].map(e => ({
      cls: e.className, bg: e.style.backgroundImage,
      x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight
    }));
    const H = window.__v930h;
    const sizes = {};
    for (const n of ['body-md', 'outfit-t5-md', 'glove-t1', 'shoe-t1', 'hand-md']) {
      const im = await H.img('assets/v930/parts/' + n + '.png'); sizes[n] = [im.w, im.h];
    }
    const pal = {};
    for (const [tone, sk] of [['lt', 'skin0'], ['md', 'skin1'], ['dk', 'skin2']]) {
      const body = await H.img('assets/v930/parts/body-' + tone + '.png');
      const head = await H.img('assets/v925/' + sk + '.png');
      pal[tone] = { body: H.medianLit(body), head: H.medianLit(head) };
    }
    return {
      layers, sizes, pal,
      head: !!rig.querySelector('.v925-head'),
      hair: rig.querySelector('.v925-head .v925-hair') ? rig.querySelector('.v925-head .v925-hair').style.backgroundImage : '',
      bareHead: rig.querySelectorAll('.lch,.headg').length,
      rigHasRig: rig.className
    };
  });
  assert.equal(r.layers.length, 4, '전신 레이어 4장(몸·의상·글러브·신발)');
  const byCls = Object.fromEntries(r.layers.map(l => [(l.cls.match(/\bl\d\b/) || [''])[0], l]));
  assert.match(byCls.l0.bg, /assets\/v930\/parts\/body-md\.png/, '몸 레이어 v930 body-md');
  assert.match(byCls.l1.bg, /assets\/v930\/parts\/outfit-t1-md\.png/, '의상 레이어 v930 outfit-t1-md');
  assert.match(byCls.l2.bg, /assets\/v930\/parts\/glove-t1\.png/, '글러브 레이어 v930 glove-t1');
  assert.match(byCls.l3.bg, /assets\/v930\/parts\/shoe-t1\.png/, '신발 레이어 v930 shoe-t1');
  for (const k of ['l1', 'l2', 'l3']) {
    assert.ok(Math.abs(byCls[k].x - byCls.l0.x) < 1 && Math.abs(byCls[k].y - byCls.l0.y) < 1 &&
      Math.abs(byCls[k].w - byCls.l0.w) < 1 && Math.abs(byCls[k].h - byCls.l0.h) < 1, k + ' 는 l0 와 같은 고정틀 상자');
  }
  for (const n in r.sizes) assert.deepEqual(r.sizes[n], [512, 768], n + ' 512×768 표준 캔버스');
  assert.equal(r.head, true, '머리는 v925 고정틀(.v925-head) 그대로');
  assert.match(r.hair, /assets\/v925\/hair0\.png/);
  assert.equal(r.bareHead, 0, '옛 턱 보정 레이어 없음');
  for (const tone of ['lt', 'md', 'dk']) {
    const d = r.pal[tone].body.map((v, i) => Math.abs(v - r.pal[tone].head[i]));
    assert.ok(Math.max(...d) <= 1, tone + ' 피부 밝은 면 중앙값이 v925 두상과 Δ0 (body=' + r.pal[tone].body + ' head=' + r.pal[tone].head + ')');
  }
  assert.deepEqual(r.pal.md.body, [255, 214, 177], '기본 톤 = #FFD6B1');
  assert.deepEqual(r.pal.dk.body, [220, 171, 132], '구릿빛 톤 = #DCAB84');
  assert.deepEqual(r.pal.lt.body, [255, 229, 191], '밝은 톤 = #FFE5BF');
  assert.deepEqual(g.errors, []);
});

/* ------------------------------------------------------------------ 2. 결함 0 */
test('v9.30-2 결함 0: 어깨 살색 띠·발목 옛 신발 잔여물·t3 오른팔 구멍·glv-t1 회색 블록', async (t) => {
  const g = await openGame({ ...PORT });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p); await p.waitForTimeout(300);
  await p.evaluate(PAGE_HELPERS);
  const r = await p.evaluate(async () => {
    const H = window.__v930h;
    const body = await H.img('assets/v930/parts/body-md.png');
    const o = {};
    for (const a of ['t2', 't3', 't4', 't5', 's4']) o[a] = await H.img('assets/v930/parts/outfit-' + a + '-md.png');
    const gl = await H.img('assets/v930/parts/glove-t1.png');
    // glv-t1 오른쪽 글러브 위쪽 영역 회색(무채색 중간 밝기) 픽셀
    let xs0 = 1e9, xs1 = -1, ys0 = 1e9, ys1 = -1;
    for (let y = 0; y < gl.h; y++) for (let x = 0; x < gl.w; x++) {
      if (gl.data[(y * gl.w + x) * 4 + 3] > 30) { if (x < xs0) xs0 = x; if (x > xs1) xs1 = x; if (y < ys0) ys0 = y; if (y > ys1) ys1 = y; }
    }
    let grey = 0;
    for (let y = ys0; y < ys0 + (ys1 - ys0) * 0.45; y++) for (let x = Math.floor(xs0 + (xs1 - xs0) * 0.5); x <= xs1; x++) {
      const i = (y * gl.w + x) * 4, a = gl.data[i + 3]; if (a <= 30) continue;
      const R = gl.data[i], G = gl.data[i + 1], B = gl.data[i + 2];
      const mx = Math.max(R, G, B), mn = Math.min(R, G, B), sat = mx ? (mx - mn) / mx : 0, val = mx / 255;
      if (sat < 0.12 && val > 0.5 && val < 0.93) grey++;
    }
    return {
      shoulderBand: H.countBand(body, 185, 198, 60, 240, 132, 214),
      neck: H.px(body, 170, 224),
      neck2: H.px(body, 150, 210),
      t2sock: H.px(o.t2, 105, 450),
      t4boot: H.px(o.t4, 225, 495),
      t5boot: H.px(o.t5, 215, 495),
      s4boot: H.px(o.s4, 182, 500),
      t3arm: H.px(o.t3, 233, 245),
      t3arm2: H.px(o.t3, 236, 250),
      grey,
      p2hand: !!window.V930 && typeof window.v930Layer === 'function' && /hand-/.test(window.V930.url('hand-md'))
    };
  });
  assert.equal(r.shoulderBand, 0, 'base 어깨 위 살색 띠(rig y185~198, 목 기둥 밖) 0픽셀');
  assert.ok(r.neck[3] > 250 && Math.abs(r.neck[0] - 255) <= 2 && Math.abs(r.neck[1] - 214) <= 2 && Math.abs(r.neck[2] - 177) <= 2,
    '목은 남아 있고 v925 기본색 Δ0: ' + r.neck);
  assert.ok(r.neck2[3] > 250, '목 아래쪽도 채워짐');
  assert.ok(!(r.t2sock[2] > r.t2sock[0] + 10), 't2 발목의 옛 네이비 양말(파란 픽셀) 사라짐: ' + r.t2sock);
  assert.ok(r.t4boot[3] < 40, 't4 오른발 옛 빨간 부츠 제거: ' + r.t4boot);
  assert.ok(r.t5boot[3] < 40, 't5 오른발 옛 검은 부츠 제거: ' + r.t5boot);
  assert.ok(r.s4boot[3] < 40, 's4 오른발 옛 부츠 제거: ' + r.s4boot);
  for (const [k, px] of [['t3arm', r.t3arm], ['t3arm2', r.t3arm2]]) {
    assert.ok(px[3] > 200, k + ' 오른팔 구멍이 피부로 메워짐(불투명): ' + px);
    assert.ok(px[0] > 150 && px[0] > px[1] && px[1] > px[2] && px[0] - px[2] > 20, k + ' 피부색: ' + px);
  }
  assert.ok(r.grey < 40, 'glv-t1 오른 글러브 위 회색 블록 제거 (남은 회색 ' + r.grey + 'px)');
  assert.equal(r.p2hand, true, 'p2 흉상 민손(hand) 레이어도 v930 고정틀');
  assert.deepEqual(g.errors, []);
});

/* ------------------------------------------------------------------ 3. 가로·PC·세로 레이아웃 + 6탭 */
test('v9.30-3 가로 844×390 3열 크림 톤 + 하단 6탭, PC 1280×800, 세로 390×844 넘침 0', async (t) => {
  const g = await openGame({ ...LAND });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p); await p.waitForTimeout(500);
  const land = await p.evaluate(() => {
    const q = s => document.querySelector(s);
    const cs = el => el ? getComputedStyle(el) : null;
    const grid = q('.v930-lobby-grid'), nav = q('.v930-nav'), hero = q('.v7-hero'), today = q('.v930-today');
    const bg = today ? cs(today).backgroundColor.match(/[\d.]+/g).map(Number) : null;
    const navBg = nav ? cs(nav).backgroundImage : '';
    return {
      lob: q('.v7-lobby') ? q('.v7-lobby').getAttribute('data-v930') : null,
      grid: grid ? cs(grid).display : null,
      cols: grid ? cs(grid).gridTemplateColumns.split(' ').length : 0,
      navDisp: nav ? cs(nav).display : null,
      navs: [...document.querySelectorAll('.v930-navb')].map(b => b.textContent.trim()),
      active: (q('.v930-navb.on') || {}).getAttribute ? q('.v930-navb.on').getAttribute('data-v930-tab') : '',
      todayBg: bg, navBg,
      hero: hero ? hero.getBoundingClientRect() : null,
      bgImg: (q('.v7-bg img') || {}).getAttribute ? q('.v7-bg img').getAttribute('src') : '',
      sw: document.documentElement.scrollWidth, iw: window.innerWidth
    };
  });
  assert.equal(land.lob, '1', '로비 P4 장식');
  assert.equal(land.grid, 'grid', '가로 3열 그리드');
  assert.equal(land.cols, 3, '3열');
  assert.equal(land.navDisp, 'flex', '하단 6탭 표시');
  assert.deepEqual(land.navs, ['거점', '훈련', '선수', '지도', '시합', '상점'], '6탭 구성');
  assert.equal(land.active, 'home', '거점 활성');
  assert.ok(land.todayBg && land.todayBg[0] >= 230 && land.todayBg[1] >= 230 && land.todayBg[2] >= 210, '오늘의 거점 카드 크림 톤: ' + land.todayBg);
  assert.ok(/linear-gradient/.test(land.navBg) && /255, 25\d, 2\d\d|255, 2[34]\d, 2[0-3]\d/.test(land.navBg), '하단 바 밝은 크림 톤: ' + land.navBg);
  assert.ok(land.hero && land.hero.height >= 195, '히어로가 가로에서 충분히 큼: ' + (land.hero && land.hero.height));
  assert.match(land.bgImg, /bg-gym/, '기존 체육관 배경 일러스트 유지');
  assert.ok(land.sw <= land.iw + 1, '가로 가로 넘침 없음: ' + land.sw + '/' + land.iw);

  // 하단 탭 이동 (씬이 열리면 씬의 하단 탭이 앞에 온다)
  await p.click('.v7-lobby .v930-navb[data-v930-tab="player"]'); await p.waitForTimeout(550);
  const s1 = await p.evaluate(() => ({
    scene: document.querySelector('.v7-scene:not(.out)') ? document.querySelector('.v7-scene:not(.out)').getAttribute('data-v930') : null,
    on: (document.querySelector('.v7-scene:not(.out) .v930-nav .v930-navb.on') || {}).getAttribute ? document.querySelector('.v7-scene:not(.out) .v930-nav .v930-navb.on').getAttribute('data-v930-tab') : ''
  }));
  assert.equal(s1.scene, 'player', '하단 탭 → 선수 씬');
  assert.equal(s1.on, 'player', '선수 탭 활성');
  await p.click('.v7-scene:not(.out) .v930-navb[data-v930-tab="map"]'); await p.waitForTimeout(650);
  const s2 = await p.evaluate(() => ({
    scene: document.querySelector('.v7-scene:not(.out)') ? document.querySelector('.v7-scene:not(.out)').getAttribute('data-v930') : null,
    on: (document.querySelector('.v7-scene:not(.out) .v930-nav .v930-navb.on') || {}).getAttribute ? document.querySelector('.v7-scene:not(.out) .v930-nav .v930-navb.on').getAttribute('data-v930-tab') : ''
  }));
  assert.equal(s2.scene, 'map', '하단 탭 → 지도 씬');
  assert.equal(s2.on, 'map', '지도 탭 활성');
  await p.click('.v7-scene:not(.out) .v930-navb[data-v930-tab="home"]'); await p.waitForTimeout(650);
  assert.ok(await p.evaluate(() => !!document.querySelector('.v7-lobby') && !document.querySelector('.v7-scene:not(.out)')), '하단 탭 → 거점 복귀');
  await p.evaluate(() => { try { document.querySelectorAll('.v7-lobby .v930-nav').forEach(e => e.remove()); } catch (e) { } });
  // 위 제거는 잠시 뒤 재렌더로 복구되도록 홈을 한 번 더 그린다
  await p.evaluate(() => renderHome()); await p.waitForTimeout(400);

  // PC 1280×800
  await p.setViewportSize({ width: PC.width, height: PC.height }); await p.waitForTimeout(700);
  const pc = await p.evaluate(() => {
    const g = document.querySelector('.v930-lobby-grid'), h = document.querySelector('.v7-hero');
    const b = g ? g.getBoundingClientRect() : null;
    return { disp: g ? getComputedStyle(g).display : null, cols: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0,
      w: b ? b.width : 0, heroH: h ? h.getBoundingClientRect().height : 0, sw: document.documentElement.scrollWidth, iw: innerWidth,
      midKids: [...document.querySelectorAll('.v930-col-m > *')].length };
  });
  assert.equal(pc.disp, 'grid', 'PC 에서도 3열 그리드');
  assert.equal(pc.cols, 3, 'PC 3열');
  assert.ok(pc.w <= 1200.5 && pc.w >= 1000, 'PC 그리드 폭 1200 이내: ' + pc.w);
  assert.ok(pc.heroH >= 280, 'PC 히어로 큼: ' + pc.heroH);
  assert.ok(pc.midKids >= 4, 'PC 중간 열 카드 유지: ' + pc.midKids);
  assert.ok(pc.sw <= pc.iw + 1, 'PC 가로 넘침 없음');
  // PC 에서도 플레이어 화면 3열
  await p.evaluate(() => UI.go('player')); await p.waitForTimeout(500);
  const pcp = await p.evaluate(() => {
    const el = document.querySelector('.v930-player');
    return { disp: el ? getComputedStyle(el).display : null, cols: el ? getComputedStyle(el).gridTemplateColumns.split(' ').length : 0, sw: document.documentElement.scrollWidth, iw: innerWidth };
  });
  assert.equal(pcp.disp, 'grid', 'PC 선수 화면 그리드');
  assert.equal(pcp.cols, 3, 'PC 선수 3열');
  assert.ok(pcp.sw <= pcp.iw + 1, 'PC 선수 넘침 없음');

  // 세로 390×844
  await p.evaluate(() => { try { v7CloseAllScenes(); } catch (e) { } }); await p.waitForTimeout(300);
  await p.setViewportSize(PORT.viewport); await p.waitForTimeout(700);
  await p.evaluate(() => { UI.tab = 'home'; if (window.renderHome) renderHome(); }); await p.waitForTimeout(500);
  const port = await p.evaluate(() => {
    const nav = document.querySelector('.v930-nav'), hero = document.querySelector('.v7-hero');
    return {
      grid: !!document.querySelector('.v930-lobby-grid'), navDisp: nav ? getComputedStyle(nav).display : 'none',
      heroH: hero ? hero.getBoundingClientRect().height : 0, heroW: hero ? hero.getBoundingClientRect().width : 0,
      sw: document.documentElement.scrollWidth, iw: innerWidth, bh: document.body.scrollHeight, ih: innerHeight
    };
  });
  assert.equal(port.grid, false, '세로에서는 기존 로비 흐름 그대로');
  assert.equal(port.navDisp, 'none', '세로에서는 하단 6탭 숨김');
  assert.ok(port.heroH >= 180 && port.heroW >= 100, '세로 히어로 정상: ' + port.heroW + 'x' + port.heroH);
  assert.ok(port.sw <= port.iw + 1, '세로 가로 넘침 없음');
  assert.deepEqual(g.bad, [], '404 없음');
  assert.deepEqual(g.errors, []);
});

/* ------------------------------------------------------------------ 4. 선수 3탭 + 능력치/장비 보너스/레이더 */
test('v9.30-4 선수 화면: 장비/스킬/스킨 3탭 + 기본 능력치·초록 장비 보너스 분리 + 레이더', async (t) => {
  await withLand(async (p, g) => {
    await p.evaluate(() => UI.go('player')); await p.waitForTimeout(550);
    const base = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      const pl = q('.v930-player');
      return {
        scene: q('.v7-scene') ? q('.v7-scene').getAttribute('data-v930') : null,
        disp: pl ? getComputedStyle(pl).display : null, cols: pl ? getComputedStyle(pl).gridTemplateColumns.split(' ').length : 0,
        tabs: [...document.querySelectorAll('.v930-ptab')].map(b => b.textContent.trim()),
        active: (q('.v930-ptab.on') || {}).textContent,
        slots: [...document.querySelectorAll('.v930-gslot')].map(b => b.getAttribute('data-v930-slot')),
        panel: q('.v930-panel') ? q('.v930-panel').getAttribute('data-v930-panel') : null,
        rows: [...document.querySelectorAll('.v930-srow')].map(r => ({ k: r.getAttribute('data-v930-stat'), v: r.querySelector('.v').textContent, gr: r.querySelector('.gr').textContent, t: r.querySelector('.t').textContent })),
        radar: !!q('.v930-radar'), polys: document.querySelectorAll('.v930-radar polygon').length,
        labels: [...document.querySelectorAll('.v930-radar text')].map(t => t.textContent),
        legacyCase: ((q('.v926-case') || {}).innerText || '').length,
        legacyExists: !!q('.v930-legacy .v926-case') && !!q('.v922-card') && !!q('.v9p-photo'),
        sum: (q('.v930-stats-sum') || {}).innerText || ''
      };
    });
    assert.equal(base.scene, 'player');
    assert.equal(base.disp, 'grid', '가로 선수 3열 그리드');
    assert.equal(base.cols, 3);
    assert.deepEqual(base.tabs, ['장비', '스킬', '스킨'], '3단 탭');
    assert.equal(base.active, '장비');
    assert.deepEqual(base.slots, ['glove', 'robe', 'shoe', 'hair', 'face', 'style'], '장비 6칸');
    assert.equal(base.panel, 'gear');
    assert.equal(base.rows.length, 5, '능력치 5종');
    assert.deepEqual(base.rows.map(r => r.k), ['pow', 'spd', 'sta', 'tec', 'def']);
    assert.equal(base.rows[0].v, '18'); assert.equal(base.rows[0].t, '18');
    assert.ok(base.rows.every(r => Number(r.t) === Number(r.v)), '장비 보너스 0이면 기본=합계');
    assert.equal(base.radar, true, '레이더 차트');
    assert.ok(base.polys >= 4 && base.labels.includes('파워') && base.labels.length === 5, '레이더 5축');
    assert.ok(base.legacyExists, '기존 선수 카드 DOM(.v9p·.v922-card·.v9p-photo) 유지');
    assert.ok(base.legacyCase > 5, '숨긴 상세 카드도 innerText 로 읽힌다(기존 테스트 호환): ' + base.legacyCase);
    assert.match(base.sum, /기본.*71.*장비.*0.*합계.*71/s, '기본/장비/합계 분리 표기: ' + base.sum.replace(/\n/g, ' '));

    // 장비 장착 → 초록색 장비 보너스 분리 표기
    await p.evaluate(() => {
      S.gear.glove = 'glove3'; S.gear.robe = 'robe8'; S.gear.shoe = 'shoe4';
      S.gearOwned = S.gearOwned || {}; S.gearOwned.glove3 = 1; S.gearOwned.robe8 = 1; S.gearOwned.shoe4 = 1;
      try { ensureGear(); } catch (e) { }
      save(); v7Refresh();
    });
    await p.waitForTimeout(400);
    const eq = await p.evaluate(() => {
      const row = k => { const r = document.querySelector('.v930-srow[data-v930-stat="' + k + '"]'); const gr = r.querySelector('.gr'); return { v: r.querySelector('.v').textContent, gr: gr.textContent, grColor: getComputedStyle(gr).color, grDisp: getComputedStyle(gr).display, t: r.querySelector('.t').textContent }; };
      const tot = gearBonusTotal();
      return {
        pow: row('pow'), tec: row('tec'), spd: row('spd'), sta: row('sta'), def: row('def'), tot,
        sum: (document.querySelector('.v930-stats-sum') || {}).innerText || '',
        chips: [...document.querySelectorAll('.v930-gear-foot .v930-gbonus')].map(e => e.textContent),
        slotChips: [...document.querySelectorAll('.v930-gslot[data-v930-slot="glove"] .v930-gbonus')].map(e => e.textContent)
      };
    });
    assert.equal(eq.tot.pow, 5); assert.equal(eq.tot.tec, 5); assert.equal(eq.tot.spd, 4); assert.equal(eq.tot.sta, 3); assert.equal(eq.tot.def, 2);
    assert.equal(eq.pow.v, '18'); assert.equal(eq.pow.gr, '+5'); assert.equal(eq.pow.t, '23');
    assert.equal(eq.pow.grColor.replace(/\s/g, ''), 'rgb(47,158,95)', '장비 보너스 초록색');
    assert.notEqual(eq.pow.grDisp, 'none', '장비 보너스 표시');
    assert.equal(eq.tec.t, '20'); assert.equal(eq.spd.t, '18'); assert.equal(eq.sta.t, '15'); assert.equal(eq.def.t, '14');
    assert.match(eq.sum, /기본.*71.*장비.*19.*합계.*90/s, '합계 = 기본 71 + 장비 19 = 90: ' + eq.sum.replace(/\n/g, ' '));
    assert.ok(eq.chips.length >= 4 && eq.chips.some(c => /파워 \+5/.test(c)), '장비 보너스 합계 칩: ' + eq.chips.join(','));
    assert.ok(eq.slotChips.some(c => /파워 \+3/.test(c)), '글러브 칸 초록 보너스: ' + eq.slotChips.join(','));

    // 탭 전환: 스킬 → 스킨
    await p.evaluate(() => document.querySelector('.v930-ptab[data-v930-ptab="skill"]').click()); await p.waitForTimeout(420);
    const sk = await p.evaluate(() => ({
      panel: (document.querySelector('.v930-panel') || {}).getAttribute ? document.querySelector('.v930-panel').getAttribute('data-v930-panel') : null,
      cards: document.querySelectorAll('.v930-skillcard').length,
      on: document.querySelectorAll('.v930-skillcard.on').length,
      sp: (document.querySelector('.v930-skill-top .sp b') || {}).textContent,
      v922: !!document.querySelector('.v922-card')
    }));
    assert.equal(sk.panel, 'skill', '스킬 탭 전환');
    assert.equal(sk.cards, 4, '스킬 슬롯 4칸');
    assert.equal(sk.on, 1, '원투 콤보 장착');
    assert.ok(sk.sp !== undefined && sk.v922, 'SP 표시 · 기존 v922 카드 유지');
    await p.evaluate(() => document.querySelector('.v930-ptab[data-v930-ptab="skin"]').click()); await p.waitForTimeout(420);
    const sn = await p.evaluate(() => ({
      panel: (document.querySelector('.v930-panel') || {}).getAttribute ? document.querySelector('.v930-panel').getAttribute('data-v930-panel') : null,
      rows: [...document.querySelectorAll('.v930-skinrow')].map(r => r.innerText.replace(/\n/g, ' ')),
      btns: [...document.querySelectorAll('.v930-skin-acts .v930-btn')].map(b => b.textContent.trim())
    }));
    assert.equal(sn.panel, 'skin', '스킨 탭 전환');
    assert.ok(sn.rows.length === 4 && sn.rows.some(r => /피부 톤/.test(r)) && sn.rows.some(r => /스타일/.test(r)), '피부·헤어·얼굴·스타일 요약: ' + sn.rows.join(' / '));
    assert.ok(sn.btns.some(b => /외형 바꾸기/.test(b)) && sn.btns.some(b => /스타일/.test(b)), '외형·스타일 진입');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 5. 지도 + 시합 입장 */
test('v9.30-5 지도: 손그림 지도 유지 + 지역 별점·보상 게이지·보상 미리보기·예상 승률 + 시합 입장', async (t) => {
  await withLand(async (p, g) => {
    await p.evaluate(() => UI.v930Map()); await p.waitForTimeout(750);
    const m0 = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      const data = V930U.regionsData();
      const chip = q('.v930-rchip.on');
      return {
        scene: (q('.v7-scene:not(.out)') || {}).getAttribute ? q('.v7-scene:not(.out)').getAttribute('data-v930') : null,
        disp: q('.v930-map') ? getComputedStyle(q('.v930-map')).display : null,
        boardPaths: document.querySelectorAll('#v930mp .mp-board svg [data-go]').length,
        boardImgs: document.querySelectorAll('#v930mp .mp-board svg image').length,
        boardTexts: document.querySelectorAll('#v930mp .mp-board svg text').length,
        boardSvg: !!q('#v930mp .mp-board svg'),
        cities: data.cities, myCity: data.myCity,
        chips: [...document.querySelectorAll('.v930-rchip')].map(e => e.getAttribute('data-v930-region')),
        chipOn: chip ? chip.getAttribute('data-v930-region') : null,
        chipStars: chip ? chip.querySelectorAll('.v930-stars i').length : 0,
        chipGauge: chip ? !!chip.querySelector('.gbar i') : false,
        region: (q('.v930-md-h .region') || {}).textContent,
        stars: document.querySelectorAll('.v930-md-h .v930-stars i').length,
        gauge: (q('.v930-md-gauge .gh b') || {}).textContent,
        gbar: q('.v930-md-gauge .gbar i') ? q('.v930-md-gauge .gbar i').style.width : '',
        rewards: [...document.querySelectorAll('.v930-rw')].map(e => e.innerText.replace(/\n/g, ' ')),
        wr: (q('.v930-md-opp .wr b') || {}).textContent,
        opp: (q('.v930-md-opp .who b') || {}).textContent,
        oppOvr: (q('.v930-md-opp .who .ovr b') || {}).textContent,
        enter: !!q('[data-v930-enter]')
      };
    });
    assert.equal(m0.scene, 'map');
    assert.equal(m0.disp, 'grid', '가로 지도 2단');
    assert.ok(m0.boardSvg && m0.boardPaths >= 2 && m0.boardImgs >= 2 && m0.boardTexts >= 2, '손그림 지도(svg 일러스트·핀) 그대로 유지: go=' + m0.boardPaths + ' img=' + m0.boardImgs + ' text=' + m0.boardTexts);
    assert.ok(m0.cities.length >= 5, '지역 목록(동세대 도시): ' + m0.cities.join(','));
    assert.equal(m0.chips.length, m0.cities.length, '지역별 칩 개수');
    assert.equal(m0.chipOn, m0.myCity, '내 출생 지역이 기본 선택');
    assert.equal(m0.chipStars, 3, '지역 칩 별점 3칸');
    assert.equal(m0.chipGauge, true, '지역 칩 보상 게이지');
    assert.equal(m0.region, m0.myCity);
    assert.equal(m0.stars, 3, '상세 별점 3칸');
    assert.match(m0.gauge, /\d+ \/ 5/, '보상 게이지 x/5: ' + m0.gauge);
    assert.ok(/\d+(\.\d+)?%/.test(m0.gbar), '게이지 바 폭');
    assert.ok(m0.rewards.length === 3 && m0.rewards.some(r => /시합 상금/.test(r) && /₩[\d,]+/.test(r)), '보상 미리보기(상금): ' + m0.rewards.join(' | '));
    assert.ok(m0.rewards.some(r => /숙련/.test(r)) && m0.rewards.some(r => /장비 상자/.test(r)), '보상 미리보기 3종');
    assert.match(m0.wr, /^\d+%$/, '예상 승률 %: ' + m0.wr);
    assert.ok(m0.opp && m0.opp.length >= 2 && Number(m0.oppOvr) > 0, '도전 상대 표시: ' + m0.opp + ' OVR ' + m0.oppOvr);
    assert.equal(m0.enter, true, '시합 입장 버튼');

    // 다른 지역 선택 → 상세 패널 갱신
    const other = m0.cities.find(c => c !== m0.myCity);
    await p.evaluate((c) => document.querySelector('.v930-rchip[data-v930-region="' + c + '"]').click(), other);
    await p.waitForTimeout(650);
    const m1 = await p.evaluate(() => ({
      region: (document.querySelector('.v930-md-h .region') || {}).textContent,
      on: (document.querySelector('.v930-rchip.on') || {}).getAttribute ? document.querySelector('.v930-rchip.on').getAttribute('data-v930-region') : null,
      opp: (document.querySelector('.v930-md-opp .who b') || {}).textContent
    }));
    assert.equal(m1.region, other, '지역 선택 → 상세 갱신');
    assert.equal(m1.on, other);
    assert.ok(m1.opp.length >= 2, other + ' 도전 상대 표시');

    // 내 지역으로 돌아가 시합 입장 → 실제 시합 시작 · AP 1 소모 · 상대 이름 연결
    await p.evaluate((c) => document.querySelector('.v930-rchip[data-v930-region="' + c + '"]').click(), m0.myCity);
    await p.waitForTimeout(650);
    const pre = await p.evaluate(() => ({ ap: apLeft(), opp: document.querySelector('.v930-md-opp .who b').textContent, wr: document.querySelector('.v930-md-opp .wr b').textContent }));
    await p.evaluate(() => document.querySelector('[data-v930-enter]').click());
    await p.waitForTimeout(800);
    const post = await p.evaluate(() => ({
      arena: !!document.querySelector('.arena'), view: G2.view, ap: apLeft(),
      opp: M ? M.opp.name : null, stage: M ? M.stage : null, maxStage: M ? M.maxStage : null,
      comp: G2.comp || null, wrShown: V930U && typeof V930U.previewOpp === 'function'
    }));
    assert.equal(post.arena, true, '시합 입장 → 아레나(시합) 열림');
    assert.equal(post.view, 'match');
    assert.equal(post.opp, pre.opp, '도전 상대가 그 지역 상대와 같다');
    assert.equal(post.ap, pre.ap - 1, '시합 입장 시 AP 1 소모');
    assert.equal(post.stage, 0); assert.equal(post.maxStage, 1, '일반 친선 시합(타이틀 진행 없음)');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 6. 시합: x2 실제 루프 배속 · 색깔 타격 숫자 */
test('v9.30-6 시합: ▶▶ x2 실제 전투 루프 배속 + 색깔별 큰 타격 숫자 + 가로 배치', async (t) => {
  await withLand(async (p, g) => {
    await p.evaluate(() => { V926.startLive(1); }); await p.waitForTimeout(400);
    await p.evaluate(() => { const b = document.querySelector('#mact .big-btn') || document.querySelector('#mact button'); if (b) b.click(); });
    try { await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); } catch (e) {
      await p.evaluate(() => { const b = document.querySelector('#mact .big-btn') || document.querySelector('#mact button'); if (b) b.click(); });
      await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 });
    }
    const live = await p.evaluate(() => !!(window.V96 && V96.live));
    assert.equal(live, true, '실시간 시합 시작');

    const ui = await p.evaluate(() => {
      const q = s => document.querySelector(s);
      const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
      const x2 = q('.v930-x2');
      const old = q('#aflags .aflag[onclick*="toggleSpeed"]');
      return {
        x2: r(x2), x2Disp: x2 ? getComputedStyle(x2).display : null, x2Text: x2 ? x2.textContent.replace(/\s+/g, ' ').trim() : '',
        oldSpeedDisp: old ? getComputedStyle(old).display : 'none',
        padL: r(q('.v96-pad-l')), padR: r(q('.v96-pad-r')), cap: r(q('.v96-cap')), clock: r(q('.v96-clock')),
        iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth,
        stageFull: r(q('#stage')), hpTop: r(q('#hpwrap'))
      };
    });
    assert.ok(ui.x2Disp === 'inline-flex' || ui.x2Disp === 'flex', '▶▶ x2 버튼 표시: ' + ui.x2Disp);
    assert.match(ui.x2Text, /x2/i, '▶▶ x2 라벨: ' + ui.x2Text);
    assert.ok(ui.x2 && ui.x2.x >= 0 && ui.x2.right <= ui.iw && ui.x2.bottom <= ui.ih && ui.x2.y > ui.ih * 0.7, 'x2 버튼이 화면 하단 안: ' + JSON.stringify(ui.x2));
    assert.equal(ui.oldSpeedDisp, 'none', '중복 ×2 플래그는 숨김');
    assert.ok(ui.padL.x >= 0 && ui.padL.bottom <= ui.ih + 1 && ui.padR.right <= ui.iw + 1 && ui.padR.bottom <= ui.ih + 1, '조이스틱·버튼이 화면 안');
    assert.ok(ui.cap && ui.cap.y >= 0 && ui.cap.bottom <= ui.ih, '안내 캡션 화면 안');
    assert.ok(ui.stageFull && Math.abs(ui.stageFull.w - ui.iw) <= 2 && Math.abs(ui.stageFull.h - ui.ih) <= 2, '무대가 가로 화면 전체');
    assert.ok(ui.sw <= ui.iw + 1, '시합 가로 넘침 없음');

    // ▶▶ x2: 라운드 시계(R.t)뿐 아니라 실제 전투 루프 시간(R.w)도 2배
    await p.evaluate(() => { S.flags.speed2 = false; });
    const off = await p.evaluate(async () => {
      const R = V96.R; const a = { t: R.t, w: R.w };
      await new Promise(r => setTimeout(r, 720));
      return { dt: R.t - a.t, dw: R.w - a.w };
    });
    await p.evaluate(() => document.querySelector('.v930-x2').click()); await p.waitForTimeout(120);
    const st = await p.evaluate(() => ({ speed2: !!S.flags.speed2, on: document.querySelector('.v930-x2').classList.contains('on'), pressed: document.querySelector('.v930-x2').getAttribute('aria-pressed') }));
    assert.equal(st.speed2, true, 'x2 켜짐');
    assert.equal(st.on, true, '버튼 활성 표시');
    assert.equal(st.pressed, 'true');
    const on = await p.evaluate(async () => {
      const R = V96.R; const a = { t: R.t, w: R.w };
      await new Promise(r => setTimeout(r, 720));
      return { dt: R.t - a.t, dw: R.w - a.w };
    });
    const rt = on.dt / Math.max(0.001, off.dt), rw = on.dw / Math.max(0.001, off.dw);
    assert.ok(rt > 1.45 && rt < 2.7, 'x2: 라운드 시계 흐름 2배 (×' + rt.toFixed(2) + ')');
    assert.ok(rw > 1.45 && rw < 2.7, 'x2: 실제 전투 루프(R.w·이동·공방)도 2배 (×' + rw.toFixed(2) + ')');
    await p.evaluate(() => document.querySelector('.v930-x2').click()); await p.waitForTimeout(120);
    assert.equal(await p.evaluate(() => !!S.flags.speed2), false, '다시 누르면 x1');

    // 색깔별 큰 타격 숫자
    const dmg = await p.evaluate(() => {
      const st = document.getElementById('stage'); V930U.dmgLog.length = 0;
      popText(st, '-4', 'sm', 64, 60);
      popText(st, '-9', 'sm', 64, 60);
      popText(st, '-14', 'sm', 64, 60);
      popText(st, '-26', 'sm', 64, 60);
      popText(st, '-7', 'bad', 32, 60);
      popText(st, '-20', 'bad', 32, 60);
      const pops = [...document.querySelectorAll('#stage .fxpops .pop')];
      const last = pops.slice(-6);
      return {
        cls: last.map(p => p.className),
        fs: last.slice(0, 4).map(p => parseFloat(getComputedStyle(p).fontSize)),
        col: last.map(p => getComputedStyle(p).color),
        log: V930U.dmgLog.map(x => [x.side, x.tier, x.text]),
        nonNumUntouched: (() => { popText(st, '휙!', 'sm', 50, 50); const all = [...document.querySelectorAll('#stage .fxpops .pop')]; const p = all[all.length - 1]; return p.classList.contains('v930-dmg'); })()
      };
    });
    assert.ok(dmg.cls[0].includes('v930-dmg') && dmg.cls[0].includes('v930-dmg-out') && dmg.cls[0].includes('v930-t1'), '내 타격 약: ' + dmg.cls[0]);
    assert.ok(dmg.cls[1].includes('v930-t2') && dmg.cls[2].includes('v930-t3') && dmg.cls[3].includes('v930-t4'), '내 타격 크기 등급: ' + dmg.cls.slice(0, 4).join(' | '));
    assert.ok(dmg.cls[4].includes('v930-dmg-in') && dmg.cls[4].includes('v930-t2') && dmg.cls[5].includes('v930-dmg-in') && dmg.cls[5].includes('v930-t4'), '상대 타격은 in 계열: ' + dmg.cls.slice(4).join(' | '));
    assert.ok(dmg.fs[3] > dmg.fs[2] && dmg.fs[2] > dmg.fs[1] && dmg.fs[1] > dmg.fs[0], '큰 타격일수록 큰 숫자: ' + dmg.fs.join(','));
    assert.ok(dmg.fs[3] >= 44, '큰 타격 큰 숫자(≥44px): ' + dmg.fs[3]);
    assert.notEqual(dmg.col[3], dmg.col[1], '등급별 색 구분');
    assert.notEqual(dmg.col[3], dmg.col[5], '내 타격·상대 타격 색 구분');
    assert.equal(dmg.nonNumUntouched, false, '숫자가 아닌 의성어는 그대로');
    assert.deepEqual(dmg.log.slice(0, 6), [['out', 1, '-4'], ['out', 2, '-9'], ['out', 3, '-14'], ['out', 4, '-26'], ['in', 2, '-7'], ['in', 4, '-20']], '타격 로그');
    assert.deepEqual(g.errors, []);
  });
});

/* ------------------------------------------------------------------ 7. 세이브 5키·BOX96 호환 */
test('v9.30-7 세이브 호환: 새 저장 키 없음 · BOX96 체크섬 그대로 · 코드 왕복 복원', async (t) => {
  const g = await openGame({ ...PORT });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p); await p.waitForTimeout(300);
  const a = await p.evaluate(async () => {
    const keys = Object.keys(localStorage).sort();
    UI.v96CodeSheet();
    return {
      keys, hasSave: keys.includes('boxing-life.save.v1'),
      v930Key: keys.some(k => /v930/i.test(k)), sV930: Object.keys(S).some(k => /v930/i.test(k)),
      code: document.getElementById('v96out').value,
      money: S.money, name: S.name, age: S.age
    };
  });
  assert.equal(a.hasSave, true, 'boxing-life.save.v1 그대로');
  assert.deepEqual(a.keys.filter(k => /v930/i.test(k)), [], 'v930 새 저장 키 없음');
  assert.equal(a.sV930, false, 'S.v930 새 필드 없음');
  assert.match(a.code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/, 'BOX96 형식·체크섬 그대로');
  const dec = await p.evaluate((c) => {
    if (!window.BoxCodec) return null;
    try { const d = BoxCodec.decode(c, { strict: true }); return { keys: d.keys, body: d.data['boxing-life.save.v1'] || '' }; } catch (e) { return { err: String(e) }; }
  }, a.code);
  if (dec && !dec.err) {
    assert.equal(dec.keys, 8, 'CODE_KEYS 8개 그대로');
    assert.match(dec.body, /"v926"/, '세이브 본문에 기존 v926 필드 유지');
    assert.doesNotMatch(dec.body, /"v930"/, 'v930 필드는 세이브에 없다');
  }
  // 코드 왕복: 진행을 바꾼 뒤 코드 적용 → 원래 값 복원
  await p.evaluate(() => { S.money += 999777; save(); });
  await p.evaluate(() => { document.getElementById('v96in').value = document.getElementById('v96out').value; UI.v96ApplyCode(); });
  await p.waitForTimeout(200);
  await p.evaluate(() => UI.v96ApplyCode()); // 두 번째 클릭에서 실제 적용 + 새로 열기
  await p.waitForTimeout(1600);
  const b = await p.evaluate(() => ({ money: S ? S.money : null, name: S ? S.name : null }));
  assert.equal(b.money, a.money, 'BOX96 적용 후 돈이 내보낸 시점 값으로 복원');
  assert.equal(b.name, a.name);
  assert.deepEqual(g.errors, []);
});

/* ------------------------------------------------------------------ 8. 타이틀 소리 버튼 잔버그 + 콘솔 */
test('v9.30-8 저장 있는 타이틀 화면에서 소리 버튼을 눌러도 로비로 넘어가지 않는다', async (t) => {
  const g = await openGame({ ...PORT });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p); await p.waitForTimeout(300);
  const before = await p.evaluate(() => {
    UI.toTitle(); return { title: !!document.querySelector('.title'), save: !!localStorage.getItem('boxing-life.save.v1'), muted: SFX.isMuted() };
  });
  await p.waitForTimeout(450);
  assert.equal(before.title, true, '타이틀로 돌아감');
  assert.equal(before.save, true, '저장이 있는 상태');
  await p.click('.title-top .icon-btn[onclick*="UI.sound"]');
  await p.waitForTimeout(450);
  const after = await p.evaluate(() => ({
    title: !!document.querySelector('.title'), lobby: !!document.querySelector('.v7-lobby'), scene: !!document.querySelector('.v7-scene'),
    muted: SFX.isMuted(), view: G2.view
  }));
  assert.equal(after.title, true, '소리 버튼을 눌러도 타이틀 화면 그대로');
  assert.equal(after.lobby, false, '로비로 넘어가지 않는다');
  assert.equal(after.scene, false);
  assert.notEqual(before.muted, after.muted, '소리 상태는 실제로 토글된다');
  // 다시 눌러도 그대로
  await p.click('.title-top .icon-btn[onclick*="UI.sound"]');
  await p.waitForTimeout(350);
  assert.equal(await p.evaluate(() => !!document.querySelector('.title') && !document.querySelector('.v7-lobby')), true, '반복 탭도 타이틀 유지');
  assert.deepEqual(g.errors, []);
});
