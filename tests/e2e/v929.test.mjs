// v9.29 — 사운드 3종 + 화면·파츠 잔버그 회귀 테스트
//  ① BGM 묵음과 SFX 묵음은 독립 (BGM을 꺼도 효과음이 울린다)
//  ② AudioContext는 하나뿐 · V921 임팩트도 메인 AC·리미터를 경유 · suspended(iOS) 복귀 경로에서 resume
//  ③ 효과음 이중 재생 없음(mp3 이름은 mp3 한 겹) · KO heavy 한 번 · 리미터로 어떤 연타에도 피크 ≤ 1.0
//  ④ 타이틀·생성 화면에서 소리 버튼을 눌러도 TypeError 없음
//  ⑤ 모바일 390×844 타이틀 부제가 캐릭터(.title-rig)에 가리지 않는다
//  ⑥ 지도 '나의 카드' 3열 값에 말줄임(…)·어절 중간 줄바꿈이 없다
//  ⑦ eyes-round + serious 눈썹(brow-serious)이 눈꺼풀 윗선을 침범하지 않는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, birthStep, press } from './flow.mjs';

/* ── 계측 init: webdriver 를 꺼서 NO_AUDIO_DEVICE 를 해제하고 AudioContext 생성·oscillator·mp3 재생을 센다 ── */
function audioInit(fakeSuspend) {
  try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); } catch (e) { }
  window.__a = { acs: 0, osc: 0, mp3: 0, mp3files: [], comp: 0, shaper: 0, resumes: 0, resumeStates: [] };
  const A = window.__a;
  const Real = window.AudioContext || window.webkitAudioContext;
  const _osc = Real.prototype.createOscillator, _comp = Real.prototype.createDynamicsCompressor, _shaper = Real.prototype.createWaveShaper;
  class AuditAC extends Real {
    constructor(...args) {
      super(...args);
      A.acs++;
      window.__lastAC = this;
      if (fakeSuspend) { try { this.suspend(); } catch (e) { } }
    }
    createOscillator() { A.osc++; return _osc.call(this); }
    createDynamicsCompressor() { A.comp++; return _comp.call(this); }
    createWaveShaper() { A.shaper++; return _shaper.call(this); }
    resume() { A.resumes++; A.resumeStates.push(this.state); return super.resume(); }
  }
  window.AudioContext = AuditAC; window.webkitAudioContext = AuditAC;
  const _play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { A.mp3++; A.mp3files.push((this.currentSrc || this.src || '').split('/').pop()); return _play.apply(this, arguments); };
}
/* destination 으로 들어가는 마지막 노드의 신호를 ScriptProcessor 로 한 장 더 받아 피크를 잰다 (audioInit 뒤에 실행) */
function peakHook() {
  const A = window.__a;
  A.maxPeak = 0;
  A.resetPeak = () => { A.maxPeak = 0; };
  const Audit = window.AudioContext;
  const Base = Object.getPrototypeOf(Audit.prototype);      /* 실제 AudioContext.prototype */
  const _connect = AudioNode.prototype.connect;
  const _csp = Base.createScriptProcessor;
  class PeakAC extends Audit {
    constructor(...args) {
      super(...args);
      const sp = _csp.call(this, 1024, 1, 1);
      this.__sp = sp;
      sp.onaudioprocess = (e) => { const d = e.inputBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > A.maxPeak) A.maxPeak = v; } };
      _connect.call(sp, this.destination);
    }
  }
  window.AudioContext = PeakAC; window.webkitAudioContext = PeakAC;
  /* destination 으로 들어가는 마지막 노드(리미터·천장)를 탭으로 한 장 더 보낸다 */
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = _connect.call(this, dest, ...rest);
    try { if (dest && dest.constructor && dest.constructor.name === 'AudioDestinationNode' && this.context && this.context.__sp && this !== this.context.__sp) _connect.call(this, this.context.__sp); } catch (e) { }
    return r;
  };
}
/* addInitScript 는 함수를 직렬화하므로, 문자열로 만들어 모드(fakeSuspend)를 넘긴다 */
const initAudio = (suspend) => `(${audioInit.toString()})(${suspend ? 'true' : 'false'});`;
const initPeak = () => `(${audioInit.toString()})(false); (${peakHook.toString()})();`;

