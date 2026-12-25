// v9.36 — 기초 공사 5종: 서브 화면 통일 · 아이콘 마감 · 미트 게이지 · 실기기 최적화 · 모바일 출시 뼈대
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { openGame, createCharacter, press, goToLiveMatch } from './flow.mjs';
import { startStaticServer } from '../../tools/static-server.mjs';

const HTML = readFileSync('index.html', 'utf8');
const cut = (a, b) => HTML.slice(HTML.indexOf(a), HTML.indexOf(b));
const BLOCK = cut('<!-- V936S -->', '<!-- V936E -->'), HEAD = cut('<!-- V936H -->', '<!-- V936HE -->');
const SHIELD = 'assets/v936/glyph-guard-shield.webp', AD = '[data-v936-ad="bond_roulette"]';
const KEYS6 = ['boxing-life.save.v1', 'boxing-life.legacy.v1', 'boxing-life.hall.v1', 'boxing-life.lives', 'boxing-life.titles.v1', 'boxing-life.inherit.v1'];

async function boot(t, opts = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, ...opts });
  t.after(() => g.close());
  await createCharacter(g.page); await g.page.waitForTimeout(400);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []); };

/** 미트치기를 끝까지 친다. skip 에 든 박자는 놓치고, 나머지는 off(ms) 만큼 어긋나게 친다. 매 타격 직후 상태를 모은다. */
const play = (p, mode, { skip = [], off = 0 } = {}) => p.evaluate(({ mode, skip, off }) => new Promise(res => {
  V933.startRhythm(mode);
  const log = [], m = document.querySelector('.v934-mitt'), st = m.querySelector('.st');
  const view = () => ({ score: +m.querySelector('[data-m=score]').textContent.replace(/,/g, ''), lit: st.classList.contains('rushon'), tired: st.classList.contains('tired'), rib: getComputedStyle(m.querySelector('.v936-rib')).display !== 'none' && +getComputedStyle(m.querySelector('.v936-rib')).opacity > 0, add: m.querySelector('[data-m=add]').textContent });
  const seen = {}; let lastOn = false; const edge = [];
  const f = () => {
    const G = V933.games().rh; if (!G) return res({ log, edge, fin: document.querySelector('.v934-res').innerText, goal: document.querySelector('[data-v936-goal]')?.dataset.v936Goal });
    const e = V933.rhElapsed();
    G.notes.forEach((n, i) => {
      if (!n.g && !skip.includes(i) && e >= n.at + off) V933.rhTap(n.ln);
      if (n.g && !seen[i]) { seen[i] = 1; log.push({ i, g: n.g, off: e - n.at, at: e, ...V936.mitt(), ...view() }); }
    });
    const on = V936.mitt() && V936.mitt().on; if (on !== lastOn) { edge.push([on, e, V936.mitt().rush]); lastOn = on; }
    requestAnimationFrame(f);
  };
  f();
}), { mode, skip, off });

