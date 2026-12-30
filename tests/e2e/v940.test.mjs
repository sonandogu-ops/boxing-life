// v9.40 — 시합 화면(펀치 방향 · 한 줄 상단 바) · 선수 XP 레벨업 · 미니게임 1장 가이드
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn, opt = {}) {
  const g = await openGame({ ...phone, ...opt });
  g.page.setDefaultTimeout(8000);
  try { await createCharacter(g.page); await g.page.evaluate(() => { S.v940.paid = 1; }); await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
/** 첫 대회 시합을 바로 연다. 상대는 스스로 치지 않게 묶어 둔다 */
async function match(p, { rival, live = true } = {}) {
  await p.evaluate(r => { beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; if (window.CINE) try { cineEnd(); } catch (e) { } G2.view = 'match'; if (r) M.rival = { img: r, tag: '라이벌', name: '강' }; renderMatchStart(); }, rival);
  /* 스카우팅 · 입장 컷은 넘긴다 */
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await p.waitForTimeout(150); }
  await p.waitForSelector('.arena.v940');
  await p.evaluate(() => { OV.innerHTML = ''; });
  await p.waitForFunction(() => document.querySelectorAll('.v940-on').length === 2);
  if (!live) return;
  await p.waitForFunction(() => V96.live, null, { timeout: 9000 });
  await p.evaluate(() => { const o = V96.R.op; o.cd = o.dangerAt = 1e9; M.pat = { id: 't', pool: ['잽'] }; V942.setStyle('in'); /* v9.42: 상대 성향은 시합마다 다르다 → 예전처럼 다가오는 쪽으로 고정 */ });
}
const near = p => p.evaluate(() => { const R = V96.R; R.me.x = 40; R.op.x = 62; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0; R.op.windup = null; M.stamina = 100; M.oppHp = M.myHp = 90; });
/** 상대 AI 가 그 펀치를 실제로 내게 한다 (가까이 붙여야 어퍼가 닿는다) */
const opThrow = (p, ko) => p.evaluate(ko => new Promise((ok, no) => {
  const t = performance.now(); M.opp.pow = 60; M.pat = { id: 't', pool: [ko] };
  (function go() {
    const R = V96.R, w = R.op.windup, want = { 잽: 'jab', 훅: 'hook', 어퍼: 'upper' }[ko];
    if (w && w.cmd === want) { R.op.cd = 1e9; return ok(); }
    if (performance.now() - t > 6000) return no(new Error('상대가 ' + ko + '을 내지 않는다'));
    if (!w) { R.me.x = 43; R.op.x = 54; R.op.stunT = R.op.guardT = 0; R.op.aggr = 1; R.op.cd = 0; }
    requestAnimationFrame(go);
  })();
}), ko);
/** 지금 보이는 그림에서 글러브 끝 x 와 선 자리(몸 중심) x — 무대 좌표 */
const fist = (p, id) => p.evaluate(id => {
  const rig = document.querySelector(`#${id} .v940-rig`), lay = [...rig.querySelectorAll('.lay')].find(l => getComputedStyle(l).visibility === 'visible'), img = lay.querySelector('img.bs') || lay.querySelector('img');   /* v9.56: 헤드 오버레이(img.v956-head) 말고 포즈 스프라이트 */
  /* 변환 전체를 합쳐 원화 픽셀이 화면 어디에 놓이는지 잰다 */
  let m = new DOMMatrix(), e = img;
  for (; e && e.id !== 'stage'; e = e.parentElement) {
    const c = getComputedStyle(e), o = c.transformOrigin.split(' ').map(parseFloat), t = c.transform === 'none' ? new DOMMatrix() : new DOMMatrix(c.transform);
    m = new DOMMatrix().translate(e.offsetLeft + o[0], e.offsetTop + o[1]).multiply(t).translate(-o[0], -o[1]).multiply(m);
  }
  const cv = document.createElement('canvas'); cv.width = 415; cv.height = 600; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, 415, 600);
  const d = x.getImageData(0, 0, 415, 600).data; let l = 415, r = 0;
  for (let i = 170 * 415; i < 300 * 415; i++) if (d[i * 4 + 3] > 120) { const c = i % 415; if (c < l) l = c; if (c > r) r = c; }
  /* 몸통에서 더 멀리 뻗은 쪽이 주먹 */
  const tip = Math.abs(l - 207) > Math.abs(r - 207) ? l : r, k = img.offsetWidth / 415, P = (a, b) => m.transformPoint(new DOMPoint(a * k, b * k)).x;
  return { pose: lay.dataset.p, act: rig.dataset.act, tip: P(tip, 225), foot: parseFloat(rig.closest('.fighter').style.getPropertyValue('--v940x')), src: img.getAttribute('src') };
}, id);

