// v9.57 — 내 선수 lt·dk 반바지 노이즈 제거(원화 클리닝) · CROSS A안 v2 우측 파워 스트레이트 9장 + #fme cross 반전 예외
//   ① 소스: facesLeft() 에서 cross 제외 · 옛 v932-rig 폴백 CSS 반전에서도 cross 제외 · 잽/위빙 반전·상대 통째 반전·.lay.f 는 그대로
//   ② 반바지 클리닝 12장(guard·jab·weave × base·t1 × lt·dk): 알파=md 픽셀 동일 · 반바지 마스크 = md 와 정확히 같다(노이즈 0) · 피부 톤 유지
//   ③ CROSS v2 9장(base·t1·t2 × lt·md·dk): 415×600 · 오른쪽(상대 방향)으로 뻗음 · JAB 대비 실루엣 IoU < 0.70 · 반바지 깨끗
//   ④ 시합 화면 #fme: cross 레이어는 반전(scaleX(-1)) 없음 · 잽/위빙 레이어는 반전 · cross 원화 = cross-{outfit}-{tone}.webp
//   ⑤ 크로스 = data-act hook · v956cross 런지 연출 · 글러브 끝이 오른쪽 상대로 뻗는다 · #fopp 반전 유지
//   ⑥ lt·dk·t2 의상에서도 cross 반전 없음 · 콘솔/페이지/4xx 에러 0 · 새 저장 키 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const POSES = ['guard', 'jab', 'cross', 'weave'];
const HAIR_POSES = ['guard', 'jab', 'weave'];     /* v9.57: cross 9장은 새 원화(v2)로 교체 */
const SHORTS_OUTFITS = ['base', 't1'];            /* 검정 반바지 — 노이즈 있었음. t2(파란 유니폼)는 원래 깨끗 */
const OUTFITS = ['base', 't1', 't2'];
const TONES = ['lt', 'md', 'dk'];

async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}