test('v9.36-1 삽입: 블록 1개 · 소스와 같음 · manifest 인라인 상수 · 외부 주소/저장 키/캔버스 없음', () => {
  for (const m of ['V936S', 'V936E', 'V936H', 'V936HE']) assert.equal(HTML.split('<!-- ' + m + ' -->').length, 2, m);
  assert.equal(HTML.split('id="v936js"').length, 2);
  assert.ok(HTML.indexOf('<!-- V936S -->') > HTML.indexOf('<!-- V935E -->'));
  for (const f of ['v936.css', 'v936.js']) assert.ok(BLOCK.includes(readFileSync('tools/' + f, 'utf8').trim()), 'python3 tools/v936-embed.py 를 다시 돌릴 것: ' + f);
  assert.ok(HEAD.includes(readFileSync('tools/v936-head.html', 'utf8').trim()));
  const m = BLOCK.match(/window\.V936DATA\s*=\s*(\{.*\});?<\/script>/); assert.ok(m);
  assert.deepEqual(JSON.parse(m[1]), JSON.parse(readFileSync('assets/v936/manifest.json', 'utf8')));
  for (const s of [BLOCK, HEAD]) {
    assert.ok(!/https?:\/\//.test(s)); assert.ok(!/<script[^>]+src=/.test(s)); assert.ok(!/localStorage\s*[.[]/.test(s)); assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|<canvas|createElement\('canvas'\)/.test(s));
  }
});

test('v9.36-2 하단 탭 6/6 그림 · 가드 패드/선택 카드 방패 · SPACE 유지', async (t) => {
  const g = await boot(t), p = g.page;
  const nav = root => p.$$eval(root + ' .v930-nav .v930-navb', es => es.map(e => { const i = e.querySelector('img.v934-ic'); return [e.dataset.v930Tab, i && i.getAttribute('src').split('/').pop(), !!i && i.naturalWidth > 0]; }));
  const want = [['home', 'nav-home.webp', true], ['train', 'train.webp', true], ['player', 'nav-player.webp', true], ['map', 'map.webp', true], ['fight', 'nav-match.webp', true], ['shop', 'shop.webp', true]];
  await p.waitForFunction(() => [...document.querySelectorAll('.v930-nav img')].every(i => i.naturalWidth));
  assert.deepEqual(await nav('.v7-lobby'), want);
  await p.evaluate(() => UI.openShop('glove')); await p.waitForTimeout(300); assert.deepEqual(await nav('.v7-scene'), want, '장면 안의 탭도 같다');
  await p.evaluate(() => { v7CloseAllScenes(); V933.openRhythm(); }); await p.waitForTimeout(200);
  assert.ok(await p.$(`.v933-sheet img[src="${SHIELD}"]`));
  const r = await p.evaluate(() => { V933.startRhythm('rope'); const b = document.querySelector('.v934-mitt .pad.p2'); return { src: b.querySelector('.gl').getAttribute('src'), txt: b.innerText, n: +b.dataset.v933Pad }; });
  assert.equal(r.src, SHIELD); assert.match(r.txt, /SPACE/i); assert.match(r.txt, /가드/);
  const hit = await p.evaluate(() => { const G = V933.games().rh, n = G.notes.find(x => x.ln === 2); G.notes.forEach(x => { if (x.at < n.at) x.g = 'miss'; }); G.t0 = performance.now() - n.at; document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true, cancelable: true })); const v = n.g; V933.stopGames(); return v; });
  assert.equal(hit, 'perfect', 'Space 는 그대로 가드');
  clean(g);
});

test('v9.36-3 서브 화면: 같은 우드 머리글 · 배너 이모지 0 · 버튼과 가격은 그대로 · 화면 흐림 필터 0', async (t) => {
  const g = await boot(t), p = g.page;
  const heads = [];
  for (const [n, f] of [['shop', "UI.openShop('glove')"], ['map', "v7Open('map')"], ['player', "UI.go('player')"], ['v933bond', 'V933.openBond()']]) {
    await p.evaluate(f); await p.waitForTimeout(350);
    const r = await p.evaluate(n => {
      const sc = document.querySelector('.v7-scene[data-v930="' + n + '"]'), h = getComputedStyle(sc.querySelector('.v7-scene-head'));
      return { dk: sc.classList.contains('v936-dk'), bg: h.backgroundImage, bd: h.borderBottomColor, ic: sc.querySelectorAll('.v7-scene-t .v936-hi').length, back: !!sc.querySelector('.v7-back'), over: sc.scrollWidth,
        blur: [...sc.querySelectorAll('*')].filter(e => e.getClientRects().length && getComputedStyle(e).backdropFilter !== 'none').length,
        em: ([...sc.querySelectorAll('.em, .em2, .gi-em')].map(e => e.textContent).join('').match(/🥊|🛡️|🎁|🧊|👟|💇|🩹|🥋/gu) || []) };
    }, n);
    assert.ok(r.dk && r.back, n); assert.equal(r.ic, 1, n); assert.equal(r.blur, 0, n); assert.deepEqual(r.em, [], n); assert.ok(r.over <= 390, n);
    heads.push(r.bg + r.bd); await p.evaluate(() => v7CloseAllScenes());
  }
  assert.equal(new Set(heads).size, 1, '머리글이 모두 같다');
  await p.evaluate(() => { UI.go('player'); V933.openTrial(); }); await p.waitForTimeout(200);
  assert.ok(await p.$('.v933-sheet.v936-dk h3 img'), '승급 심사 시트');
  /* 사고 입는 동작은 그대로 */
  const buy = await p.evaluate(() => { UI.closeSheet(); v7CloseAllScenes(); S.money = 5e6; UI.openShop('glove'); return document.querySelectorAll('.v9s-tile').length; });
  assert.ok(buy >= 5);
  clean(g);
});

