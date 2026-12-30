// v9.56 — 대화창 「나」 흉상 = v9.33 프로필 아바타 크롭 · 시합 4포즈 = v9.32 헤드 파츠 통일
//   ① tools/v956.* ≡ index.html V956 블록(V955 바로 뒤 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 20KB)
//   ② 에셋: assets/v956/mask-{pose}-{base}.webp 12장(포즈 4 × 의상 base·t1·t2 · 415×600 · 합계 ≤ 25KB)
//   ③ 시합 4포즈(v940): 포즈 스프라이트에 마스크(옛 머리 가림) + 바로 아래층에 head-{tone}-h{h}-e{e}.webp 오버레이
//      — 헤어 5·눈매 2·피부톤 3 반영, lt/dk 머리카락 점박이 노이즈 가림, base 손·t1/t2 글러브 보호
//   ④ 대화창 「나」 흉상: v9.33 프로필 아바타 크롭(추가 용량 0B) · 아바타 변경 즉시 반영 · 표정 라벨/기호 유지
//   ⑤ 로비 좌상단 아바타·프로필 탭(v9.33) 변경 0 · 콘솔/페이지/404 에러 0 · 새 저장 키 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const POSES = ['guard', 'jab', 'cross', 'weave'];
const BASES = ['base', 't1', 't2'];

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
      const bs = l.querySelector('img.bs'), hd = l.querySelector('img.v956-head');
      const cs = hd ? getComputedStyle(hd) : null;
      const org = cs ? cs.transformOrigin.split(' ').map(parseFloat) : [0, 0];
      return {
        pose: l.getAttribute('data-p'), flip: l.classList.contains('f'),
        bsSrc: bs ? bs.getAttribute('src') : '', mask: bs ? bs.style.getPropertyValue('mask-image') : '',
        maskAttr: bs ? bs.getAttribute('data-v956-mask') : '',
        hdBefore: !!(hd && bs && hd.nextElementSibling === bs), hdAfterBs: !!(hd && bs && bs.nextElementSibling === hd),
        wr: !!l.querySelector('img.wr'), ht: !!l.querySelector('img.ht'),
        head: hd ? { src: hd.getAttribute('src'), pose: hd.getAttribute('data-v956-pose'), base: hd.getAttribute('data-v956-base'), tf: cs.transform, origin: cs.transformOrigin,
          ox: hd && hd.offsetWidth ? org[0] / hd.offsetWidth : 0, oy: hd && hd.offsetHeight ? org[1] / hd.offsetHeight : 0, vis: cs.visibility, disp: cs.display } : null
      };
    });
    return {
      pose: rig.getAttribute('data-pose'), act: rig.getAttribute('data-act'), base: rig.getAttribute('data-v956-base'),
      tone: rig.getAttribute('data-v956-tone'), hair: rig.getAttribute('data-v956-hair'), eyes: rig.getAttribute('data-v956-eyes'),
      key: rig.getAttribute('data-v956-key'), lays, heads: rig.querySelectorAll('img.v956-head').length
    };
  });
}

