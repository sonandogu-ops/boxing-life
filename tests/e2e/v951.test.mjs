// v9.51 — 동적 사운드 · 타격음 · BGM 고도화 (순수 Web Audio 합성 · 외부 라이브러리 0)
//   ① tools/v951.js ≡ index.html V951 블록 (V950 바로 뒤 · 외부주소/저장소/캔버스 없음 · 추가 용량 ≤ 120KB)
//   ② 팔레트·피치 계산: 콤보·텐션에 따라 피치·게인이 오르고 이름마다 레이어가 정의돼 있다
//   ③ 오프라인 렌더(OfflineAudioContext): 전 SFX·BGM 이 실제로 소리를 내고 · 피치 상승·길이가 파형에 나타난다
//   ④ 설정 존중: boxing-life.sound.v1 / boxing-life.bgm.v1 묵음이면 소리를 만들지 않는다 · 새 저장 키 0
//   ⑤ 연결: SFX.play(잽/훅/어퍼/가드/회피/벨/관중/UI) · V922 임팩트(카운터·저스트가드·KO) · 알바 미니게임(v9.50) 전용 SFX
//   ⑥ 적응형 BGM: 로비 → 알바(job) 자동 전환 · 시합 3라운드/저체력 가속 · 승/패 스팅어 · V922 상태 호환
//   ⑦ AudioContext 는 하나만(V922 와 공유) · suspended(iOS) 첫 제스처 resume · 콘솔 에러 0 · 404 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, createCharacter } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn, opts) {
  const g = await openGame(Object.assign({}, phone, opts || {}));
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
async function boot(p) { await createCharacter(p, { birth: { dec: 6 } }); await p.waitForTimeout(200); }

const NAMES = ['jab', 'hook', 'straight', 'upper', 'counter', 'crit', 'guard', 'guardbreak', 'dodge', 'slip', 'ko', 'knockdown',
  'bell', 'bell3', 'crowd', 'finish', 'orderTap', 'orderCombo', 'orderMiss', 'timingDing', 'timingGood', 'timingMiss',
  'sortSwoosh', 'sortMiss', 'register', 'warmChord', 'warmAccept', 'click', 'confirm', 'page', 'unlock', 'coin', 'level', 'win', 'lose', 'door', 'tap'];