test('v9.36-4 스태미나: 놓치면 줄고 완벽이면 찬다 · 바닥나면 숨이 차고 저절로 돌아온다 · 게임은 끝까지 간다', { timeout: 60000 }, async (t) => {
  const g = await boot(t), p = g.page;
  const r = await play(p, 'rope', { skip: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] });
  assert.equal(r.log.length, 24, '끝까지 진행된다');
  assert.equal(r.log[0].g, 'miss'); assert.ok(r.log[0].sta > 80 && r.log[0].sta < 90, '놓침 한 번 = 14: ' + r.log[0].sta);
  const miss = r.log.filter(x => x.g === 'miss'), i = miss.findIndex(x => x.tired);
  assert.ok(i > 5, '연달아 놓쳐야 바닥난다: ' + i); assert.equal(miss[i].sta, 0);
  const after = r.log.filter(x => x.at > miss[i].at + 2600);
  assert.ok(after.length && !after[0].tired && after[0].sta >= 40, '2.5초 뒤 저절로 회복');
  assert.ok(r.log.at(-1).sta > after[0].sta || r.log.at(-1).sta === 100);
  clean(g);
});

test('v9.36-5 숨이 찬 동안만 판정이 20ms 빡빡하다 · 정확한 타격은 그대로 완벽', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const judge = (off, tired) => {
      V933.startRhythm('bag'); const G = V933.games().rh, N = G.notes;
      if (tired) for (let i = 0; i < 9; i++) { N[i].g = ''; G.t0 = performance.now() - N[i].at - 5; V933.rhTap((N[i].ln + 1) % 3); }
      const was = V936.mitt().tired, n = N[tired ? 9 : 0], t0 = performance.now() - n.at - off; G.t0 = t0; V933.rhTap(n.ln);
      const v = n.g, same = G.t0 === t0; V933.stopGames(); return [was, v, same];
    };
    return { fresh: [0, 65, 140].map(o => judge(o, false)), tired: [0, 40, 65, -65, 140].map(o => judge(o, true)) };
  });
  assert.deepEqual(r.fresh.map(x => x.slice(0, 2)), [[false, 'perfect'], [false, 'perfect'], [false, 'good']]);
  assert.deepEqual(r.tired.map(x => x.slice(0, 2)), [[true, 'perfect'], [true, 'perfect'], [true, 'good'], [true, 'good'], [true, 'miss']]);
  assert.ok([...r.fresh, ...r.tired].every(x => x[2]), '박자 시계는 건드리지 않은 상태로 돌아온다');
  clean(g);
});