/* 시합 화면 진입 — v956 과 같은 경로 (v940 아레나 + v940-on + V96.live) */
async function startFight(p, look, robe) {
  await p.evaluate(({ look, robe }) => {
    if (look) S.look = Object.assign({}, S.look, look);
    if (robe) S.gear = Object.assign({}, S.gear, { robe: robe });
    S.v940.paid = 1; S.injury = 0; save();
  }, { look: look || null, robe: robe || null });
  await p.evaluate(() => { beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; if (window.CINE) try { cineEnd(); } catch (e) { } G2.view = 'match'; renderMatchStart(); });
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) {
    const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x));
    if (o) await press(p, o);
    await p.waitForTimeout(150);
  }
  await p.waitForSelector('.arena.v940');
  await p.evaluate(() => { OV.innerHTML = ''; });
  await p.waitForFunction(() => document.querySelectorAll('.v940-on').length === 2);
  await p.waitForFunction(() => window.V96 && V96.live, null, { timeout: 9000 }).catch(() => { });
  await p.evaluate(() => { const o = V96.R.op; if (o) { o.cd = o.dangerAt = 1e9; } M.pat = { id: 't', pool: ['잽'] }; });
  await p.evaluate(() => { const R = V96.R; if (!R) return; R.me.x = 40; R.op.x = 62; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0; R.op.windup = null; M.stamina = 100; M.oppHp = M.myHp = 90; });
  await p.waitForTimeout(450);
}
async function setPose(p, pose) {
  await p.evaluate(pose => {
    const R = V96.R, me = R.me;
    me.punch = null; me.weaveT = 0;
    if (pose === 'guard') me.guard = true;
    else if (pose === 'jab') { me.guard = false; me.punch = { cmd: 'jab', at: R.w + 99 }; }
    else if (pose === 'cross') { me.guard = false; me.punch = { cmd: 'hook', at: R.w + 99 }; }
    else if (pose === 'weave') { me.guard = false; me.weaveT = R.w + 99999; V96.duckOn = true; }
  }, pose);
  await p.waitForTimeout(340);
}
/* #fme 레이어별 반전 상태 */
async function layers(p) {
  return p.evaluate(() => {
    const rig = document.querySelector('#fme .v940-rig');
    if (!rig) return null;
    const out = [...rig.querySelectorAll('.lay[data-p]')].map(l => {
      const bs = l.querySelector('img.bs');
      return { pose: l.getAttribute('data-p'), flip: l.classList.contains('f'), src: bs ? bs.getAttribute('src') : '',
        transform: getComputedStyle(l).transform, imgTransform: bs ? getComputedStyle(bs).transform : '', wr: !!l.querySelector('img.wr') };
    });
    return { pose: rig.getAttribute('data-pose'), act: rig.getAttribute('data-act'), lays: out,
      opTransform: getComputedStyle(document.querySelector('#fopp')).transform };
  });
}
/* 글러브 끝이 몸(발)보다 어느 쪽으로 나갔는지 — v940.test 의 fist() 와 같은 계산 */
const fist = (p, id) => p.evaluate(id => {
  const rig = document.querySelector(`#${id} .v940-rig`), lay = [...rig.querySelectorAll('.lay')].find(l => getComputedStyle(l).visibility === 'visible'), img = lay.querySelector('img');
  let m = new DOMMatrix(), e = img;
  for (; e && e.id !== 'stage'; e = e.parentElement) {
    const c = getComputedStyle(e), o = c.transformOrigin.split(' ').map(parseFloat), t = c.transform === 'none' ? new DOMMatrix() : new DOMMatrix(c.transform);
    m = new DOMMatrix().translate(e.offsetLeft + o[0], e.offsetTop + o[1]).multiply(t).translate(-o[0], -o[1]).multiply(m);
  }
  const cv = document.createElement('canvas'); cv.width = 415; cv.height = 600; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, 415, 600);
  const d = x.getImageData(0, 0, 415, 600).data; let l = 415, r = 0;
  for (let i = 170 * 415; i < 300 * 415; i++) if (d[i * 4 + 3] > 120) { const c = i % 415; if (c < l) l = c; if (c > r) r = c; }
  const tip = Math.abs(l - 207) > Math.abs(r - 207) ? l : r, k = img.offsetWidth / 415, P = (a, b) => m.transformPoint(new DOMPoint(a * k, b * k)).x;
  return { pose: lay.dataset.p, act: rig.dataset.act, tip: P(tip, 225), foot: parseFloat(rig.closest('.fighter').style.getPropertyValue('--v940x')), src: img.getAttribute('src') };
}, id);

/* ------------------------------------------------------------------ 0. 소스: 반전 예외만 최소 수정 */
test('v9.57-0 소스: facesLeft()·옛 v932-rig 폴백 CSS 에서 cross 만 반전 예외 · 잽/위빙/상대 반전은 그대로 · 도구 스크립트', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.ok(s.includes("function facesLeft(outfit, pose) { return pose === 'jab' || (pose === 'weave' && outfit !== 't2'); }"), 'facesLeft: cross 제외(잽·weave 만 왼쪽 원화)');
  assert.ok(!s.includes('.v932-rig[data-v932-pose="cross"] .v932-fig'), '옛 v932-rig 폴백에서 cross 반전 제거');
  assert.ok(!s.includes('v932-pose="cross"] .v932-fig,'), 'cross 가 .v932-fig 반전 선택자에 남아 있지 않다');
  assert.ok(s.includes('.arena.v96-fight.v940 .stage #fme .v932-rig[data-v932-pose="jab"] .v932-fig,\n.arena.v96-fight.v940 .stage #fme .v932-rig[data-v932-pose="weave"]:not([data-v932-outfit="t2"]) .v932-fig{transform:scaleX(-1)}'), '잽·위빙 폴백 반전은 유지');
  assert.ok(s.includes('.v940-rig .lay.f{transform:scaleX(-1)}'), '레이어 반전 규칙 유지');
  assert.ok(s.includes('#fopp{left:var(--v940x,69%) !important; transform:translateX(-50%) scaleX(-1) !important; z-index:3}'), '상대 칸 통째 반전 유지');
  assert.ok(s.includes('v9.57: cross 원화(v2 우측 파워 스트레이트)는 원래 오른쪽을 보므로 뒤집지 않는다') || s.includes('v9.57 cross v2 는 원래 오른쪽을 보므로 제외'), 'v9.57 표시 주석');
  /* v9.57 은 새 블록·저장 키·외부 주소를 만들지 않는다 */
  assert.ok(!/boxing-life\.v957/i.test(s), '새 저장 키 없음');
  assert.equal(existsSync('tools/v957-shorts-clean.py'), true, '반바지 클리닝 재현 스크립트');
  const out = execFileSync('python3', ['tools/v957-shorts-clean.py', '--check'], { encoding: 'utf8' });
  assert.match(out, /checked 12 sprites: OK/, '도구 --check 통과: ' + out.trim().split('\n').pop());
});