/* ------------------------------------------------------------------ 0. 블록 · 에셋 */
test('v9.56-0 삽입: V955 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 20KB · 마스크 12장 ≤ 25KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V955E -->\s*<!-- V956S -->/);
  assert.equal(s.split('<!-- V956S -->').length, 2);
  assert.match(s, /<!-- V956E -->\s*<\/body>/);
  const b = s.slice(s.indexOf('<!-- V956S -->'), s.indexOf('<!-- V956E -->'));
  assert.ok(b.includes(readFileSync('tools/v956.js', 'utf8')), 'JS 임베드가 최신 (python3 tools/v956-embed.py)');
  assert.ok(b.includes(readFileSync('tools/v956.css', 'utf8')), 'CSS 임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const added = Buffer.byteLength(b, 'utf8') + 2;
  assert.ok(added <= 20 * 1024, '추가 용량 ' + added);
  execFileSync('python3', ['tools/v956-embed.py', '--check']);
  const js = readFileSync('tools/v956.js', 'utf8');
  assert.ok(js.includes('W.V956'), 'V956 전역');
  assert.ok(js.includes("var MASK_DIR = 'assets/v956/'"), '마스크 경로');
  for (const p of POSES) for (const o of BASES) assert.ok(js.includes("'" + p + '|' + o + "'"), 'FIT ' + p + '|' + o);

  /* 마스크 12장(포즈 4 × 의상 base·t1·t2) — 415×600 WebP, 합계 25KB 이하 */
  const dir = 'assets/v956';
  const files = readdirSync(dir).sort();
  assert.equal(files.length, 12, 'v956 마스크는 12장만');
  let total = 0;
  for (const p of POSES) for (const o of BASES) {
    const f = 'mask-' + p + '-' + o + '.webp';
    assert.ok(files.includes(f), f + ' 존재');
    const buf = readFileSync(dir + '/' + f);
    assert.equal(buf.slice(0, 4).toString(), 'RIFF', f + ' RIFF');
    assert.equal(buf.slice(8, 12).toString(), 'WEBP', f + ' WEBP');
    total += statSync(dir + '/' + f).size;
  }
  assert.ok(total <= 25 * 1024, '마스크 합계 ≤ 25KB: ' + total);
  /* v9.56 은 새 파일만 — v932-parts 는 36장 그대로(v949) */
  assert.equal(readdirSync('assets/v932-parts').length, 36, 'v932-parts 36장 유지');
});

