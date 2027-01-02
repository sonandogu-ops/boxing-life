// v9.56 — 대화창 「나」 흉상 = v9.33 프로필 아바타 크롭 · 시합 4포즈 lt·dk 머리카락 노이즈 제거(원화 클리닝)
//   ① tools/v956.* ≡ index.html V956 블록(V955 바로 뒤 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 20KB)
//   ② 시합 4포즈는 v9.32 원본 일체형 스프라이트 그대로 — 마스크(assets/v956)·헤드 오버레이(v956-head)·decorateFight 없음
//   ③ lt/dk 스프라이트 18장(guard·jab·weave × base·t1·t2)은 머리카락이 md 스프라이트와 같다(점박이 노이즈 제거) · 실루엣(알파) 동일
//      (v9.57 에서 cross 9장은 CROSS v2 우측 파워 스트레이트로 교체 — tests/e2e/v957.test.mjs 가 검사)
//   ④ 대화창 「나」 흉상: v9.33 프로필 아바타 크롭(추가 용량 0B) · 아바타 변경 즉시 반영 · 표정 라벨/기호 유지
//   ⑤ 잽(v956jab 스냅 .24s) vs 크로스(v956cross 런지 .42s) 연출 구분
//   ⑥ 로비 좌상단 아바타·프로필 탭(v9.33) 변경 0 · 콘솔/페이지/404 에러 0 · 새 저장 키 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const POSES = ['guard', 'jab', 'cross', 'weave'];
const HAIR_POSES = ['guard', 'jab', 'weave'];   /* v9.57 — cross 9장은 CROSS v2 로 교체되어 v957.test 가 검사 */
const OUTFITS = ['base', 't1', 't2'];

async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}

/* 시합 화면 진입 — v956 smoke 와 같은 경로 (v940 아레나 + v940-on + V96.live) */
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
  await p.waitForTimeout(320);
}
async function fightInfo(p) {
  return p.evaluate(() => {
    const rig = document.querySelector('#fme .v940-rig');
    if (!rig) return null;
    const lays = [...rig.querySelectorAll('.lay[data-p]')].map(l => {
      const bs = l.querySelector('img.bs');
      return {
        pose: l.getAttribute('data-p'), flip: l.classList.contains('f'),
        bsSrc: bs ? bs.getAttribute('src') : '',
        imgs: [...l.querySelectorAll('img')].map(i => i.className || i.tagName),
        heads: l.querySelectorAll('img.v956-head').length,
        mask: bs ? (bs.style.getPropertyValue('mask-image') || bs.style.getPropertyValue('-webkit-mask-image') || '') : '',
        maskAttr: bs ? (bs.getAttribute('data-v956-mask') || '') : '',
        wr: !!l.querySelector('img.wr'), ht: !!l.querySelector('img.ht')
      };
    });
    return {
      pose: rig.getAttribute('data-pose'), act: rig.getAttribute('data-act'),
      v956Attrs: [...rig.attributes].map(a => a.name).filter(n => n.indexOf('data-v956') === 0),
      lays, heads: rig.querySelectorAll('img.v956-head').length,
      docHeads: document.querySelectorAll('.v956-head').length,
      opHeads: document.querySelectorAll('#fop .v956-head').length,
      opMasks: [...document.querySelectorAll('#fop img.bs')].filter(i => i.style.getPropertyValue('mask-image') || i.style.getPropertyValue('-webkit-mask-image')).length
    };
  });
}