/* ------------------------------------------------------------------ 1. 반바지 노이즈 제거 12장 (guard·jab·weave) */
test('v9.57-1 lt·dk 반바지 노이즈 제거(guard·jab·weave × base·t1 = 12장): 반바지 = md 픽셀 그대로 · 알파 동일 · 피부 톤 유지', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(async ({ POSES, OUTFITS }) => {
      async function load(url) {
        const im = new Image(); im.src = url; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
      }
      /* md 스프라이트의 검정 반바지 천 — alpha>200 & 저채도 & 어둡다 & y>330 의 가장 큰 덩어리, 따뜻한 윤곽선 제외 */
      function shortsMask(md) {
        const { w, h, d } = md, n = w * h, cand = new Uint8Array(n);
        for (let y = 331; y < h; y++) for (let x = 0; x < w; x++) {
          const r = d[(y * w + x) * 4], g = d[(y * w + x) * 4 + 1], b = d[(y * w + x) * 4 + 2], a = d[(y * w + x) * 4 + 3];
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (a > 200 && mx - mn < 55 && mx < 120) cand[y * w + x] = 1;
        }
        const seen = new Uint8Array(n); let best = [];
        for (let s0 = 0; s0 < n; s0++) {
          if (!cand[s0] || seen[s0]) continue;
          const stack = [s0]; seen[s0] = 1; const comp = [];
          while (stack.length) {
            const k = stack.pop(); comp.push(k); const kx = k % w, ky = (k - kx) / w;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue; const nx = kx + dx, ny = ky + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const ni = ny * w + nx; if (cand[ni] && !seen[ni]) { seen[ni] = 1; stack.push(ni); }
            }
          }
          if (comp.length > best.length) best = comp;
        }
        return best.filter(i => d[i * 4] - d[i * 4 + 2] <= 12);
      }
      const out = {};
      for (const pose of POSES) for (const o of OUTFITS) {
        const md = await load('assets/v932/' + pose + '-' + o + '-md.webp');
        const idx = shortsMask(md);
        for (const tone of ['lt', 'dk']) {
          const t = await load('assets/v932/' + pose + '-' + o + '-' + tone + '.webp');
          let alphaSame = t.w === md.w && t.h === md.h;
          if (alphaSame) for (let i = 0; i < t.w * t.h; i++) if (t.d[i * 4 + 3] !== md.d[i * 4 + 3]) { alphaSame = false; break; }
          let sum = 0, mx = 0, noise = 0;
          for (const i of idx) {
            const dr = Math.abs(t.d[i * 4] - md.d[i * 4]), dg = Math.abs(t.d[i * 4 + 1] - md.d[i * 4 + 1]), db = Math.abs(t.d[i * 4 + 2] - md.d[i * 4 + 2]);
            const m = Math.max(dr, dg, db); sum += (dr + dg + db) / 3; if (m > mx) mx = m; if (m > 12) noise++;
          }
          /* 피부는 톤별 색 유지 (대조값) */
          let skinDiff = 0, skinN = 0;
          for (let i = 0; i < md.w * md.h; i += 7) {
            const a = md.d[i * 4 + 3]; if (a < 250) continue;
            const r0 = md.d[i * 4], g0 = md.d[i * 4 + 1], b0 = md.d[i * 4 + 2];
            if (!(r0 > 150 && g0 > 80 && r0 - b0 > 40)) continue;
            skinDiff += Math.abs(t.d[i * 4] - r0) + Math.abs(t.d[i * 4 + 1] - g0) + Math.abs(t.d[i * 4 + 2] - b0); skinN++;
          }
          out[pose + '|' + o + '|' + tone] = { w: t.w, h: t.h, n: idx.length, alphaSame, mean: sum / Math.max(1, idx.length), max: mx, noise,
            skinDiff: skinDiff / Math.max(1, skinN) / 3 };
        }
      }
      return out;
    }, { POSES: HAIR_POSES, OUTFITS: SHORTS_OUTFITS });
    for (const pose of HAIR_POSES) for (const o of SHORTS_OUTFITS) for (const tone of ['lt', 'dk']) {
      const k = pose + '|' + o + '|' + tone, x = r[k];
      assert.ok(x, k + ' 존재');
      assert.deepEqual([x.w, x.h], [415, 600], k + ' 415×600');
      assert.ok(x.n > 8000, k + ' 반바지 마스크 ' + x.n);
      assert.equal(x.alphaSame, true, k + ' 실루엣(알파) md 와 픽셀 동일');
      /* python --check 는 디코딩 픽셀 최대차 0 — 브라우저 캔버스 색 변환 반올림(±3)만 허용 */
      assert.ok(x.max <= 4, k + ' 반바지 = md 픽셀 그대로 (브라우저 캔버스 반올림 이내 최대차 ' + x.max + ')');
      assert.equal(x.noise, 0, k + ' 반바지 점박이 노이즈(>12) ' + x.noise);
      assert.ok(x.mean <= 0.3, k + ' 반바지 평균 차 ' + x.mean.toFixed(3));
      assert.ok(x.skinDiff > 8, k + ' 피부는 톤별 색 유지: ' + x.skinDiff.toFixed(1));
    }
  });
});