/* ------------------------------------------------------------------ 1. 마스크 픽셀 */
test('v9.56-1 마스크: 구워진 옛 머리는 가리고(alpha 0) · 손·글러브·몸통은 남긴다(alpha 255) · lt/dk 점박이 노이즈도 같은 마스크로 가림', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(async ({ POSES, BASES }) => {
      async function load(url) {
        const im = new Image(); im.src = url;
        await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        return { w: im.naturalWidth, h: im.naturalHeight, d: x.getImageData(0, 0, c.width, c.height).data };
      }
      const out = { sizes: {}, a: {} };
      for (const p of POSES) for (const b of BASES) {
        const im = await load('assets/v956/mask-' + p + '-' + b + '.webp');
        out.sizes[p + '|' + b] = [im.w, im.h];
        const at = (x, y) => im.d[(y * im.w + x) * 4 + 3];
        out.a[p + '|' + b] = { hair: at(215, 90), body: at(215, 450), hiddenPct: Math.round([...Array(im.w * im.h).keys()].filter(i => im.d[i * 4 + 3] === 0).length / (im.w * im.h) * 1000) / 10 };
      }
      /* guard base 손(맨손 주먹) vs t1 글러브 자리 */
      const gb = await load('assets/v956/mask-guard-base.webp'), gt = await load('assets/v956/mask-guard-t1.webp');
      const at = (im, x, y) => im.d[(y * im.w + x) * 4 + 3];
      out.fists = { baseL: at(gb, 150, 235), baseR: at(gb, 300, 230), t1L: at(gt, 150, 235), t1R: at(gt, 300, 230) };
      /* lt/dk 스프라이트의 머리카락 점박이 위치도 같은 마스크로 가려진다 (마스크는 톤 공통) */
      const hd = await load('assets/v932/guard-t1-lt.webp');
      out.sameMaskForTones = hd.w === 415 && at(gb, 215, 90) === 0 && at(gt, 215, 90) === 0;
      return out;
    }, { POSES, BASES });
    for (const p of POSES) for (const b of BASES) {
      assert.deepEqual(r.sizes[p + '|' + b], [415, 600], p + '|' + b + ' 415×600');
      assert.ok(r.a[p + '|' + b].body === 255, p + '|' + b + ' 몸통은 남는다');
      assert.ok(r.a[p + '|' + b].hiddenPct > 8 && r.a[p + '|' + b].hiddenPct < 25, p + '|' + b + ' 가림 비율 ' + r.a[p + '|' + b].hiddenPct);
    }
    /* guard/jab/cross 는 옛 머리 중심(215,90)이 가려진다 · weave 는 머리가 아래(옛 머리 y≈100~)라 그 점은 배경 */
    for (const p of ['guard', 'jab', 'cross']) for (const b of BASES) assert.equal(r.a[p + '|' + b].hair, 0, p + '|' + b + ' 옛 머리 가림');
    assert.deepEqual(r.fists, { baseL: 255, baseR: 255, t1L: 255, t1R: 255 }, 'base 맨손 주먹·t1 글러브는 가리지 않는다');
    assert.equal(r.sameMaskForTones, true);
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

/* ------------------------------------------------------------------ 5. 시합 4포즈 (md·h4·e0) */
test('v9.56-5 시합 4포즈(t1·md·h4·e0): 레이어마다 마스크 + 헤드 파츠가 바로 아래층 · 포즈별 변환 · 앞의 글러브 보호', async () => {
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const info = await fightInfo(p);
    assert.equal(info.base, 't1', '기본 후드(t1)');
    assert.equal(info.tone, 'md'); assert.equal(info.hair, '4'); assert.equal(info.eyes, '0');
    assert.equal(info.key, 't1|md|4|0');
    assert.equal(info.heads, 4, '4포즈 레이어마다 헤드 파츠 1장');
    for (const l of info.lays) {
      assert.ok(l.head, l.pose + ' 헤드 오버레이');
      assert.equal(l.head.src, 'assets/v932-parts/head-md-h4-e0.webp', l.pose + ' 헤드 파츠 = md·h4·e0');
      assert.equal(l.head.pose, l.pose);
      assert.equal(l.head.base, 't1');
      assert.ok(Math.abs(l.head.ox - 0.5) < 0.005 && Math.abs(l.head.oy - 110 / 224) < 0.005, l.pose + ' 회전 중심 = 헤드 (120.5,110) ' + l.head.ox + ',' + l.head.oy);
      assert.equal(l.hdBefore, true, l.pose + ' 헤드가 스프라이트보다 먼저(아래층) — 글러브·맨손이 앞에 남는다');
      assert.equal(l.hdAfterBs, false);
      assert.ok(l.mask.includes('assets/v956/mask-' + l.pose + '-t1.webp'), l.pose + ' 마스크 = mask-' + l.pose + '-t1');
      assert.equal(l.maskAttr, l.pose + '-t1');
      assert.ok(l.bsSrc.includes(l.pose + '-t1-md.webp'), l.pose + ' 스프라이트 src 그대로');
    }
    /* 포즈별 변환은 서로 다르다 (guard 평행이동 · jab/cross 회전 · weave 큰 이동) */
    const tfs = Object.fromEntries(info.lays.map(l => [l.pose, l.head.tf]));
    assert.notEqual(tfs.jab, tfs.guard); assert.notEqual(tfs.cross, tfs.jab); assert.notEqual(tfs.weave, tfs.cross);
    assert.match(tfs.guard, /^matrix\(1, 0, 0, 1,/, 'guard = 회전 없는 평행이동');

    /* 실제 포즈 전환 — 보이는 레이어의 헤드만 visible, 나머지는 hidden */
    for (const pose of POSES) {
      await setPose(p, pose);
      const st = await p.evaluate(() => {
        const rig = document.querySelector('#fme .v940-rig');
        const vis = [...rig.querySelectorAll('.lay[data-p]')].map(l => ({ p: l.getAttribute('data-p'), lv: getComputedStyle(l).visibility, hv: l.querySelector('img.v956-head') ? getComputedStyle(l.querySelector('img.v956-head')).visibility : '', bv: l.querySelector('img.bs') ? getComputedStyle(l.querySelector('img.bs')).visibility : '' }));
        return { pose: rig.getAttribute('data-pose'), vis };
      });
      assert.equal(st.pose, pose, '포즈 = ' + pose);
      const on = st.vis.filter(x => x.lv === 'visible');
      assert.equal(on.length, 1, pose + ' 레이어 1장만 보임');
      assert.equal(on[0].p, pose);
      assert.equal(on[0].hv, 'visible', pose + ' 헤드 보임');
      assert.equal(on[0].bv, 'visible', pose + ' 스프라이트 보임');
      for (const off of st.vis.filter(x => x.lv !== 'visible')) assert.equal(off.hv, 'hidden', pose + ' 안 보이는 레이어 헤드도 hidden');
    }
    await p.evaluate(() => { V96.duckOn = false; });
  });
});