/* ------------------------------------------------------------------ 0. 블록 · 용량 · 오프라인 */
test('v9.51-0 삽입: V950 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 120KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V950E -->\s*<!-- V951S -->/);
  assert.equal(s.split('<!-- V951S -->').length, 2);
  assert.match(s, /<!-- V951E -->\s*(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V951S -->'), s.indexOf('<!-- V951E -->'));
  const js = readFileSync('tools/v951.js', 'utf8');
  assert.ok(b.includes(js), '임베드가 최신 (python3 tools/v951-embed.py)');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const added = Buffer.byteLength(b, 'utf8');
  assert.ok(added <= 120 * 1024, 'index.html 추가 용량 ≤ 120KB: ' + added);
  assert.ok(!/three\.js|tone\.js|Tone\.js/i.test(b + js), '외부 오디오 라이브러리를 싣지 않는다');
});

/* ------------------------------------------------------------------ 1. 팔레트 · 피치 계산 */
test('v9.51-1 팔레트: 레이어 구성이 브리프대로 · 콤보·텐션에 피치·게인이 오른다', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate((names) => {
      const D = (n, o) => V951.describe(n, o || {});
      const has = (n, l) => D(n).layers.indexOf(l) >= 0;
      return {
        all: V951.names().slice().sort(), want: names.slice().sort(),
        layers: {
          jab: [has('jab', 'leather-snap'), has('jab', 'knuckle-click'), D('jab').layers.length],
          hook: [has('hook', 'mid-smack'), has('hook', 'sub-thud'), has('hook', 'leather-crack')],
          straight: [has('straight', 'sub-thud'), has('straight', 'air-puff')],
          upper: [has('upper', 'deep-boom'), has('upper', 'heavy-smack')],
          counter: [has('counter', 'sub-drop-boom'), has('counter', 'metallic-crack'), has('counter', 'crowd-gasp'), has('counter', 'crowd-roar')],
          crit: [has('crit', 'sparkle'), has('crit', 'metallic-crack')],
          guard: [has('guard', 'muffled-thud')],
          dodge: [has('dodge', 'air-sweep-up'), has('dodge', 'air-sweep-down')],
          ko: [has('ko', 'deep-bass-drop'), has('ko', 'bell-resonance'), has('ko', 'crowd-roar')],
          bell: [has('bell', 'fm-bell')],
          bell3: [D('bell3').layers.filter(x => x === 'fm-bell').length],
          orderTap: [has('orderTap', 'order-chime')],
          timingDing: [has('timingDing', 'sweet-ding')],
          sortSwoosh: [has('sortSwoosh', 'sort-sweep')],
          register: [has('register', 'register-ching')],
          warmChord: [has('warmChord', 'warm-pad')],
          click: [has('click', 'wood-click')],
          page: [has('page', 'page-up')],
          unlock: [has('unlock', 'chord-swell')]
        },
        p0: D('jab', { combo: 0, tension: 0 }), p6: D('jab', { combo: 6, tension: 0 }),
        p6t: D('jab', { combo: 6, tension: 1 }), p8: D('jab', { combo: 8, tension: 0 }), p99: D('jab', { combo: 99, tension: 0 }),
        o0: D('orderTap', { combo: 0 }), o4: D('orderTap', { combo: 4 }),
        unknown: D('nope')
      };
    }, NAMES);
    assert.deepEqual(r.all, r.want, '팔레트 37종');
    assert.deepEqual(r.layers.jab, [true, true, 3], '잽 = 레더 스냅+너클 클릭+바디 탭');
    assert.deepEqual(r.layers.hook, [true, true, true]);
    assert.deepEqual(r.layers.straight, [true, true]);
    assert.deepEqual(r.layers.upper, [true, true]);
    assert.deepEqual(r.layers.counter, [true, true, true, true]);
    assert.deepEqual(r.layers.crit, [true, true]);
    assert.deepEqual(r.layers.guard, [true]);
    assert.deepEqual(r.layers.dodge, [true, true]);
    assert.deepEqual(r.layers.ko, [true, true, true]);
    assert.deepEqual(r.layers.bell, [true]);
    assert.equal(r.layers.bell3[0], 3, '3링 벨');
    assert.deepEqual(r.layers.orderTap, [true]);
    assert.deepEqual(r.layers.timingDing, [true]);
    assert.deepEqual(r.layers.sortSwoosh, [true]);
    assert.deepEqual(r.layers.register, [true]);
    assert.deepEqual(r.layers.warmChord, [true]);
    assert.deepEqual(r.layers.click, [true]);
    assert.deepEqual(r.layers.page, [true]);
    assert.deepEqual(r.layers.unlock, [true]);
    assert.equal(r.p0.pitch, 1);
    assert.ok(r.p6.pitch > r.p0.pitch && r.p6.gain > r.p0.gain, '콤보 6 → 피치·게인 상승');
    assert.ok(r.p6t.pitch > r.p6.pitch && r.p6t.gain > r.p6.gain, '텐션 1 → 피치·게인 추가 상승');
    assert.equal(r.p99.pitch, r.p8.pitch, '콤보 상한 8');
    assert.ok(r.o4.pitch > r.o0.pitch, '알바 주문 차임도 콤보 피치 상승');
    assert.equal(r.unknown, null);
  });
});