/* ------------------------------------------------------------------ 2. CROSS v2 9장 — 우측 방향 · JAB 과 구분 · 깨끗한 반바지 */
test('v9.57-2 CROSS v2 9장(base·t1·t2 × lt·md·dk): 415×600 · 오른쪽(상대 방향)으로 뻗음 · JAB 대비 IoU < 0.70 · 반바지 깨끗', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(async ({ OUTFITS, TONES }) => {
      async function load(url) {
        const im = new Image(); im.src = url; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
      }
      const mask = (im, thr = 128, flip = false) => {
        const m = new Uint8Array(im.w * im.h);
        for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
          const sx = flip ? im.w - 1 - x : x;
          if (im.d[(y * im.w + sx) * 4 + 3] > thr) m[y * im.w + x] = 1;
        }
        return m;
      };
      const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; } return i / Math.max(1, u); };
      /* 검정 반바지 천의 결(grain) — 5×5 중앙값과의 차이 평균 (점박이 노이즈면 커진다) */
      function grain(im) {
        const { w, h, d } = im, gray = new Float32Array(w * h), sat = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const rr = d[i * 4], gg = d[i * 4 + 1], bb = d[i * 4 + 2], aa = d[i * 4 + 3];
          gray[i] = 0.299 * rr + 0.587 * gg + 0.114 * bb;
          if (aa > 200 && Math.max(rr, gg, bb) - Math.min(rr, gg, bb) < 55 && Math.max(rr, gg, bb) < 120 && rr - bb <= 12) sat[i] = 1;
        }
        const vert = 0;   /* no-op */
        let core = 0, sum = 0;
        const win = new Float32Array(25);
        for (let y = 340; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
          const i = y * w + x; if (!sat[i]) continue;
          let all = true;
          for (let dy = -2; dy <= 2 && all; dy++) for (let dx = -2; dx <= 2; dx++) if (!sat[(y + dy) * w + x + dx]) { all = false; break; }
          if (!all) continue;
          let n = 0;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) win[n++] = gray[(y + dy) * w + x + dx];
          const s = Array.from(win).sort((a, b) => a - b);
          core++; sum += Math.abs(gray[i] - s[12]);
        }
        return core ? { core, dev: sum / core } : { core: 0, dev: 0 };
      }
      const out = {};
      const t1mdJab = mask(await load('assets/v932/jab-t1-md.webp'), 128, true);   /* 시합 화면의 잽 = 원본 좌우반전(오른쪽) */
      for (const o of OUTFITS) for (const tone of TONES) {
        const cIm = await load('assets/v932/cross-' + o + '-' + tone + '.webp');
        const jIm = await load('assets/v932/jab-' + o + '-' + tone + '.webp');
        const cm = mask(cIm), cmFlip = mask(cIm, 128, true), jm = mask(jIm, 128, true);
        /* 어깨·글러브 띠(y 200~340): 오른쪽 끝까지 뻗고 왼쪽으로는 안 뻗는다 */
        let xmin = 415, xmax = -1, right = 0;
        for (let y = 200; y <= 340; y++) for (let x = 0; x < 415; x++) if (cm[y * 415 + x]) { if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (x > 330) right++; }
        let an = 0, ax = 0;
        for (let y = 200; y <= 340; y++) for (let x = 0; x < 415; x++) if (cm[y * 415 + x]) { ax += x; an++; }
        out[o + '|' + tone] = {
          w: cIm.w, h: cIm.h, xmin, xmax, right, armCx: ax / Math.max(1, an),
          iouOwnJab: iou(cm, jm), iouT1Jab: iou(cm, t1mdJab), iouMirror: iou(cm, cmFlip),
          iouOldCrossRight: iou(cm, mask(await load('assets/v932/cross-' + o + '-md.webp'), 128, true)),
          grain: grain(cIm)
        };
      }
      return out;
    }, { OUTFITS, TONES });
    for (const o of OUTFITS) for (const tone of TONES) {
      const k = o + '|' + tone, x = r[k];
      assert.ok(x, k + ' 존재');
      assert.deepEqual([x.w, x.h], [415, 600], k + ' 415×600');
      assert.ok(x.xmax >= 395, k + ' 어깨 띠 오른쪽 끝까지 뻗는다: xmax ' + x.xmax);
      assert.ok(x.xmin >= 70, k + ' 왼쪽(반대 방향)으로는 안 뻗는다: xmin ' + x.xmin);
      assert.ok(x.right >= 2500, k + ' 오른쪽 글러브 픽셀 ' + x.right);
      assert.ok(x.armCx > 208, k + ' 어깨 띠 무게중심이 오른쪽: ' + x.armCx.toFixed(1));
      assert.ok(x.iouOwnJab < 0.70, k + ' 같은 옷·톤 JAB(우측 표시) 대비 IoU ' + x.iouOwnJab.toFixed(3) + ' (< 0.70)');
      assert.ok(x.iouT1Jab < 0.70, k + ' t1·md JAB(우측 표시) 대비 IoU ' + x.iouT1Jab.toFixed(3) + ' (< 0.70)');
      assert.ok(x.iouMirror < 0.60, k + ' 좌우 비대칭(한쪽으로 뻗음) IoU ' + x.iouMirror.toFixed(3));
      if (o !== 't2') {
        assert.ok(x.grain.core > 5000, k + ' 반바지 안쪽 ' + x.grain.core + ' px');
        assert.ok(x.grain.dev <= 3.0, k + ' 반바지 점박이 결 ' + x.grain.dev.toFixed(2) + ' (≤ 3.0, 깨끗한 md 수준)');
      }
    }
  });
});