/* ------------------------------------------------------------------ 6. 3피부톤 · 헤어 · 눈매 / lt·dk 노이즈 가림 */
test('v9.56-6 3피부톤(lt·dk) × 헤어·눈매: 헤드 파츠가 피부톤·헤어·눈매대로 바뀌고 lt/dk 스프라이트에 같은 마스크가 걸린다', async () => {
  for (const [skin, tone, hair, eyes] of [[0, 'lt', 3, 1], [2, 'dk', 2, 0]]) {
    await withGame(async (p) => {
      await createCharacter(p, { birth: { dec: 6 } });
      await startFight(p, { skin, hair, eyes }, 'robe0');
      const info = await fightInfo(p);
      assert.equal(info.tone, tone); assert.equal(info.hair, String(hair)); assert.equal(info.eyes, String(eyes));
      assert.equal(info.key, 't1|' + tone + '|' + hair + '|' + eyes);
      for (const l of info.lays) {
        assert.equal(l.head.src, 'assets/v932-parts/head-' + tone + '-h' + hair + '-e' + eyes + '.webp', tone + ' 헤드');
        assert.ok(l.mask.includes('assets/v956/mask-' + l.pose + '-t1.webp'), tone + ' 마스크(톤 공통)');
        assert.ok(l.bsSrc.includes(l.pose + '-t1-' + tone + '.webp'), tone + ' 스프라이트 = ' + tone);
      }
      /* lt/dk 스프라이트에서 옛 머리(점박이 노이즈가 있던 머리카락)는 마스크로 가려져 화면에 안 나온다 */
      const r = await p.evaluate(async () => {
        const bs = document.querySelector('#fme .v940-rig .lay[data-p="guard"] img.bs');
        const hd = document.querySelector('#fme .v940-rig .lay[data-p="guard"] img.v956-head');
        const m = /url\("([^"]+)"\)/.exec(bs.style.getPropertyValue('mask-image'));
        const im = new Image(); im.src = m ? m[1] : ''; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        const bsVis = getComputedStyle(bs).visibility, hdVis = getComputedStyle(hd).visibility;
        const cr = bs.getBoundingClientRect(), hr = hd.getBoundingClientRect();
        return { maskW: im.naturalWidth, maskH: im.naturalHeight, hairAlpha: d[(90 * im.naturalWidth + 215) * 4 + 3], bodyAlpha: d[(450 * im.naturalWidth + 215) * 4 + 3],
          bsVis, hdVis, maskSize: bs.style.getPropertyValue('mask-size'), insideRig: hr.left >= cr.left - 2 && hr.right <= cr.right + 2 && hr.top >= cr.top - 2 && hr.bottom <= cr.bottom + 2 };
      });
      assert.deepEqual([r.maskW, r.maskH], [415, 600], tone + ' 마스크 로드');
      assert.deepEqual([r.bsVis, r.hdVis], ['visible', 'visible']);
      assert.equal(r.hairAlpha, 0, tone + ' 옛 머리카락 = 마스크로 가림(노이즈 안 보임)');
      assert.equal(r.bodyAlpha, 255, tone + ' 몸통은 보임');
      assert.equal(r.maskSize, '100% 100%');
      assert.equal(r.insideRig, true, tone + ' 헤드가 파이터 상자 안');
    });
  }
});