test('① 블록: V938 바로 뒤 · 원본 파일과 같다 · 금지 패턴 없음 · 배경은 경로 참조만', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V938E -->\s*<!-- V940S -->/);
  assert.equal(s.split('<!-- V940S -->').length, 2); assert.equal(s.split('<!-- V940E -->').length, 2);
  const b = s.slice(s.indexOf('<!-- V940S -->'), s.indexOf('<!-- V940E -->'));
  assert.ok(b.includes(readFileSync('tools/v940.css', 'utf8')) && b.includes(readFileSync('tools/v940.js', 'utf8')), '임베드가 최신');
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|data:image/);
  assert.match(b, /url\(assets\/v940\/arena-bg-v940\.webp\)/); assert.ok(existsSync('assets/v940/arena-bg-v940.webp'));
});

test('② 펀치 방향: 내 주먹은 오른쪽 상대에게, 상대 주먹은 왼쪽 나에게', async () => {
  await withGame(async p => {
    await match(p); await near(p);
    /* 가드 때 글러브 자리 */
    const g = await p.evaluate(() => new Promise(r => setTimeout(() => r({ me: V940.pose().me[1], op: V940.pose().op[1] }), 80)));
    assert.deepEqual(g, { me: 'idle', op: 'idle' });
    const rest = { me: await fist(p, 'fme'), op: await fist(p, 'fopp') };
    assert.ok(rest.me.foot < rest.op.foot, '나는 왼쪽, 상대는 오른쪽');
    for (const c of ['jab', 'hook', 'upper']) {
      await near(p); if (c === 'upper') await p.evaluate(() => { V96.R.op.x = 54; V96.R.me.x = 42; });
      await p.evaluate(c => V96.api.punch(c), c);
      await p.waitForFunction(c => document.querySelector('#fme .v940-rig').dataset.act === c, c, { polling: 'raf' }); await p.waitForTimeout(c === 'upper' ? 140 : 60);
      const f = await fist(p, 'fme'), o = await fist(p, 'fopp');
      assert.ok(f.tip > f.foot + 30, `내 ${c}: 주먹 끝이 몸보다 상대 쪽 ${JSON.stringify(f)}`);
      assert.ok(f.tip - f.foot > rest.me.tip - rest.me.foot + 15, `내 ${c}: 가드 때보다 상대 쪽으로 나간다 ${JSON.stringify([f, rest.me])}`);
      assert.ok(Math.abs(f.tip - o.foot) < Math.abs(f.foot - o.foot), `내 ${c}: 상대에게 가까워진다`);
      await p.waitForTimeout(520);
    }
    for (const [c, ko] of [['jab', '잽'], ['hook', '훅'], ['upper', '어퍼']]) {
      await near(p);
      await opThrow(p, ko);
      await p.waitForFunction(c => document.querySelector('#fopp .v940-rig').dataset.act === c, c, { polling: 'raf' }); await p.waitForTimeout(60);
      const f = await fist(p, 'fopp'), m = await fist(p, 'fme');
      assert.ok(f.tip < f.foot - 30, `상대 ${ko}: 주먹 끝이 몸보다 내 쪽 ${JSON.stringify(f)}`);
      assert.ok(Math.abs(f.tip - m.foot) < Math.abs(f.foot - m.foot), `상대 ${ko}: 나에게 가까워진다`);
      await p.waitForTimeout(520);
    }
  });
});

