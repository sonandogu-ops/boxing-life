/* v9.51 — 동적 사운드 · 타격음 · BGM 고도화 (순수 Web Audio 합성 · 외부 라이브러리 0)
   · 타격 레이어: 잽(가벼운 레더 스냅) · 훅/스트레이트(미드 스맥 + 서브 썸) · 어퍼 · 카운터/크리티컬(서브 드롭 + 메탈릭 크랙 + 관중 함성)
                  가드(먹먹한 썸) · 가드브레이크 · 회피/슬립(필터드 에어 후시) · KO(딥 베이스 드롭 + 메탈릭 벨 공명)
   · 라운드 벨: FM 메탈릭 벨(1링 시작 / 3링 종료·KO)
   · 적응형 관중 앰비언스: 핑크 노이즈 루프 — 경기 중 낮은 웅성거림 → 콤보·저체력에 고조 → KO·승리에 함성
   · 알바 미니게임(v9.50) SFX: 주문 탭 차임(콤보 피치 상승) · 타이밍 스위트스팟 딩 · 분류 스우시 · 영수증 레지스터 차임 · 인연 조우 따뜻한 코드
   · UI·스토리: 따뜻한 나무 클릭 · 확인 · 페이지 넘김 · 보상 카드 코드 스웰
   · 적응형 BGM: 로비(따뜻한 재즈 코드 펄스) · 알바/훈련(경쾌한 리듬 펄스) · 시합(드라이빙 베이스 — 3라운드·저체력에 빨라지고 밝아짐) · 승리/패배 스팅어
   · 기존 설정(boxing-life.sound.v1 · boxing-life.bgm.v1) 100% 존중 · V922 와 같은 AudioContext 하나를 공유(리미터·천장 경유)
   · iOS Safari/WebView: 첫 제스처 언락 · suspended/interrupted resume · visibilitychange 복귀 — 어떤 경로에서도 throw 하지 않는다(헤드리스 포함) */