/* ------------------------------------------------------------------ 2. 오프라인 렌더 (실제 파형) */
test('v9.51-2 오프라인 렌더: 37종 SFX 모두 비무음 · KO 가 잽보다 길다 · 콤보 피치가 파형(영교차)에 나타난다 · BGM 4모드+스팅어', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(async (names) => {
      const out = { sfx: {}, quiet: [], loud: [], clipped: [] };
      for (const n of names) {
        const x = await V951.renderOffline(n, {}, undefined);
        out.sfx[n] = { ok: x.ok, peak: x.peak, rms: x.rms, zc: x.zeroCross, frac: x.loudFrac, last: x.lastLoud, why: x.why };
        if (!x.ok) out.quiet.push(n + ':!' + x.why);
        else if (!(x.rms > 0.0015)) out.quiet.push(n + ':' + x.rms);
        if (x.peak > 1.0) out.clipped.push(n + ':' + x.peak);
      }
      out.pitch = {
        order0: (await V951.renderOffline('orderTap', { combo: 0 })).zeroCross,
        order6: (await V951.renderOffline('orderTap', { combo: 6 })).zeroCross,
        jab0: (await V951.renderOffline('jab', { combo: 0, tension: 0 })).zeroCross,
        jab8: (await V951.renderOffline('jab', { combo: 8, tension: 1 })).zeroCross,
        ding0: (await V951.renderOffline('timingDing', { combo: 0 })).zeroCross,
        ding5: (await V951.renderOffline('timingDing', { combo: 5 })).zeroCross
      };
      out.koLast = out.sfx.ko.last; out.jabLast = out.sfx.jab.last;
      out.bgm = {};
      for (const m of ['lobby', 'train', 'job', 'fight', 'victory', 'defeat']) {
        const x = await V951.renderOffline(m, {}, 2.6);
        out.bgm[m] = { ok: x.ok, peak: x.peak, rms: x.rms, zc: x.zeroCross, frac: x.loudFrac };
      }
      const ft = await V951.renderOffline('fight', { tension: 1, combo: 5 }, 2.6);
      out.bgm.fightT = { ok: ft.ok, peak: ft.peak, rms: ft.rms, zc: ft.zeroCross };
      return out;
    }, NAMES);
    assert.deepEqual(r.quiet, [], '비무음 37종: ' + r.quiet.join(','));
    assert.deepEqual(r.clipped, [], '단일 SFX 피크 ≤ 1.0: ' + r.clipped.join(','));
    assert.ok(r.koLast > r.jabLast * 4, 'KO 가 잽보다 훨씬 길게 울린다: ' + r.jabLast + ' → ' + r.koLast);
    assert.ok(r.pitch.order6 > r.pitch.order0 * 1.08, '주문 차임 콤보 피치: ' + r.pitch.order0 + ' → ' + r.pitch.order6);
    assert.ok(r.pitch.jab8 > r.pitch.jab0 * 1.08, '잽 콤보·텐션 피치: ' + r.pitch.jab0 + ' → ' + r.pitch.jab8);
    assert.ok(r.pitch.ding5 > r.pitch.ding0, '타이밍 딩 스트릭 피치: ' + r.pitch.ding0 + ' → ' + r.pitch.ding5);
    for (const m of ['lobby', 'train', 'job', 'fight', 'victory', 'defeat']) {
      assert.equal(r.bgm[m].ok, true, m + ' 렌더 ok');
      assert.ok(r.bgm[m].rms > 0.004, m + ' 비무음 rms=' + r.bgm[m].rms);
      assert.ok(r.bgm[m].peak < 1.0, m + ' 피크 < 1.0: ' + r.bgm[m].peak);
    }
    assert.equal(r.bgm.fightT.ok, true);
    assert.ok(r.bgm.fightT.zc > r.bgm.fight.zc * 1.2, '시합 3라운드·저체력 → 빠르고 밝아진다(영교차 ' + r.bgm.fight.zc + ' → ' + r.bgm.fightT.zc + ')');
    assert.ok(r.bgm.fightT.rms > r.bgm.fight.rms, '고조 시 에너지 상승');
    assert.ok(r.bgm.victory.zc > r.bgm.defeat.zc, '승리 스팅어가 패배보다 밝다');
  });
});