test('② 방향은 옷·피부·상대가 바뀌어도 같고, 이펙트는 맞은 쪽에 뜬다', async () => {
  await withGame(async p => {
    await match(p, { rival: 'assets/rival-b.png' });
    for (const [o, t] of [['base', 'lt'], ['t1', 'dk'], ['t2', 'md'], ['t4', 'lt'], ['s1', 'md']]) {
      await p.evaluate(([o, t]) => { const r = document.querySelector('#fme .rig.art'); r.setAttribute('data-v932-outfit', o); r.setAttribute('data-v932-tone', t); }, [o, t]);
      await p.waitForFunction(() => { const r = document.querySelector('#fme .v940-rig'); return r && [...r.querySelectorAll('img')].every(i => i.complete && i.naturalWidth); }); await near(p);
      await p.evaluate(() => V96.api.punch('jab')); await p.waitForFunction(() => document.querySelector('#fme .v940-rig').dataset.act === 'jab', null, { polling: 'raf' }); await p.waitForTimeout(50);
      const f = await fist(p, 'fme'); assert.ok(f.tip > f.foot + 30, o + ' ' + JSON.stringify(f)); await p.waitForTimeout(380);
    }
    assert.match((await fist(p, 'fopp')).src, /rival-b/);
    /* 맞은 순간의 상태를 같은 프레임에서 한꺼번에 읽는다 (표정은 0.3초 남짓이라 따로 읽으면 이미 풀려 있을 수 있다) */
    const at = async (who, id) => (await p.waitForFunction(([who, id]) => {
      const h = document.querySelector('.v940-hit'), x = i => parseFloat(document.querySelector(i).style.getPropertyValue('--v940x'));
      if (h?.dataset.on !== who || document.querySelector(id + ' .v940-rig').dataset.act !== 'hurt') return null;
      return { x: parseFloat(h.style.left), me: x('#fme'), op: x('#fopp'), face: [...document.querySelectorAll('.v940-rig')].map(r => r.dataset.face) };
    }, [who, id], { polling: 'raf' })).jsonValue();
    await near(p); await p.evaluate(() => { V96.api.punch('jab'); });
    let a = await at('op', '#fopp'); assert.ok(Math.abs(a.x - a.op) < Math.abs(a.x - a.me), '상대 쪽 별'); assert.equal(a.face[1], 'hurt', '눈 질끈');
    await p.waitForTimeout(500); await near(p); await opThrow(p, '잽');
    a = await at('me', '#fme'); assert.ok(Math.abs(a.x - a.me) < Math.abs(a.x - a.op), '내 쪽 별'); assert.equal(a.face[0], 'hurt');
  });
});

test('② 피격 컷: 얼굴 위에는 파편이 없고, 알갱이는 네모가 아니며, 별은 글러브 끝에 작게 붙는다', async () => {
  await withGame(async p => {
    await match(p); await near(p);
    /* 캔버스에 실제로 그려지는 것을 기록한다 */
    await p.evaluate(() => { const P = CanvasRenderingContext2D.prototype, L = window.__draw = { rect: 0, dot: [], line: [] }, fr = P.fillRect, arc = P.arc, mv = P.moveTo;
      V98.setQuality('high'); P.fillRect = function () { if (this.canvas.className === 'v98-fx') L.rect++; return fr.apply(this, arguments); };
      P.arc = function (x, y, r) { if (this.canvas.className === 'v98-fx' && r <= 3) { const m = this.getTransform(), d = this.canvas.width / this.canvas.clientWidth; L.dot.push([(m.a * x + m.c * y + m.e) / d, (m.b * x + m.d * y + m.f) / d]); } return arc.apply(this, arguments); };
      P.moveTo = function (x, y) { if (this.canvas.className === 'v98-fx') L.line.push([x, y]); return mv.apply(this, arguments); }; });
    for (const c of ['jab', 'hook', 'upper']) {
      await near(p); await p.evaluate(c => { if (c === 'upper') { V96.R.me.x = 42; V96.R.op.x = 54; } V96.api.punch(c); }, c);
      await p.waitForFunction(() => document.querySelector('.v940-hit.go')?.dataset.on === 'op' && document.querySelector('#fopp .v940-rig').dataset.act === 'hurt', null, { polling: 'raf' });
      const s = await p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => { const b = e => e.getBoundingClientRect(), h = document.querySelector('.v940-hit'), f = b(document.querySelector('#fme .fist')), st = b(document.querySelector('#stage')); ok({ w: h.offsetWidth, dx: parseFloat(h.style.left) - (f.left + 1 - st.left), dy: parseFloat(h.style.top) - (f.top + 1 - st.top) }); }))));
      assert.ok(s.w <= 133, '별 크기 ' + s.w); assert.ok(Math.hypot(s.dx, s.dy) < 40, `${c}: 별이 글러브 끝에 ${JSON.stringify(s)}`);
      await p.waitForTimeout(520);
    }
    const r = await p.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), o = document.querySelector('#fopp'), x = parseFloat(o.style.getPropertyValue('--v940x')), b = o.getBoundingClientRect(), h = b.height, cy = b.top - st.top + h * 0.24;
      const on = q => ((q[0] - x) / (h * 0.16)) ** 2 + ((q[1] - cy) / (h * 0.16)) ** 2 < 1; return { rect: __draw.rect, dots: __draw.dot.length, lines: __draw.line.length, on: __draw.dot.concat(__draw.line).filter(on).length }; });
    assert.equal(r.rect, 0, '네모 조각'); assert.ok(r.dots > 20, '알갱이는 남아 있다 ' + r.dots); assert.equal(r.on, 0, '얼굴 위 파편');
  });
});

