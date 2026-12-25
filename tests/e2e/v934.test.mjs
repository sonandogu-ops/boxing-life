// v9.34 — 스토어급 비주얼 v2: 관장 면담 · 미트치기 콤보 타이밍 · 전용 아이콘 10종
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { openGame, createCharacter, press } from './flow.mjs';

const MAN = JSON.parse(readFileSync('assets/v934/manifest.json', 'utf8'));
const HTML = readFileSync('index.html', 'utf8');
const BLOCK = HTML.slice(HTML.indexOf('<!-- V934S -->'), HTML.indexOf('<!-- V934E -->'));
const BASE = MAN.basePath, SAVE = 'boxing-life.save.v1';

async function boot(t, opts = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, ...opts });
  t.after(() => g.close());
  await createCharacter(g.page); await g.page.waitForTimeout(400);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []); };
const loaded = (p, sel) => p.$$eval(sel, async es => { await Promise.all(es.map(e => e.decode().catch(() => 0))); return es.map(e => [e.getAttribute('src'), e.naturalWidth > 0]); });

test('v9.34-1 manifest 정합: 인라인 상수 = manifest · 19장 파일 실재 · 용량 · 이모지 짝', () => {
  const m = BLOCK.match(/<script id="v934data">window\.V934DATA=(.*);<\/script>/);
  assert.ok(m); assert.deepEqual(JSON.parse(m[1]), MAN, 'manifest 를 고쳤다면 python3 tools/v934-embed.py 를 다시 돌릴 것');
  const all = [...MAN.backgrounds, MAN.coachFace, ...MAN.styles, ...MAN.icons, ...MAN.glyphs];
  assert.equal(all.length, 19); assert.deepEqual(all.map(x => x.file).sort(), Object.keys(MAN.files).sort());
  let sum = 0;
  for (const x of all) { assert.ok(existsSync(BASE + x.file), x.file); const n = statSync(BASE + x.file).size; assert.equal(n, x.bytes, x.file); sum += n; }
  assert.equal(sum, MAN.totalBytes);
  assert.deepEqual(MAN.icons.map(i => i.id), ['train', 'rest', 'bond', 'wardrobe', 'ranking', 'chat', 'shop', 'income', 'quest', 'map']);
  assert.equal(new Set(MAN.icons.map(i => i.emoji)).size, 10);
  assert.equal(readdirSync(BASE + 'icons').length, 10);
});