/* ------------------------------------------------------------------ 3. 설정 · 저장 키 */
test('v9.51-3 설정 존중: sound.v1 묵음이면 효과음 0 · bgm.v1 묵음이면 BGM 정지 · 새 저장 키 0', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(async () => {
      const out = { keys0: Object.keys(localStorage).sort() };
      out.ver = V951.ver; out.bgmSame = window.BGM === V951.BGM; out.synth = BGM.status().synth; out.names = V951.names().length;
      BGM.stop();
      out.sfx0 = SFX.isMuted(); out.bgm0 = BGM.isMuted();
      const p0 = V951.state.plays;
      if (!SFX.isMuted()) SFX.toggle();                   /* 효과음 묵음 */
      out.sfxMuted = SFX.isMuted(); out.keySound = localStorage.getItem('boxing-life.sound.v1');
      SFX.play('punch'); SFX.play('bell'); SFX.play('crowd'); SFX.play('coin'); SFX.play('level');
      const direct = V951.sfx('jab');
      out.playsMuted = V951.state.plays - p0; out.directMuted = direct; out.blocked = V951.state.blocked;
      if (SFX.isMuted()) SFX.toggle();                    /* 되돌리기 */
      out.sfxBack = SFX.isMuted();

      BGM.toggle();                                        /* 배경음 묵음 */
      out.bgmMuted = BGM.isMuted(); out.keyBgm = localStorage.getItem('boxing-life.bgm.v1');
      BGM.lobby();
      out.whileMuted = { muted: BGM.status().muted, playing: BGM.status().playing };
      BGM.toggle();                                        /* 되돌리기 */
      out.bgmBack = BGM.isMuted(); out.bgmKey2 = localStorage.getItem('boxing-life.bgm.v1');
      BGM.stop();

      const keys1 = Object.keys(localStorage).sort();
      const allow = ['boxing-life.sound.v1', 'boxing-life.bgm.v1'];
      out.newKeys = keys1.filter(k => out.keys0.indexOf(k) < 0 && allow.indexOf(k) < 0);
      out.errors = V951.state.errors; out.ctx = V951.state.ctx;
      return out;
    });
    assert.equal(r.ver, '9.51.0');
    assert.equal(r.bgmSame, true, 'window.BGM 은 V951 적응형 BGM');
    assert.equal(r.synth, true);
    assert.equal(r.names, 37);
    assert.equal(r.sfx0, false); assert.equal(r.bgm0, false);
    assert.equal(r.sfxMuted, true); assert.equal(r.keySound, '0', '기존 효과음 키 그대로');
    assert.equal(r.playsMuted, 0, '효과음 묵음이면 V951 합성음도 0');
    assert.equal(r.directMuted, false, '직접 호출도 막힘');
    assert.ok(r.blocked >= 1);
    assert.equal(r.sfxBack, false, '다시 켜기');
    assert.equal(r.bgmMuted, true); assert.equal(r.keyBgm, '0', '기존 배경음 키 그대로');
    assert.equal(r.whileMuted.muted, true); assert.equal(r.whileMuted.playing, false, '묵음이면 재생하지 않는다');
    assert.equal(r.bgmBack, false); assert.equal(r.bgmKey2, '1');
    assert.deepEqual(r.newKeys, [], '새 localStorage 키 0');
    assert.equal(r.errors, 0);
    assert.equal(r.ctx, false, '헤드리스(webdriver)에서는 AudioContext 를 만들지 않는다');
  });
});