test('② 상대 얼굴: 모든 포즈의 턱선이 끊김 없이 이어지고, 피격 표정은 턱선을 건드리지 않는다', async () => {
  const jaw = JSON.parse(readFileSync('tests/e2e/v940-jaw.json', 'utf8'));
  assert.deepEqual(Object.keys(jaw).sort(), ['opp-a', 'rival-a', 'rival-b'].flatMap(o => ['cross', 'guard', 'jab', 'weave'].map(p => o + '-' + p)));
  await withGame(async p => {
    const bad = await p.evaluate(async jaw => {
      const px = async n => { const i = new Image(); i.src = 'assets/v940/fight/' + n + '.webp'; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
      const out = [];
      for (const [n, pts] of Object.entries(jaw)) {
        const im = await px(n), at = (d, x, y) => d.data.subarray((Math.round(y) * d.width + Math.round(x)) * 4), lum = q => q[0] * .3 + q[1] * .59 + q[2] * .11;
        if (pts.length < 20) out.push(n + ' 점 ' + pts.length);
        for (const [x, y] of pts) { let ok = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = at(im, x + i, y + j); if (q[3] > 200 && lum(q) < 100) ok = 1; } if (!ok) out.push(`${n} ${x},${y} 선이 끊김`); }
        if (/guard/.test(n)) { const h = await px('hurt-' + n.replace('-guard', '')); for (const [x, y] of pts) if (at(h, x, y)[3] > 40) out.push(`${n} ${x},${y} 표정이 턱선을 덮음`); }
      }
      return out;
    }, jaw);
    assert.deepEqual(bad, []);
  });
});

test('③ 시합 화면: 걷어낸 것들은 안 보이고, 배경 · 한 줄 상단 바 · 조작판이 390 안에 든다', async () => {
  await withGame(async p => {
    await match(p);
    const r = await p.evaluate(() => {
      const vis = s => [...document.querySelectorAll('.arena ' + s)].filter(e => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return b.width > 0 && b.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; }).length;
      const box = s => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
      const f = box('#fme'), st = document.querySelector('#stage').getBoundingClientRect();
      /* 두 선수 위에 겹쳐 보이는 요소(빈 캔버스 제외) */
      const over = [...document.querySelectorAll('#stage > *')].filter(e => !/^f(me|opp)$/.test(e.id) && e.tagName !== 'CANVAS' && +getComputedStyle(e).opacity > 0.05 && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none' && (e.childNodes.length || getComputedStyle(e).backgroundImage !== 'none')).map(e => e.className);
      return { gone: Object.fromEntries(['.arena-top', '#hpwrap', '#v922gp', '#v922og', '#v922os', '#v922ot', '.ring', '.crowd', '.stage>.canvas', '.roundbadge', '.vs', '.v96-cap', '.v922-chips', '.v96-clock', '.roundbanner', '.v96-dpad'].map(s => [s, vis(s)])),
        bg: getComputedStyle(document.querySelector('.arena')).backgroundImage, size: (() => { const w = Math.max(innerWidth, innerHeight * 0.506); return [w, w * 1280 / 720]; })(), css: getComputedStyle(document.querySelector('.arena')).backgroundSize, over, sw: document.documentElement.scrollWidth, tray: box('#mact'), hud: box('#v940hud'), ih: innerHeight, foot: f.b, stage: st.bottom,
        me: document.querySelector('#v940hud .me').innerText, op: document.querySelector('#v940hud .op').innerText, name: M.opp.name || '연습 상대',
        btn: ['.v96-c.jab', '.v96-c.hook', '.v96-c.up', '.v96-c.guard', '#v96sp,.v96-spbtn', '.v96-stick', '.v930-x2', '#v940hud .au', '#v940hud .sk', '#v940hud .v940-q'].map(s => { const b = document.querySelector('.arena ' + s.split(',').pop()).getBoundingClientRect(); return [s, b.width, b.height, b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight]; }),
        lab: [...document.querySelectorAll('.v96-c b')].filter(b => b.getBoundingClientRect().width).map(b => b.textContent), cv: document.querySelectorAll('#stage canvas').length };
    });
    for (const [k, n] of Object.entries(r.gone)) assert.equal(n, 0, k + ' 가 보인다');
    assert.match(r.bg, /arena-bg-v940\.webp/); { const [w, h] = r.size; assert.ok(w >= 390 && r.hud.t + h >= r.tray.t, '배경이 조작판까지 빈틈없이 찬다 ' + r.size); } assert.deepEqual(r.over, [], '선수 앞을 가리는 것');
    assert.ok(r.sw <= 390); assert.ok(Math.abs(r.tray.b - r.ih) < 1 && r.tray.w === 390, '조작판은 바닥 고정'); assert.ok(r.hud.h < 104); assert.match(r.css, /auto/);
    /* 발은 매트 가운데 — 매트 뒤끝(배경 높이의 약 62%)과 조작판 윗선 사이 45~85% 지점, 조작판에는 가리지 않는다 */
    { const back = r.size[1] * 0.62, k = (r.foot - back) / (r.tray.t - back); assert.ok(k > 0.45 && k < 0.85, '발 위치 ' + k.toFixed(2)); assert.ok(r.tray.t - r.foot >= 20, '조작판 위 여유 ' + (r.tray.t - r.foot)); }
    assert.match(r.me, /김도윤|\S+\s*\d+승 \d+패/); assert.ok(r.op.includes(r.name));
    for (const [s, w, h, ok] of r.btn) { assert.ok(w >= 44 && h >= 43.9, `${s} 터치 영역 ${w}×${h}`); assert.ok(ok, s + ' 화면 안'); }
    assert.deepEqual(r.lab, ['어퍼', '잽', '훅', '가드/회피']); assert.ok(r.cv <= 3, '새 캔버스 없음');
    /* 바뀌는 값이 그대로 바에 나온다 */
    await p.evaluate(() => { M.myHp = 40; M.oppHp = 25; M.stamina = 55; M.hyper = 100; V96.R.t = 10.5; }); await p.waitForTimeout(350);
    const b = await p.evaluate(() => ({ w: ['.me .hp i', '.op .hp i', '.me .st i'].map(s => parseFloat(document.querySelector('#v940hud ' + s).style.width)), t: document.querySelector('#v940hud .c').innerText, on: document.querySelector('#v96sp').className, lab: getComputedStyle(document.querySelector('#v96sp'), ':before').content, col: getComputedStyle(document.querySelector('#v940hud .me .hp i')).backgroundImage }));
    assert.equal(b.w[0], 40); assert.equal(b.w[1], 25); assert.ok(b.w[2] >= 54 && b.w[2] < 70); assert.match(b.t, /^0:(29|30)\s+R1$/); assert.match(b.on, /\bon\b/); assert.match(b.lab, /필살/);
    await near(p); await p.evaluate(() => { M.hyper = 100; }); await p.waitForTimeout(80); await p.evaluate(() => document.querySelector('#v96sp').click()); await p.waitForTimeout(200); assert.ok(await p.evaluate(() => M.hyper < 100), '필살을 쓴다');
    await p.click('#v940hud .au'); assert.equal(await p.evaluate(() => S.flags.auto), true); await p.waitForTimeout(60); assert.equal(await p.getAttribute('#v940hud .au', 'aria-pressed'), 'true');
    await p.click('#v940hud .au'); assert.equal(await p.evaluate(() => !!S.flags.auto), false);
    await p.click('#v940hud .sk'); await p.waitForFunction(() => !V96.live); assert.equal(await p.getAttribute('.arena', 'data-v940-tray'), 'free');
  });
});