test('v9.34-2 소스 = 삽입 블록 / 외부 주소·제휴·새 저장 키·캔버스 없음 / 그림 경로를 손으로 적지 않는다', () => {
  for (const f of ['v933.css', 'v933.js', 'v934.css', 'v934.js']) assert.ok(HTML.includes(readFileSync('tools/' + f, 'utf8')), 'tools/' + f + ' 를 다시 삽입할 것');
  assert.ok(HTML.indexOf('<!-- V934S -->') > HTML.indexOf('<!-- V933E -->'), 'v9.33 엔진 뒤에 온다');
  assert.ok(!/https?:\/\//.test(BLOCK)); assert.ok(!/<script[^>]+src=/.test(BLOCK));
  assert.ok(!/coupang|쿠팡|파트너스|추천인|affiliate|adsbygoogle/i.test(BLOCK));
  assert.ok(!/localStorage\s*[.[]|storageSet/.test(BLOCK)); assert.ok(!/createElement\('canvas'\)|<canvas/.test(BLOCK));
  const src = readFileSync('tools/v934.js', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') + readFileSync('tools/v934.css', 'utf8');
  assert.ok(!/\.webp|assets\/v934/.test(src), '경로는 manifest 의 basePath + file 로만');
});

test('v9.34-3 관장 면담: 사무실 배경 · 반실사 아바타 · 흰 실루엣 · 전용 아이콘 · 선택 배지, 시스템 이모지 0', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => V933.openTalk()); await p.waitForTimeout(350);
  await p.click('[data-v933-style="cnt"]'); await p.waitForTimeout(200);
  const r = await p.evaluate(() => {
    const sc = document.querySelector('.v7-scene[data-v930="v933talk"]'), q = s => sc.querySelector(s), box = e => { const b = e.getBoundingClientRect(); return { w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const body = q('.v7-scene-body');
    return {
      bg: getComputedStyle(sc).backgroundImage, size: getComputedStyle(sc).backgroundSize,
      back: q('.v7-back').innerText.replace(/ESC/i, '').trim(), title: q('.v7-scene-t b').textContent, sub: q('.v7-scene-t span').textContent,
      snd: [...sc.querySelectorAll('.v7-scene-x button')].map(b => [getComputedStyle(b).borderRadius, b.getAttribute('aria-label')]),
      face: box(q('.v934-face')), faceRad: getComputedStyle(q('.v934-face')).borderRadius,
      me: getComputedStyle(q('.v933-bub.me')).backgroundImage, sil: box(q('.sil')), day: box(q('.v933-day .v934-ic')),
      sel: [...sc.querySelectorAll('.pk')].map(e => [e.textContent.trim(), e.closest('button').dataset.v933Style]),
      text: body.innerText, over: document.documentElement.scrollWidth,
      up: getComputedStyle(q('.v933-sty .up')).color, dn: getComputedStyle(q('.v933-sty .dn')).color,
      fit: Math.round(body.scrollHeight - body.clientHeight),
      names: Object.keys(V933.STY).map(k => [V933.STY[k].nm, V933.STY[k].d])
    };
  });
  assert.ok(r.bg.includes(BASE + 'bg-coach-office.webp'), r.bg); assert.ok(r.size.includes('cover'));
  assert.ok(r.bg.includes('rgba(8, 6, 4, 0.86)') && r.bg.includes('rgba(6, 4, 2, 0.93)'), '위아래 어두운 비네팅');
  assert.equal(r.back, '뒤로'); assert.equal(r.title, '관장 면담'); assert.equal(r.sub, 'COACH · 스타일 · 오늘 하루');
  assert.deepEqual(r.snd.map(x => x[0]), ['50%', '50%']);
  assert.equal(r.face.w, 48); assert.equal(r.face.h, 48); assert.equal(r.faceRad, '50%'); assert.equal(r.sil.w, 48); assert.equal(r.day.w, 52);
  assert.ok(r.me.includes('gradient')); assert.deepEqual(r.sel, [['선택', 'cnt']]);
  assert.ok(!/\p{Extended_Pictographic}/u.test(r.text), '시스템 이모지가 남아 있다: ' + (r.text.match(/\p{Extended_Pictographic}/gu) || []));
  assert.notEqual(r.up, r.dn); assert.equal(r.over, 390); assert.ok(r.fit <= 1, '첫 대화까지는 한 화면에 다 보인다: ' + r.fit);
  assert.deepEqual(r.names, MAN.styles.map(s => [s.name, s.desc]));
  const imgs = await loaded(p, '.v934-talk img');
  assert.ok(imgs.every(x => x[1]), JSON.stringify(imgs));
  const src = imgs.map(x => x[0]);
  for (const f of [MAN.coachFace.file, ...MAN.styles.map(s => s.file), 'icons/train.webp', 'icons/rest.webp', 'icons/bond.webp']) assert.ok(src.includes(BASE + f), f);
  /* 효과 수치는 v9.33 그대로 */
  assert.deepEqual(await p.evaluate(() => Object.fromEntries(Object.entries(V933.STY).map(([k, v]) => [k, v.fx]))),
    { inf: { pow: 4, sta: 2, spd: -2 }, out: { spd: 4, def: 2, pow: -2 }, cnt: { tec: 4, def: 2, sta: -2 }, sw: { pow: 1, spd: 1, sta: 1, tec: 1, def: 1 } });
  clean(g);
});

test('v9.34-4 미트치기 화면: 조작 버튼은 하단 3개뿐(+ 일시정지 · v9.40 도움말) · 속이 빈 타이밍 링 · 레일 3줄 · 음표/절 표기 0', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { V933.openRhythm(); });
  const pick = await p.$eval('.v934-pick', e => e.innerText);
  await p.waitForTimeout(400);                 /* 시트·폰트 배치가 자리 잡은 뒤에 누른다(빠르면 mousedown·mouseup 사이에 버튼이 움직여 클릭이 사라진다) */
  await p.click('[data-v933-rh="bag"]'); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const m = document.querySelector('.v934-mitt'), $$ = s => [...m.querySelectorAll(s)], cs = e => getComputedStyle(e), box = e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom, cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; };
    const hit = $$('.pad').map(e => { const b = box(e); return document.elementFromPoint(b.cx, b.cy).closest('.pad') === e; });
    return {
      text: m.innerText, bg: m.querySelector('.bg').getAttribute('src'), bgBox: box(m.querySelector('.bg')),
      visible: $$('button').filter(b => b.offsetParent).map(b => b.getAttribute('aria-label')), pads: $$('.pad').map(e => ({ n: +e.dataset.v933Pad, t: e.innerText.replace(/\s+/g, ' ').trim(), img: e.querySelector('img').getAttribute('src'), ...box(e) })), hit,
      rings: $$('.nt, .mk, .tg .base').map(e => [cs(e).backgroundImage, cs(e).backgroundColor, e.textContent, parseFloat(cs(e).borderTopWidth) > 0, e.children.length]),
      live: $$('.nt').filter(e => +e.style.opacity > 0).length, count: $$('[data-v934-ring]').length,
      onMitt: $$('.tg.t0 *, .tg.t1 *').filter(e => e.matches('img, button')).length,
      lanes: $$('.rail g').length, laneText: $$('.rail text').length, laneCol: $$('.rail g').map(e => cs(e).getPropertyValue('--c').trim()),
      steps: $$('.steps span').map(e => [e.textContent, e.className]), plates: $$('.hud .pl').length, gz: $$('.gz').map(e => [e.getAttribute('aria-label'), !!e.querySelector('.ar')]),
      goal: m.querySelector('.go b').textContent, me: m.querySelector('.pl.me img').getAttribute('src'), over: document.documentElement.scrollWidth, imgs: $$('img').every(i => i.naturalWidth > 0),
      pad: $$('.tg.t0 .base, .tg.t1 .base').map(box), W: innerWidth, H: innerHeight
    };
  });
  assert.ok(!/[♩♪♫♬🎵🎶🎼]|\d절|후렴|리듬/u.test(r.text + pick), r.text);
  assert.ok(!/\p{Extended_Pictographic}/u.test(r.text + pick));
  assert.equal(r.bg, BASE + 'bg-mitt-gym.webp'); assert.ok(r.imgs);
  assert.ok(r.bgBox.x <= 0 && r.bgBox.y <= 0 && r.bgBox.r >= r.W && r.bgBox.b >= r.H, '배경이 화면을 꽉 채운다');
  assert.deepEqual(r.visible, ['일시정지', '왼손 잽', '가드/회피', '오른손 스트레이트', '조작 방법 다시 보기'], '중복 조작 버튼 0 (v9.40 도움말 ? 하나만 늘었다)');
  assert.deepEqual(r.pads.map(x => [x.n, x.t]), [[0, '왼손 잽 F'], [2, '가드/회피 SPACE'], [1, '오른손 스트레이트 J']]);
  assert.deepEqual(r.pads.map(x => x.img), [BASE + 'glyphs/glove.webp', 'assets/v936/glyph-guard-shield.webp', BASE + 'glyphs/glove.webp']);   /* 가드는 v9.36 방패 */
  r.pads.forEach((b, i) => { assert.ok(b.w >= 100 && b.h >= 100, '터치 영역'); assert.ok(b.x >= 0 && b.r <= r.W && b.b <= r.H); if (i) assert.ok(b.x >= r.pads[i - 1].r, '버튼끼리 겹치지 않는다'); });
  assert.deepEqual(r.hit, [true, true, true]);
  assert.equal(r.count, 24); assert.ok(r.live >= 1, '첫 박자 앞에서 링이 좁혀 오고 있다');
  for (const x of r.rings) assert.deepEqual(x, ['none', 'rgba(0, 0, 0, 0)', '', true, 0], '링은 속이 비어 있다');
  assert.equal(r.onMitt, 0, '미트 위에 버튼 · 글러브 그림이 없다');
  assert.equal(r.lanes, 3); assert.equal(r.laneText, 0); assert.deepEqual(r.laneCol, ['#ffb85e', '#5aa2ff', '#4fe0b0']);
  assert.deepEqual(r.steps, [['몸풀기', 'now'], ['1라운드', ''], ['2라운드', ''], ['러시 타임', '']]);
  assert.equal(r.plates, 4); assert.deepEqual(r.gz, [['스태미나', true], ['러시', true]]); assert.equal(r.goal, '2,650'); assert.ok(r.me.startsWith('assets/v933/avatars/')); assert.equal(r.over, 390);
  /* 링 자리 = 그림 속 미트 자리(그림 좌표로 되돌려 확인) */
  const k = r.bgBox.w / 756;
  [[213, 726], [507, 787]].forEach(([x, y], i) => { assert.ok(Math.abs((r.pad[i].cx - r.bgBox.x) / k - x) < 2); assert.ok(Math.abs((r.pad[i].cy - r.bgBox.y) / k - y) < 2); });
  clean(g);
});