/* ------------------------------------------------------------------ 0. 블록 · 에셋 */
test('v9.56-0 삽입: V955 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 20KB · 마스크/헤드 오버레이 코드 0', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V955E -->\s*<!-- V956S -->/);
  assert.equal(s.split('<!-- V956S -->').length, 2);
  assert.match(s, /<!-- V956E -->\s*(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V956S -->'), s.indexOf('<!-- V956E -->'));
  assert.ok(b.includes(readFileSync('tools/v956.js', 'utf8')), 'JS 임베드가 최신 (python3 tools/v956-embed.py)');
  assert.ok(b.includes(readFileSync('tools/v956.css', 'utf8')), 'CSS 임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const added = Buffer.byteLength(b, 'utf8') + 2;
  assert.ok(added <= 20 * 1024, '추가 용량 ' + added);
  execFileSync('python3', ['tools/v956-embed.py', '--check']);

  const js = readFileSync('tools/v956.js', 'utf8');
  const css = readFileSync('tools/v956.css', 'utf8');
  assert.ok(js.includes('W.V956'), 'V956 전역');
  assert.ok(js.includes("ver: '9.56.0'"), '버전 9.56.0');
  /* 시합 헤드 오버레이·마스크 제거 — v9.32 원본 일체형 스프라이트 그대로 */
  for (const [name, t] of [['v956.js', js], ['v956.css', css], ['index.html V956', b]]) {
    assert.doesNotMatch(t, /v956-head|MASK_DIR|assets\/v956|mask-\{|maskUrl|decorateFight|data-v956-base|data-v956-tone|data-v956-hair|data-v956-eyes|v956\.head/, name + ' 에 마스크/헤드 오버레이 코드가 남아 있다');
  }
  assert.equal(existsSync('assets/v956'), false, 'v956 마스크 폴더 없음(12장 삭제)');
  assert.equal(readdirSync('assets/v932-parts').length, 36, 'v932-parts 36장 유지(v949)');
  /* 잽·크로스 연출 구분은 유지 */
  assert.ok(css.includes('@keyframes v956jab') && css.includes('.24s'), 'v956jab 스냅 .24s');
  assert.ok(css.includes('@keyframes v956cross') && css.includes('.42s'), 'v956cross 런지 .42s');
  assert.ok(readdirSync('tools').includes('v956-hair-clean.py'), '머리카락 클리닝 도구');
});

/* ------------------------------------------------------------------ 1. lt·dk 머리카락 노이즈 제거 (원화 자체) */
test('v9.56-1 lt·dk 스프라이트 18장(guard·jab·weave): 머리카락이 md 와 같다(점박이 노이즈 0) · 실루엣(알파) 픽셀 동일 · 피부·얼굴은 md 와 다른 그대로', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(async ({ POSES, OUTFITS }) => {
      async function load(url) {
        const im = new Image(); im.src = url; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
      }
      /* md 스프라이트의 머리카락 덩어리 — 맨 꼭대기와 이어진 저채도 어두운 픽셀(8-연결) 중 가장 큰 덩어리 */
      function hairMask(md) {
        const { w, h, d } = md, n = w * h;
        const cand = new Uint8Array(n), seen = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3];
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (a > 200 && mx - mn < 30 && mx < 185) cand[i] = 1;
        }
        let ty = -1;
        for (let y = 0; y < h && ty < 0; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 200) { ty = y; break; }
        let best = [];
        const stack = [];
        for (let x = 0; x < w; x++) {
          const s0 = ty * w + x; if (!cand[s0] || seen[s0]) continue;
          seen[s0] = 1; stack.push(s0);
          const comp = [];
          while (stack.length) {
            const k = stack.pop(); comp.push(k);
            const kx = k % w, ky = (k - kx) / w;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue;
              const nx = kx + dx, ny = ky + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const ni = ny * w + nx;
              if (cand[ni] && !seen[ni]) { seen[ni] = 1; stack.push(ni); }
            }
          }
          if (comp.length > best.length) best = comp;
        }
        return best;
      }
      const out = {};
      for (const pose of POSES) for (const o of OUTFITS) {
        const md = await load('assets/v932/' + pose + '-' + o + '-md.webp');
        const idx = hairMask(md);
        for (const tone of ['lt', 'dk']) {
          const t = await load('assets/v932/' + pose + '-' + o + '-' + tone + '.webp');
          const key = pose + '|' + o + '|' + tone;
          let alphaSame = t.w === md.w && t.h === md.h;
          if (alphaSame) for (let i = 0; i < t.w * t.h; i++) if (t.d[i * 4 + 3] !== md.d[i * 4 + 3]) { alphaSame = false; break; }
          const diffs = []; let sum = 0;
          for (const i of idx) {
            const dr = Math.abs(t.d[i * 4] - md.d[i * 4]), dg = Math.abs(t.d[i * 4 + 1] - md.d[i * 4 + 1]), db = Math.abs(t.d[i * 4 + 2] - md.d[i * 4 + 2]);
            const m = Math.max(dr, dg, db);
            diffs.push(m); sum += (dr + dg + db) / 3;
          }
          diffs.sort((a, b) => a - b);
          /* 피부 색은 톤마다 달라야 한다 (lt = 밝게, dk = 구릿빛) — 머리카락만 md 로 맞췄는지 확인하는 대조값 */
          let skinDiff = 0, skinN = 0;
          for (let i = 0; i < md.w * md.h; i += 7) {
            const a = md.d[i * 4 + 3]; if (a < 250) continue;
            const r0 = md.d[i * 4], g0 = md.d[i * 4 + 1], b0 = md.d[i * 4 + 2];
            if (!(r0 > 150 && g0 > 80 && r0 - b0 > 40)) continue;
            skinDiff += Math.abs(t.d[i * 4] - r0) + Math.abs(t.d[i * 4 + 1] - g0) + Math.abs(t.d[i * 4 + 2] - b0); skinN++;
          }
          out[key] = { w: t.w, h: t.h, n: idx.length, alphaSame, mean: sum / Math.max(1, idx.length),
            p99: diffs[Math.floor(diffs.length * 0.99)] || 0, max: diffs[diffs.length - 1] || 0,
            skinDiff: skinDiff / Math.max(1, skinN) / 3 };
        }
      }
      return out;
    }, { POSES: HAIR_POSES, OUTFITS });
    for (const pose of HAIR_POSES) for (const o of OUTFITS) for (const tone of ['lt', 'dk']) {
      const k = pose + '|' + o + '|' + tone, x = r[k];
      assert.ok(x, k + ' 존재');
      assert.deepEqual([x.w, x.h], [415, 600], k + ' 415×600');
      assert.ok(x.n > 15000, k + ' 머리 마스크 픽셀 ' + x.n);
      assert.equal(x.alphaSame, true, k + ' 실루엣(알파) md 와 픽셀 동일');
      assert.ok(x.mean <= 3.0, k + ' 머리카락 평균 차 ' + x.mean.toFixed(2) + ' (md 기준 ≤ 3)');
      assert.ok(x.p99 <= 12, k + ' 머리카락 p99 차 ' + x.p99.toFixed(1) + ' (≤ 12)');
      assert.ok(x.skinDiff > 8, k + ' 피부는 톤별 색 그대로여야 한다: ' + x.skinDiff.toFixed(1));
    }
  });
});