/* ------------------------------------------------------------------ 3. 시합 화면 #fme cross 반전 예외 */
test('v9.57-3 시합 #fme: cross 레이어만 반전 없음(원화가 이미 오른쪽) · 잽·위빙 레이어는 반전 유지 · cross 원화 = cross-t1-md', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const info = await layers(p);
    assert.equal(info.lays.length, 4, '4포즈 레이어');
    const by = Object.fromEntries(info.lays.map(l => [l.pose, l]));
    assert.equal(by.cross.flip, false, 'cross 레이어에 .f(scaleX(-1)) 없음');
    assert.equal(by.jab.flip, true, 'jab 레이어는 반전(.f)');
    assert.equal(by.weave.flip, true, 'weave(t1) 레이어는 반전(.f)');
    assert.equal(by.guard.flip, false, 'guard 는 원래 오른쪽');
    assert.equal(by.cross.src, 'assets/v932/cross-t1-md.webp', 'cross 원화 = v2');
    assert.equal(by.jab.src, 'assets/v932/jab-t1-md.webp');

    for (const pose of POSES) {
      await setPose(p, pose);
      const st = await layers(p);
      assert.equal(st.pose, pose, '포즈 = ' + pose);
      const l = st.lays.find(x => x.pose === pose);
      if (pose === 'cross') {
        assert.equal(l.flip, false, 'cross 표시 중 레이어 비반전');
        assert.equal(l.transform, 'none', 'cross 레이어에 scaleX(-1) 없음: ' + l.transform);
        assert.equal(l.imgTransform, 'none', 'cross img.bs 변환 없음: ' + l.imgTransform);
        assert.equal(st.act, 'hook', 'cross = data-act hook');
      } else if (pose === 'jab') {
        assert.equal(l.flip, true, 'jab 표시 중 레이어 반전');
        assert.ok(/matrix\(-1/.test(l.transform), 'jab 레이어는 scaleX(-1): ' + l.transform);
      } else if (pose === 'weave') {
        assert.equal(l.flip, true, 'weave(t1) 표시 중 레이어 반전');
        assert.ok(/matrix\(-1/.test(l.transform), 'weave(t1) 레이어는 scaleX(-1): ' + l.transform);
      } else {
        assert.equal(l.transform, 'none', 'guard 레이어 변환 없음: ' + l.transform);
      }
    }
    /* 옛 v932-rig 폴백(.v932-fig)도 cross 만 반전 없음 — 포즈 폴러가 guard 로 되돌린 뒤 한 번에 읽는다 */
    const legacy = await p.evaluate(async () => {
      V96.duckOn = false; V96.R.me.weaveT = 0; V96.R.me.punch = null;
      await new Promise(r => setTimeout(r, 140));
      const out = {};
      for (const pose of ['jab', 'cross', 'weave']) {
        V932.setMeSprite(pose);
        const fig = document.querySelector('#fme .v932-rig .v932-fig');
        out[pose] = fig ? { pose: fig.closest('.v932-rig').getAttribute('data-v932-pose'), tr: getComputedStyle(fig).transform } : null;
      }
      V932.setMeSprite('guard');
      return out;
    });
    assert.equal(legacy.cross.pose, 'cross'); assert.equal(legacy.cross.tr, 'none', '옛 폴백 cross 도 반전 없음: ' + legacy.cross.tr);
    assert.equal(legacy.jab.pose, 'jab'); assert.ok(/matrix\(-1/.test(legacy.jab.tr), '옛 폴백 jab 는 반전: ' + legacy.jab.tr);
    assert.equal(legacy.weave.pose, 'weave'); assert.ok(/matrix\(-1/.test(legacy.weave.tr), '옛 폴백 weave(t1) 는 반전: ' + legacy.weave.tr);

    /* 상대 칸은 통째로 반전 유지 (상대 주먹은 왼쪽으로) */
    const op = await layers(p);
    assert.ok(/matrix\(-1/.test(op.opTransform), '#fopp 통째 반전 유지: ' + op.opTransform);
    await p.evaluate(() => { V96.duckOn = false; V96.R.me.weaveT = 0; V96.R.me.punch = null; });
  });
});

/* ------------------------------------------------------------------ 4. 실제 펀치 방향 · 잽/크로스 구분 */
test('v9.57-4 시합: 크로스(훅) 글러브 끝이 오른쪽 상대로 뻗는다 · 잽과 다른 원화 · v956cross 런지 연출 유지', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const snap = async (cmd) => {
      await p.evaluate(() => { const R = V96.R; R.me.x = 40; R.op.x = 62; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0; R.op.windup = null; M.stamina = 100; M.oppHp = M.myHp = 90; });
      await p.evaluate(c => V96.api.punch(c), cmd);
      await p.waitForFunction(c => document.querySelector('#fme .v940-rig').dataset.act === c, cmd, { polling: 'raf' });
      await p.waitForTimeout(60);
      const f = await fist(p, 'fme');
      const anim = await p.evaluate(() => getComputedStyle(document.querySelector('#fme .v940-rig .bd')).animationName);
      await p.waitForTimeout(560);
      return Object.assign(f, { anim });
    };
    const jab = await snap('jab'), cross = await snap('hook');
    assert.equal(jab.pose, 'jab'); assert.equal(cross.pose, 'cross');
    assert.equal(jab.anim, 'v956jab', '잽 = v956jab');
    assert.equal(cross.anim, 'v956cross', '크로스 = v956cross 런지');
    assert.ok(jab.tip > jab.foot + 30, '잽 주먹이 상대 쪽: ' + JSON.stringify(jab));
    assert.ok(cross.tip > cross.foot + 30, '크로스 주먹이 상대 쪽: ' + JSON.stringify(cross));
    assert.ok(jab.tip > jab.foot + 30, '잽 주먹도 상대 쪽: ' + JSON.stringify(jab));
    assert.ok(Math.abs(cross.tip - jab.tip) < 20, '크로스·잽 도달 거리 비슷: ' + jab.tip.toFixed(1) + ' / ' + cross.tip.toFixed(1));
    assert.notEqual(cross.src, jab.src, '서로 다른 원화');
    await p.evaluate(() => { V96.duckOn = false; });
  });
});