(function () {
  'use strict';
  if (window.__v951) return;
  window.__v951 = true;
  var W = window;
  var V = W.V951 = W.V951 || { ver: '9.51.0' };
  V.ver = '9.51.0';

  /* ------------------------------------------------------------------ 도우미 */
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function nowMs() { try { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function sget(k) { try { if (typeof W.storageGet === 'function') return W.storageGet(k); } catch (e) { } return null; }
  function sset(k, v) { try { if (typeof W.storageSet === 'function') return W.storageSet(k, v); } catch (e) { } return false; }
  function warn(w, e) { try { if (W.console && st.errors < 20) console.warn('[v951] ' + w, e); } catch (e2) { } }

  var SFX_KEY = 'boxing-life.sound.v1';
  var BGM_KEY = 'boxing-life.bgm.v1';

  var st = V.state = {
    plays: 0, layers: 0, last: '', lastAt: 0, blocked: 0, errors: 0,
    muted: false, bgmMuted: false, base: null, eff: null, force: null, stinger: null,
    tension: 0, combo: 0, bpm: 0, unlocked: false, ctx: false, shared: false, amb: 0, log: []
  };
  V.last = null;

  function sfxMuted() { try { return !!(W.SFX && W.SFX.isMuted && W.SFX.isMuted()); } catch (e) { return false; } }

  /* ==========================================================================
     1. 소리 합성 도우미 (순수 Web Audio — 외부 라이브러리 0)
     ========================================================================== */
  var A = 440;
  function PITCH(m) { return A * Math.pow(2, (m - 69) / 12); }
  function semi(n) { return Math.pow(2, num(n) / 12); }

  function noiseBuf(c, kind) {
    try {
      if (!c.__v951nz) {
        var len = Math.floor(c.sampleRate * 2);
        var w = c.createBuffer(1, len, c.sampleRate), wd = w.getChannelData(0);
        for (var i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
        var p = c.createBuffer(1, len, c.sampleRate), pd = p.getChannelData(0);
        var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (var j = 0; j < len; j++) {
          var x = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759;
          b2 = 0.96900 * b2 + x * 0.1538520; b3 = 0.86650 * b3 + x * 0.3104856;
          b4 = 0.55000 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.0168980;
          pd[j] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
        }
        c.__v951nz = { white: w, pink: p };
      }
      return kind === 'pink' ? c.__v951nz.pink : c.__v951nz.white;
    } catch (e) { return null; }
  }

  function envAD(g, t, a, dur, peak) {
    try {
      var p = Math.max(0.0002, peak);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(p, t + Math.max(0.0008, a));
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.0008, a) + Math.max(0.01, dur));
    } catch (e) { }
  }

  /* o = { type, f0, f1, dur, gain, attack, slide, exp, lp, lp1, q, lpfType, detune, dest } */
  function tone(c, out, t, o) {
    try {
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.f0), t);
      if (o.f1 && o.f1 !== o.f0) {
        var st1 = t + (o.slide || o.dur);
        if (o.exp === false) osc.frequency.linearRampToValueAtTime(Math.max(20, o.f1), st1);
        else osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), st1);
      }
      if (o.detune) { try { osc.detune.setValueAtTime(o.detune, t); } catch (e1) { } }
      var a = o.attack == null ? 0.004 : o.attack;
      envAD(g, t, a, o.dur, o.gain);
      var node = osc;
      if (o.lp) {
        var f = c.createBiquadFilter();
        f.type = o.lpfType || 'lowpass';
        f.frequency.setValueAtTime(Math.max(30, o.lp), t);
        if (o.lp1) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.lp1), t + o.dur);
        f.Q.value = o.q == null ? 0.7 : o.q;
        osc.connect(f); node = f;
      }
      node.connect(g); g.connect(o.dest || out);
      osc.start(t); osc.stop(t + a + o.dur + 0.05);
    } catch (e) { }
  }

  /* FM — 금속성 벨/크랙/스위트스팟 딩. o = { f, f1, ratio, index, dur, gain, attack, idecay, type, dest } */
  function fm(c, out, t, o) {
    try {
      var car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
      car.type = o.type || 'sine'; mod.type = o.mtype || 'sine';
      car.frequency.setValueAtTime(Math.max(20, o.f), t);
      mod.frequency.setValueAtTime(Math.max(20, o.f * (o.ratio || 2.76)), t);
      if (o.f1) car.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + o.dur);
      mg.gain.setValueAtTime(Math.max(1, o.index == null ? o.f : o.index), t);
      try { mg.gain.exponentialRampToValueAtTime(1, t + o.dur * (o.idecay || 0.5)); } catch (e1) { }
      mod.connect(mg); mg.connect(car.frequency);
      var a = o.attack == null ? 0.002 : o.attack;
      envAD(g, t, a, o.dur, o.gain);
      car.connect(g); g.connect(o.dest || out);
      car.start(t); mod.start(t);
      car.stop(t + a + o.dur + 0.06); mod.stop(t + a + o.dur + 0.06);
    } catch (e) { }
  }

  /* 노이즈 원샷. o = { type, f, f1, fdur, q, dur, gain, attack, pink, lp, dest, offset } */
  function noise(c, out, t, o) {
    try {
      var b = noiseBuf(c, o.pink ? 'pink' : 'white');
      if (!b) return;
      var src = c.createBufferSource(); src.buffer = b; src.loop = true;
      var f = c.createBiquadFilter();
      f.type = o.type || 'bandpass';
      f.frequency.setValueAtTime(Math.max(20, o.f || 1000), t);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + (o.fdur || o.dur));
      f.Q.value = o.q == null ? 1 : o.q;
      var node = src;
      if (o.lp) {
        var l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; l.Q.value = 0.6;
        src.connect(f); f.connect(l); node = l;
      } else { src.connect(f); node = f; }
      var g = c.createGain();
      var a = o.attack == null ? 0.003 : o.attack;
      envAD(g, t, a, o.dur, o.gain);
      node.connect(g); g.connect(o.dest || out);
      var off = o.offset == null ? Math.random() * 1.2 : o.offset;
      src.start(t, off); src.stop(t + a + o.dur + 0.06);
    } catch (e) { }
  }

  /* ==========================================================================
     2. 타격·환경·알바·UI 사운드 팔레트 (이름 → 레이어 목록)
     ========================================================================== */
  var LAYERS = {
    /* --- 전투 --- */
    jab: { dur: 0.1, layers: ['leather-snap', 'knuckle-click', 'body-tap'] },
    hook: { dur: 0.24, layers: ['leather-crack', 'mid-smack', 'sub-thud'] },
    straight: { dur: 0.28, layers: ['leather-crack', 'mid-smack', 'sub-thud', 'air-puff'] },
    upper: { dur: 0.32, layers: ['leather-crack', 'heavy-smack', 'deep-boom'] },
    counter: { dur: 0.9, layers: ['sub-drop-boom', 'metallic-crack', 'crowd-gasp', 'crowd-roar'] },
    crit: { dur: 0.8, layers: ['sub-drop-boom', 'metallic-crack', 'sparkle', 'crowd-gasp'] },
    guard: { dur: 0.16, layers: ['muffled-thud', 'low-knock'] },
    guardbreak: { dur: 0.45, layers: ['muffled-thud', 'guard-crack', 'sub-thud'] },
    dodge: { dur: 0.22, layers: ['air-sweep-up', 'air-sweep-down'] },
    slip: { dur: 0.2, layers: ['air-sweep-up', 'air-sweep-down'] },
    ko: { dur: 2.0, layers: ['deep-bass-drop', 'bell-resonance', 'thud', 'crowd-roar'] },
    knockdown: { dur: 0.9, layers: ['deep-bass-drop', 'thud'] },
    bell: { dur: 1.35, layers: ['fm-bell', 'bell-partial', 'bell-body'] },
    bell3: { dur: 2.1, layers: ['fm-bell', 'fm-bell', 'fm-bell'] },
    crowd: { dur: 1.05, layers: ['crowd-roar', 'crowd-gasp'] },
    finish: { dur: 1.2, layers: ['sub-drop-boom', 'metallic-crack', 'sparkle'] },
    /* --- 알바 미니게임 (v9.50) --- */
    orderTap: { dur: 0.14, layers: ['order-chime', 'order-sparkle'] },
    orderCombo: { dur: 0.2, layers: ['order-chime', 'order-sparkle', 'order-third'] },
    orderMiss: { dur: 0.2, layers: ['dull-blip'] },
    timingDing: { dur: 0.42, layers: ['sweet-ding', 'ding-shimmer'] },
    timingGood: { dur: 0.12, layers: ['soft-tick'] },
    timingMiss: { dur: 0.1, layers: ['dead-tick'] },
    sortSwoosh: { dur: 0.14, layers: ['sort-sweep', 'sort-tick'] },
    sortMiss: { dur: 0.14, layers: ['sort-drop'] },
    register: { dur: 0.55, layers: ['register-cha', 'register-ching', 'paper-tick'] },
    warmChord: { dur: 1.15, layers: ['warm-pad', 'warm-shimmer'] },
    warmAccept: { dur: 1.25, layers: ['warm-pad-hi', 'warm-shimmer', 'sparkle'] },
    /* --- UI·스토리 --- */
    click: { dur: 0.05, layers: ['wood-click', 'wood-body'] },
    confirm: { dur: 0.24, layers: ['confirm-a', 'confirm-b'] },
    page: { dur: 0.2, layers: ['page-up', 'page-down'] },
    unlock: { dur: 0.8, layers: ['chord-swell', 'chord-shimmer'] },
    coin: { dur: 0.3, layers: ['coin-a', 'coin-b'] },
    level: { dur: 0.6, layers: ['lvl-1', 'lvl-2', 'lvl-3', 'lvl-4'] },
    win: { dur: 1.0, layers: ['fanfare', 'fanfare-bass', 'crowd-roar'] },
    lose: { dur: 1.1, layers: ['sad-line', 'sad-pad'] },
    door: { dur: 0.22, layers: ['door-thud', 'door-low'] },
    tap: { dur: 0.05, layers: ['wood-click'] }
  };
  V.LAYERS = LAYERS;
  V.names = function () { return Object.keys(LAYERS); };

  function comboRatio(combo) { return semi(Math.min(8, Math.max(0, num(combo))) * 0.5); }
  function tensionRatio(tension) { return semi(cl(num(tension), 0, 1) * 2); }

  /* 순수 계산 — 오디오 장치 없이도 같은 값(테스트 가능) */
  function describe(name, opts) {
    opts = opts || {};
    var info = LAYERS[name];
    if (!info) return null;
    var combo = opts.combo == null ? st.combo : num(opts.combo);
    var tension = opts.tension == null ? st.tension : num(opts.tension);
    var cr = comboRatio(combo), tr = tensionRatio(tension);
    var gain = 1 + Math.min(6, Math.max(0, num(combo))) * 0.05 + cl(num(tension), 0, 1) * 0.12;
    return { name: name, layers: info.layers.slice(), dur: info.dur, pitch: Math.round(cr * tr * 10000) / 10000, gain: Math.round(gain * 1000) / 1000 };
  }
  V.describe = describe;

  /* ---- 팔레트 구현 ---- */
  var S = {};

  S.jab = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    noise(c, out, t, { type: 'bandpass', f: 1900 * p, f1: 3600 * p, fdur: 0.032, q: 1.1, dur: 0.045, gain: 0.3 * g, attack: 0.001 });
    noise(c, out, t, { type: 'highpass', f: 4200, dur: 0.012, gain: 0.1 * g, attack: 0.0008 });
    tone(c, out, t, { type: 'triangle', f0: 235 * p, f1: 150 * p, dur: 0.055, gain: 0.12 * g, slide: 0.04 });
  };
  S.hook = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    noise(c, out, t, { type: 'bandpass', f: 2400 * p, q: 1.2, dur: 0.03, gain: 0.22 * g, attack: 0.001 });
    noise(c, out, t, { type: 'bandpass', f: 760 * p, f1: 430 * p, fdur: 0.09, q: 0.9, dur: 0.1, gain: 0.34 * g, attack: 0.002 });
    tone(c, out, t, { type: 'sine', f0: 122 * p, f1: 52 * p, dur: 0.17, gain: 0.42 * g, slide: 0.14 });
    tone(c, out, t, { type: 'triangle', f0: 180 * p, f1: 92 * p, dur: 0.11, gain: 0.16 * g, slide: 0.09 });
  };
  S.straight = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    noise(c, out, t, { type: 'bandpass', f: 2600 * p, q: 1.2, dur: 0.028, gain: 0.24 * g, attack: 0.001 });
    noise(c, out, t, { type: 'bandpass', f: 680 * p, f1: 390 * p, fdur: 0.11, q: 0.85, dur: 0.12, gain: 0.35 * g, attack: 0.002 });
    tone(c, out, t, { type: 'sine', f0: 98 * p, f1: 42 * p, dur: 0.21, gain: 0.48 * g, slide: 0.17 });
    noise(c, out, t, { type: 'lowpass', f: 1800, dur: 0.05, gain: 0.07 * g, attack: 0.01 });
  };
  S.upper = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 80 * p, f1: 37 * p, dur: 0.25, gain: 0.55 * g, slide: 0.2 });
    noise(c, out, t, { type: 'bandpass', f: 540 * p, f1: 300 * p, fdur: 0.12, q: 0.8, dur: 0.13, gain: 0.33 * g, attack: 0.002 });
    noise(c, out, t, { type: 'highpass', f: 3000 * p, dur: 0.03, gain: 0.18 * g, attack: 0.001 });
  };
  S.counter = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 152 * p, f1: 32 * p, dur: 0.44, gain: 0.58 * g, slide: 0.32 });
    tone(c, out, t, { type: 'triangle', f0: 92 * p, f1: 40 * p, dur: 0.34, gain: 0.26 * g, slide: 0.26 });
    fm(c, out, t, { f: 1900 * p, ratio: 3.71, index: 2400, dur: 0.11, gain: 0.16 * g, idecay: 0.3 });
    fm(c, out, t, { f: 2750 * p, ratio: 2.76, index: 1500, dur: 0.08, gain: 0.09 * g, idecay: 0.3 });
    noise(c, out, t, { type: 'highpass', f: 3200, dur: 0.022, gain: 0.18 * g, attack: 0.001 });
    noise(c, out, t, { type: 'bandpass', f: 1200, q: 0.9, dur: 0.07, gain: 0.24 * g, attack: 0.002 });
    noise(c, out, t + 0.01, { type: 'bandpass', f: 900, f1: 1400, fdur: 0.24, q: 0.5, dur: 0.3, gain: 0.14 * g, attack: 0.055 });
    noise(c, out, t + 0.06, { type: 'bandpass', f: 640, f1: 1100, fdur: 0.6, q: 0.4, dur: 0.8, gain: 0.18 * g, attack: 0.18 });
  };
  S.crit = function (c, t, out, o) {
    var p = o.pitch * 1.06, g = o.gain;
    S.counter(c, t, out, { pitch: p, gain: g * 0.95 });
    fm(c, out, t + 0.02, { f: 3200, ratio: 2.0, index: 1400, dur: 0.2, gain: 0.1 * g, idecay: 0.25 });
    fm(c, out, t + 0.05, { f: 4200, ratio: 1.41, index: 900, dur: 0.16, gain: 0.06 * g });
  };
  S.guard = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    noise(c, out, t, { type: 'lowpass', f: 280 * p, q: 0.8, dur: 0.12, gain: 0.32 * g, attack: 0.003 });
    tone(c, out, t, { type: 'sine', f0: 96 * p, f1: 64 * p, dur: 0.1, gain: 0.32 * g, slide: 0.08 });
    noise(c, out, t, { type: 'bandpass', f: 420, q: 1.4, dur: 0.04, gain: 0.1 * g, attack: 0.002 });
  };
  S.guardbreak = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    S.guard(c, t, out, o);
    noise(c, out, t, { type: 'bandpass', f: 1500 * p, f1: 900 * p, fdur: 0.2, q: 0.6, dur: 0.22, gain: 0.26 * g, attack: 0.004 });
    tone(c, out, t, { type: 'sawtooth', f0: 185 * p, f1: 82 * p, dur: 0.24, gain: 0.16 * g, slide: 0.2, lp: 1200 });
  };
  S.dodge = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    noise(c, out, t, { type: 'bandpass', f: 420 * p, f1: 1750 * p, fdur: 0.09, q: 1.3, dur: 0.1, gain: 0.28 * g, attack: 0.018 });
    noise(c, out, t + 0.075, { type: 'bandpass', f: 1650 * p, f1: 380 * p, fdur: 0.13, q: 1.2, dur: 0.14, gain: 0.24 * g, attack: 0.015 });
  };
  S.slip = function (c, t, out, o) {
    var p = o.pitch * 0.94, g = o.gain;
    S.dodge(c, t, out, { pitch: p, gain: g });
    tone(c, out, t + 0.02, { type: 'sine', f0: 620 * p, f1: 1120 * p, dur: 0.11, gain: 0.07 * g, slide: 0.09 });
  };
  S.ko = function (c, t, out, o) {
    var g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 92, f1: 24, dur: 1.0, gain: 0.62 * g, slide: 0.78 });
    tone(c, out, t, { type: 'triangle', f0: 62, f1: 30, dur: 0.8, gain: 0.28 * g, slide: 0.65 });
    fm(c, out, t + 0.05, { f: 660, ratio: 2.76, index: 660, dur: 1.85, gain: 0.2 * g, idecay: 0.35 });
    fm(c, out, t + 0.05, { f: 990, ratio: 1.41, index: 420, dur: 1.35, gain: 0.09 * g, idecay: 0.4 });
    noise(c, out, t, { type: 'lowpass', f: 210, q: 0.8, dur: 0.2, gain: 0.38 * g, attack: 0.003 });
    noise(c, out, t + 0.14, { type: 'bandpass', f: 520, f1: 1200, fdur: 0.9, q: 0.4, dur: 1.3, gain: 0.26 * g, attack: 0.25 });
  };
  S.knockdown = function (c, t, out, o) {
    var g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 86, f1: 28, dur: 0.7, gain: 0.5 * g, slide: 0.55 });
    noise(c, out, t, { type: 'lowpass', f: 230, q: 0.8, dur: 0.18, gain: 0.32 * g, attack: 0.003 });
  };
  S.bell = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    fm(c, out, t, { f: 1040 * p, ratio: 2.76, index: 1300, dur: 1.25, gain: 0.21 * g, idecay: 0.3 });
    fm(c, out, t, { f: 1560 * p, ratio: 1.41, index: 800, dur: 0.78, gain: 0.09 * g, idecay: 0.35 });
    tone(c, out, t, { type: 'sine', f0: 3120 * p, dur: 0.34, gain: 0.032 * g });
    tone(c, out, t, { type: 'sine', f0: 520 * p, dur: 0.42, gain: 0.05 * g });
  };
  S.bell3 = function (c, t, out, o) {
    S.bell(c, t, out, o);
    S.bell(c, t + 0.24, out, { pitch: o.pitch, gain: o.gain * 0.92 });
    S.bell(c, t + 0.48, out, { pitch: o.pitch, gain: o.gain * 0.85 });
  };
  S.crowd = function (c, t, out, o) {
    var g = o.gain;
    noise(c, out, t, { type: 'bandpass', f: 650, f1: 1200, fdur: 0.5, q: 0.45, dur: 1.0, gain: 0.2 * g, attack: 0.08 });
    noise(c, out, t + 0.02, { type: 'bandpass', f: 1300, q: 0.7, dur: 0.5, gain: 0.07 * g, attack: 0.05 });
  };
  S.finish = function (c, t, out, o) {
    S.counter(c, t, out, o);
    fm(c, out, t + 0.08, { f: 2200, ratio: 2.0, index: 1000, dur: 0.3, gain: 0.08 * o.gain });
  };

  /* --- 알바 미니게임 --- */
  S.orderTap = function (c, t, out, o) {
    var p = o.pitch, g = o.gain, f = 1320 * p;
    tone(c, out, t, { type: 'sine', f0: f, dur: 0.09, gain: 0.3 * g, attack: 0.002 });
    tone(c, out, t, { type: 'triangle', f0: f * 1.5, dur: 0.07, gain: 0.12 * g, attack: 0.002 });
    tone(c, out, t, { type: 'sine', f0: f * 2, dur: 0.05, gain: 0.08 * g, attack: 0.002 });
    noise(c, out, t, { type: 'highpass', f: 5200, dur: 0.012, gain: 0.09 * g, attack: 0.001 });
  };
  S.orderCombo = function (c, t, out, o) {
    S.orderTap(c, t, out, o);
    var p = o.pitch, g = o.gain, f = 1320 * p;
    tone(c, out, t + 0.03, { type: 'triangle', f0: f * 1.25, dur: 0.1, gain: 0.14 * g, attack: 0.002 });
    tone(c, out, t + 0.06, { type: 'sine', f0: f * 1.5, dur: 0.12, gain: 0.13 * g, attack: 0.002 });
  };
  S.orderMiss = function (c, t, out, o) {
    var g = o.gain;
    tone(c, out, t, { type: 'triangle', f0: 220, f1: 168, dur: 0.16, gain: 0.17 * g, slide: 0.14 });
    tone(c, out, t, { type: 'sine', f0: 164, dur: 0.12, gain: 0.09 * g });
  };
  S.timingDing = function (c, t, out, o) {
    var p = o.pitch, g = o.gain, f = 2093 * p;
    fm(c, out, t, { f: f, ratio: 2.0, index: 900, dur: 0.34, gain: 0.28 * g, idecay: 0.25 });
    tone(c, out, t, { type: 'sine', f0: f, dur: 0.22, gain: 0.13 * g, attack: 0.002 });
    tone(c, out, t + 0.03, { type: 'sine', f0: f * 1.5, dur: 0.16, gain: 0.08 * g, attack: 0.002 });
  };
  S.timingGood = function (c, t, out, o) {
    var p = o.pitch, g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 880 * p, dur: 0.09, gain: 0.22 * g, attack: 0.002 });
    tone(c, out, t, { type: 'triangle', f0: 1320 * p, dur: 0.05, gain: 0.08 * g, attack: 0.002 });
  };
  S.timingMiss = function (c, t, out, o) {
    noise(c, out, t, { type: 'lowpass', f: 520, dur: 0.07, gain: 0.2 * o.gain, attack: 0.003 });
  };
  S.sortSwoosh = function (c, t, out, o) {
    var p = o.pitch, g = o.gain, up = o.dir !== 'l';
    noise(c, out, t, { type: 'bandpass', f: up ? 600 * p : 1800 * p, f1: up ? 1900 * p : 520 * p, fdur: 0.09, q: 1.2, dur: 0.11, gain: 0.3 * g, attack: 0.01 });
    tone(c, out, t + 0.01, { type: 'triangle', f0: up ? 1200 * p : 900 * p, dur: 0.03, gain: 0.09 * g });
  };
  S.sortMiss = function (c, t, out, o) {
    noise(c, out, t, { type: 'bandpass', f: 900, f1: 300, fdur: 0.12, q: 0.9, dur: 0.13, gain: 0.2 * o.gain, attack: 0.006 });
  };
  S.register = function (c, t, out, o) {
    var g = o.gain;
    fm(c, out, t, { f: 1568, ratio: 2.76, index: 900, dur: 0.18, gain: 0.19 * g, idecay: 0.3 });
    tone(c, out, t, { type: 'sine', f0: 1568, dur: 0.12, gain: 0.07 * g });
    noise(c, out, t, { type: 'bandpass', f: 4200, q: 0.8, dur: 0.05, gain: 0.12 * g, attack: 0.005 });
    fm(c, out, t + 0.09, { f: 2093, ratio: 2.76, index: 1100, dur: 0.42, gain: 0.24 * g, idecay: 0.3 });
    tone(c, out, t + 0.09, { type: 'triangle', f0: 2093, dur: 0.3, gain: 0.07 * g });
    tone(c, out, t, { type: 'triangle', f0: 180, f1: 120, dur: 0.1, gain: 0.18 * g, slide: 0.08 });
  };
  S.warmChord = function (c, t, out, o) {
    var g = o.gain, notes = [349.23, 440, 523.25, 659.25];
    for (var i = 0; i < notes.length; i++) {
      tone(c, out, t + i * 0.03, { type: 'triangle', f0: notes[i], dur: 1.1, gain: 0.05 * g, attack: 0.09, lp: 1700 });
      tone(c, out, t + i * 0.03, { type: 'sine', f0: notes[i] * 2, dur: 0.7, gain: 0.014 * g, attack: 0.1, lp: 2400 });
    }
    tone(c, out, t + 0.18, { type: 'sine', f0: 1046.5, dur: 0.55, gain: 0.022 * g, attack: 0.08 });
  };
  S.warmAccept = function (c, t, out, o) {
    var g = o.gain, notes = [392, 493.88, 587.33, 783.99];
    for (var i = 0; i < notes.length; i++) {
      tone(c, out, t + i * 0.04, { type: 'triangle', f0: notes[i], dur: 1.2, gain: 0.05 * g, attack: 0.08, lp: 1900 });
      tone(c, out, t + i * 0.04, { type: 'sine', f0: notes[i] * 2, dur: 0.8, gain: 0.015 * g, attack: 0.09, lp: 2600 });
    }
    fm(c, out, t + 0.22, { f: 1568, ratio: 2.0, index: 700, dur: 0.45, gain: 0.07 * g, idecay: 0.25 });
    fm(c, out, t + 0.3, { f: 2093, ratio: 2.0, index: 600, dur: 0.35, gain: 0.05 * g });
  };

  /* --- UI·스토리 --- */
  S.click = function (c, t, out, o) {
    var g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 430, f1: 340, dur: 0.035, gain: 0.2 * g, slide: 0.03 });
    noise(c, out, t, { type: 'bandpass', f: 900, q: 2, dur: 0.02, gain: 0.12 * g, attack: 0.001 });
    tone(c, out, t, { type: 'triangle', f0: 210, dur: 0.04, gain: 0.07 * g });
  };
  S.confirm = function (c, t, out, o) {
    var g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 523.25, dur: 0.08, gain: 0.17 * g, attack: 0.002 });
    tone(c, out, t + 0.07, { type: 'sine', f0: 783.99, dur: 0.14, gain: 0.17 * g, attack: 0.002 });
    tone(c, out, t + 0.07, { type: 'triangle', f0: 1568, dur: 0.1, gain: 0.04 * g, attack: 0.002 });
  };
  S.page = function (c, t, out, o) {
    var g = o.gain;
    noise(c, out, t, { type: 'bandpass', f: 2600, f1: 900, fdur: 0.13, q: 0.8, dur: 0.14, gain: 0.16 * g, attack: 0.02 });
    noise(c, out, t + 0.04, { type: 'bandpass', f: 1400, f1: 600, fdur: 0.09, q: 0.8, dur: 0.1, gain: 0.08 * g, attack: 0.015 });
  };
  S.unlock = function (c, t, out, o) {
    var g = o.gain, notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) tone(c, out, t + i * 0.025, { type: 'triangle', f0: notes[i], dur: 0.75, gain: 0.05 * g, attack: 0.07, lp: 2200 });
    tone(c, out, t + 0.1, { type: 'sine', f0: 1568, dur: 0.4, gain: 0.025 * g, attack: 0.05 });
  };
  S.coin = function (c, t, out, o) {
    var g = o.gain;
    fm(c, out, t, { f: 2217, ratio: 2.76, index: 900, dur: 0.16, gain: 0.11 * g, idecay: 0.3 });
    fm(c, out, t + 0.045, { f: 2959, ratio: 1.41, index: 800, dur: 0.22, gain: 0.09 * g, idecay: 0.3 });
    tone(c, out, t + 0.045, { type: 'sine', f0: 2959, dur: 0.1, gain: 0.03 * g });
  };
  S.level = function (c, t, out, o) {
    var g = o.gain, notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      var last = i === notes.length - 1;
      tone(c, out, t + i * 0.07, { type: 'triangle', f0: notes[i], dur: last ? 0.35 : 0.1, gain: 0.11 * g, attack: 0.003 });
      tone(c, out, t + i * 0.07, { type: 'sine', f0: notes[i] * 2, dur: last ? 0.3 : 0.07, gain: 0.035 * g, attack: 0.003 });
    }
  };
  S.win = function (c, t, out, o) {
    var g = o.gain, notes = [392, 523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      var last = i === notes.length - 1;
      tone(c, out, t + i * 0.11, { type: 'sawtooth', f0: notes[i], dur: last ? 0.7 : 0.24, gain: 0.1 * g, attack: 0.02, lp: 2400 });
      tone(c, out, t + i * 0.11, { type: 'triangle', f0: notes[i] / 2, dur: last ? 0.6 : 0.2, gain: 0.055 * g, attack: 0.015, lp: 1400 });
    }
    fm(c, out, t + 0.36, { f: 1046.5, ratio: 2.76, index: 900, dur: 0.8, gain: 0.11 * g, idecay: 0.3 });
    noise(c, out, t + 0.04, { type: 'bandpass', f: 650, f1: 1100, fdur: 0.7, q: 0.4, dur: 0.9, gain: 0.13 * g, attack: 0.16 });
  };
  S.lose = function (c, t, out, o) {
    var g = o.gain, notes = [392, 349.23, 311.13, 261.63];
    for (var i = 0; i < notes.length; i++) tone(c, out, t + i * 0.2, { type: 'triangle', f0: notes[i], dur: 0.5, gain: 0.1 * g, attack: 0.04, lp: 900 });
    tone(c, out, t, { type: 'sine', f0: 60, dur: 1.0, gain: 0.12 * g, attack: 0.05 });
  };
  S.door = function (c, t, out, o) {
    var g = o.gain;
    noise(c, out, t, { type: 'lowpass', f: 260, q: 0.7, dur: 0.17, gain: 0.26 * g, attack: 0.004 });
    tone(c, out, t, { type: 'sine', f0: 74, f1: 50, dur: 0.18, gain: 0.22 * g, slide: 0.15 });
  };
  S.tap = function (c, t, out, o) {
    var g = o.gain;
    tone(c, out, t, { type: 'sine', f0: 520, dur: 0.025, gain: 0.07 * g, attack: 0.001 });
    noise(c, out, t, { type: 'bandpass', f: 1400, q: 1.5, dur: 0.012, gain: 0.04 * g, attack: 0.001 });
  };

  /* ==========================================================================
     3. 하나뿐인 AudioContext 공유 + 마스터 체인(리미터 · 천장)
     ========================================================================== */
  var RealAC = W.AudioContext || W.webkitAudioContext || null;
  var CAPTURED = null, AC = null, G = null, CAP_OK = false;
  var NO_AUDIO = false;
  try { NO_AUDIO = !!navigator.webdriver; } catch (e) { }

  /* v9.51 — 모든 합성(V922 + V951)이 destination 에 닿기 전에 하나의 최종 리미터·천장을 함께 지난다.
     V922 는 자기 체인 끝(천장 0.96)을 destination 에 곧바로 연결하므로, AudioContext 가 만들어지는 바로 그 순간
     (Proxy construct) connect 를 감싸 destination 행을 공용 싱크로 돌린다 → 두 그래프가 겹쳐도 합산 피크 ≤ 0.95. */
  function installSink(c) {
    if (!c || c.__v951sink) return;
    try {
      var realDest = c.destination;
      var origConnect = (typeof AudioNode !== 'undefined' && AudioNode.prototype.connect) || null;
      if (!origConnect) return;
      var sinkIn = c.createGain(); sinkIn.gain.value = 0.92;
      var lim = c.createDynamicsCompressor();
      try {
        lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 16;
        lim.attack.value = 0.001; lim.release.value = 0.12;
      } catch (e1) { }
      var ceil = c.createWaveShaper();
      var N = 2001, curve = new Float32Array(N), CAP = 0.95;
      for (var i = 0; i < N; i++) {
        var x = i / (N - 1) * 2 - 1;
        curve[i] = x < -CAP ? -CAP : (x > CAP ? CAP : x);
      }
      ceil.curve = curve; ceil.oversample = 'none';
      sinkIn.connect(lim); lim.connect(ceil);
      try { ceil.__v951final = true; } catch (e2) { }
      origConnect.call(ceil, realDest);
      try { c.__v951sink = sinkIn; } catch (e3) { }
      AudioNode.prototype.connect = function (dest) {
        try {
          if (this && this.context === c && dest === realDest && !this.__v951final) {
            var a = Array.prototype.slice.call(arguments);
            a[0] = sinkIn;
            return origConnect.apply(this, a);
          }
        } catch (e4) { }
        return origConnect.apply(this, arguments);
      };
    } catch (e) { }
  }

  function installCapture() {
    if (CAP_OK || !RealAC) return;
    CAP_OK = true;
    try {
      var P = new Proxy(RealAC, {
        construct: function (T, args) {
          var inst = Reflect.construct(T, args);
          if (!CAPTURED) {
            CAPTURED = inst;
            installSink(inst);          /* V922 가 destination 에 연결하기 전에 공용 싱크를 먼저 건다 */
          }
          return inst;
        }
      });
      W.AudioContext = P;
      if (W.webkitAudioContext) W.webkitAudioContext = P;
    } catch (e) { CAP_OK = false; RealAC = null; }
  }
  installCapture();

  function acResume(c) {
    try {
      c = c || AC;
      if (c && (c.state === 'suspended' || c.state === 'interrupted') && c.resume) {
        var p = c.resume();
        if (p && p.catch) p.catch(function () { });
        st.unlocked = true;
        return true;
      }
    } catch (e) { }
    return false;
  }

  function buildGraph(c) {
    if (G) return;
    try {
      var master = c.createGain(); master.gain.value = 0.8;
      var lim = null, ceil = null;
      try {
        lim = c.createDynamicsCompressor();
        lim.threshold.value = -8; lim.knee.value = 0; lim.ratio.value = 20;
        lim.attack.value = 0.001; lim.release.value = 0.12;
      } catch (e1) { lim = null; }
      try {
        ceil = c.createWaveShaper();
        var N = 2001, curve = new Float32Array(N), CAP = 0.9;
        for (var i = 0; i < N; i++) {
          var x = i / (N - 1) * 2 - 1;
          curve[i] = x < -CAP ? -CAP : (x > CAP ? CAP : x);
        }
        ceil.curve = curve; ceil.oversample = 'none';
      } catch (e2) { ceil = null; }
      if (lim) { master.connect(lim); if (ceil) { lim.connect(ceil); ceil.connect(c.destination); } else lim.connect(c.destination); }
      else if (ceil) { master.connect(ceil); ceil.connect(c.destination); }
      else master.connect(c.destination);
      var sfx = c.createGain(); sfx.gain.value = 0.55; sfx.connect(master);
      var bgm = c.createGain(); bgm.gain.value = 0.0001; bgm.connect(master);
      var amb = c.createGain(); amb.gain.value = 0.0001; amb.connect(master);
      G = { master: master, lim: lim, ceil: ceil, sfx: sfx, bgm: bgm, amb: amb, ambSrc: null, ambFilt: null };
      st.ctx = true; st.shared = true;
    } catch (e) { G = null; st.ctx = false; }
  }

  function getAC() {
    if (AC) return AC;
    if (NO_AUDIO) return null;
    if (!CAPTURED) {
      /* V922 이 같은 AudioContext 하나를 만들도록 먼저 깨운다(알 수 없는 이름은 소리를 내지 않는다) */
      try { if (W.V922 && typeof W.V922.hitLayer === 'function') W.V922.hitLayer('__v951init__'); } catch (e) { }
    }
    if (!CAPTURED) {
      try { if (RealAC) CAPTURED = new RealAC(); } catch (e) { }
    }
    if (!CAPTURED) return null;
    AC = CAPTURED;
    buildGraph(AC);
    return AC;
  }

  /* ==========================================================================
     4. SFX 재생 진입점 — V951.sfx(name, opts)
     ========================================================================== */
  function ctxOpts(extra) {
    var o = { combo: 0, tension: st.tension };
    try {
      if (W.M) {
        o.combo = num(M.combo); o.round = num(M.round); o.myHp = num(M.myHp); o.oppHp = num(M.oppHp);
        if (num(M.round) >= 3 || (num(M.myHp) > 0 && num(M.myHp) <= 30) || (num(M.oppHp) > 0 && num(M.oppHp) <= 30)) o.tension = 1;
      }
    } catch (e) { }
    try {
      if (W.V96 && W.V96.R) {
        var R = W.V96.R, me = R.me;
        if (me && me.punch && me.punch.cmd) o.cmd = me.punch.cmd;
        if (me && me.weaveT > R.w) o.dodgeWin = true;
        if (me && me.guard) o.guardOn = true;
        if (R.op && R.op.guardT > R.w) o.guarded = true;
      }
    } catch (e) { }
    if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) o[k] = extra[k];
    return o;
  }
  V.ctxOpts = ctxOpts;

  function play(name, opts) {
    opts = opts || {};
    if (sfxMuted()) { st.blocked++; return false; }
    var info = LAYERS[name];
    if (!info) return false;
    var tnow = nowMs();
    if (!opts.force && !opts.offline && st.last === name && (tnow - st.lastAt) < 32) return false;
    var d = describe(name, opts);
    var merged = {
      pitch: d.pitch, gain: d.gain,
      combo: opts.combo == null ? st.combo : num(opts.combo),
      tension: opts.tension == null ? st.tension : num(opts.tension),
      dir: opts.dir
    };
    st.plays++; st.last = name; st.lastAt = tnow; st.lastDesc = d;
    st.log.push({ n: name, p: d.pitch, g: d.gain, at: Math.round(tnow) });
    if (st.log.length > 40) st.log.shift();
    V.last = { name: name, pitch: d.pitch, gain: d.gain, layers: d.layers, opts: merged, at: tnow };
    if (opts.offline) return true;
    var c = getAC();
    if (!c || !G) return true;
    acResume(c);
    try { S[name](c, c.currentTime + 0.002, G.sfx, merged); st.layers++; }
    catch (e) { st.errors++; warn('sfx ' + name, e); }
    return true;
  }
  V.sfx = play;
  V.preview = function (name, opts) { opts = opts || {}; opts.force = true; return play(name, opts); };

  /* ==========================================================================
     5. 알바(v9.50) 미니게임 소리 연결 — 일반 mp3 대신 이 구간 전용 팔레트
     ========================================================================== */
  function jobCtx() {
    try {
      if (W.V950 && W.V950.enc) return { where: 'enc', enc: W.V950.enc, job: W.V950.job || {} };
      if (W.V950 && W.V950.job) {
        var j = W.V950.job;
        if (!j.done) return { where: j.phase === 'hint' ? 'hint' : 'play', job: j };
        if (typeof document !== 'undefined' && document.querySelector('#v950sheet[data-v950-receipt]')) return { where: 'receipt', job: j };
      }
    } catch (e) { }
    return null;
  }
  V.jobCtx = jobCtx;

  function jobSfx(name, jc) {
    var j = jc.job || {};
    var combo = num(j.combo);
    if (jc.where === 'enc') {
      var e = jc.enc;
      if (name === 'card') { if (e && e.resolved && e.accepted) return play('warmAccept', { combo: 0, force: true }); return play('warmChord', { combo: 0, force: true }); }
      if (name === 'coin') return play('click', { combo: 0, force: true });
      if (name === 'tap') return play('page', { combo: 0, force: true });
      return false;
    }
    if (jc.where === 'hint') {
      if (name === 'tap') return play('confirm', { combo: 0, force: true });
      return false;
    }
    if (jc.where === 'receipt') {
      if (name === 'card' || name === 'level') return play('register', { combo: 0, force: true });
      if (name === 'tap') return play('click', { combo: 0, force: true });
      return false;
    }
    var kind = j.kind;
    if (name === 'tap') return play('click', { combo: 0, force: true });
    if (kind === 'serve') {
      if (name === 'coin') return play('orderTap', { combo: combo, force: true });
      if (name === 'level') return play('orderCombo', { combo: combo, force: true });
      if (name === 'whoosh') return play('orderMiss', { combo: 0, force: true });
    } else if (kind === 'timing') {
      if (name === 'punch') return play('timingGood', { combo: num(j.streak), force: true });
      if (name === 'level') return play('timingDing', { combo: num(j.streak), force: true });
      if (name === 'whoosh') return play('timingMiss', { combo: 0, force: true });
    } else if (kind === 'sort') {
      if (name === 'coin') return play('sortSwoosh', { combo: combo, dir: 'l', force: true });
      if (name === 'level') return play('sortSwoosh', { combo: combo, dir: 'r', force: true });
      if (name === 'whoosh') return play('sortMiss', { combo: 0, force: true });
    }
    if (name === 'card') return play('register', { combo: 0, force: true });
    return false;
  }

  /* ==========================================================================
     6. SFX.play 래퍼 — 기존 호출 지점 전부를 그대로 타고 들어간다
     ========================================================================== */
  var EXTRA_ONLY = { guard: 1, guardbreak: 1, dodge: 1, slip: 1, crit: 1, counter: 1, ko: 1, knockdown: 1, finish: 1, bell3: 1 };

  function react(name, opts) {
    var o = ctxOpts(opts);
    if (name === 'punch') {
      if (o.guarded) return play('guard', o);
      if (o.cmd === 'hook') return play('hook', o);
      if (o.cmd === 'upper') return play('upper', o);
      var r = play('jab', o);
      if (num(o.combo) >= 3) crowdBoost(0.45);
      return r;
    }
    if (name === 'heavy') {
      if (o.guarded) return play('guardbreak', o);
      if (o.cmd === 'upper') return play('upper', o);
      if (num(o.combo) >= 3) crowdBoost(0.55);
      return play('straight', o);
    }
    if (name === 'whoosh') return play(o.dodgeWin ? 'dodge' : (o.cmd === 'hook' || o.cmd === 'upper' ? 'slip' : 'dodge'), o);
    if (name === 'bell') return play('bell', o);
    if (name === 'crowd') { crowdBoost(0.8); return play('crowd', o); }
    if (name === 'tap') return play('click', o);
    if (name === 'card') return play('unlock', o);
    if (name === 'coin') return play('coin', o);
    if (name === 'level') return play('level', o);
    if (name === 'win') { play('win', o); if (bgm.base === 'fight' && bgmStartKind()) stinger('victory'); return true; }
    if (name === 'lose') { play('lose', o); if (bgm.base === 'fight' && bgmStartKind()) stinger('defeat'); return true; }
    if (name === 'door') return play('door', o);
    return false;
  }
  function bgmStartKind() { try { return !!(W.M && (M.finished || M.result)); } catch (e) { return true; } }

  function installSfx() {
    if (!W.SFX || typeof W.SFX.play !== 'function' || W.SFX.play.__v951) return;
    var orig = W.SFX.play;
    var wrapped = function (name, opts) {
      try {
        if (sfxMuted()) return orig.apply(this, arguments);
        var jc = jobCtx();
        if (jc && jobSfx(name, jc)) return;
        if (EXTRA_ONLY[name]) { play(name, opts || ctxOpts()); return; }
        var r = orig.apply(this, arguments);
        try { react(name, opts); } catch (e) { st.errors++; }
        return r;
      } catch (e) {
        st.errors++; warn('sfx wrap', e);
        try { return orig.apply(this, arguments); } catch (e2) { }
      }
    };
    wrapped.__v951 = true;
    W.SFX.play = wrapped;
  }

  /* V922 합성 진입점(임팩트·전용 레이어)에 V951 레이어를 얹는다 */
  function installV922() {
    if (!W.V922) return;
    try {
      if (typeof W.V922.hitLayer === 'function' && !W.V922.hitLayer.__v951) {
        var hl = W.V922.hitLayer;
        var hlw = function (name) {
          var r = hl.apply(this, arguments);
          try {
            if (!sfxMuted() && !(W.V950 && W.V950.job && !W.V950.job.done) && !(W.V950 && W.V950.enc)) {
              if (name === 'crit') play('crit', ctxOpts());
              else if (name === 'guardbreak') play('guardbreak', ctxOpts());
              else if (name === 'guard') play('guard', ctxOpts());
              else if (name === 'dodge') play('dodge', ctxOpts());
              else if (name === 'finish') play('finish', ctxOpts());
            }
          } catch (e) { st.errors++; }
          return r;
        };
        hlw.__v951 = true;
        W.V922.hitLayer = hlw;
      }
      if (typeof W.V922.impactSound === 'function' && !W.V922.impactSound.__v951) {
        var is = W.V922.impactSound;
        var isw = function (kind) {
          var r = is.apply(this, arguments);
          try {
            if (!sfxMuted()) {
              if (kind === 'counter') play('counter', ctxOpts());
              else if (kind === 'ko') { play('ko', ctxOpts()); crowdBoost(0.95); }
              else if (kind === 'justguard') play('guard', ctxOpts());
            }
          } catch (e) { st.errors++; }
          return r;
        };
        isw.__v951 = true;
        W.V922.impactSound = isw;
      }
      if (W.V922.api && typeof W.V922.api.audio === 'function' && !W.V922.api.audio.__v951) {
        var oa = W.V922.api.audio;
        var ow = function () {
          var r = oa.apply(this, arguments);
          try {
            var s = V.BGM.status();
            r.mode = s.map922; r.bgm = s.map922; r.muted = s.muted; r.playing = s.playing;
          } catch (e) { }
          return r;
        };
        ow.__v951 = true;
        W.V922.api.audio = ow;
      }
    } catch (e) { warn('v922 wrap', e); }
  }

  /* ==========================================================================
     7. 적응형 BGM — 로비 · 알바 · 훈련 · 시합(라운드3/저체력 가속) · 승패 스팅어
     ========================================================================== */
  var LOOP = {
    lobby: { bpm: 76, bars: 4, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], roots: [41, 40, 38, 36] },
    train: { bpm: 112, bars: 4, chords: [[57, 60, 64, 67], [57, 60, 64, 67], [59, 62, 66, 69], [60, 64, 67, 71]], roots: [45, 45, 50, 48] },
    job: { bpm: 110, bars: 4, chords: [[53, 57, 60, 64], [53, 57, 60, 64], [55, 59, 62, 66], [50, 53, 57, 60]], roots: [41, 41, 43, 38] },
    fight: { bpm: 124, bars: 4, chords: [[45, 48, 52, 55], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]], roots: [33, 33, 38, 31] }
  };
  V.LOOP = LOOP;
  var BGM_LVL = { lobby: 0.27, train: 0.24, job: 0.23, fight: 0.24, victory: 0.3, defeat: 0.24 };

  function tempoOf(mode, tension, combo) {
    if (mode === 'lobby') return 76;
    if (mode === 'train') return 112;
    if (mode === 'job') return 110;
    if (mode === 'fight') return 124 + (num(tension) >= 0.5 ? 10 : 0) + (num(combo) >= 4 ? 3 : 0);
    if (mode === 'victory') return 108;
    if (mode === 'defeat') return 72;
    return 0;
  }
  V.tempoOf = tempoOf;

  /* ---- BGM 악기 ---- */
  var B = {};
  B.kick = function (c, out, t, g) {
    tone(c, out, t, { type: 'sine', f0: 120, f1: 45, dur: 0.12, gain: g, slide: 0.1 });
    noise(c, out, t, { type: 'lowpass', f: 220, dur: 0.02, gain: g * 0.35, attack: 0.001 });
  };
  B.kickSoft = function (c, out, t, g) {
    tone(c, out, t, { type: 'sine', f0: 92, f1: 48, dur: 0.15, gain: g, slide: 0.12 });
  };
  B.snare = function (c, out, t, g) {
    noise(c, out, t, { type: 'bandpass', f: 1900, q: 0.9, dur: 0.09, gain: g, attack: 0.002 });
    tone(c, out, t, { type: 'triangle', f0: 190, dur: 0.05, gain: g * 0.45 });
  };
  B.brush = function (c, out, t, g) {
    noise(c, out, t, { type: 'bandpass', f: 2400, q: 0.8, dur: 0.055, gain: g, attack: 0.012 });
  };
  B.hat = function (c, out, t, g) {
    noise(c, out, t, { type: 'highpass', f: 7200, dur: 0.02, gain: g, attack: 0.001 });
  };
  B.tock = function (c, out, t, hi) {
    tone(c, out, t, { type: 'triangle', f0: hi ? 1420 : 1040, dur: 0.025, gain: 0.035, attack: 0.001 });
  };
  B.bass = function (c, out, t, f, dur, g, type, cut) {
    tone(c, out, t, { type: type || 'triangle', f0: f, dur: dur, gain: g, attack: 0.008, lp: cut || 700 });
  };
  B.epChord = function (c, out, t, notes, dur, g) {
    for (var i = 0; i < notes.length; i++) {
      var f = PITCH(notes[i]);
      tone(c, out, t, { type: 'triangle', f0: f, dur: dur, gain: g, attack: 0.012, lp: 1800 });
      tone(c, out, t, { type: 'sine', f0: f, dur: dur * 0.9, gain: g * 0.45, attack: 0.02, lp: 1500 });
    }
  };
  B.pad = function (c, out, t, notes, dur, g) {
    for (var i = 0; i < notes.length; i++) tone(c, out, t, { type: 'triangle', f0: PITCH(notes[i]), dur: dur, gain: g, attack: 0.03, lp: 1300 });
  };
  B.pluck = function (c, out, t, f, dur, g) {
    tone(c, out, t, { type: 'sine', f0: f, dur: dur, gain: g, attack: 0.004 });
    tone(c, out, t, { type: 'triangle', f0: f * 2, dur: dur * 0.5, gain: g * 0.2, attack: 0.003 });
  };
  B.crackle = function (c, out, t) {
    noise(c, out, t, { type: 'bandpass', f: 5200, q: 2, dur: 0.012, gain: 0.012, attack: 0.001 });
  };

  function pStep(c, out, mode, s, t, tension, combo) {
    var P = LOOP[mode]; if (!P) return;
    var bar = Math.floor(s / 16) % P.bars, ss = s % 16;
    var ch = P.chords[bar], root = P.roots[bar];
    if (mode === 'lobby') {
      if (ss === 0 || ss === 10) B.kickSoft(c, out, t, 0.2);
      if (ss === 4 || ss === 12) B.brush(c, out, t, 0.055);
      if (ss % 2 === 1) B.hat(c, out, t, 0.022);
      if (ss % 4 === 0) B.crackle(c, out, t);
      if (ss === 0 || ss === 6 || ss === 11) B.bass(c, out, t, PITCH(root - 12), 0.34, 0.16, 'triangle', 520);
      if (ss === 0) B.epChord(c, out, t, ch, 0.95, 0.032);
      if (ss === 8) B.epChord(c, out, t, ch.slice(1), 0.7, 0.021);
      if (ss === 3 || ss === 7 || ss === 13) B.pluck(c, out, t, PITCH(ch[(ss + bar) % ch.length] + 12), 0.22, 0.033);
    } else if (mode === 'train' || mode === 'job') {
      var isJob = mode === 'job';
      if (ss === 0 || ss === 8) B.kick(c, out, t, 0.22);
      if (!isJob && ss === 6) B.kick(c, out, t, 0.12);
      if (ss === 4 || ss === 12) B.snare(c, out, t, isJob ? 0.065 : 0.085);
      if (ss % 2 === 0) B.hat(c, out, t, isJob ? 0.02 : 0.028);
      if (isJob && (ss === 2 || ss === 10)) B.tock(c, out, t, ss === 2);
      if (ss % 2 === 0) B.bass(c, out, t, PITCH(root + (ss % 8 === 6 ? 7 : 0)), 0.14, 0.105, isJob ? 'triangle' : 'sawtooth', isJob ? 640 : 820);
      if (ss % 4 === 1) B.pluck(c, out, t, PITCH(ch[((ss >> 2) + bar) % ch.length] + 12), 0.16, isJob ? 0.032 : 0.04);
      if (ss === 0) B.pad(c, out, t, ch, 0.5, 0.017);
      if (ss === 14) B.pluck(c, out, t, PITCH(ch[2] + 24), 0.12, 0.028);
    } else if (mode === 'fight') {
      var hi = tension >= 0.5;
      if (ss % 4 === 0) B.kick(c, out, t, 0.27);
      if (ss === 4 || ss === 12) B.snare(c, out, t, 0.12);
      if (hi && (ss === 7 || ss === 15)) B.snare(c, out, t, 0.05);
      if (ss % 2 === 0) B.hat(c, out, t, 0.03);
      if ((hi || num(combo) >= 4) && ss % 2 === 1) B.hat(c, out, t, 0.016);
      if (ss === 14) B.hat(c, out, t, 0.05);
      if (ss % 2 === 0) {
        var bn = root + (ss % 8 === 6 ? 7 : 0) + (hi && ss >= 8 ? 12 : 0);
        B.bass(c, out, t, PITCH(bn), 0.15, 0.15, 'sawtooth', 480 + num(tension) * 900 + (hi ? 300 : 0));
      }
      if (ss === 0 || ss === 8) B.pad(c, out, t, ch, 0.34, 0.028);
      if (hi && ss % 4 === 2) B.pluck(c, out, t, PITCH(ch[(ss >> 2) % ch.length] + 24), 0.12, 0.042);
      if (ss === 15 && bar % 2 === 1) B.pluck(c, out, t, PITCH(ch[0] + 24), 0.09, 0.038);
    }
  }

  function victorySeq(c, t0, out) {
    var notes = [60, 64, 67, 72, 76, 79, 84];
    for (var i = 0; i < notes.length; i++) {
      var f = PITCH(notes[i]), last = i === notes.length - 1;
      tone(c, out, t0 + i * 0.11, { type: 'sawtooth', f0: f, dur: last ? 0.9 : 0.26, gain: 0.11, attack: 0.02, lp: 2400 });
      tone(c, out, t0 + i * 0.11, { type: 'triangle', f0: f / 2, dur: last ? 0.7 : 0.22, gain: 0.06, attack: 0.012, lp: 1500 });
    }
    fm(c, out, t0 + 0.66, { f: 1046.5, ratio: 2.76, index: 900, dur: 1.1, gain: 0.15, idecay: 0.3 });
    B.kick(c, out, t0, 0.24);
    noise(c, out, t0 + 0.05, { type: 'bandpass', f: 650, f1: 1100, fdur: 0.7, q: 0.4, dur: 1.4, gain: 0.15, attack: 0.18 });
  }
  function defeatSeq(c, t0, out) {
    var notes = [57, 53, 50, 45];
    for (var i = 0; i < notes.length; i++) tone(c, out, t0 + i * 0.24, { type: 'triangle', f0: PITCH(notes[i]), dur: 0.5, gain: 0.11, attack: 0.04, lp: 900 });
    tone(c, out, t0, { type: 'sine', f0: 55, dur: 1.4, gain: 0.15, attack: 0.05 });
    B.pad(c, out, t0, [45, 52, 57], 1.6, 0.033);
  }

  /* ---- BGM 상태 ---- */
  var bgm = { muted: (sget(BGM_KEY) === '0'), base: null, force: null, stinger: null, playing: false, unlocked: false, step: 0, nextT: 0, timer: 0, pat: null };
  st.bgmMuted = bgm.muted;
  V._bgm = bgm;

  var crowdBoostAt = -1e9, crowdBoostVal = 0;
  function crowdBoost(v) { crowdBoostAt = nowMs(); crowdBoostVal = cl(num(v), 0, 1); }

  function computeEff() {
    if (bgm.stinger) return bgm.stinger;
    if (!bgm.base) return null;
    if (bgm.force) return bgm.force;
    if (bgm.base === 'fight') return 'fight';
    try { if (jobCtx()) return 'job'; } catch (e) { }              /* 알바 안내·미니게임·영수증·인연 조우 */
    try { if (W.V93 && W.V93.game) return 'train'; } catch (e) { }
    try { if (W.V926 && W.V926.tg && !W.V926.tg.done) return 'train'; } catch (e) { }
    return 'lobby';
  }

  function map922(eff) {
    if (eff === 'lobby' || eff === 'job' || eff === 'train') return 'lobby';
    if (eff === 'fight') return 'match';
    return null;
  }

  function rampBgmLvl(eff, sec) {
    if (!AC || !G) return;
    try {
      var now = AC.currentTime, target = BGM_LVL[eff] || 0.24;
      var gv = G.bgm.gain;
      gv.cancelScheduledValues(now);
      gv.setValueAtTime(Math.max(0.0001, gv.value), now);
      gv.linearRampToValueAtTime(target, now + (sec || 0.4));
    } catch (e) { }
  }

  function ensureTimer() { if (!bgm.timer) bgm.timer = setInterval(tick, 60); }
  function clearTimer() { if (bgm.timer) { clearInterval(bgm.timer); bgm.timer = 0; } }

  function tick() {
    if (!bgm.playing || !AC || !G) return;
    var eff = st.eff;
    if (!eff || eff === 'victory' || eff === 'defeat' || !LOOP[eff]) return;
    try {
      var now = AC.currentTime;
      if (!bgm.nextT || bgm.nextT < now - 0.08) bgm.nextT = now + 0.07;
      var sd = 60 / tempoOf(eff, st.tension, st.combo) / 4;
      var guard = 0;
      while (bgm.nextT < now + 0.28 && guard++ < 48) {
        var P = LOOP[eff], steps = P.bars * 16;
        var s = bgm.step % steps;
        var when = bgm.nextT + (eff === 'lobby' && (s % 2 === 1) ? sd * 0.2 : 0);
        try { pStep(AC, G.bgm, eff, s, when, st.tension, st.combo); } catch (e1) { st.errors++; }
        bgm.step++;
        bgm.nextT += sd;
      }
    } catch (e) { st.errors++; }
  }

  function ambEnsure(c) {
    if (!G || G.ambSrc) return;
    try {
      var b = noiseBuf(c, 'pink'); if (!b) return;
      var src = c.createBufferSource(); src.buffer = b; src.loop = true;
      var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5;
      var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
      src.connect(f); f.connect(lp); lp.connect(G.amb);
      src.start();
      G.ambSrc = src; G.ambFilt = f; G.ambLp = lp;
    } catch (e) { }
  }
  function ambLevel() {
    if (st.eff !== 'fight') return 0;
    var lvl = 0.22 + cl(st.tension, 0, 1) * 0.35 + Math.min(6, num(st.combo)) / 6 * 0.15;
    try { if (W.M && num(M.myHp) > 0 && num(M.myHp) <= 25) lvl += 0.15; } catch (e) { }
    var dt = nowMs() - crowdBoostAt;
    if (dt >= 0 && dt < 1400) lvl = Math.max(lvl, crowdBoostVal * (1 - dt / 1400));
    return cl(lvl, 0, 1);
  }
  function updateAmb() {
    st.amb = Math.round(ambLevel() * 100) / 100;
    if (!AC || !G) return;
    try {
      var now = AC.currentTime, lvl = ambLevel();
      if (st.eff === 'fight' && bgm.playing && !bgm.muted && bgm.unlocked) ambEnsure(AC);
      var target = (st.eff === 'fight' && bgm.playing) ? (0.014 + lvl * 0.075) : 0.0001;
      try { G.amb.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.25); } catch (e1) { }
      if (G.ambFilt) { try { G.ambFilt.frequency.setTargetAtTime(360 + lvl * 520, now, 0.3); } catch (e2) { } }
    } catch (e) { }
  }

  function startLoop(eff) {
    var c = getAC(); if (!c || !G) return;
    acResume(c);
    bgm.playing = true; bgm.pat = eff; bgm.step = 0; bgm.nextT = c.currentTime + 0.08;
    rampBgmLvl(eff, 0.5);
    ensureTimer();
  }
  function applyPat(eff) {
    if (!AC || !G) return;
    if (!bgm.playing) { startLoop(eff); return; }
    bgm.pat = eff; bgm.step = 0; bgm.nextT = AC.currentTime + 0.06;
    rampBgmLvl(eff, 0.45);
    ensureTimer();
  }
  function stopAudio(fade) {
    bgm.playing = false; clearTimer();
    try {
      if (AC && G) {
        var now = AC.currentTime, gv = G.bgm.gain;
        gv.cancelScheduledValues(now); gv.setValueAtTime(Math.max(0.0001, gv.value), now);
        gv.linearRampToValueAtTime(0.0001, now + (fade || 0.25));
      }
    } catch (e) { }
    bgm.pat = null;
  }
  function startIfReady() {
    sync();
    if (bgm.muted || !bgm.unlocked || !bgm.base || bgm.stinger) { stopAudio(0.2); return; }
    var eff = st.eff;
    if (!eff || !LOOP[eff]) return;
    if (!bgm.playing) startLoop(eff);
    else if (bgm.pat !== eff) applyPat(eff);
  }

  function stinger(kind) {
    if (bgm.base !== 'fight') return false;
    bgm.stinger = kind; st.stinger = kind; st.eff = kind; st.bpm = tempoOf(kind);
    var dur = kind === 'victory' ? 3200 : 2600;
    if (AC && G && !bgm.muted && bgm.unlocked) {
      try {
        acResume(AC);
        bgm.playing = false; clearTimer();
        var t0 = AC.currentTime + 0.06;
        if (kind === 'victory') victorySeq(AC, t0, G.bgm); else defeatSeq(AC, t0, G.bgm);
        rampBgmLvl(kind, 0.05);
        if (kind === 'victory') crowdBoost(0.95);
      } catch (e) { st.errors++; }
    } else { bgm.playing = false; clearTimer(); }
    setTimeout(function () {
      if (bgm.stinger !== kind) return;
      bgm.stinger = null; st.stinger = null; bgm.base = null; st.eff = null; st.bpm = 0;
      try { if (AC && G) { var now = AC.currentTime, gv = G.bgm.gain; gv.cancelScheduledValues(now); gv.setValueAtTime(Math.max(0.0001, gv.value), now); gv.linearRampToValueAtTime(0.0001, now + 0.5); } } catch (e) { }
    }, dur);
    return true;
  }

  /* 워처 — 소리 장치가 없어도(헤드리스) 모드·텐션·콤보 상태는 항상 맞춘다 */
  function sync() {
    var tension = 0, combo = 0;
    try {
      if (W.M) {
        combo = num(M.combo);
        if (num(M.round) >= 3) tension += 0.5;
        if (num(M.myHp) > 0 && num(M.myHp) <= 30) tension += 0.5;
        if (num(M.oppHp) > 0 && num(M.oppHp) <= 30) tension += 0.5;
        tension = cl(tension, 0, 1);
      }
    } catch (e) { }
    st.combo = combo; st.tension = tension;
    var eff = computeEff();
    if (eff !== st.eff) {
      st.eff = eff;
      st.bpm = eff ? tempoOf(eff, tension, combo) : 0;
      if (AC && G && !bgm.stinger) {
        if (bgm.playing) applyPat(eff);
        else if (eff && LOOP[eff] && !bgm.muted && bgm.unlocked && bgm.base) startLoop(eff);
      }
    } else {
      st.bpm = eff ? tempoOf(eff, tension, combo) : 0;
    }
    updateAmb();
    return eff;
  }
  V.sync = sync;

  function toggleBgm() {
    bgm.muted = !bgm.muted;
    sset(BGM_KEY, bgm.muted ? '0' : '1');
    st.bgmMuted = bgm.muted;
    if (bgm.muted) { stopAudio(0.12); updateAmb(); }
    else { bgm.unlocked = true; acResume(); startIfReady(); }
    return bgm.muted;
  }
  function unlockBgm() {
    if (bgm.unlocked) { acResume(); return; }
    bgm.unlocked = true; st.unlocked = true;
    if (!bgm.muted && bgm.base) startIfReady();
  }

  var BGM_API = {
    lobby: function () { bgm.base = 'lobby'; bgm.force = null; bgm.stinger = null; st.stinger = null; sync(); startIfReady(); },
    match: function () { BGM_API.fight(); },
    fight: function () { bgm.base = 'fight'; bgm.force = null; bgm.stinger = null; st.stinger = null; sync(); startIfReady(); },
    job: function () { bgm.base = 'lobby'; bgm.force = 'job'; bgm.stinger = null; sync(); startIfReady(); },
    train: function () { bgm.base = 'lobby'; bgm.force = 'train'; bgm.stinger = null; sync(); startIfReady(); },
    victory: function () { return stinger('victory'); },
    defeat: function () { return stinger('defeat'); },
    stop: function () { bgm.base = null; bgm.force = null; bgm.stinger = null; st.stinger = null; stopAudio(0.3); sync(); },
    pause: function () { stopAudio(0.2); },
    resume: function () { if (!bgm.muted && bgm.unlocked && bgm.base) startIfReady(); },
    toggle: toggleBgm,
    unlock: unlockBgm,
    isMuted: function () { return bgm.muted; },
    current: function () { return st.eff; },
    mode: function () { return st.eff; },
    tempo: function () { return st.bpm; },
    tension: function () { return st.tension; },
    muted: function () { return bgm.muted; },
    status: function () {
      return {
        want: bgm.base, cur: st.eff, mode: st.eff, muted: bgm.muted, unlocked: bgm.unlocked,
        synth: true, v951: true, playing: bgm.playing, bpm: st.bpm, tension: st.tension, combo: st.combo,
        map922: map922(st.eff), step: bgm.step, ctx: !!AC, shared: st.shared, amb: st.amb, stinger: bgm.stinger
      };
    }
  };

  /* ==========================================================================
     8. 설치 — BGM 교체 · 이벤트 연결 · 첫 제스처 언락 · 복귀 처리
     ========================================================================== */
  var OLD_BGM = W.BGM || null;
  try { if (OLD_BGM && OLD_BGM.stop) OLD_BGM.stop(); } catch (e) { }
  W.BGM = BGM_API;
  V.BGM = BGM_API;

  installSfx();
  installV922();

  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    try { document.addEventListener(ev, function () { try { unlockBgm(); acResume(); } catch (e) { } }, { passive: true, capture: true }); } catch (e) { }
  });
  try {
    document.addEventListener('visibilitychange', function () {
      try {
        if (document.hidden) { BGM_API.pause(); }
        else {
          acResume();
          if (!bgm.muted && bgm.unlocked && bgm.base) BGM_API.resume();
          if (st.eff === 'fight') updateAmb();
        }
      } catch (e) { }
    });
  } catch (e) { }

  try { setInterval(sync, 120); } catch (e) { }

  V.crowd = function (level) { crowdBoost(level == null ? 0.9 : level); updateAmb(); return ambLevel(); };
  V.bell = function (rings) { return play(rings >= 3 ? 'bell3' : 'bell', { force: true }); };
  V.toggleBgm = toggleBgm;
  V.toggleSfx = function () { try { return W.SFX && W.SFX.toggle ? W.SFX.toggle() : null; } catch (e) { return null; } };

  /* --------------------------------------------------------------------------
     9. 오프라인 렌더 — 오디오 장치 없이도 같은 합성 코드의 실제 파형을 검증(테스트용)
     -------------------------------------------------------------------------- */
  V.renderOffline = function (name, opts, seconds) {
    return new Promise(function (resolve) {
      try {
        var OC = W.OfflineAudioContext || W.webkitOfflineAudioContext;
        if (!OC) { resolve({ ok: false, why: 'no-offline' }); return; }
        opts = opts || {};
        var sr = 22050;
        var isLoop = !!LOOP[name], isSting = (name === 'victory' || name === 'defeat');
        var isBgm = isLoop || isSting;
        var secs = seconds || (isBgm ? (name === 'lobby' ? 3.2 : 2.4) : Math.min(2.4, ((LAYERS[name] && LAYERS[name].dur) || 0.5) + 0.3));
        secs = Math.max(0.25, Math.min(4.5, secs));
        var c = new OC(1, Math.ceil(sr * secs), sr);
        var out = c.createGain(); out.gain.value = 1; out.connect(c.destination);
        var t0 = 0.02;
        if (isSting) {
          if (name === 'victory') victorySeq(c, t0, out); else defeatSeq(c, t0, out);
        } else if (isLoop) {
          var tense = num(opts.tension), comb = num(opts.combo), tempo = tempoOf(name, tense, comb), sd = 60 / tempo / 4;
          var total = Math.floor((secs - 0.15) / sd), P = LOOP[name];
          for (var s = 0; s < total; s++) {
            var when = t0 + s * sd + (name === 'lobby' && (s % 2 === 1) ? sd * 0.2 : 0);
            pStep(c, out, name, s % (P.bars * 16), when, tense, comb);
          }
        } else if (S[name]) {
          var d = describe(name, opts);
          S[name](c, t0, out, { pitch: d.pitch, gain: d.gain, combo: num(opts.combo), tension: num(opts.tension), dir: opts.dir });
        } else { resolve({ ok: false, why: 'unknown' }); return; }
        var done = false;
        function finish(buf) {
          if (done) return; done = true;
          try {
            var dch = buf.getChannelData(0), peak = 0, sum = 0, zc = 0, prev = 0, n = dch.length, first = -1, last = -1;
            for (var i = 0; i < n; i++) {
              var v = dch[i], av = v < 0 ? -v : v;
              if (av > peak) peak = av;
              sum += v * v;
              if (av > 0.002) { if (first < 0) first = i; last = i; }
              if (i > 0 && ((v >= 0) !== (prev >= 0))) zc++;
              prev = v;
            }
            resolve({
              ok: true, peak: Math.round(peak * 10000) / 10000, rms: Math.round(Math.sqrt(sum / n) * 100000) / 100000,
              zeroCross: zc, samples: n, seconds: secs, firstLoud: first, lastLoud: last,
              loudFrac: Math.round(((last - first + 1) / n) * 1000) / 1000
            });
          } catch (e) { resolve({ ok: false, why: String(e) }); }
        }
        try {
          var pr = c.startRendering();
          if (pr && pr.then) pr.then(finish, function (e) { if (!done) { done = true; resolve({ ok: false, why: String(e) }); } });
          c.oncomplete = function (ev) { finish(ev.renderedBuffer); };
        } catch (e) { resolve({ ok: false, why: String(e) }); }
      } catch (e) { resolve({ ok: false, why: String(e) }); }
    });
  };
})();