test('v9.36-6 러시 타임: 100% 에서 발동 · 5초 · 점수 ×2 · 리본 · 끝나면 0 / 목표 달성 보너스 · 최고 점수 저장', { timeout: 60000 }, async (t) => {
  const g = await boot(t), p = g.page;
  const b = await p.evaluate(() => { S.ap = 3; S.fatigue = 10; S.money = 100000; S.stats.pow = 40; save(); return { money: S.money, pow: S.stats.pow, gain: V933.rhGain(24, 0, 24) }; });
  const r = await play(p, 'bag');
  assert.equal(r.log.length, 24); assert.ok(r.log.every(x => x.g !== 'miss'), JSON.stringify(r.log.map(x => [x.g, Math.round(x.off)])));
  const on = r.edge.find(e => e[0]), off = r.edge.find((e, i) => i && !e[0]);
  assert.ok(on && off, '켜졌다가 꺼진다'); assert.ok(Math.abs(off[1] - on[1] - 5000) < 120, '5초: ' + (off[1] - on[1])); assert.equal(off[2], 0, '끝나면 게이지 0');
  const k = r.log.findIndex(x => x.on);
  assert.ok(k >= 6 && k <= 12, '몇 번 잘 쳐야 찬다: ' + k); assert.equal(r.log[k - 1].rush < 100, true); assert.ok(r.log[k].rush >= 99);
  assert.ok(r.log[k + 1].rib && r.log[k + 1].lit && r.log[k + 1].add.includes('×2'));
  const step = i => r.log[i].score - r.log[i - 1].score, raw = i => (r.log[i].g === 'perfect' ? 100 : 60) + Math.min(i, 10) * 10;
  assert.equal(step(k), raw(k), '발동시킨 타격은 원래 점수'); assert.equal(step(k + 1), raw(k + 1) * 2, '러시 중에는 두 배');
  const total = r.log.at(-1).score; assert.ok(total >= 2650);
  assert.equal(r.goal, '1'); assert.match(r.fin, /목표 달성 보너스/); assert.match(r.fin, /₩3,000/);
  const a = await p.evaluate(() => ({ money: S.money, pow: S.stats.pow, ap: S.ap, best: S.v934.mitt.bag, saved: JSON.parse(JSON.stringify(S)).v934.mitt.bag, v936: S.v936, months: S.months }));
  assert.equal(a.money, b.money + 3000); assert.equal(a.ap, 2); assert.equal(a.best, total); assert.deepEqual(a.v936, { ad: {}, mittAt: a.months }, '미트 보너스 수령 월은 S.v936.mittAt 에만');
  const plain = b.gain.main; assert.ok(a.pow > b.pow + plain * 0.5, '원래 보상 위에 더해진다: ' + (a.pow - b.pow));
  /* 다음 목표 = 최고 점수. 다시 열면 새로 시작한다 */
  const n = await p.evaluate(() => { UI.closeSheet(); V933.startRhythm('bag'); const v = [document.querySelector('.v934-mitt .go b').textContent, V936.mitt()]; V933.stopGames(); return v; });
  assert.equal(+n[0].replace(/,/g, ''), total); assert.equal(n[1].rush, 0); assert.equal(n[1].sta, 100); assert.equal(n[1].on, false);
  clean(g);
});

test('v9.36-7 목표 보너스는 연습(AP 없음)·미달이면 없다 · 일시정지하면 러시 시계도 멈춘다', { timeout: 60000 }, async (t) => {
  const g = await boot(t), p = g.page;
  const res = await p.evaluate(() => {
    const run = (ap, score) => { S.ap = ap; S.fatigue = 10; const m0 = S.money; S.v934.mitt.bag = 0;
      V934.last = { score, goal: 2650, best: false }; V933.finishRhythm('bag', 24, 0, 24, ap > 0);
      const o = [S.money - m0, document.querySelector('[data-v936-goal]')?.dataset.v936Goal]; UI.closeSheet(); return o; };
    return [run(3, 3000), run(0, 3000), run(3, 1000)];
  });
  assert.deepEqual(res, [[3000, '1'], [0, '0'], [0, '0']]);
  /* 같은 달에 또 넘기면 돈은 없고 '이번 달 보너스 수령 완료', 다음 달에는 다시 받는다 */
  const cap = await p.evaluate(() => {
    const run = (score) => { S.ap = 3; S.fatigue = 10; S.v934.mitt.bag = 0; const m0 = S.money;
      V934.last = { score, goal: 2650, best: false }; V933.finishRhythm('bag', 24, 0, 24, true);
      const el = document.querySelector('[data-v936-goal]'), o = [S.money - m0, el && el.dataset.v936Goal, el && el.dataset.v936Capped, el && el.innerText]; UI.closeSheet(); return o; };
    const same = run(3000), next = (S.months += 1, run(3000));
    return { same, next };
  });
  assert.equal(cap.same[0], 0); assert.equal(cap.same[1], '1'); assert.equal(cap.same[2], '1'); assert.match(cap.same[3], /이번 달 보너스 수령 완료/);
  assert.equal(cap.next[0], 3000); assert.equal(cap.next[2], undefined); assert.match(cap.next[3], /목표 달성 보너스/);
  const z = await p.evaluate(async () => {
    V933.startRhythm('bag'); const G = V933.games().rh, N = G.notes; let i = 0;
    while (!V936.mitt().on) { G.t0 = performance.now() - N[i].at; V933.rhTap(N[i].ln); i++; }
    V933.rhPause(true); const a = V933.rhElapsed(); await new Promise(r => setTimeout(r, 600)); const b = V933.rhElapsed(), on = V936.mitt().on; V933.stopGames(); return [b - a, on];
  });
  assert.ok(z[0] < 1 && z[1]); clean(g);
});