test('v9.34-5 입력: F=왼손 · SPACE=가드 · J=오른손, 터치도 같다 / 링이 겹치는 순간이 정박 / 틀린 손은 놓침 / 원-투 배너 · 단계 · 콤보', async (t) => {
  const g = await boot(t, { hasTouch: true }), p = g.page;
  const r = await p.evaluate(() => new Promise(res => {
    S.ap = 0; V933.startRhythm('bag');
    const KEY = ['KeyF', 'KeyJ', 'Space'], out = [], m = document.querySelector('.v934-mitt'), rings = [...m.querySelectorAll('.nt')], big = [];
    const key = c => document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true, cancelable: true }));
    const pad = n => m.querySelector('[data-v933-pad="' + n + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }));
    let mul = null;
    const f = () => {
      const G = V933.games().rh; if (!G) return res({ out, big, mul, last: V933.lastRhythm, fin: document.querySelector('.v934-res').innerText });
      const e = performance.now() - G.t0;
      G.notes.forEach((n, i) => {
        if (n.g || e < n.at - 6) return;
        if (mul === null) mul = [+(/scale\(([\d.]+)/.exec(rings[i].style.transform) || [])[1], n.at - e];
        const wrong = i === 15;                                   /* 16번째는 일부러 다른 손 */
        const ln = wrong ? (n.ln + 1) % 3 : n.ln;
        i % 2 ? pad(ln) : key(KEY[ln]);
        out.push({ i, ln: n.ln, g: n.g, off: Math.abs(e - n.at), rb: m.querySelector('.tg.t' + n.ln + ' .rb').textContent, now: m.querySelector('.steps .now').textContent, combo: +m.querySelector('[data-m=combo]').textContent, score: m.querySelector('[data-m=score]').textContent });
        if (m.querySelector('.big').classList.contains('go')) big.push(m.querySelector('.big').textContent);
      });
      requestAnimationFrame(f);
    };
    f();
  }));
  assert.equal(r.out.length, 24);
  for (const x of r.out) if (x.i !== 15 && x.off <= 70) { assert.equal(x.g, 'perfect', JSON.stringify(x)); assert.equal(x.rb, '완벽!'); }
  assert.deepEqual([...new Set(r.out.map(x => x.ln))].sort(), [0, 1, 2], '세 손 신호가 모두 나온다');
  assert.equal(r.out[15].g, 'miss'); assert.equal(r.out[15].combo, 0); assert.equal(r.out[15].rb, '놓침');
  assert.ok(r.out[14].combo > 1); assert.ok(r.big.includes('원-투!'));
  assert.ok(r.mul[0] < 1.12, '치는 순간 링 배율은 1 에 가깝다: ' + r.mul);
  assert.equal(r.out[4].now, '몸풀기'); assert.equal(r.out[6].now, '1라운드'); assert.equal(r.out[12].now, '2라운드'); assert.equal(r.out[20].now, '러시 타임');
  assert.equal(r.last.paid, false); assert.match(r.fin, /연습이라/); assert.ok(!/PERFECT|GOOD|MISS/.test(r.fin));
  clean(g);
});