/* ------------------------------------------------------------------ 2. 로비·프로필 v9.33 그대로 */
test('v9.56-2 로비 좌상단 아바타·프로필 탭(v9.33)은 그대로 — V956 이 건드리지 않는다', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await p.waitForTimeout(300);
    const lobby = await p.evaluate(() => {
      const av = document.querySelector('.v7-av .v933-hud .av img'), fr = document.querySelector('.v7-av .v933-hud .fr');
      const hero = document.querySelector('.v7-hero .rig.art');
      return {
        av: av && av.getAttribute('src'), fr: fr && fr.getAttribute('src'),
        heroFig: hero && (hero.querySelector('.v932-fig') || {}).getAttribute && hero.querySelector('.v932-fig').getAttribute('src'),
        heroHead: hero && (hero.querySelector('.v949-head') || {}).getAttribute && hero.querySelector('.v949-head').getAttribute('src'),
        v956: document.querySelectorAll('.v956-head, .v956-bust').length,
        avatarId: V933.data().avatarId, frameId: V933.data().frameId
      };
    });
    assert.equal(lobby.avatarId, 'base-01-boyish');
    assert.equal(lobby.av, 'assets/v933/avatars/base-01-boyish.webp', '좌상단 아바타 = v9.33 프로필 아바타');
    assert.equal(lobby.fr, 'assets/v933/frames/f01-wood.webp', '좌상단 프레임 = v9.33 프레임');
    assert.match(lobby.heroFig, /assets\/v932\/idle-t1-md\.webp/, '로비 전신 = v9.32 스프라이트 그대로');
    assert.match(lobby.heroHead, /assets\/v932-parts\/head-md-h0-e1\.webp/, '로비 헤드 파츠(v949) 그대로');
    assert.equal(lobby.v956, 0, '로비에는 v956 요소가 없다');

    await p.evaluate(() => { V933.openProfile(); });
    await p.waitForTimeout(500);
    const prof = await p.evaluate(() => {
      const pv = document.querySelector('.v933-preview');
      return { pv: pv && pv.getAttribute('data-v933-preview'), tiles: document.querySelectorAll('.v933-tile').length, tabs: document.querySelectorAll('[data-v933-tab]').length };
    });
    assert.equal(prof.pv, 'base-01-boyish|f01-wood', '프로필 미리보기 = 아바타|프레임');
    assert.equal(prof.tabs, 2, '프로필 탭 2개(아바타·프레임) 그대로');
    assert.ok(prof.tiles >= 6, '기본 아바타 6종 타일 그대로');
    await p.evaluate(() => { try { v7CloseAllScenes && v7CloseAllScenes(); } catch (e) { } closeSheet(); renderHome(); });
    await p.waitForTimeout(300);
  });
});