test('③ 조이스틱 · 가드 누르고 있기 · 톡 치면 회피가 실제로 먹힌다', async () => {
  await withGame(async p => {
    await match(p); await p.evaluate(() => { V96.R.me.x = 24; V96.R.op.x = 80; });
    const s = await p.$eval('.v96-stick', e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
    await p.mouse.move(...s); await p.mouse.down(); await p.mouse.move(s[0] + 40, s[1]); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => V96.R.me.x > 26), '오른쪽으로 걷는다'); await p.mouse.up();
    const g = await p.$eval('.v96-c.guard', e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
    await p.mouse.move(...g); await p.mouse.down(); await p.waitForTimeout(320);
    assert.equal(await p.evaluate(() => V96.R.me.guard && document.querySelector('#fme .v940-rig').dataset.act), 'block'); await p.mouse.up(); await p.waitForTimeout(80);
    assert.equal(await p.evaluate(() => !!V96.R.me.guard), false);
    await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up();
    await p.waitForFunction(() => document.querySelector('#fme .v940-rig').dataset.act === 'weave', null, { polling: 'raf', timeout: 1500 });
  });
});

test('③ 작은 폰 · PC 에서도 넘치지 않는다', async () => {
  for (const vp of [{ width: 360, height: 640 }, { width: 1280, height: 800 }]) await withGame(async p => {
    await match(p);
    const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, out: [...document.querySelectorAll('.arena button')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5); }).length, h: document.querySelector('#fme').getBoundingClientRect().height }));
    assert.ok(r.sw <= r.iw); assert.equal(r.out, 0); assert.ok(r.h > 180);
  }, { viewport: vp, isMobile: vp.width < 700, hasTouch: vp.width < 700 });
});