test('v9.34-6 판정 창 · 보상 공식 · 비용은 v9.33 그대로', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const judge = off => { V933.startRhythm('bag'); const G = V933.games().rh, n = G.notes[0]; G.t0 = performance.now() - n.at - off; V933.rhTap(n.ln); const v = n.g; V933.stopGames(); return v; };
    V933.startRhythm('bag'); const G = V933.games().rh, at = G.notes.map(n => n.at); V933.stopGames();
    return { j: [0, 60, -60, 110, -110, 200, -200, -400].map(judge), n: V933.RH.n, w: [V933.RH.perfect, V933.RH.good], at: [at[0], at[1] - at[0], at[23] - at[22]],
      gain: [[24, 0, 24], [12, 6, 12], [0, 0, 0]].map(a => V933.rhGain(...a).main), modes: ['bag', 'rope'].map(k => [V933.RH.modes[k].main, V933.RH.modes[k].sub]) };
  });
  assert.deepEqual(r.j, ['perfect', 'perfect', 'perfect', 'good', 'good', 'miss', 'miss', '']);
  assert.equal(r.n, 24); assert.deepEqual(r.w, [75, 150]); assert.deepEqual(r.at, [1700, 600, 450]);
  assert.deepEqual(r.gain, [2.2, 1.19, 0.4]); assert.deepEqual(r.modes, [['pow', 'tec'], ['spd', 'sta']]);
  clean(g);
});