/* ------------------------------------------------------------------ 3. 대화창 「나」 흉상 */
test('v9.56-3 대화창 「나」 흉상: v9.33 아바타 크롭 · 표정 라벨·기호 유지 · 아바타를 바꾸면 열린 흉상도 즉시 바뀐다', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 5 } });
    await p.waitForTimeout(250);
    await p.evaluate(() => { S.ap = 3; S.injury = 0; S.flags.fast = false; UI.doAction('family'); });
    await p.waitForTimeout(600);
    for (let i = 0; i < 4; i++) {
      const who = await p.evaluate(() => (document.querySelector('.v917-pf') || {}).getAttribute && document.querySelector('.v917-pf').getAttribute('data-who'));
      if (who === 'me') break;
      await p.locator('.v917-box').click({ position: { x: 210, y: 34 } });
      await p.waitForTimeout(300);
    }
    const me = await p.evaluate(() => {
      const pf = document.querySelector('.v917-pf-me');
      const bust = pf && pf.querySelector('.p2-bust');
      const av = bust && bust.querySelector('img.v956-av');
      const r = bust ? bust.getBoundingClientRect() : null, ar = av ? av.getBoundingClientRect() : null;
      const cs = av ? getComputedStyle(av) : null;
      return {
        isMe: !!pf, v956: !!(bust && bust.classList.contains('v956-bust')), oldRig: pf ? pf.querySelectorAll('.p2-rig, .v925-head').length : -1,
        src: av && av.getAttribute('src'), avatarId: bust && bust.getAttribute('data-v956-avatar'), expr: bust && bust.getAttribute('data-p2-expr'),
        emo: (bust && bust.querySelector('.v956-ex') || {}).textContent || '', fit: cs && cs.objectFit, pos: cs && cs.objectPosition,
        box: r ? [Math.round(r.width), Math.round(r.height)] : null, imgBox: ar ? [Math.round(ar.width), Math.round(ar.height)] : null,
        slot: (function () { const sl = pf && pf.closest('.v917-pf-slot'); if (!sl) return null; const sr = sl.getBoundingClientRect(); return [Math.round(sr.width), Math.round(sr.height)]; })(),
        name: (document.querySelector('.v917-name b') || {}).textContent, label: (document.querySelector('#v917ex') || {}).textContent
      };
    });
    assert.ok(me.isMe, '나 차례 흉상 표시');
    assert.equal(me.v956, true, 'v956 아바타 흉상');
    assert.equal(me.oldRig, 0, '옛 v925 고정틀 머리(.p2-rig·.v925-head) 제거');
    assert.equal(me.src, 'assets/v933/avatars/base-01-boyish.webp', '현재 착용 v9.33 아바타');
    assert.equal(me.avatarId, 'base-01-boyish');
    assert.equal(me.expr, 'smile', '표정 data-p2-expr 유지');
    assert.equal(me.emo, '✨', '표정 기호 유지(미소)');
    assert.equal(me.name, '나');
    assert.match(me.label, /내 캐릭터 · 미소/, '표정 라벨 유지');
    assert.equal(me.fit, 'cover', '아바타 크롭(cover)');
    assert.deepEqual(me.slot, [96, 96], '대화창 흉상 자리 96×96');
    assert.equal(me.box[0], me.box[1], '정사각 흉상');
    assert.ok(me.box[0] >= 88 && me.box[0] <= 96, '프레임(테두리 2px) 안 흉상 ' + me.box[0]);
    assert.deepEqual(me.imgBox, me.box, '아바타가 흉상을 꽉 채운다');

    /* 아바타 변경 → 열린 대화 흉상 즉시 반영 (다시 열지 않아도) */
    const eq = await p.evaluate(() => V933.equip('base-02-cool'));
    assert.equal(eq, true, '기본 아바타 교체 성공');
    await p.waitForTimeout(250);
    const after = await p.evaluate(() => {
      const bust = document.querySelector('.v917-pf-me .p2-bust');
      return { src: (bust.querySelector('img.v956-av') || {}).getAttribute('src'), id: bust.getAttribute('data-v956-avatar'), hud: document.querySelector('.v7-av .v933-hud .av img').getAttribute('src') };
    });
    assert.equal(after.src, 'assets/v933/avatars/base-02-cool.webp', '대화 흉상이 새 아바타로 즉시 교체');
    assert.equal(after.id, 'base-02-cool');
    assert.equal(after.hud, 'assets/v933/avatars/base-02-cool.webp', '좌상단 HUD 도 v9.33 원래대로 함께 바뀐다');

    /* P2.bust 직접 호출 — 당황 표정 기호 💦 · data-p2-expr · 아바타 */
    const html = await p.evaluate(() => P2.bust({ expr: 'awkward' }));
    assert.match(html, /class="p2-bust v956-bust"/);
    assert.match(html, /data-p2-expr="awkward"/);
    assert.match(html, /class="v956-av"[^>]*src="assets\/v933\/avatars\/base-02-cool\.webp"/);
    assert.match(html, /💦/);
    assert.doesNotMatch(html, /v925|p2-rig/);
    /* 기본 표정엔 기호 없음 */
    assert.doesNotMatch(await p.evaluate(() => P2.bust({ expr: 'default' })), /v956-ex/);
    /* 되돌리기 */
    await p.evaluate(() => { V933.equip('base-01-boyish'); });
    await p.waitForTimeout(150);
  });
});