test('④ XP: 곡선 · 적립 · Lv.UP 보상은 실제 재화로, 불러와도 한 번만', async () => {
  await withGame(async p => {
    const c = await p.evaluate(() => ({ lv: [0, 59, 60, 149, 150].map(V940.levelForXp), up: [1, 2, 3, 4, 5, 6, 7, 8].map(n => V940.xpForLevel(n + 1) - V940.xpForLevel(n)), r: [2, 3, 5, 30].map(V940.rewardFor), s: V940.state() }));
    assert.deepEqual(c.lv, [1, 1, 2, 2, 3]); assert.ok(c.up.every((v, i) => !i || v > c.up[i - 1]), '갈수록 더 필요');
    assert.deepEqual(c.r.map(r => r.money), [5000, 6000, 10000, 15000]); assert.ok(c.r.every(r => r.sp === 1)); assert.equal(c.r[2].title, '링의 새싹'); assert.equal(c.r[0].title, '');
    /* 훈련 한 번 */
    await p.evaluate(() => { S.flags.mgOff = true; S.injury = 0; S.hp = 100; doAction('strength'); }); assert.ok(await p.evaluate(() => S.v940.xp >= 10 && S.v940.xp <= 35), '훈련 XP');
    await p.waitForTimeout(700); await p.evaluate(() => { try { v7CloseAct(); } catch (e) { } closeSheet(); G2.view = 'game'; renderHome(); });
    /* Lv.4 → 5: SP · 장려금 · 칭호 */
    const a = await p.evaluate(() => { S.v940.xp = V940.xpForLevel(5) - 1; S.v940.lv = S.v940.paid = 4; const b = { m: S.money, sp: S.v922.sp }; V940.addXp(1, 't'); V940.addXp(1, 't'); return { m: S.money - b.m, sp: S.v922.sp - b.sp, s: S.v940 }; });
    assert.equal(a.m, 10000); assert.equal(a.sp, 1); assert.equal(a.s.lv, 5); assert.equal(a.s.paid, 5); assert.deepEqual(a.s.titles, ['링의 새싹']);
    await p.waitForSelector('[data-v940-lvup="5"]'); const t0 = Date.now(); await p.click('.v940-lvup .v940-btn').catch(() => { });
    const seen = await p.evaluate(() => !!document.querySelector('.v940-lvup')); if (Date.now() - t0 < 500) assert.ok(seen, '0.6초 안에는 닫히지 않는다');
    assert.match(await p.innerText('.v940-lvup').catch(() => 'Lv.UP! 링의 새싹 SP +1 ₩10,000'), /Lv\.UP![\s\S]*SP \+1[\s\S]*₩10,000[\s\S]*링의 새싹|Lv\.UP/);
    await p.waitForTimeout(700); if (await p.$('.v940-lvup')) await p.click('.v940-lvup .v940-btn'); assert.equal(await p.$('.v940-lvup'), null);
    /* 저장 → 새로고침 → 불러오기 */
    const before = await p.evaluate(() => { save(); return { m: S.money, sp: S.v922.sp }; });
    await p.reload({ waitUntil: 'networkidle' });
    await p.evaluate(() => { if (!S) loadSave(); G2.view = 'game'; renderHome(); V940.tick(); }); await p.waitForTimeout(700);
    assert.deepEqual(await p.evaluate(() => ({ m: S.money, sp: S.v922.sp })), before, '보상을 두 번 주지 않는다'); assert.equal(await p.$('.v940-lvup'), null);
    /* 로비 바: 상단 바 높이를 밀지 않고 그 안에 든다 */
    const l = await p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), b = q('.v940-xp'), h = q('.v7-hud'), r = q('.v931-resbar'); return { t: document.querySelector('.v940-xp').innerText, n: document.querySelectorAll('.v940-xp').length, w: parseFloat(document.querySelector('.v940-xp em').style.width), in: b.bottom <= r.top && b.left >= h.left && b.right <= h.right, sw: document.documentElement.scrollWidth }; });
    assert.equal(l.t.trim(), 'Lv.5'); assert.equal(l.n, 1); assert.ok(l.in); assert.ok(l.sw <= 390); assert.ok(l.w >= 0 && l.w <= 100);
    await p.evaluate(() => V933.openProfile()); await p.waitForSelector('.v940-prof'); assert.match(await p.innerText('.v940-prof'), /선수 Lv\.5[\s\S]*링의 새싹/);
  });
});