/* ------------------------------------------------------------------ 4. 전투 연결 */
test('v9.51-4 전투 연결: SFX.play 가 잽/훅/스트레이트/어퍼/가드/가드브레이크/회피/벨/관중으로 갈라지고 V922 임팩트·hitLayer 에 레이어가 얹힌다', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(async () => {
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      const out = {};
      if (SFX.isMuted()) SFX.toggle();
      if (BGM.isMuted()) BGM.toggle();
      BGM.stop();
      const M0 = window.M, R0 = window.V96 && V96.R, hasM = 'M' in window;
      function setCtx(cmd, guarded, weave) {
        window.M = { combo: 0, round: 1, myHp: 100, oppHp: 100, finished: false, result: '' };
        if (window.V96) V96.R = { w: 1, me: { punch: { cmd: cmd }, weaveT: weave ? 2 : 0, guard: false }, op: { guardT: guarded ? 2 : 0 } };
      }
      async function call(fn) { const n = V951.state.log.length; const p0 = V951.state.plays; fn(); await wait(45); return { name: V951.last && V951.last.name, pitch: V951.last && V951.last.pitch, delta: V951.state.plays - p0, logged: V951.state.log.slice(n).map(x => x.n) }; }
      setCtx('jab', false, false); out.jab = await call(() => SFX.play('punch'));
      setCtx('hook', false, false); out.hook = await call(() => SFX.play('punch'));
      setCtx('hook', false, false); out.straight = await call(() => SFX.play('heavy'));
      setCtx('upper', false, false); out.upper = await call(() => SFX.play('heavy'));
      setCtx('hook', true, false); out.guard = await call(() => SFX.play('punch'));
      setCtx('hook', true, false); out.guardbreak = await call(() => SFX.play('heavy'));
      setCtx('jab', false, true); out.dodge = await call(() => SFX.play('whoosh'));
      setCtx('jab', false, false); out.whoosh = await call(() => SFX.play('whoosh'));
      out.bell = await call(() => SFX.play('bell'));
      out.crowd = await call(() => SFX.play('crowd'));
      out.tap = await call(() => SFX.play('tap'));
      out.card = await call(() => SFX.play('card'));
      out.coin = await call(() => SFX.play('coin'));
      out.level = await call(() => SFX.play('level'));
      out.door = await call(() => SFX.play('door'));
      /* V922 직통 진입점 */
      out.counter = await call(() => V922.impactSound('counter'));
      out.justguard = await call(() => V922.impactSound('justguard'));
      out.ko = await call(() => V922.impactSound('ko'));
      out.crit = await call(() => V922.hitLayer('crit'));
      out.v922gb = await call(() => V922.hitLayer('guardbreak'));
      out.v922guard = await call(() => V922.hitLayer('guard'));
      /* 콤보에 따른 피치 — 같은 잽이라도 콤보 6 이면 피치 ↑ */
      setCtx('jab', false, false); out.lowCombo = await call(() => SFX.play('punch'));
      setCtx('jab', false, false); window.M.combo = 6; out.highCombo = await call(() => SFX.play('punch'));
      /* all callable */
      out.failed = [];
      for (const n of V951.names()) { if (!V951.sfx(n, { force: true })) out.failed.push(n); await wait(4); }
      out.prevGame = V951.bell(3); out.bellThen = V951.last.name;
      BGM.match(); out.crowdLvl = V951.crowd(0.9); BGM.stop();
      out.errors = V951.state.errors;
      if (hasM) window.M = M0; else try { delete window.M; } catch (e) { window.M = undefined; }
      if (window.V96) V96.R = R0;
      return out;
    });
    assert.equal(r.jab.name, 'jab'); assert.equal(r.hook.name, 'hook');
    assert.equal(r.straight.name, 'straight'); assert.equal(r.upper.name, 'upper');
    assert.equal(r.guard.name, 'guard'); assert.equal(r.guardbreak.name, 'guardbreak');
    assert.equal(r.dodge.name, 'dodge');
    assert.ok(r.whoosh.name === 'dodge' || r.whoosh.name === 'slip', '후시 → 회피/슬립: ' + r.whoosh.name);
    assert.equal(r.bell.name, 'bell'); assert.equal(r.crowd.name, 'crowd');
    assert.equal(r.tap.name, 'click'); assert.equal(r.card.name, 'unlock');
    assert.equal(r.coin.name, 'coin'); assert.equal(r.level.name, 'level'); assert.equal(r.door.name, 'door');
    assert.equal(r.counter.name, 'counter'); assert.equal(r.justguard.name, 'guard');
    assert.equal(r.ko.name, 'ko');
    assert.equal(r.crit.name, 'crit'); assert.equal(r.v922gb.name, 'guardbreak'); assert.equal(r.v922guard.name, 'guard');
    assert.ok(r.highCombo.pitch > r.lowCombo.pitch, '콤보 6 피치 > 콤보 0: ' + r.lowCombo.pitch + ' → ' + r.highCombo.pitch);
    for (const k of ['jab', 'hook', 'guard', 'counter', 'ko', 'bell', 'crowd']) assert.ok(r[k].delta >= 1, k + ' 재생 기록');
    assert.deepEqual(r.failed, [], '전 팔레트 호출 가능: ' + r.failed.join(','));
    assert.equal(r.bellThen, 'bell3');
    assert.ok(r.crowdLvl > 0);
    assert.equal(r.errors, 0, '합성 오류 0');
  });
});