test('v9.34-7 일시정지: 버튼 · ESC 로 멈추면 박자도 멈추고, 이어 하면 그 자리부터 / 그만두면 AP·HP 그대로', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.ap = 3; S.fatigue = 10; V933.startRhythm('rope'); }); await p.waitForTimeout(500);
  await p.click('[data-v934-pause]'); const a = await p.evaluate(() => V933.rhElapsed());
  assert.ok(await p.isVisible('.v934-mitt .pz')); await p.waitForTimeout(700);
  const b = await p.evaluate(() => { V933.rhTap(0); return [V933.rhElapsed(), V933.games().rh.notes.filter(n => n.g).length]; });
  assert.ok(Math.abs(b[0] - a) < 1); assert.equal(b[1], 0);
  await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.v934-mitt .pz'), false);
  const c = await p.evaluate(() => V933.rhElapsed()); assert.ok(c - a < 400, '멈춘 시간은 세지 않는다: ' + (c - a));
  await p.keyboard.press('Escape'); await p.click('.v934-mitt .q'); await p.waitForTimeout(200);
  assert.deepEqual(await p.evaluate(() => [V933.games().rh, S.ap, S.fatigue, !!document.querySelector('.v934-mitt')]), [null, 3, 10, false]);
  clean(g);
});

test('v9.34-8 전용 아이콘: 로비 우측 3개 · 훈련 버튼 · 하단 탭 · 메뉴 · 진입점, 같은 프레임에 28px 이상', async (t) => {
  const g = await boot(t), p = g.page;
  const grab = root => p.evaluate(root => [...document.querySelectorAll(root + ' .v934-ic')].filter(e => e.offsetParent || e.getClientRects().length).map(e => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return { id: ((e.getAttribute('src') || '').match(/icons\/(\w+)|v936\/(nav-\w+)/) || []).slice(1).find(Boolean) || 'line', w: Math.round(b.width), h: Math.round(b.height), bd: c.borderTopStyle + c.borderTopColor, ok: e.tagName !== 'IMG' || e.naturalWidth > 0 }; }), root);
  const ok = (l, ids) => { assert.deepEqual(l.map(x => x.id), ids); for (const x of l) assert.ok(x.w >= 28 && x.h >= 28 && x.w === x.h && x.ok && x.bd.startsWith('solid'), JSON.stringify(x)); };
  await p.waitForTimeout(300);
  ok(await grab('.v932-float'), ['wardrobe', 'ranking', 'chat']); ok(await grab('#btnTrain'), ['train']);
  ok(await grab('.v7-lobby .v930-nav'), ['nav-home', 'train', 'nav-player', 'map', 'nav-match', 'shop']);
  await p.evaluate(() => UI.v7Menu()); await p.waitForTimeout(500); ok(await grab('.v7-menu'), ['wardrobe', 'bond', 'chat', 'quest']); await p.evaluate(() => v7MenuClose());
  await p.evaluate(() => UI.go('player')); await p.waitForTimeout(300); ok(await grab('.v933-quick'), ['wardrobe', 'bond', 'chat', 'ranking']);
  await p.evaluate(() => { v7CloseAllScenes(); v7Open('train'); }); await p.waitForTimeout(300); ok(await grab('.v933-quick'), ['chat', 'train', 'quest', 'ranking']);
  assert.ok(!/🔥|🤝|👔|🏆|💬|💰|📜/u.test(await p.$eval('.v7-scene:last-of-type .v7-scene-body', e => e.innerText)), '훈련 화면에 짝이 있는 이모지가 남지 않는다');
  /* 다시 그려도 두 겹이 되지 않는다 */
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); renderHome(); }); await p.waitForTimeout(200); ok(await grab('.v932-float'), ['wardrobe', 'ranking', 'chat']);
  clean(g);
});