test('v9.36-8 Safe Area(상 47 · 하 34): 로비 · 서브 화면 · 시트 · 메뉴 · 미트의 글자와 버튼이 가려지지 않는다', async (t) => {
  const g = await boot(t, { isMobile: true, hasTouch: true }), p = g.page;
  assert.match(HTML, /<meta name="viewport"[^>]*viewport-fit=cover/);
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, topMax: 47, bottom: 34, bottomMax: 34 } });
  const bad = () => p.evaluate(() => [...document.querySelectorAll('button, .v7-scene-t b, .v934-mitt .plates b')].filter(e => {
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom <= 0 || r.top >= innerHeight) return false;
    if (r.top >= 46.5 && r.bottom <= innerHeight - 33.5) return false;
    const h = document.elementFromPoint(r.x + r.width / 2, r.top < 47 ? Math.max(1, r.top + 2) : Math.min(innerHeight - 1, r.bottom - 2)); return h && (h === e || e.contains(h));
  }).map(e => e.className + ' ' + e.textContent.trim().slice(0, 12)));
  for (const [n, f] of Object.entries({ lobby: '0', menu: 'UI.v7Menu()', shop: "v7MenuClose();UI.openShop('glove')", map: "v7Open('map')", player: "UI.go('player')", trial: "UI.go('player');V933.openTrial()", bond: 'V933.openBond()', pick: 'V933.openRhythm()', mitt: "V933.startRhythm('bag')", pause: "V933.startRhythm('bag');V933.rhPause(true)" })) {
    await p.evaluate(() => { V933.stopGames(); UI.closeSheet(); v7CloseAllScenes(); }); await p.evaluate(f); await p.waitForTimeout(400);
    assert.deepEqual(await bad(), [], n);
  }
  clean(g);
});

test('v9.36-9 PWA: manifest · 아이콘 · 링크 / 스플래시는 1초 안팎, 앱을 켠 뒤 한 번만, 누르면 바로', async (t) => {
  const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.name, '링 위의 계절'); assert.equal(m.display, 'standalone'); assert.equal(m.orientation, 'portrait'); assert.ok(m.theme_color && m.start_url);
  for (const s of [192, 512]) { const i = m.icons.find(x => x.sizes === `${s}x${s}`); const b = readFileSync(i.src); assert.equal(b.readUInt32BE(16), s); assert.equal(b.readUInt32BE(20), s); }
  assert.match(HEAD, /rel="manifest" href="manifest\.webmanifest"/); assert.match(HEAD, /rel="apple-touch-icon"/);
  assert.match(readFileSync('tools/sync-web.mjs', 'utf8'), /manifest\.webmanifest/);
  assert.match(readFileSync('electron/main.cjs', 'utf8'), /\.webmanifest/);
  const { chromium } = await import('./flow.mjs'), srv = await startStaticServer('.', 0), br = await chromium.launch(); t.after(async () => { await br.close(); await srv.close(); });
  const q = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errs = []; q.on('pageerror', e => errs.push(e.message));
  await q.addInitScript(() => { new MutationObserver((l, o) => { const e = document.getElementById('v936splash'); if (e && !window.__in) window.__in = performance.now(); if (window.__in && !e) { window.__out = performance.now(); o.disconnect(); } }).observe(document, { childList: true, subtree: true }); });
  await q.goto(srv.url + '/index.html', { waitUntil: 'load' });
  await q.waitForFunction(() => window.__out, null, { timeout: 5000 });
  const ms = await q.evaluate(() => __out - __in); assert.ok(ms >= 850 && ms < 3200, '스플래시 ' + ms);
  assert.equal((await q.request.get(srv.url + '/manifest.webmanifest')).headers()['content-type'].split(';')[0], 'application/manifest+json');
  await q.reload({ waitUntil: 'load' }); assert.equal(await q.evaluate(() => !!window.__in), false, '같은 세션에서는 다시 뜨지 않는다');
  const q2 = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await q2.goto(srv.url + '/index.html', { waitUntil: 'commit' });
  await q2.click('#v936splash'); await q2.waitForSelector('#v936splash', { state: 'detached', timeout: 1500 });
  assert.deepEqual(errs, []);
});