/* ------------------------------------------------------------------ 4. v916 캡션·스토리 카드 흉상 승격 */
test('v9.56-4 v916 캡션(52px)·스토리 카드(44px) 흉상도 같은 아바타로 승격 · P2.bust 교체', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await p.waitForTimeout(250);
    const r = await p.evaluate(async () => {
      /* v916 이 지역 bustHTML 로 넣는 옛 .p2-bust 모양 그대로 넣어 observer 승격을 확인 */
      const box = document.createElement('div');
      box.className = 'v916-busts';
      box.innerHTML = '<span class="p2-bust" data-p2-expr="serious"><span class="p2-bust-in"><div class="rig art w2 p2-rig"><div class="art-anim"><span class="v925-head"></span></div></div></span></span>';
      document.body.appendChild(box);
      await new Promise(r => setTimeout(r, 250));
      const el = box.querySelector('.p2-bust');
      const av = el.querySelector('img.v956-av');
      const out = { cls: el.className, expr: el.getAttribute('data-p2-expr'), src: av && av.getAttribute('src'), old: !!el.querySelector('.p2-rig, .v925-head'), emo: !!(el.querySelector('.v956-ex')) };
      box.remove();
      return out;
    });
    assert.match(r.cls, /v956-bust/, 'observer 가 승격');
    assert.equal(r.expr, 'serious', 'data-p2-expr 유지');
    assert.equal(r.src, 'assets/v933/avatars/base-01-boyish.webp');
    assert.equal(r.old, false, '옛 rig 제거');
    assert.equal(r.emo, false, '진지 표정은 기호 없음');
    const pb = await p.evaluate(() => typeof P2.bust === 'function' && /v956-bust/.test(P2.bust({ expr: 'smile' })));
    assert.equal(pb, true, 'P2.bust 교체됨');
  });
});