test('v9.34-9 세이브: v9.32 · v9.33 세이브가 그대로 열리고, 새 값은 S.v934 에만 · 두 번 열어도 같다', async (t) => {
  const g = await boot(t), p = g.page;
  const before = await p.evaluate(() => {
    S.name = '이어하기'; S.wins = 7; S.money = 345000; S.stats.pow = 44; S.v933.style = 'out'; S.v933.rhythm.bag = 19; S.v933.owned['a-02'] = { n: 2, aff: 30, at: 1 };
    V933.syncUnlock(); delete S.v934; save(); return JSON.parse(JSON.stringify(S));
  });
  const keys = () => p.evaluate(() => Object.keys(localStorage).sort());
  const k0 = await keys();
  const reload = async () => { await p.reload({ waitUntil: 'networkidle' }); assert.ok(await press(p, 'UI.continueGame()')); await p.waitForTimeout(500); };
  await reload();
  const a = await p.evaluate(() => JSON.parse(JSON.stringify(S)));
  for (const k of ['name', 'wins', 'money', 'stats', 'months', 'gym', 'ap', 'fatigue']) assert.deepEqual(a[k], before[k], k);
  for (const k of ['style', 'rhythm', 'owned', 'avatarId', 'frameId', 'unlock']) assert.deepEqual(a.v933[k], before.v933[k], 'v933.' + k);
  assert.deepEqual(a.v934, { mitt: { bag: 0, rope: 0 } });
  assert.deepEqual(Object.keys(a).filter(k => !(k in before)), ['v934'], '새로 생긴 최상위 값은 v934 하나');
  /* 최고 점수가 다음 목표가 되고 저장된다 */
  await p.evaluate(() => { S.v934.mitt.bag = 3300; save(); }); await reload();
  assert.equal(await p.evaluate(() => { V933.startRhythm('bag'); const t = document.querySelector('.v934-mitt .go b').textContent; V933.quitGame(); return t; }), '3,300');
  /* v9.32 세이브: v933 · v934 둘 다 없음 */
  await p.evaluate(() => { delete S.v933; delete S.v934; save(); }); await reload();
  assert.deepEqual(await p.evaluate(() => [S.name, S.wins, S.money, !!S.v933, !!S.v934]), ['이어하기', 7, 345000, true, true]);
  assert.deepEqual(await keys(), k0, '저장 키는 늘지 않는다'); assert.ok(k0.includes(SAVE));
  clean(g);
});