test('v9.36-10 AD_BRIDGE: 스텁은 보상을 주지 않는다 · 끝까지 본 날만 하루 1회 · 이번 달 무료 뽑기와 별개', async (t) => {
  const g = await boot(t), p = g.page, ext = []; p.on('request', r => { if (!r.url().startsWith(g.server.url) && !/^(data|blob):/.test(r.url())) ext.push(r.url()); });
  await p.evaluate(() => V933.openBond()); await p.waitForTimeout(300);
  assert.equal(await p.locator(AD).count(), 1); assert.match(await p.innerText(AD), /광고 보고 무료 1회 \(준비 중\)/);
  assert.deepEqual(await p.evaluate(async () => [AD_BRIDGE.provider, AD_BRIDGE.isReady(), await AD_BRIDGE.showRewarded({ placement: 'x' })]), ['stub', false, { ok: false, reason: 'not_ready' }]);
  const b = await p.evaluate(() => JSON.stringify([S.money, S.v933]));
  await p.click(AD); await p.waitForTimeout(200);
  assert.match(await p.innerText('#toastbox'), /준비 중/);
  assert.deepEqual(await p.evaluate(() => [JSON.stringify([S.money, S.v933]), S.v936]), [b, undefined], '스텁은 세이브를 건드리지 않는다');
  /* 중간에 닫음 · 오류 → 횟수도 보상도 없다 */
  const no = await p.evaluate(async () => { const o = []; for (const f of [() => Promise.resolve({ ok: false, reason: 'closed' }), () => Promise.reject(new Error('x')), () => { throw new Error('y'); }, () => Promise.resolve()]) { AD_BRIDGE.use({ name: 'fake', isReady: () => true, showRewarded: f }); o.push(await V936.adPull()); } return [o, V936.adUsed(), S.v936]; });
  assert.deepEqual(no, [[false, false, false, false], false, undefined]);
  /* 끝까지 봄 → 한 번 돌고, 같은 날 두 번째는 막힌다 */
  const yes = await p.evaluate(async () => {
    let calls = 0; AD_BRIDGE.use({ name: 'fake', isReady: () => true, showRewarded: o => { calls++; return Promise.resolve({ ok: o.placement === 'bond_roulette' }); } });
    const n = () => Object.values(S.v933.owned).reduce((a, x) => a + x.n, 0), n0 = n(), m0 = S.money, f0 = S.v933.freeAt;
    const a = await V936.adPull(); V933.stopGames(); const n1 = n(); const c = await V936.adPull();
    return { a, c, calls, got: n1 - n0, again: n() - n1, money: S.money - m0, free: S.v933.freeAt === f0, day: S.v936.ad.bond_roulette };
  });
  assert.equal(yes.a, true); assert.equal(yes.c, false); assert.equal(yes.calls, 1); assert.equal(yes.got, 1); assert.equal(yes.again, 0); assert.equal(yes.money, 0); assert.equal(yes.free, true); assert.match(yes.day, /^\d{4}-\d\d-\d\d$/);
  assert.equal(await p.evaluate(() => { S.v936.ad.bond_roulette = '2020-01-01'; return V936.adUsed(); }), false, '다음 날이면 다시 열린다');
  assert.deepEqual(ext, [], '외부 호출 0'); assert.deepEqual(g.errors, []);
});