/* ------------------------------------------------------------------ 5. 시합 4포즈 = 원본 일체형 (덧씌우기·마스크 없음) */
test('v9.56-5 시합 4포즈(t1·md·h4·e0): 원본 스프라이트 한 장씩 — 헤드 오버레이·마스크 없음 · 포즈 전환', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const info = await fightInfo(p);
    assert.equal(info.heads, 0, '#fme 에 img.v956-head 없음');
    assert.equal(info.docHeads, 0, '문서 전체에 v956-head 없음');
    assert.equal(info.opHeads, 0, '상대(#fop)에도 v956-head 없음');
    assert.equal(info.opMasks, 0, '상대 스프라이트에 마스크 없음');
    assert.deepEqual(info.v956Attrs, [], 'rig 에 data-v956-* 속성 없음');
    assert.equal(info.lays.length, 4, '4포즈 레이어');
    for (const l of info.lays) {
      assert.equal(l.heads, 0, l.pose + ' 헤드 오버레이 없음');
      assert.equal(l.mask, '', l.pose + ' 마스크 스타일 없음');
      assert.equal(l.maskAttr, '', l.pose + ' data-v956-mask 없음');
      assert.equal(l.imgs[0], 'bs', l.pose + ' 첫 그림 = 포즈 스프라이트');
      assert.ok(l.bsSrc.includes(l.pose + '-t1-md.webp'), l.pose + ' 스프라이트 = ' + l.pose + '-t1-md');
      assert.equal(l.wr, false, l.pose + ' 덧입기 없음(t1)');
      assert.equal(l.ht, l.pose === 'guard', l.pose + ' 피격 표정은 guard 에만');
    }
    /* 포즈 전환 — 보이는 레이어 1장 · 스프라이트 원본 그대로 */
    for (const pose of POSES) {
      await setPose(p, pose);
      const st = await p.evaluate(() => {
        const rig = document.querySelector('#fme .v940-rig');
        const vis = [...rig.querySelectorAll('.lay[data-p]')].map(l => ({
          p: l.getAttribute('data-p'), lv: getComputedStyle(l).visibility,
          bv: l.querySelector('img.bs') ? getComputedStyle(l.querySelector('img.bs')).visibility : '',
          src: l.querySelector('img.bs') ? l.querySelector('img.bs').getAttribute('src') : '',
          op: l.querySelectorAll('img:not(.bs):not(.wr):not(.ht)').length
        }));
        return { pose: rig.getAttribute('data-pose'), vis };
      });
      assert.equal(st.pose, pose, '포즈 = ' + pose);
      const on = st.vis.filter(x => x.lv === 'visible');
      assert.equal(on.length, 1, pose + ' 레이어 1장만 보임');
      assert.equal(on[0].p, pose);
      assert.equal(on[0].bv, 'visible', pose + ' 스프라이트 보임');
      assert.ok(on[0].src.includes(pose + '-t1-md.webp'), pose + ' 스프라이트가 그 포즈 원본');
      for (const l of st.vis) assert.equal(l.op, 0, l.p + ' 덧그림 요소 없음');
    }
    await p.evaluate(() => { V96.duckOn = false; V96.R.me.weaveT = 0; V96.R.me.punch = null; });
  });
});

/* ------------------------------------------------------------------ 6. 3피부톤 — lt·dk 도 같은 원본 스프라이트(정리된 파일) */
test('v9.56-6 3피부톤(lt·dk): 시합 스프라이트도 톤별 원본(정리된 파일) 그대로 · 오버레이 0', async () => {
  for (const [skin, tone] of [[0, 'lt'], [2, 'dk']]) {
    await withGame(async (p) => {
      await createCharacter(p, { birth: { dec: 6 } });
      await startFight(p, { skin, hair: 3, eyes: 1 }, 'robe0');
      const info = await fightInfo(p);
      assert.equal(info.heads, 0, tone + ' 오버레이 없음');
      assert.deepEqual(info.v956Attrs, [], tone + ' rig 에 data-v956-* 없음');
      for (const l of info.lays) {
        assert.ok(l.bsSrc.includes(l.pose + '-t1-' + tone + '.webp'), tone + ' 스프라이트 = ' + l.pose + '-t1-' + tone);
        assert.equal(l.mask, '', tone + ' 마스크 없음');
      }
      /* 실제로 그려진 그림(가드 레이어)이 망가짐 없이 화면 안에 있다 */
      const geo = await p.evaluate(() => {
        const bs = document.querySelector('#fme .v940-rig .lay[data-p="guard"] img.bs');
        const r = bs.getBoundingClientRect(), rig = document.querySelector('#fme .v940-rig').getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), nw: bs.naturalWidth, nh: bs.naturalHeight, inside: r.left >= rig.left - 4 && r.right <= rig.right + 4 };
      });
      assert.deepEqual([geo.nw, geo.nh], [415, 600], tone + ' 스프라이트 원본 크기');
      assert.ok(geo.w > 40 && geo.h > 60, tone + ' 그려진 크기 ' + geo.w + '×' + geo.h);
      assert.equal(geo.inside, true, tone + ' 파이터 상자 안');
    });
  }
});