/* ------------------------------------------------------------------ 5. 알바 미니게임 연결 */
test('v9.51-5 알바(v9.50) 연결: BGM 자동 job 전환 · 주문 차임 콤보 피치 · 타이밍 딩 · 분류 스우시 · 영수증 레지스터 · 인연 조우 코드', async () => {
  await withGame(async (p) => {
    await boot(p);
    await p.evaluate(() => {
      if (SFX.isMuted()) SFX.toggle(); if (BGM.isMuted()) BGM.toggle();
      BGM.lobby();
      S.age = 16; S.ap = 5; S.money = 50000; S.fatigue = 0; S.v910.jobs = 0; S.v950.hint.serve = 1; save();
    });
    await p.evaluate(() => { V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(260);
    const modeJob = await p.evaluate(() => ({ mode: BGM.status().mode, bpm: BGM.status().bpm, phase: V950.job.phase, kind: V950.job.kind }));
    assert.equal(modeJob.phase, 'play');
    assert.equal(modeJob.kind, 'serve');
    assert.equal(modeJob.mode, 'job', '알바 중에는 자동으로 job 리듬 모드');
    assert.equal(modeJob.bpm, 110);

    const logBefore = await p.evaluate(() => V951.state.log.length);
    const serve = await p.evaluate(() => {
      let guard = 0;
      while (V950.job && !V950.job.done && guard++ < 20) V950.pick(V950.job.order);
      return { done: V950.job.done, receipt: !!document.querySelector('#v950sheet[data-v950-receipt]') };
    });
    assert.equal(serve.done, true); assert.equal(serve.receipt, true);
    await p.waitForTimeout(60);
    const log = await p.evaluate((n) => V951.state.log.slice(n).map(x => ({ n: x.n, p: x.p })), logBefore);
    const names = log.map(x => x.n);
    assert.deepEqual(names.slice(0, 6), ['orderTap', 'orderTap', 'orderCombo', 'orderCombo', 'orderCombo', 'orderCombo'], '6연속 정답 → 주문 차임(콤보 3부터 상승음): ' + names.join(','));
    assert.equal(names[names.length - 1], 'register', '영수증 → 레지스터 차임: ' + names.join(','));
    assert.ok(log[2].p > log[0].p, '콤보 피치 상승: ' + log[0].p + ' → ' + log[2].p);
    assert.ok(log[5].p > log[2].p, '콤보 계속 상승: ' + log[2].p + ' → ' + log[5].p);

    /* 나머지 알바 맥락 — 가짜 상태로 빠르게 검증 */
    const rest = await p.evaluate(async () => {
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      const out = {};
      const real = V950.job;
      async function one(set, name) { const b = V951.state.log.length; set(); SFX.play(name); await wait(45); return (V951.state.log.slice(b)[0] || {}).n; }
      try { closeSheet(); } catch (e) { }
      V950.job = { kind: 'timing', done: false, phase: 'play', streak: 2, combo: 0, job: {} };
      out.timingGood = await one(() => { }, 'punch');
      out.timingDing = await one(() => { }, 'level');
      out.timingMiss = await one(() => { }, 'whoosh');
      V950.job = { kind: 'sort', done: false, phase: 'play', combo: 2, job: {} };
      out.sortL = await one(() => { }, 'coin');
      out.sortR = await one(() => { }, 'level');
      out.sortMiss = await one(() => { }, 'whoosh');
      V950.job = { kind: 'serve', done: false, phase: 'hint', combo: 0, job: {} };
      out.hint = await one(() => { }, 'tap');
      V950.enc = { resolved: false, partner: { name: '테스트' } };
      out.encOpen = await one(() => { }, 'card');
      V950.enc = { resolved: true, accepted: true, partner: { name: '테스트' } };
      out.encAccept = await one(() => { }, 'card');
      V950.enc = { resolved: true, accepted: false, partner: { name: '테스트' } };
      out.encDecline = await one(() => { }, 'coin');
      V950.enc = null;
      V950.job = real;
      return out;
    });
    assert.equal(rest.timingGood, 'timingGood');
    assert.equal(rest.timingDing, 'timingDing');
    assert.equal(rest.timingMiss, 'timingMiss');
    assert.equal(rest.sortL, 'sortSwoosh');
    assert.equal(rest.sortR, 'sortSwoosh');
    assert.equal(rest.sortMiss, 'sortMiss');
    assert.equal(rest.hint, 'confirm');
    assert.equal(rest.encOpen, 'warmChord');
    assert.equal(rest.encAccept, 'warmAccept');
    assert.equal(rest.encDecline, 'click');
  });
});

/* ------------------------------------------------------------------ 6. 적응형 BGM */
test('v9.51-6 적응형 BGM: 시합 3라운드·저체력에 가속·텐션 · 승/패 스팅어 · V922 상태 호환', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(async () => {
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      const out = {};
      if (SFX.isMuted()) SFX.toggle(); if (BGM.isMuted()) BGM.toggle();
      const M0 = window.M, hasM = 'M' in window;
      window.M = { combo: 0, round: 1, myHp: 100, oppHp: 100, finished: false, result: '' };
      BGM.lobby(); V951.sync();
      out.lobby = { mode: BGM.status().mode, tempo: BGM.status().bpm, mapped: V922.api.audio().mode };
      BGM.train(); V951.sync(); out.train = { mode: BGM.status().mode, tempo: BGM.status().bpm };
      BGM.job(); V951.sync(); out.job = { mode: BGM.status().mode, tempo: BGM.status().bpm };
      BGM.match(); V951.sync();
      out.fight = { mode: BGM.status().mode, tempo: BGM.status().bpm, tension: BGM.status().tension, mapped: V922.api.audio().mode };
      M.round = 3; V951.sync(); out.r3 = { tempo: BGM.status().bpm, tension: BGM.status().tension };
      M.round = 1; M.myHp = 20; V951.sync(); out.lowHp = { tempo: BGM.status().bpm, tension: BGM.status().tension };
      M.myHp = 100; M.oppHp = 25; V951.sync(); out.lowOpp = { tempo: BGM.status().bpm, tension: BGM.status().tension };
      M.oppHp = 100; M.combo = 5; V951.sync(); out.comboOnly = { tempo: BGM.status().bpm, tension: BGM.status().tension };
      M.combo = 0; V951.sync();
      out.amb = V951.crowd(0.9);
      /* 승리 스팅어 */
      M.finished = true; M.result = 'win'; SFX.play('win');
      out.stWin = { mode: BGM.status().mode, stinger: BGM.status().stinger, last: V951.last.name };
      await wait(3450);
      out.afterWin = { mode: BGM.status().mode, stinger: BGM.status().stinger };
      /* 패배 스팅어 */
      BGM.match(); M.finished = true; M.result = 'loss'; SFX.play('lose');
      out.stLose = { mode: BGM.status().mode, stinger: BGM.status().stinger, last: V951.last.name };
      await wait(2850);
      out.afterLose = { mode: BGM.status().mode };
      /* 일반 보상 win 은 스팅어를 켜지 않는다 (시합 밖) */
      BGM.lobby(); M.finished = false; M.result = ''; SFX.play('win');
      out.lobbyWin = { mode: BGM.status().mode, last: V951.last.name };
      BGM.stop();
      out.errors = V951.state.errors;
      if (hasM) window.M = M0; else try { delete window.M; } catch (e) { window.M = undefined; }
      return out;
    });
    assert.equal(r.lobby.mode, 'lobby'); assert.equal(r.lobby.tempo, 76);
    assert.equal(r.lobby.mapped, 'lobby', 'V922 상태도 lobby 로 보인다');
    assert.equal(r.train.mode, 'train'); assert.equal(r.train.tempo, 112);
    assert.equal(r.job.mode, 'job'); assert.equal(r.job.tempo, 110);
    assert.equal(r.fight.mode, 'fight'); assert.equal(r.fight.tempo, 124); assert.equal(r.fight.tension, 0);
    assert.equal(r.fight.mapped, 'match');
    assert.equal(r.r3.tension, 0.5); assert.equal(r.r3.tempo, 134, '3라운드 → +10 BPM');
    assert.equal(r.lowHp.tension, 0.5); assert.equal(r.lowHp.tempo, 134, '내 체력 30 이하 → 가속');
    assert.equal(r.lowOpp.tension, 0.5); assert.equal(r.lowOpp.tempo, 134, '상대 체력 30 이하 → 가속');
    assert.equal(r.comboOnly.tension, 0); assert.equal(r.comboOnly.tempo, 127, '콤보 5 → +3 BPM');
    assert.ok(r.amb > 0);
    assert.equal(r.stWin.mode, 'victory'); assert.equal(r.stWin.stinger, 'victory'); assert.equal(r.stWin.last, 'win');
    assert.equal(r.afterWin.mode, null, '승리 스팅어 뒤 정리');
    assert.equal(r.stLose.mode, 'defeat'); assert.equal(r.stLose.stinger, 'defeat'); assert.equal(r.stLose.last, 'lose');
    assert.equal(r.afterLose.mode, null);
    assert.equal(r.lobbyWin.mode, 'lobby', '시합 밖 win 은 스팅어 없음'); assert.equal(r.lobbyWin.last, 'win');
    assert.equal(r.errors, 0);
  });
});