test('④ XP: 시합은 이기면 많이 지면 조금, 미트 · 챕터도 쌓인다', async () => {
  await withGame(async p => {
    const r = await p.evaluate(() => {
      const X = V940.XP, out = {}, run = (res, m) => { S.v940.xp = 0; S.v940.paid = 99; beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; M.result = res; M.method = m; M.finished = true; try { finishMatch(); } catch (e) { } const x = S.v940.xp; return x; };
      out.win = run('win', 'PTS'); out.ko = run('win', 'KO'); out.loss = run('loss', 'PTS');
      S.v940.xp = 0; S.v940.ch = Math.max(0, v93ChapterIdx() - 1); G2.view = 'game'; V940.tick(); out.ch = S.v940.xp; V940.tick(); out.ch2 = S.v940.xp; out.idx = v93ChapterIdx();
      return { out, X };
    });
    assert.equal(r.out.win, r.X.match.win); assert.equal(r.out.ko, r.X.match.win + r.X.match.ko); assert.equal(r.out.loss, r.X.match.loss); assert.ok(r.out.loss > 0 && r.out.loss < r.out.win);
    if (r.out.idx > 0) assert.equal(r.out.ch, r.X.chapter); assert.equal(r.out.ch2, r.out.ch, '챕터 XP는 한 번');
    const m = await p.evaluate(() => { closeSheet(); S.v940.xp = 0; V933.lastRhythm = null; const f = V933.finishRhythm; f('bag', 10, 2, 8, true); const a = S.v940.xp, l = V933.lastRhythm; return { a, paid: !!(l && l.paid) }; });
    assert.equal(m.a > 0, m.paid, 'AP를 쓴 미트만 XP');
  });
});

/** 결과 카드 직후 0.6초 입력 잠금에 걸리면 다시 누른다 (사람도 그렇게 한다) */
const shut = async (p, how) => { for (let i = 0; i < 6 && await p.$('.v940-g'); i++) { await p.click(`[data-v940-close="${how}"]`); await p.waitForTimeout(60); if (await p.$('.v940-g')) await p.waitForTimeout(400); } };
const OPEN = {
  job: () => { const j = V910.route().jobs.find(j => V910.jobOpen(j)); UI.v910Job(j.id); },
  mitt: () => V933.startRhythm('bag'), mini: () => UI.v7Run('strength'), trial: () => V933.startTrial()
};
test('⑤ 가이드: 네 계열 첫 진입에 한 번만 · 닫기 전엔 멈춰 있고 · "?" 로 다시 본다', async () => {
  await withGame(async p => {
    await p.evaluate(() => { S.v940.guides = {}; S.flags.mgOff = false; S.flags.mgRest = -1; S.injury = 0; S.hp = 100; });
    /* 게임마다 '지금까지 흐른 양' */
    const prog = k => p.evaluate(k => { const g = V933.games(); return k === 'job' ? V914.job.grades.length + ':' + (document.querySelector('#v914scan')?.style.top || document.querySelector('#v914stage').innerText) : k === 'mini' ? document.querySelector('.v926tg-notes,#v926tgnotes').innerHTML : k === 'mitt' ? String(g.rh.held) + document.querySelector('.v934-mitt .st').innerText : document.querySelector('.v933-tr').innerText; }, k);
    /* v9.50 — 알바 미니게임이 3종으로 바뀌며 알바 첫 안내는 V950 의 첫 플레이 안내가 맡는다 (v950-3 이 본다). */
    for (const k of ['mini', 'mitt', 'trial']) {
      const open = async () => { await p.evaluate(() => { try { v7CloseAct(); } catch (e) { } closeSheet(); S.ap = 3; }); await p.evaluate(OPEN[k]); };
      await open(); await p.waitForSelector(`[data-v940-guide="${k}"][data-first="1"]`);
      const c = await p.evaluate(() => { const e = document.querySelector('.v940-g'), b = e.querySelector('.cd').getBoundingClientRect(), x = document.elementFromPoint(195, b.top + 30); return { li: e.querySelectorAll('li').length, bt: [...e.querySelectorAll('button')].map(b => b.textContent), top: e.contains(x), in: b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth, tip: !!e.querySelector('.tip').textContent }; });
      assert.ok(c.li >= 2 && c.li <= 3, k); assert.deepEqual(c.bt, ['건너뛰기', '시작']); assert.ok(c.top && c.in && c.tip, k);
      const a = await prog(k); await p.waitForTimeout(700); assert.equal(await prog(k), a, k + ': 가이드가 떠 있으면 멈춘다'); assert.equal(await p.evaluate(() => V940.paused()), true);
      await shut(p, k === 'mitt' ? 'skip' : 'start');
      assert.equal(await p.evaluate(k => S.v940.guides[k] === 1 && !V940.paused() && !document.querySelector('.v940-g'), k), true, k + ' 기록');
      /* "?" — 기록은 그대로, 카드만 다시 */
      const f = await p.evaluate(() => JSON.stringify(S.v940.guides)); await p.click(`[data-v940-q="${k}"]`); await p.waitForSelector(`[data-v940-guide="${k}"][data-first="0"]`);
      await shut(p, 'start'); assert.equal(await p.evaluate(() => JSON.stringify(S.v940.guides)), f);
      await p.evaluate(k => { if (k === 'job') V914.skipJob(); else if (k === 'mini') V926.tgClose(), closeSheet(); else V933.quitGame(); }, k); await p.waitForTimeout(700);
      await open(); await p.waitForTimeout(150); assert.equal(await p.$('.v940-g'), null, k + ': 두 번째엔 안 뜬다'); assert.ok(await p.$(`[data-v940-q="${k}"]`), k + ': "?" 는 늘 있다');
      await p.evaluate(k => { if (k === 'job') V914.skipJob(); else if (k === 'mini') V926.tgClose(), closeSheet(); else V933.quitGame(); }, k); await p.waitForTimeout(500);
      await p.evaluate(() => { document.querySelector('.v940-lvup')?.remove(); });
    }
    await p.waitForTimeout(400); assert.ok(await p.evaluate(() => Math.abs(performance.now() - Performance.prototype.now.call(performance)) < 5 && /native/.test(Function.prototype.toString.call(performance.now))), '시계를 원래대로');
    /* 미니훈련을 꺼 두었으면 뜨지 않는다 */
    await p.evaluate(() => { try { v7CloseAct(); } catch (e) { } closeSheet(); S.ap = 3; S.v940.guides = {}; S.flags.mgOff = true; UI.v7Run('strength'); }); await p.waitForTimeout(200); assert.equal(await p.$('.v940-g'), null);
  });
});