/* ------------------------------------------------------------------ 7. 의상 t2 · 덧입기(포즈 원화 없는 의상) */
test('v9.56-7 의상: robe1(t2)=t2 스프라이트 그대로 / robe2(t3)=t2 원화 + 덧입기(wr) · 오버레이 0', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 1, eyes: 1 }, 'robe1');
    const info = await fightInfo(p);
    assert.equal(info.heads, 0, 'robe1 오버레이 없음');
    for (const l of info.lays) {
      assert.ok(l.bsSrc.includes(l.pose + '-t2-md.webp'), l.pose + ' t2 스프라이트');
      assert.equal(l.wr, false, l.pose + ' robe1 은 덧입기 없음');
      assert.equal(l.mask, '', l.pose + ' 마스크 없음');
    }
  });
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe2');
    const info = await fightInfo(p);
    assert.equal(info.heads, 0, 'robe2 오버레이 없음');
    for (const l of info.lays) {
      assert.ok(l.bsSrc.includes(l.pose + '-t2-md.webp'), l.pose + ' t2 원화');
      assert.equal(l.wr, true, l.pose + ' 덧입기 레이어 있음');
      const order = await p.evaluate(pose => {
        const lay = document.querySelector('#fme .v940-rig .lay[data-p="' + pose + '"]');
        return [...lay.children].map(e => e.tagName + '.' + (e.className || ''));
      }, l.pose);
      assert.ok(order[0] === 'IMG.bs', l.pose + ' 첫 자식 = 스프라이트: ' + order.join(' '));
      assert.ok(order.indexOf('IMG.wr') === 1, l.pose + ' 둘째 = 덧입기: ' + order.join(' '));
    }
    /* 포즈 원화가 있는 의상 3종 그대로 */
    const po = await p.evaluate(() => V932.POSE_OUTFITS);
    assert.deepEqual(po, { base: 1, t1: 1, t2: 1 }, '포즈 원화 의상 = base·t1·t2');
  });
});

/* ------------------------------------------------------------------ 8. 잽 vs 크로스 연출 구분 (원화가 거의 같은 t1·t2 대응) */
test('v9.56-8 잽·크로스 구분: 잽 = 가벼운 스냅(v956jab · 제자리) / 크로스 = 몸통 기울임·런지(v956cross · 더 앞·더 기움)', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const snap = async (pose) => {
      await setPose(p, pose);
      await p.waitForTimeout(320);                       /* 애니메이션 끝(잽 .24s · 크로스 .42s) 뒤 */
      return p.evaluate(() => {
        const rig = document.querySelector('#fme .v940-rig'), bd = rig.querySelector('.bd'), cs = getComputedStyle(bd);
        const m = cs.transform.match(/matrix\(([^)]+)\)/);
        const v = m ? m[1].split(',').map(Number) : [1, 0, 0, 1, 0, 0];
        return { pose: rig.getAttribute('data-pose'), act: rig.getAttribute('data-act'), anim: cs.animationName, a: v[0], b: v[1], tx: v[4] };
      });
    };
    const jab = await snap('jab'), cross = await snap('cross');
    assert.equal(jab.anim, 'v956jab', '잽 = v956jab 스냅');
    assert.equal(cross.anim, 'v956cross', '크로스 = v956cross 런지');
    assert.equal(jab.pose, 'jab'); assert.equal(cross.pose, 'cross');
    assert.ok(Math.abs(jab.b) < 0.06, '잽은 거의 안 기운다: ' + jab.b);
    assert.ok(cross.b < -0.08, '크로스는 몸통을 기울인다: ' + cross.b);
    assert.ok(cross.tx >= jab.tx + 8, '크로스가 더 앞으로 나간다: ' + jab.tx + ' → ' + cross.tx);
    assert.ok(cross.a >= 1.015, '크로스는 체중 실려 커진다: ' + cross.a);
    await p.evaluate(() => { V96.duckOn = false; });
  });
});