/* ------------------------------------------------------------------ 5. lt·dk·t2 에서도 cross 반전 없음 */
test('v9.57-5 3피부톤(lt·dk) · 의상 t2(파란 유니폼): cross 레이어 비반전 · 톤/의상별 cross 원화 · 새 저장 키 0', async () => {
  for (const [skin, tone] of [[0, 'lt'], [2, 'dk']]) {
    await withGame(async (p) => {
      await createCharacter(p, { birth: { dec: 6 } });
      const k0 = await p.evaluate(() => Object.keys(localStorage).sort());
      await startFight(p, { skin, hair: 3, eyes: 1 }, 'robe0');
      await setPose(p, 'cross');
      const st = await layers(p);
      const l = st.lays.find(x => x.pose === 'cross');
      assert.equal(l.src, 'assets/v932/cross-t1-' + tone + '.webp', tone + ' cross 원화');
      assert.equal(l.flip, false, tone + ' cross 비반전');
      assert.equal(l.transform, 'none', tone + ' cross scaleX(-1) 없음');
      const geo = await p.evaluate(() => { const i = document.querySelector('#fme .v940-rig .lay[data-p="cross"] img.bs'); return [i.naturalWidth, i.naturalHeight]; });
      assert.deepEqual(geo, [415, 600], tone + ' 415×600');
      const k1 = await p.evaluate(() => Object.keys(localStorage).sort());
      assert.deepEqual(k1, k0, tone + ' 새 저장 키 없음');
      assert.deepEqual(k1.filter(k => /v957/i.test(k)), [], tone + ' v957 키 없음');
      await p.evaluate(() => { V96.duckOn = false; V96.R.me.weaveT = 0; V96.R.me.punch = null; });
    });
  }
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 1, eyes: 1 }, 'robe1');   /* t2 파란 유니폼 */
    await setPose(p, 'cross');
    const st = await layers(p);
    const l = st.lays.find(x => x.pose === 'cross');
    assert.equal(l.src, 'assets/v932/cross-t2-md.webp', 't2 cross 원화');
    assert.equal(l.flip, false, 't2 cross 비반전');
    assert.equal(l.transform, 'none', 't2 cross scaleX(-1) 없음');
    const wv = st.lays.find(x => x.pose === 'weave');
    assert.equal(wv.flip, false, 't2 weave 원화는 원래 오른쪽 → facesLeft 규칙대로 반전 없음');
    await p.evaluate(() => { V96.duckOn = false; V96.R.me.weaveT = 0; V96.R.me.punch = null; });
  });
});
