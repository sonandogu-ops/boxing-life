/* ============================================================================
   v9.32 — 기본 바디(흰 나시 + 기본 반바지) + 완성 일러스트 의상·포즈 세트
   ① 전신 캐릭터를 assets/v932/*.webp 완성 일러스트 한 장으로 렌더(로비·선수·외형·시합)
      - 의상 10종: base(흰 나시 기본 바디) · t1~t5 · s1~s4  × 피부톤 3종(lt·md·dk)
      - 포즈 4종(guard · jab · cross · weave): base · t1 · t2 × 피부톤 3종
   ② 시합 중 공격/회피/피격/대기 상태에 따라 guard ↔ jab ↔ cross ↔ weave 실제 전환
   ③ 결정적 순간 '턱' 버튼과 겹치던 COMBO ×N 칩을 무대 아래 도크(#v932dock)로 이동
   ④ 외형(증명사진) 화면에 전신 미리보기 카드 추가
   원칙: 세이브·BOX96·S.v931 그대로(새 저장 키·새 세이브 필드 없음). 표시 전용 레이어.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v932) return;
  window.__v932 = true;

  var V = window.V932 = window.V932 || { ver: '9.32.0', poseLog: [], mePose: 'idle', hold: null };
  var U = window.V932U = window.V932U || { version: '9.32.0' };
  V.ver = '9.32.0'; U.version = '9.32.0';

  var TONES = ['lt', 'md', 'dk'];
  var OUTFITS = ['base', 't1', 't2', 't3', 't4', 't5', 's1', 's2', 's3', 's4'];
  var POSE_OUTFITS = { base: 1, t1: 1, t2: 1 };          /* 포즈 원화가 준비된 의상 */
  var POSE_LIST = ['guard', 'jab', 'cross', 'weave'];
  V.DIR = 'assets/v932/';
  V.TONES = TONES; V.OUTFITS = OUTFITS; V.POSE_OUTFITS = POSE_OUTFITS; V.POSE_LIST = POSE_LIST;

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function nowMs() { return Date.now(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function toneOf(look) {
    var sk = look && typeof look.skin === 'number' ? look.skin : 1;
    return TONES[cl(sk | 0, 0, 2)];
  }
  function outfitOf(robeId) {
    var k = (window.W92_ART && W92_ART[robeId]) || '';
    return OUTFITS.indexOf(k) >= 0 ? k : 't1';
  }
  function hasPose(pose, outfit) {
    return pose === 'idle' || (POSE_OUTFITS[outfit] === 1 && POSE_LIST.indexOf(pose) >= 0);
  }
  function fileUrl(name) { return V.DIR + name; }   /* miniapp-sync: fileUrl */
  function spriteUrl(pose, outfit, tone) {
    if (OUTFITS.indexOf(outfit) < 0) outfit = 't1';
    if (!hasPose(pose, outfit)) pose = 'idle';
    if (TONES.indexOf(tone) < 0) tone = 'md';
    return fileUrl(pose + '-' + outfit + '-' + tone + '.webp');
  }
  U.fileUrl = fileUrl;
  U.url = spriteUrl;
  U.outfitOf = outfitOf;
  U.toneOf = toneOf;
  U.hasPose = hasPose;

  /* ---------------------------------------------------------------- 스프라이트 */
  function spriteHTML(o) {
    o = o || {};
    var look = o.look || (window.S && S.look) || { skin: 1 };
    var g = o.gear || (window.S && S.gear) || {};
    var tone = toneOf(o.skin != null ? { skin: o.skin } : look);
    var outfit = (o.outfit && OUTFITS.indexOf(o.outfit) >= 0) ? o.outfit : outfitOf(g.robe || 'robe0');
    var pose = o.pose || 'idle';
    var src = spriteUrl(pose, outfit, tone);
    var styleId = g.style || 'style0';
    var st = {}; try { st = (typeof gearById === 'function' && gearById(styleId)) || {}; } catch (e) { }
    var auraOn = !!st.aura;
    var cls = 'rig art w2 v932-rig' + (auraOn ? ' aura-on' : '') + (o.cls ? ' ' + o.cls : '');
    return '<div class="' + cls + '" data-v932="1" data-v932-outfit="' + outfit + '" data-v932-pose="' + pose +
      '" data-v932-tone="' + tone + '" style="--aura:' + (st.aura || '#ffc963') + '">' +
      '<div class="art-back"><i class="aura-fill"></i><i class="aura-ring"></i><i class="aura-dust"></i></div>' +
      '<div class="art-anim"><img class="v932-fig" src="' + src + '" alt="' + esc(o.alt || '') + '" draggable="false"></div>' +
      (o.shadow === false ? '' : '<span class="art-shadow"></span>') + '</div>';
  }
  U.sprite = spriteHTML;

  /* artOf 래퍼 — 주인공 전신(assets/hero-sd.png)만 v9.32 완성 일러스트로 교체.
     상대(opp-a·rival) 단일 그림은 원래 artOf 그대로 둔다. */
  if (typeof window.artOf === 'function' && !window.artOf.__v932) {
    var _artOf = window.artOf;
    var art932 = function (o) {
      o = o || {};
      var src = o.src || 'assets/hero-sd.png';
      if (src === 'assets/hero-sd.png' && !o.noWear) {
        return spriteHTML({ look: o.look, gear: o.gear, pose: o.pose, alt: o.alt, cls: o.cls, shadow: o.shadow, skin: o.skin });
      }
      return _artOf.apply(this, arguments);
    };
    art932.__v932 = true;
    window.artOf = art932;
    /* 첫 로드 때 이미 그려진 타이틀 화면도 새 일러스트로 다시 그린다(이후 호출과 동일) */
    try { if (window.G2 && G2.view === 'title' && typeof window.renderTitle === 'function') window.renderTitle(); } catch (e) { }
  }

  /* ---------------------------------------------------------------- 외형 화면 전신 미리보기 */
  if (typeof window.lookEditorHTML === 'function' && !window.lookEditorHTML.__v932) {
    var _le = window.lookEditorHTML;
    var le932 = function (opts) {
      var h = _le.apply(this, arguments);
      try {
        var t = (typeof lookTarget === 'function' ? lookTarget() : null) || {};
        var lk = t.look || (window.S && S.look) || { skin: 1 };
        var g = (window.S && S.gear) || {};
        h += '<div class="v932-lookcard" data-v932-lookcard="1">' +
          '<div class="v932-lookcard-t"><b>전신 미리보기</b><span>v9.32 일러스트 · 피부톤 반영</span></div>' +
          '<div class="v932-lookcard-rig">' + spriteHTML({ look: lk, gear: g, alt: '전신 미리보기' }) + '</div>' +
          '</div>';
      } catch (e) { }
      return h;
    };
    le932.__v932 = true;
    window.lookEditorHTML = le932;
  }

  /* ---------------------------------------------------------------- 시합 포즈 전환 */
  function meRig() { var f = document.getElementById('fme'); return f ? f.querySelector('.v932-rig') : null; }
  V.meRig = meRig;

  function setMeSprite(pose) {
    var rig = meRig(); if (!rig) return false;
    var outfit = rig.getAttribute('data-v932-outfit') || 't1';
    var tone = rig.getAttribute('data-v932-tone') || 'md';
    var eff = hasPose(pose, outfit) ? pose : 'idle';
    var img = rig.querySelector('.v932-fig'); if (!img) return false;
    var url = spriteUrl(eff, outfit, tone);
    var prev = rig.getAttribute('data-v932-pose');
    if (prev !== eff || img.getAttribute('src') !== url) {
      rig.setAttribute('data-v932-pose', eff);
      img.setAttribute('src', url);
      if (prev && prev !== eff) {
        rig.classList.remove('pose-pop'); void rig.offsetWidth; rig.classList.add('pose-pop');
      }
      V.poseLog.push({ pose: eff, want: pose, at: nowMs() });
      if (V.poseLog.length > 80) V.poseLog.shift();
    }
    V.mePose = eff;
    return true;
  }
  V.setMeSprite = setMeSprite;

  function currentPose() {
    var t = nowMs();
    if (V.hold && V.hold.until > t) return V.hold.pose;
    var R = window.V96 && V96.R;
    if (window.V96 && V96.live && R && !R.over) {
      if (V96.duckOn || (R.me && R.me.weaveT > R.w)) return 'weave';
      var p = R.me && R.me.punch;
      if (p && !p.done) return p.cmd === 'jab' ? 'jab' : 'cross';
      return 'guard';
    }
    return 'guard';
  }
  U.currentPose = currentPose;

  /* v8Move 래퍼 — 주먹·스텝 즉시 포즈 스프라이트 교체 + 기록 */
  if (typeof window.v8Move === 'function' && !window.v8Move.__v932) {
    var _mv = window.v8Move;
    var mv932 = function (hostId, act, ms) {
      var r = _mv.apply(this, arguments);
      try {
        if (hostId === 'fme' && document.getElementById('fme')) {
          var t = nowMs(), dur = Math.max(120, num(ms) || 0);
          if (act === 'jab') { V.hold = { pose: 'jab', until: t + Math.min(520, Math.max(260, dur)) }; setMeSprite('jab'); }
          else if (act === 'hook' || act === 'upper' || act === 'counter') { V.hold = { pose: 'cross', until: t + Math.min(560, Math.max(300, dur)) }; setMeSprite('cross'); }
          else if (act === 'step' || act === 'weave') { V.hold = { pose: 'weave', until: t + 300 }; setMeSprite('weave'); }
          else if (act === 'guard' || act === 'hurt' || act === 'block') { V.hold = null; setMeSprite('guard'); }
          V.lastMove = { host: hostId, act: act, at: t };
        }
      } catch (e) { }
      return r;
    };
    mv932.__v932 = true;
    window.v8Move = mv932;
  }

  /* 포즈 폴러 — 상태(가드·잽·크로스·위빙)에 맞춰 50ms 마다 확인 (변할 때만 DOM 갱신) */
  var lastPre = '';
  function preloadPoses(rig) {
    var outfit = rig.getAttribute('data-v932-outfit') || 't1';
    var tone = rig.getAttribute('data-v932-tone') || 'md';
    var key = outfit + ':' + tone;
    if (key === lastPre) return;
    lastPre = key;
    POSE_LIST.forEach(function (p) {
      if (!hasPose(p, outfit)) return;
      try { var im = new Image(); im.src = spriteUrl(p, outfit, tone); } catch (e) { }
    });
  }
  function tick() {
    try {
      var rig = meRig(); if (!rig) return;
      preloadPoses(rig);
      var want = currentPose();
      if (rig.getAttribute('data-v932-pose') !== want || V.mePose !== want) setMeSprite(want);
    } catch (e) { }
  }
  try { setInterval(tick, 50); } catch (e) { }
  U.tick = tick;

  /* ---------------------------------------------------------------- COMBO 칩 → 무대 아래 도크 */
  function dockEl() {
    var st = document.getElementById('stage'); if (!st || !st.parentNode) return null;
    var d = document.getElementById('v932dock');
    if (!d) {
      d = document.createElement('div');
      d.id = 'v932dock'; d.className = 'v932-dock'; d.setAttribute('data-v932-dock', '1');
    }
    if (d.previousElementSibling !== st) st.parentNode.insertBefore(d, st.nextSibling);
    return d;
  }
  U.dockEl = dockEl;

  if (window.V931 && typeof V931.popCombo === 'function' && !V931.popCombo.__v932) {
    var pop932 = function (stage, dmg, combo, total) {
      if (!stage) return;
      var el = document.createElement('div');
      var c = Math.min(5, Math.max(1, combo || 1));
      el.className = 'v931-cpop c' + c;
      el.setAttribute('data-v931-cpop', String(c));
      el.setAttribute('data-combo', String(combo));
      el.style.left = (54 + Math.random() * 14) + '%';
      el.style.top = (36 + (combo % 3) * 9 - Math.min(combo, 5) * 2) + '%';
      el.style.fontSize = (20 + Math.min(combo, 6) * 6) + 'px';
      el.style.setProperty('--r', (Math.random() * 14 - 7).toFixed(1) + 'deg');
      el.innerHTML = '-' + dmg + (combo >= 2 ? '<small> ×' + combo + '</small>' : '');
      stage.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700);
      /* v9.32 — 칩은 무대 밖 도크에 둔다(결정적 순간 부위 버튼과 겹침 0px) */
      var dock = dockEl();
      var chip = dock ? dock.querySelector('.v931-combochip') : null;
      if (!chip && dock) {
        chip = document.createElement('div'); chip.className = 'v931-combochip';
        chip.setAttribute('data-v931-combochip', '1'); dock.appendChild(chip);
      }
      if (chip) {
        chip.innerHTML = '<b>COMBO ×' + combo + '</b><span>누적 ' + total + ' DMG</span>';
        chip.classList.add('on'); chip.classList.toggle('big', combo >= 4);
        clearTimeout(V.comboChipTimer);
        V.comboChipTimer = setTimeout(function () { chip.classList.remove('on'); }, 1800);
      }
      try {
        if (Array.isArray(V931.fxLog)) {
          V931.fxLog.push({ k: 'cpop', dmg: dmg, combo: combo, total: total, at: nowMs() });
          if (V931.fxLog.length > 120) V931.fxLog.shift();
        }
      } catch (e) { }
    };
    pop932.__v932 = true;
    V931.popCombo = pop932;
    V.popCombo = pop932;
  }

  /* 디버그·테스트용 */
  U.poseLog = function () { return V.poseLog.slice(); };
  U.resetPoseLog = function () { V.poseLog.length = 0; };
  U.state = function () {
    var rig = meRig();
    return rig ? { pose: rig.getAttribute('data-v932-pose'), outfit: rig.getAttribute('data-v932-outfit'), tone: rig.getAttribute('data-v932-tone'),
      src: (rig.querySelector('.v932-fig') || {}).getAttribute ? rig.querySelector('.v932-fig').getAttribute('src') : '' } : null;
  };
})();
