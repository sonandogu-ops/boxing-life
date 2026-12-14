/* ============================================================================
   assets/v99/expressions.js — v9.9 · 2D SD 캐릭터 표정 4종 (2D)

   SD 캐릭터는 손그림 PNG(파츠 분리 · 키·팔 길이 고정)라 얼굴 그림 자체는 바꾸지 않고,
   같은 그림체(검은 외곽선 · 셀 채색 · 따뜻한 색)의 만화 기호를 머리 위/옆에 얹어 표정을 만든다.
     normal  기본   — 아무 표시 없음
     smile   미소   — 볼 홍조 + 반짝이
     panic   당황   — 식은땀 + 살짝 흔들림
     serious 진지   — 눈썹 그림자 + 좌우 집중선

   쓰는 곳: window.V99EMO.set('smile') / V99EMO.auto() (게임 상태로 자동 선택)
   · 세이브·판정 로직은 건드리지 않는다. 표시 전용.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v99emo) return;
  window.__v99emo = true;

  var EMO = window.V99EMO = { ver: '9.9.0', mode: 'normal' };
  var RM = false;
  try { RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }

  var CSS = '' +
    '.v99-emo{position:absolute; inset:0; z-index:4; pointer-events:none; overflow:visible}' +
    '.v99-emo svg{position:absolute; inset:0; width:100%; height:100%; overflow:visible}' +
    '.rig.art.v99-emo-on .v99-emo{display:block}' +
    '.v99-emo{display:none}' +
    /* 미소: 볼 홍조 + 반짝이 */
    '.v99-emo .e-smile{opacity:0; transition:opacity .18s ease-out}' +
    '.rig.art.emo-smile .v99-emo .e-smile{opacity:1}' +
    /* 당황: 식은땀 + 잔떨림 */
    '.v99-emo .e-panic{opacity:0; transition:opacity .18s ease-out}' +
    '.rig.art.emo-panic .v99-emo .e-panic{opacity:1}' +
    '.rig.art.emo-panic .art-anim{animation:v99panic .5s ease-in-out 2}' +
    '@keyframes v99panic{0%,100%{transform:translate(0,0)} 25%{transform:translate(-1.2%,0) rotate(-1.2deg)} 75%{transform:translate(1.2%,0) rotate(1.2deg)}}' +
    /* 진지: 눈썹 그림자 + 집중선 */
    '.v99-emo .e-serious{opacity:0; transition:opacity .18s ease-out}' +
    '.rig.art.emo-serious .v99-emo .e-serious{opacity:1}' +
    '@media (prefers-reduced-motion: reduce){.rig.art.emo-panic .art-anim{animation:none}}' +
    '';

  (function inject() {
    var st = document.createElement('style');
    st.id = 'v99emocss';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  })();

  /* 머리 위치는 리그 그림 기준(300×520) — 머리 중심은 대략 x 152, y 120 */
  var SVG = '' +
    '<svg viewBox="0 0 300 520" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
    '<g class="e-smile">' +
    '<ellipse cx="122" cy="140" rx="13" ry="6.4" fill="#f2886f" opacity=".42"/>' +
    '<ellipse cx="182" cy="140" rx="13" ry="6.4" fill="#f2886f" opacity=".42"/>' +
    '<path d="M214 72l3.4 9.2 9.2 3.4-9.2 3.4-3.4 9.2-3.4-9.2-9.2-3.4 9.2-3.4z" fill="#ffe08a" stroke="#c98a2e" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M232 104l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z" fill="#fff3c6" stroke="#d7a94a" stroke-width="1.3"/>' +
    '</g>' +
    '<g class="e-panic">' +
    '<path d="M96 96c0 5.4-5.4 7.6-5.4 12.6a5.4 5.4 0 0 0 10.8 0C101.4 103.6 96 101.4 96 96Z" fill="#bfe6ff" stroke="#5b93b8" stroke-width="1.8"/>' +
    '<path d="M210 84c0 4-3.8 5.6-3.8 9.2a3.8 3.8 0 0 0 7.6 0c0-3.6-3.8-5.2-3.8-9.2Z" fill="#d6f0ff" stroke="#5b93b8" stroke-width="1.5"/>' +
    '<path d="M78 132q6 5 12 0" stroke="#5b93b8" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '</g>' +
    '<g class="e-serious">' +
    '<path d="M116 112h34" stroke="#3a2a20" stroke-width="4.6" stroke-linecap="round" opacity=".75"/>' +
    '<path d="M154 112h34" stroke="#3a2a20" stroke-width="4.6" stroke-linecap="round" opacity=".75"/>' +
    '<path d="M64 128l18 0M236 128l18 0M70 152l14 0M220 152l14 0" stroke="#5c4534" stroke-width="2.2" stroke-linecap="round" opacity=".45"/>' +
    '</g>' +
    '</svg>';

  function rigs() {
    var out = [];
    ['fme', 'fopp', 'mrig'].forEach(function (id) {
      var h = document.getElementById(id);
      var r = h && h.querySelector('.rig.art');
      if (r) out.push(r);
    });
    var lobby = document.querySelector('.v7-hero .rig.art');
    if (lobby && out.indexOf(lobby) < 0) out.push(lobby);
    var player = document.querySelector('.show-art .rig.art, .v9p-photo .rig.art');
    if (player && out.indexOf(player) < 0) out.push(player);
    return out;
  }
  function ensure(rig) {
    if (!rig) return null;
    var d = rig.querySelector('.v99-emo');
    if (!d) { d = document.createElement('div'); d.className = 'v99-emo'; d.innerHTML = SVG; rig.appendChild(d); }
    rig.classList.add('v99-emo-on');
    return d;
  }
  EMO.set = function (mode, opts) {
    var m = ['normal', 'smile', 'panic', 'serious'].indexOf(mode) >= 0 ? mode : 'normal';
    EMO.mode = m;
    var list = (opts && opts.only) ? [opts.only] : rigs();
    list.forEach(function (rig) {
      if (!rig) return;
      ensure(rig);
      rig.classList.remove('emo-normal', 'emo-smile', 'emo-panic', 'emo-serious');
      rig.classList.add('emo-' + m);
    });
    return m;
  };
  EMO.get = function () { return EMO.mode; };

  /* 게임 상태로 표정 고르기 — 시합 중이면 상대 컨디션, 밖이면 내 상태 */
  EMO.pick = function () {
    try {
      if (window.M && M.alive && !M.finished) {
        if (M.myHp < 35) return 'panic';
        if (M.oppHp < 35) return 'serious';
        return 'serious';
      }
      if (!window.S) return 'normal';
      var mo = null;
      try { mo = coachMission && coachMission(); } catch (e) { }
      if (mo && mo.claimable) return 'smile';
      if (window.M && M.finished && M.result === 'win') return 'smile';
      var ap = 99; try { ap = apLeft(); } catch (e) { }
      if (ap <= 0) return 'panic';
      if ((S.stam != null && S.stam < 25) || (S.conds && S.conds.stam != null && S.conds.stam < 25)) return 'panic';
      var ms = null; try { ms = nextMilestone(); } catch (e) { }
      if (ms && ms.d >= 0 && ms.d <= 14) return 'serious';
      if ((S.motiv || 65) >= 80) return 'smile';
    } catch (e) { }
    return 'normal';
  };
  EMO.auto = function () {
    /* 시합 중엔 자주 바뀌지 않게, 표정이 실제로 달라질 때만 손댄다 */
    var m = EMO.pick();
    if (m !== EMO.mode) EMO.set(m);
    return m;
  };

  /* 로비·시합 화면이 다시 그려지면 표정을 다시 붙인다 (프레임당 1번) */
  var pend = 0;
  function scan() {
    if (pend) return;
    pend = requestAnimationFrame(function () {
      pend = 0;
      try {
        var list = rigs(); if (!list.length) return;
        var m = EMO.pick();
        if (m !== EMO.mode) EMO.mode = m;
        list.forEach(function (r) { ensure(r); r.classList.remove('emo-normal', 'emo-smile', 'emo-panic', 'emo-serious'); r.classList.add('emo-' + EMO.mode); });
      } catch (e) { }
    });
  }
  try {
    new MutationObserver(scan).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
  } catch (e) { }
  if (!RM) setInterval(function () { try { EMO.auto(); } catch (e) { } }, 4000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