/* ------------------------------------------------------------------ 7. 의상 base·t1·t2 (+ 덧입기 의상은 t2) */
test('v9.56-7 의상 3종: base→base 마스크·변환 / robe1(t2)→t2 마스크·회전 / 포즈 원화 없는 의상(robe2=t3)은 t2 + 덧입기', async () => {
  /* t2(navy) — robe1 */
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 1, eyes: 1 }, 'robe1');
    const info = await fightInfo(p);
    assert.equal(info.base, 't2', 'robe1 = t2(navy) 포즈 원화');
    for (const l of info.lays) {
      assert.ok(l.head.src.endsWith('head-md-h1-e1.webp'));
      assert.ok(l.mask.includes('assets/v956/mask-' + l.pose + '-t2.webp'), l.pose + ' t2 마스크');
      assert.ok(l.bsSrc.includes(l.pose + '-t2-md.webp'), l.pose + ' t2 스프라이트');
      assert.equal(l.hdBefore, true);
    }
    const tfs = Object.fromEntries(info.lays.map(l => [l.pose, l.head.tf]));
    /* weave t2 는 머리가 오른쪽(+100px)으로 크게 이동 → t1 weave 와 다른 회전·이동 */
    assert.match(tfs.weave, /^matrix\(0\.9/, 'weave t2 회전(-19.2°) 포함 행렬');
    assert.notEqual(tfs.guard, tfs.jab);
  });
  /* t3(robe2) — 포즈 원화 없음 → t2 원화 + 덧입기(wr) */
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe2');
    const info = await fightInfo(p);
    assert.equal(info.base, 't2', 't3 = t2 원화 + 덧입기');
    for (const l of info.lays) {
      assert.ok(l.mask.includes('assets/v956/mask-' + l.pose + '-t2.webp'), l.pose + ' t2 마스크');
      assert.ok(l.bsSrc.includes(l.pose + '-t2-md.webp'));
      assert.equal(l.wr, true, l.pose + ' 덧입기 레이어 있음');
      assert.equal(l.hdBefore, true, l.pose + ' 헤드가 스프라이트 아래(덧입기보다 아래)');
      const order = await p.evaluate(pose => {
        const lay = document.querySelector('#fme .v940-rig .lay[data-p="' + pose + '"]');
        return [...lay.children].map(e => e.tagName + '.' + e.className);
      }, l.pose);
      assert.equal(order[0].includes('v956-head'), true, l.pose + ' 첫 자식 = 헤드');
      assert.ok(order.indexOf('IMG.bs') === 1, l.pose + ' 둘째 = 스프라이트');
      assert.ok(order.indexOf('IMG.wr') === 2, l.pose + ' 셋째 = 덧입기(헤드 위)');
    }
  });
  /* base 의상 — 로직(기본 바디 outfit) 확인: rig 가 base 의상이면 base 마스크·base 변환 규칙 */
  await withGame(async (p) => {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const r = await p.evaluate(() => {
      const host = document.querySelector('#fme .rig.art');
      host.setAttribute('data-v932-outfit', 'base');
      const rig = document.querySelector('#fme .v940-rig');
      rig.setAttribute('data-v956-key', '');
      V956.decorateFight();
      const bs = rig.querySelector('.lay[data-p="guard"] img.bs'), hd = rig.querySelector('.lay[data-p="guard"] img.v956-head');
      return { base: rig.getAttribute('data-v956-base'), mask: bs.style.getPropertyValue('mask-image'), maskAttr: bs.getAttribute('data-v956-mask'), hdBase: hd.getAttribute('data-v956-base'), tf: getComputedStyle(hd).transform,
        baseOf: { t1: V956.baseOf('t1'), base: V956.baseOf('base'), t2: V956.baseOf('t2'), t3: V956.baseOf('t3'), s4: V956.baseOf('s4') } };
    });
    assert.equal(r.base, 'base');
    assert.ok(r.mask.includes('assets/v956/mask-guard-base.webp'), 'base 의상 → base 마스크(맨손 보호)');
    assert.equal(r.maskAttr, 'guard-base');
    assert.equal(r.hdBase, 'base');
    assert.match(r.tf, /^matrix\(1, 0, 0, 1,/, 'guard base = 평행이동');
    assert.deepEqual(r.baseOf, { t1: 't1', base: 'base', t2: 't2', t3: 't2', s4: 't2' }, '포즈 원화 없는 의상은 t2 좌표');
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