/* ------------------------------------------------------------------ 7. AudioContext 하나 · iOS suspended resume */
function initAudio(suspend) {
  try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); } catch (e) { }
  window.__a = { acs: 0, osc: 0, comp: 0, shaper: 0, resumes: 0, states: [] };
  const Real = window.AudioContext || window.webkitAudioContext;
  const _osc = Real.prototype.createOscillator, _comp = Real.prototype.createDynamicsCompressor, _shaper = Real.prototype.createWaveShaper;
  class AuditAC extends Real {
    constructor(...args) {
      super(...args);
      window.__a.acs++; window.__lastAC = this;
      if (suspend) { try { this.suspend(); } catch (e) { } }
    }
    createOscillator() { window.__a.osc++; return _osc.call(this); }
    createDynamicsCompressor() { window.__a.comp++; return _comp.call(this); }
    createWaveShaper() { window.__a.shaper++; return _shaper.call(this); }
    resume() { window.__a.resumes++; window.__a.states.push(this.state); return super.resume(); }
  }
  window.AudioContext = AuditAC; window.webkitAudioContext = AuditAC;
}
const initStr = (s) => `(${initAudio.toString()})(${s ? 'true' : 'false'});`;

test('v9.51-7 AudioContext 는 하나뿐(V922 와 공유) · iOS suspended 컨텍스트를 첫 제스처에서 resume · 실제 합성 노드 생성', async () => {
  await withGame(async (p) => {
    assert.equal(await p.evaluate(() => window.__a.acs), 0, '첫 터치 전 AudioContext 0');
    const btn = await p.$('.title-top .icon-btn[data-nosfx]');
    assert.ok(btn, '타이틀 소리 버튼');
    await btn.tap();
    await p.waitForTimeout(700);
    let st = await p.evaluate(() => ({ acs: window.__a.acs, resumes: window.__a.resumes, states: window.__a.states.slice(), state: window.__lastAC && window.__lastAC.state }));
    assert.equal(st.acs, 1, 'AudioContext 하나만 생성');
    assert.ok(st.resumes >= 1, '첫 터치에서 suspended 컨텍스트를 resume');
    assert.ok(st.states.indexOf('suspended') >= 0, 'resume 직전 상태가 suspended 였다');
    assert.equal(st.state, 'running', '제스처 뒤 running');

    st = await p.evaluate(async () => {
      const wait = (ms) => new Promise(r => setTimeout(r, ms));
      if (SFX.isMuted()) SFX.toggle();
      if (BGM.isMuted()) BGM.toggle();
      const o0 = window.__a.osc;
      SFX.play('punch'); await wait(60);
      V922.impactSound('counter'); await wait(80);
      V922.impactSound('ko'); await wait(120);
      V951.sfx('bell', { force: true }); await wait(60);
      BGM.lobby(); await wait(700);
      const out1 = { osc: window.__a.osc - o0, ctx: V951.state.ctx, shared: V951.state.shared, acs: window.__a.acs, comp: window.__a.comp, shaper: window.__a.shaper, layer: V951.state.layers, err: V951.state.errors, playing: BGM.status().playing, mode: BGM.status().mode, bpm: BGM.status().bpm };
      /* 백그라운드 → 복귀 resume */
      await window.__lastAC.suspend();
      const before = { state: window.__lastAC.state, resumes: window.__a.resumes };
      document.dispatchEvent(new Event('visibilitychange'));
      await wait(500);
      const after = { state: window.__lastAC.state, resumes: window.__a.resumes };
      /* 다시 suspended → 다음 터치에서도 resume */
      await window.__lastAC.suspend();
      const before2 = { state: window.__lastAC.state, resumes: window.__a.resumes };
      document.dispatchEvent(new Event('pointerdown'));
      await wait(400);
      const after2 = { state: window.__lastAC.state, resumes: window.__a.resumes };
      BGM.stop();
      return { out1, before, after, before2, after2, acs: window.__a.acs };
    });
    assert.ok(st.out1.osc > 0, '실제 오실레이터 생성: ' + st.out1.osc);
    assert.equal(st.out1.ctx, true); assert.equal(st.out1.shared, true);
    assert.equal(st.out1.acs, 1, 'V951 합성도 V922 와 같은 컨텍스트 하나');
    assert.ok(st.out1.comp >= 2 && st.out1.shaper >= 2, 'V951 몫 리미터·천장 추가: ' + st.out1.comp + '/' + st.out1.shaper);
    assert.ok(st.out1.layer >= 3, '합성 레이어 실행: ' + st.out1.layer);
    assert.equal(st.out1.err, 0);
    assert.equal(st.out1.playing, true, '로비 BGM 재생 중');
    assert.equal(st.out1.mode, 'lobby');
    assert.equal(st.out1.bpm, 76);
    assert.equal(st.before.state, 'suspended');
    assert.ok(st.after.resumes > st.before.resumes, '복귀 시 resume');
    assert.equal(st.after.state, 'running', '복귀 뒤 running');
    assert.equal(st.before2.state, 'suspended');
    assert.ok(st.after2.resumes > st.before2.resumes, '터치에서도 resume');
    assert.equal(st.after2.state, 'running');
    assert.equal(st.acs, 1, '어떤 경로에서도 컨텍스트는 하나');
  }, { init: initStr(true), isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
});