test('v9.36-11 소리: 첫 터치를 떼는 순간 AudioContext 가 깨어나고, 타격 · 러시 · 승리 · 탭 소리가 예외 없이 난다', async (t) => {
  const g = await openGame({ hasTouch: true, init: () => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    window.__au = { resume: 0, start: 0, made: [] };
    const P = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? o[k] : () => {} });
    const node = () => new Proxy({ gain: P(), frequency: P(), detune: P(), Q: P(), playbackRate: P(), pan: P(), threshold: P(), knee: P(), ratio: P(), attack: P(), release: P(), delayTime: P() }, { get: (o, k) => k in o ? o[k] : k === 'start' ? () => { __au.start++; } : k === 'connect' ? x => x : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
    class AC { constructor() { this.state = 'suspended'; this.sampleRate = 44100; this.destination = node(); this.__t = performance.now(); __au.made.push(this); return new Proxy(this, { get: (o, k) => { if (k === 'currentTime') return (performance.now() - o.__t) / 1000; if (k in o) return o[k]; if (/^create/.test(String(k))) return (c, n) => k === 'createBuffer' ? { getChannelData: () => new Float32Array(n), duration: 1 } : node(); }, set: (o, k, v) => { o[k] = v; return true; } }); }
      resume() { __au.resume++; this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } close() { return Promise.resolve(); } decodeAudioData() { return Promise.resolve({ duration: 1 }); } addEventListener() {} }
    window.AudioContext = window.webkitAudioContext = AC;
  } }), p = g.page; t.after(() => g.close());
  await p.evaluate(() => { __au.made.forEach(c => { c.state = 'suspended'; }); __au.resume = 0; });
  await p.touchscreen.tap(195, 20); await p.waitForTimeout(100);
  const a = await p.evaluate(() => ({ ...__au, made: __au.made.map(c => c.state) }));
  assert.ok(a.made.length >= 1, 'WebAudio 가 만들어진다'); assert.ok(a.resume >= 1); assert.ok(a.made.every(s => s === 'running'), String(a.made));
  await createCharacter(p);
  const n = await p.evaluate(() => { const s0 = __au.start; ['tap', 'level', 'win', 'coin'].forEach(k => SFX.play(k)); const o = []; for (const k of ['guard', 'dodge', 'finish']) { const b = __au.start; V922.hitLayer(k); o.push(__au.start - b); } V933.startRhythm('bag'); const G = V933.games().rh; G.t0 = performance.now() - G.notes[0].at; V933.rhTap(G.notes[0].ln); V933.stopGames(); return o; });
  assert.ok(n.every(x => x > 0), '합성 타격음이 실제로 울린다: ' + n); assert.deepEqual(g.errors.filter(e => /pageerror/.test(e)), []);
});

test('v9.36-12 시합 최적화: 겹친 그림자 필터 없음 · 글러브 색 필터 유지', async (t) => {
  const g = await boot(t), p = g.page; await goToLiveMatch(p); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const f = () => [...document.querySelectorAll('.arena .stage .fighter, .arena .stage .art-anim, .arena .stage .art-img, .arena .stage .v932-fig')].map(e => getComputedStyle(e).filter); const a = f(); const rig = document.querySelector('#fopp .rig.art'); rig.classList.add('glv-1'); return [a, getComputedStyle(rig.querySelector('.art-img')).filter]; });
  assert.ok(r[0].length >= 4 && r[0].every(x => x === 'none'), String(r[0])); assert.match(r[1], /gt-b/); clean(g);
});

test('v9.36-13 세이브: v9.34 세이브가 그대로 열리고 열기만 해서는 바뀌지 않는다 · 저장 키 불변', async (t) => {
  const g = await boot(t), p = g.page;
  const before = await p.evaluate(() => {
    S.name = '이어하기'; S.wins = 7; S.money = 345000; S.v933.style = 'out'; S.v933.owned['a-02'] = { n: 2, aff: 30, at: 1 }; S.v934.mitt = { bag: 3100, rope: 900 }; V933.syncUnlock(); delete S.v936; save();
    return JSON.parse(JSON.stringify(S));
  });
  const store = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage[k]])));
  const k0 = await store(); assert.ok(k0[KEYS6[0]]);
  await p.reload({ waitUntil: 'networkidle' }); assert.ok(await press(p, 'UI.continueGame()')); await p.waitForTimeout(500);
  const a = await p.evaluate(() => JSON.parse(JSON.stringify(S)));
  for (const k of ['name', 'wins', 'money', 'stats', 'months', 'gym', 'ap', 'fatigue', 'v934']) assert.deepEqual(a[k], before[k], k);
  for (const k of ['style', 'owned', 'freeAt', 'rhythm']) assert.deepEqual(a.v933[k], before.v933[k], k);
  assert.ok(!('v936' in a)); assert.deepEqual(Object.keys(a).sort(), Object.keys(before).sort());
  const k1 = await store(); assert.deepEqual(Object.keys(k1), Object.keys(k0)); for (const k of KEYS6.slice(1)) assert.equal(k1[k], k0[k], k);
  /* 망가진 S.v936 도 열린다 */
  assert.deepEqual(await p.evaluate(() => { S.v936 = 'x'; const u = V936.adUsed(); return [u, V936.store()]; }), [false, { ad: {} }]);
  for (const k of KEYS6) assert.ok(HTML.includes(k), k);
  clean(g);
});