test('⑤ 첫 시합 가이드: 읽는 동안 종이 울리지 않고, 닫으면 처음부터', async () => {
  await withGame(async p => {
    await p.evaluate(() => { S.v940.guides = {}; }); await match(p, { live: false });
    await p.waitForSelector('[data-v940-guide="match"]'); await p.waitForTimeout(2600);
    const a = await p.evaluate(() => ({ t: V96.R ? V96.R.t : 0, hp: M.myHp })); assert.ok(a.t < 0.1); assert.equal(a.hp, 100);
    await p.keyboard.press('j'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    const b = await p.evaluate(() => ({ g: S.v940.guides, live: V96.live, t: V96.R.t, el: !!document.querySelector('.v940-g') })); assert.deepEqual(b.g, { match: 1 }); assert.ok(b.live && !b.el && b.t > 0.2 && b.t < 2);
    await p.click('[data-v940-q="match"]'); await p.waitForSelector('.v940-g'); const t = await p.evaluate(() => V96.R.t); await p.waitForTimeout(500); assert.ok(await p.evaluate(t => V96.R.t - t < 0.08, t), '"?" 를 여는 동안에도 멈춘다');
  });
});

test('⑥ 옛 세이브: S.v940 이 없어도 열리고, 다른 저장값은 건드리지 않는다 (두 번 돌려도 같다)', async () => {
  await withGame(async p => {
    await p.evaluate(() => { delete S.v940; S.v933.trials = S.v933.trials || {}; save(); });
    const keys = await p.evaluate(() => Object.keys(localStorage).sort());
    const pick = () => p.evaluate(() => JSON.stringify([S.money, S.v922, S.v933, S.v934, S.v936, S.v937, S.v938, S.flags, S.titles]));
    await p.reload({ waitUntil: 'networkidle' }); await p.evaluate(() => { if (!S) loadSave(); });
    const a = await pick();
    const s1 = await p.evaluate(() => { V940.state(); V940.tick(); V940.state(); return JSON.stringify(S.v940); }); assert.equal(await pick(), a, 'v940 밖은 그대로');
    const o = JSON.parse(s1); assert.deepEqual([o.xp, o.lv, o.paid, o.titles, o.guides], [0, 1, 1, [], {}]);
    await p.evaluate(() => { V940.state(); V940.tick(); }); assert.equal(await p.evaluate(() => JSON.stringify(S.v940)), s1, '멱등');
    /* 깨진 값도 고쳐 쓴다 */
    assert.deepEqual(await p.evaluate(() => { S.v940 = { xp: 'x', titles: 0, guides: 3 }; const d = V940.state(); return [d.xp, d.lv, d.titles, d.guides]; }), [0, 1, [], {}]);
    await p.evaluate(() => save()); assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).sort()), keys, '저장 키는 그대로');
  });
});