test('v9.29-1 BGM 묵음과 SFX 묵음은 독립 — BGM을 꺼도 효과음이 울리고, SFX를 꺼도 BGM은 울린다', async () => {
  const g = await openGame({ init: initAudio(false) });
  try {
    const p = g.page;
    await createCharacter(p);
    const r = await p.evaluate(async () => {
      const A = window.__a;
      const out = {};
      BGM.stop(); await new Promise(r => setTimeout(r, 300));
      if (!BGM.isMuted()) BGM.toggle();                 /* BGM 묵음 */
      out.bgmMuted = BGM.isMuted();
      A.mp3 = 0; A.osc = 0; const sfx0 = V922.api.audio().sfx;
      SFX.play('punch');
      await new Promise(r => setTimeout(r, 150));
      out.bgmOff_punchMp3 = A.mp3;
      const osc0 = A.osc;
      V922.hitLayer('guardbreak');                      /* 합성 전용 효과음 */
      await new Promise(r => setTimeout(r, 400));
      out.bgmOff_synthOsc = A.osc - osc0;
      out.bgmOff_sfxCounted = V922.api.audio().sfx - sfx0;

      /* SFX 묵음 → BGM 은 그대로 */
      if (BGM.isMuted()) BGM.toggle();                  /* BGM 켜기 */
      if (!SFX.isMuted()) SFX.toggle();                 /* SFX 묵음 */
      out.sfxMuted = SFX.isMuted();
      A.mp3 = 0; A.osc = 0;
      BGM.lobby();
      await new Promise(r => setTimeout(r, 2400));
      out.sfxOff_bgmOsc = A.osc;
      const sfx1 = V922.api.audio().sfx;
      SFX.play('punch'); V922.hitLayer('guardbreak'); V921.impactSound('ko');
      await new Promise(r => setTimeout(r, 200));
      out.sfxOff_sfxMp3 = A.mp3;
      out.sfxOff_sfxCounted = V922.api.audio().sfx - sfx1;

      /* 되돌리기 */
      BGM.stop(); if (BGM.isMuted()) BGM.toggle(); if (SFX.isMuted()) SFX.toggle();
      return out;
    });
    assert.equal(r.bgmMuted, true);
    assert.equal(r.bgmOff_punchMp3, 1, 'BGM 묵음이어도 punch mp3가 재생된다');
    assert.ok(r.bgmOff_synthOsc > 0, 'BGM 묵음이어도 합성 효과음(가드브레이크)이 울린다: ' + r.bgmOff_synthOsc);
    assert.ok(r.bgmOff_sfxCounted >= 1, '합성 효과음 계측 증가: ' + r.bgmOff_sfxCounted);
    assert.equal(r.sfxMuted, true);
    assert.ok(r.sfxOff_bgmOsc > 0, 'SFX 묵음이어도 BGM 신스는 울린다: ' + r.sfxOff_bgmOsc);
    assert.equal(r.sfxOff_sfxMp3, 0, 'SFX 묵음이면 mp3 효과음은 재생되지 않는다');
    assert.equal(r.sfxOff_sfxCounted, 0, 'SFX 묵음이면 합성 효과음도 계측되지 않는다');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('v9.29-2 AudioContext는 하나뿐 · V921 임팩트도 메인 AC를 경유 · suspended(iOS)에서 제스처·복귀 시 resume', async () => {
  /* iOS Safari 처럼 새 AudioContext가 suspended 로 시작하는 환경을 시뮬레이션 */
  const g = await openGame({ init: initAudio(true), isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    const p = g.page;
    assert.equal(await p.evaluate(() => window.__a.acs), 0, '첫 터치 전에는 AudioContext가 없다');
    const btn = await p.$('.title-top .icon-btn[data-nosfx]');
    assert.ok(btn, '타이틀 소리 버튼이 있어야 한다');
    await btn.tap();                                  /* data-nosfx 버튼 = SFX.play('tap')가 아닌 경로 */
    await p.waitForTimeout(700);
    let st = await p.evaluate(() => ({ acs: window.__a.acs, resumes: window.__a.resumes, states: window.__a.resumeStates.slice(), state: window.__lastAC && window.__lastAC.state }));
    assert.equal(st.acs, 1, 'AudioContext 하나만 생성');
    assert.ok(st.resumes >= 1, '첫 터치에서 suspended 컨텍스트를 resume: ' + JSON.stringify(st));
    assert.ok(st.states.includes('suspended'), 'resume 호출 직전 상태가 suspended 였다');
    assert.equal(st.state, 'running', '제스처 뒤 컨텍스트가 running');

    /* V921 임팩트·합성 효과음도 같은 AC 하나만 쓴다 */
    st = await p.evaluate(async () => {
      if (SFX.isMuted()) SFX.toggle();                  /* 첫 탭이 소리 토글 버튼이었으니 효과음을 다시 켠다 */
      V921.impactSound('ko'); V921.impactSound('justguard'); V922.hitLayer('crit');
      await new Promise(r => setTimeout(r, 300));
      return { acs: window.__a.acs, last: V921.audio.last, plays: V921.audio.plays };
    });
    assert.equal(st.acs, 1, 'V921 임팩트도 별도 AudioContext를 만들지 않는다');
    assert.equal(st.last, 'justguard');
    assert.ok(st.plays >= 2);

    /* 백그라운드 → 복귀(visibilitychange) */
    const beforeVis = await p.evaluate(async () => { await window.__lastAC.suspend(); return { state: window.__lastAC.state, resumes: window.__a.resumes }; });
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await p.waitForTimeout(500);
    const afterVis = await p.evaluate(() => ({ state: window.__lastAC.state, resumes: window.__a.resumes }));
    assert.equal(beforeVis.state, 'suspended');
    assert.ok(afterVis.resumes > beforeVis.resumes, '복귀 시 resume 호출');
    assert.equal(afterVis.state, 'running', '복귀 뒤 running');

    /* 다시 suspended → 다음 터치(제스처)에서도 resume */
    const beforeTouch = await p.evaluate(async () => { await window.__lastAC.suspend(); return { state: window.__lastAC.state, resumes: window.__a.resumes }; });
    await p.touchscreen.tap(40, 40);
    await p.waitForTimeout(500);
    const afterTouch = await p.evaluate(() => ({ state: window.__lastAC.state, resumes: window.__a.resumes }));
    assert.equal(beforeTouch.state, 'suspended');
    assert.ok(afterTouch.resumes > beforeTouch.resumes, '터치 제스처에서 resume 호출');
    assert.equal(afterTouch.state, 'running', '터치 뒤 running');
    assert.equal(await p.evaluate(() => window.__a.acs), 1, '어떤 경로에서도 컨텍스트는 하나');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('v9.29-3 효과음 이중 재생 없음 · KO heavy 한 번 · 리미터·천장으로 어떤 연타에도 피크 ≤ 1.0', async () => {
  const g = await openGame({ init: initPeak() });
  try {
    const p = g.page;
    await createCharacter(p);
    const r = await p.evaluate(async () => {
      const A = window.__a, wait = (ms) => new Promise(r => setTimeout(r, ms));
      const out = { comp: A.comp, shaper: A.shaper, limiter: !!(window.V922 && V922.audio && V922.audio.limiter) };
      BGM.stop(); await wait(350);

      /* ① mp3가 있는 이름은 합성 레이어를 겹치지 않는다 (punch/heavy/bell) */
      A.resetPeak(); A.mp3 = 0; A.osc = 0;
      SFX.play('punch'); await wait(350);
      out.punch = { peak: +A.maxPeak.toFixed(4), mp3: A.mp3, osc: A.osc };
      A.resetPeak(); A.mp3 = 0; A.osc = 0;
      SFX.play('heavy'); await wait(650);
      out.heavy = { peak: +A.maxPeak.toFixed(4), mp3: A.mp3, osc: A.osc };
      /* 합성 전용(가드브레이크)은 합성 레이어가 울린다 */
      A.resetPeak(); A.mp3 = 0; A.osc = 0;
      V922.hitLayer('guardbreak'); await wait(500);
      out.guardbreak = { peak: +A.maxPeak.toFixed(4), mp3: A.mp3, osc: A.osc };

      /* ② V921 임팩트는 같은 AC 하나로만 → 컨텍스트 수 그대로 */
      A.resetPeak();
      V921.impactSound('ko'); await wait(800);
      out.impactKo = { peak: +A.maxPeak.toFixed(4), acs: A.acs };

      /* ③ KO 실제 순서: heavy(타격) → 같은 틱 heavy(ko()) → 260ms 뒤 fxKO(→impact ko) → 160ms 뒤 crowd */
      if (!document.getElementById('stage')) { const s = document.createElement('div'); s.id = 'stage'; document.body.appendChild(s); }
      A.resetPeak(); A.mp3 = 0; A.mp3files = [];
      SFX.play('heavy'); SFX.play('heavy');
      await wait(260);
      fxKO(document.getElementById('stage'));
      await wait(1200);
      out.ko = { peak: +A.maxPeak.toFixed(4), mp3: A.mp3, files: A.mp3files.slice(), impactLast: V921.audio.last };

      /* ④ 스트레스: 같은 순간에 합성 12 + 임팩트 3 + 피니시 6 */
      A.resetPeak();
      for (let i = 0; i < 12; i++) V922.hitLayer('guardbreak');
      for (let i = 0; i < 3; i++) V921.impactSound('ko');
      for (let i = 0; i < 6; i++) V922.hitLayer('finish');
      await wait(1200);
      out.stress = +A.maxPeak.toFixed(4);
      out.acsTotal = A.acs;
      return out;
    });
    assert.equal(r.limiter, true, 'master 뒤에 리미터가 붙는다');
    assert.ok(r.comp >= 1 && r.shaper >= 1, 'DynamicsCompressor + 천장(WaveShaper): ' + r.comp + '/' + r.shaper);
    assert.equal(r.punch.mp3, 1, 'punch mp3 한 번');
    /* v9.51 — punch/heavy 는 mp3 한 겹에 V951 합성 레이어(잽 스냅 / 스트레이트 서브 썸)를 얹는다.
       같은 이름이 두 번(합성끼리) 울리지는 않는다: 한 번의 호출에 한 레이어만. */
    assert.ok(r.punch.osc > 0 && r.punch.osc <= 4, 'punch = mp3 1 + v9.51 합성 레이어 한 겹: osc ' + r.punch.osc);
    assert.ok(r.heavy.osc > 0 && r.heavy.osc <= 6, 'heavy = mp3 1 + v9.51 합성 레이어 한 겹: osc ' + r.heavy.osc);
    assert.ok(r.guardbreak.osc > 0 && r.guardbreak.peak > 0, '합성 전용 효과음은 살아 있다: ' + JSON.stringify(r.guardbreak));
    assert.equal(r.impactKo.acs, 1, '임팩트도 같은 AudioContext 하나');
    assert.ok(r.impactKo.peak > 0, '임팩트 피크 > 0: ' + r.impactKo.peak);
    assert.equal(r.ko.impactLast, 'ko', 'fxKO 가 impact(ko)를 울렸다');
    assert.equal(r.ko.files.filter(f => f === 'heavy.mp3').length, 1, 'KO heavy는 한 번만: ' + r.ko.files.join(','));
    assert.ok(r.ko.files.includes('crowd.mp3'), 'KO crowd 는 그대로: ' + r.ko.files.join(','));
    assert.ok(r.stress > 0 && r.stress <= 1.0, '임의 스트레스에서도 피크 ≤ 1.0 (실측 ' + r.stress + ')');
    assert.equal(r.acsTotal, 1, '전체 실행에서 AudioContext 하나');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('v9.29-4 타이틀·캐릭터 생성 화면에서 소리 버튼을 눌러도 TypeError가 없다', async () => {
  const g = await openGame();
  try {
    const p = g.page;
    const b = await p.$('.title-top .icon-btn[data-nosfx]');
    assert.ok(b, '타이틀 소리 버튼');
    const cls0 = await b.getAttribute('class');
    await b.click(); await p.waitForTimeout(300);
    assert.deepEqual(g.errors, [], '타이틀 소리 버튼 탭에서 콘솔/페이지 에러 0: ' + g.errors.join(' | '));
    const afterTap = await p.evaluate(() => ({ muted: SFX.isMuted(), key: localStorage.getItem('boxing-life.sound.v1'), cls: document.querySelector('.title-top .icon-btn[data-nosfx]').className }));
    assert.equal(afterTap.muted, true, '토글은 그대로 동작');
    assert.notEqual(afterTap.cls, cls0, '버튼 아이콘 상태(on)가 바로 갱신: ' + cls0 + ' → ' + afterTap.cls);
    await p.click('.title-top .icon-btn[data-nosfx]'); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => SFX.isMuted()), false, '다시 켜기');
    assert.deepEqual(g.errors, []);

    /* 캐릭터 생성 화면 머리말의 소리 버튼 */
    await p.click('text=시작하기'); await p.waitForTimeout(400);
    await p.waitForTimeout(300);                 /* v9.48 — '시작하기' 바로 내 선수 만들기(1/9) 화면 */
    const cbtn = await p.$('.hub-tool[data-nosfx]');
    assert.ok(cbtn, '생성 화면 소리 버튼');
    await cbtn.click(); await p.waitForTimeout(300);
    assert.deepEqual(g.errors, [], '생성 화면 소리 버튼 탭에서도 에러 0: ' + g.errors.join(' | '));
    await cbtn.click(); await p.waitForTimeout(200);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('v9.29-5 모바일 390×844 타이틀 부제가 캐릭터(.title-rig)에 가리지 않는다', async () => {
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try {
    const p = g.page;
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => {
      const a = document.querySelector('.title-sub').getBoundingClientRect();
      const b = document.querySelector('.title-rig').getBoundingClientRect();
      const sub = document.querySelector('.title-sub');
      const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { overlap: +(ix * iy).toFixed(1), subRight: a.right, rigLeft: b.left, text: sub.innerText, docW: document.documentElement.scrollWidth, vw: innerWidth, lines: sub.getClientRects().length };
    });
    assert.equal(m.overlap, 0, '부제 ∩ 캐릭터 = 0: subRight ' + m.subRight + ' < rigLeft ' + m.rigLeft);
    assert.ok(m.subRight <= m.rigLeft, '부제 오른쪽 끝이 캐릭터 왼쪽보다 왼쪽: ' + m.subRight + ' / ' + m.rigLeft);
    assert.ok(m.text.includes('링에 오른다'), '부제 문구는 그대로');
    assert.ok(m.docW <= m.vw, '가로 넘침 없음: ' + m.docW + '/' + m.vw);

    /* 작은 폰(360×740)에서도 겹침 0 */
    await p.setViewportSize({ width: 360, height: 740 });
    await p.waitForTimeout(300);
    const m2 = await p.evaluate(() => {
      const a = document.querySelector('.title-sub').getBoundingClientRect();
      const b = document.querySelector('.title-rig').getBoundingClientRect();
      return { overlap: Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)), docW: document.documentElement.scrollWidth, vw: innerWidth };
    });
    assert.equal(m2.overlap, 0, '360×740 에서도 겹침 0');
    assert.ok(m2.docW <= m2.vw, '360 가로 넘침 없음: ' + m2.docW + '/' + m2.vw);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('v9.29-6 지도 나의 카드 3열 값: 말줄임(…)·어절 중간 줄바꿈 없음', async () => {
  const g = await openGame();
  try {
    const p = g.page;
    await createCharacter(p);
    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
    await p.waitForTimeout(400);
    await p.evaluate(() => UI.v7CareerTab('compare'));
    await p.waitForSelector('.mp-map .mp-board svg path', { state: 'attached', timeout: 8000 });
    await p.click('[data-go="sheet:card"]');
    await p.waitForTimeout(500);
    const kvs = await p.evaluate(() => [...document.querySelectorAll('.mp-sheet .mp-kv > div')].map(d => {
      const b = d.querySelector('b'), sp = d.querySelector('span');
      const cs = getComputedStyle(b);
      const txt = b.textContent;
      let wordLines = null, word = null;
      try {
        const t = b.firstChild;
        if (t && t.nodeType === 3) {
          word = ['목포', '대한민국', '야간형'].find(w => txt.indexOf(w) >= 0) || null;
          if (word) { const i = txt.indexOf(word); const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + word.length); wordLines = [...r.getClientRects()].filter(x => x.width > 0).length; }
        }
      } catch (e) { wordLines = -1; }
      return { label: sp ? sp.textContent : '', text: txt, sw: b.scrollWidth, cw: b.clientWidth, textOverflow: cs.textOverflow, whiteSpace: cs.whiteSpace, wordBreak: cs.wordBreak, word, wordLines };
    }));
    assert.ok(kvs.length >= 6, '나의 카드 kv 칸 ' + kvs.length);
    for (const kv of kvs) {
      assert.ok(kv.sw <= kv.cw + 1, kv.label + ' 값이 잘리지 않는다(말줄임 없음): sw ' + kv.sw + ' > cw ' + kv.cw + ' — ' + kv.text);
      assert.notEqual(kv.textOverflow, 'ellipsis', kv.label + ': ellipsis 해제');
      assert.notEqual(kv.whiteSpace, 'nowrap', kv.label + ': nowrap 해제');
      assert.equal(kv.wordBreak, 'keep-all', kv.label + ': 어절 단위 줄바꿈(keep-all)');
      if (kv.word) assert.equal(kv.wordLines, 1, kv.label + ' — "' + kv.word + '" 이(가) 어절 중간에서 쪼개지지 않는다: ' + kv.wordLines + '줄');
    }
    const birth = kvs.find(k => k.label === '출생');
    assert.ok(birth && /목포/.test(birth.text), '출생 칸에 목포: ' + (birth && birth.text));
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('v9.29-7 eyes-round + serious: brow-serious가 눈꺼풀 윗선을 침범하지 않는다 (매서운 눈은 그대로)', async () => {
  const g = await openGame();
  try {
    const p = g.page;
    await p.waitForTimeout(300);
    const r = await p.evaluate(async () => {
      const host = document.createElement('div'); host.id = 'v929brow';
      host.innerHTML =
        '<div id="t_round" style="width:140px;height:243px">' + P2.rig({ look: { skin: 1, hair: 0, eyes: 0, face: 0, nose: 1 }, robe: 'robe0', expr: 'serious', face: 'face0' }) + '</div>' +
        '<div id="t_sharp" style="width:140px;height:243px">' + P2.rig({ look: { skin: 1, hair: 0, eyes: 1, face: 0, nose: 1 }, robe: 'robe0', expr: 'serious', face: 'face0' }) + '</div>';
      document.body.appendChild(host);
      await new Promise(r => setTimeout(r, 500));
      const rd = document.querySelector('#t_round .v925-head'), sh = document.querySelector('#t_sharp .v925-head');
      const rb = document.querySelector('#t_round .v925-b-serious'), sb = document.querySelector('#t_sharp .v925-b-serious');
      const hr = rd.getBoundingClientRect();
      const cs = getComputedStyle(rb);
      let dyUnits = 0;
      if (cs.transform && cs.transform !== 'none') { const m = cs.transform.match(/matrix\(([^)]+)\)/); if (m) dyUnits = Number(m[1].split(',')[5]) / hr.height * 512; }
      async function mask(src) {
        const im = new Image(); im.src = src; await im.decode();
        const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g2 = c.getContext('2d'); g2.drawImage(im, 0, 0);
        const d = g2.getImageData(0, 0, 512, 512).data; const m = new Uint8Array(512 * 512);
        for (let i = 0, j = 3; i < m.length; i++, j += 4) if (d[j] > 40) m[i] = 1;
        return m;
      }
      function overlap(A, Bm, dy) { let n = 0; const d = Math.round(dy); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const y2 = y - d; if (y2 < 0 || y2 >= 512) continue; if (A[y * 512 + x] && Bm[y2 * 512 + x]) n++; } return n; }
      const E = await mask('assets/v925/eyes-round.png'), ES = await mask('assets/v925/eyes-sharp.png'), B = await mask('assets/v925/brow-serious.png');
      const out = {
        roundAttrs: [rd.getAttribute('data-eyes'), rd.getAttribute('data-brow')],
        sharpAttrs: [sh.getAttribute('data-eyes'), sh.getAttribute('data-brow')],
        roundTransform: cs.transform, sharpTransform: getComputedStyle(sb).transform, dyUnits: +dyUnits.toFixed(2),
        rawOverlap: overlap(E, B, 0), afterOverlap: overlap(E, B, dyUnits), sharpOverlap: overlap(ES, B, 0)
      };
      host.remove();
      return out;
    });
    assert.deepEqual(r.roundAttrs, ['round', 'serious'], '라운드 눈 + 진지 표정 조합');
    assert.deepEqual(r.sharpAttrs, ['sharp', 'serious']);
    assert.ok(r.rawOverlap > 500, '보정 전에는 겹쳤다(테스트 전제): ' + r.rawOverlap);
    assert.ok(r.dyUnits < -20 && r.dyUnits > -35, '둥근 눈 + 진지 눈썹에만 위로 올림 보정: ' + r.dyUnits);
    assert.equal(r.afterOverlap, 0, '보정 뒤 brow-serious ∩ eyes-round = 0 (실측 ' + r.afterOverlap + ')');
    assert.equal(r.sharpTransform, 'none', '매서운 눈은 보정하지 않는다(원래 겹침 0)');
    assert.equal(r.sharpOverlap, 0, '매서운 눈 + 진지 눈썹 겹침 0 유지');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});
