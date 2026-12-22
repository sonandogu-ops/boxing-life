/* ============================================================================
   assets/v99/expressions.js — v9.9 · 2D SD 캐릭터 표정 4종 (2D)  ·  v9.23 좌표 정렬

   SD 캐릭터는 손그림 PNG(파츠 분리 · 키·팔 길이 고정)라 얼굴 그림 자체는 바꾸지 않고,
   같은 그림체(검은 외곽선 · 셀 채색 · 따뜻한 색)의 만화 기호를 머리 위/옆에 얹어 표정을 만든다.
     normal  기본   — 아무 표시 없음
     smile   미소   — 볼 홍조 + 반짝이
     panic   당황   — 식은땀 + 살짝 흔들림
     serious 진지   — 좌우 집중선 (얼굴 위 눈썹선은 v9.23 에서 뺐다 — 실제 눈썹·입 위를 가로질러 이중 표정으로 보였음)

   v9.23 수정
   · 기호 좌표를 V92 파츠 머리 좌표(300×520. 얼굴: 입 134..162×183..198, 눈 왼 108,161 · 오른 176,153)에 맞췄다
   · SVG 를 preserveAspectRatio="none" 으로 — 파츠 레이어처럼 리그 박스를 꽉 채워 늘어나므로
     시합 박스처럼 300:520 이 아닌 칸에서도 머리와 어긋나지 않는다
   · v9.25 — 머리는 고정틀 투명 레이어(.v925-head) 합성이다. 기호 레이어는 .art-anim 에 바로 얹고
     리그 공통 좌표(300×520)를 그대로 쓴다. 표정에 맞춰 머리 레이어(눈썹·입)도 data-* 로 바꾼다
   · .v925-head 가 없는 리그(상대 opp-a/rival-* 는 단일 그림)에는 붙이지 않는다

   쓰는 곳: window.V99EMO.set('smile') / V99EMO.auto() (게임 상태로 자동 선택)
   · 세이브·판정 로직은 건드리지 않는다. 표시 전용.
   ============================================================================ */
(function () {
  'use strict';
  if (window.__v99emo) return;
  window.__v99emo = true;

  var EMO = window.V99EMO = { ver: '9.25.0', mode: 'normal' };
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
    /* 진지: 좌우 집중선 */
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

  /* 파츠 리그 좌표계(300×520) — 리그 박스에 그대로 늘어나게(preserveAspectRatio none) */
  var SVG = '' +
    '<svg viewBox="0 0 300 520" preserveAspectRatio="none" aria-hidden="true">' +
    '<g class="e-smile">' +
    '<ellipse cx="101" cy="169" rx="14" ry="7" fill="#f2886f" opacity=".42"/>' +
    '<ellipse cx="197" cy="162" rx="12" ry="6.4" fill="#f2886f" opacity=".42"/>' +
    '<path d="M226 60l3.4 9.2 9.2 3.4-9.2 3.4-3.4 9.2-3.4-9.2-9.2-3.4 9.2-3.4z" fill="#ffe08a" stroke="#c98a2e" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M244 94l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z" fill="#fff3c6" stroke="#d7a94a" stroke-width="1.3"/>' +
    '</g>' +
    '<g class="e-panic">' +
    '<path d="M92 106c0 5.4-5.4 7.6-5.4 12.6a5.4 5.4 0 0 0 10.8 0C97.4 113.6 92 111.4 92 106Z" fill="#bfe6ff" stroke="#5b93b8" stroke-width="1.8"/>' +
    '<path d="M212 94c0 4-3.8 5.6-3.8 9.2a3.8 3.8 0 0 0 7.6 0c0-3.6-3.8-5.2-3.8-9.2Z" fill="#d6f0ff" stroke="#5b93b8" stroke-width="1.5"/>' +
    '<path d="M76 140q6 5 12 0" stroke="#5b93b8" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '</g>' +
    '<g class="e-serious">' +
    '<path d="M42 118l20 0M48 144l14 0M42 170l20 0M258 118l-20 0M252 144l-14 0M258 170l-20 0" stroke="#5c4534" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>' +
    '</g>' +
    '</svg>';

  /* .v925-head(고정틀 머리) 또는 v9.32 완성 일러스트(.v932-rig) 리그에만 — 내 캐릭터(시합·훈련·로비·허브). 상대 단일 그림·프로필 사진은 제외 */
  function isMyRig(r) { return !!(r && (r.querySelector('.v925-head') || r.classList.contains('v932-rig'))); }
  function rigs() {
    var out = [];
    ['fme', 'mrig'].forEach(function (id) {
      var h = document.getElementById(id);
      var r = h && h.querySelector('.rig.art');
      if (isMyRig(r)) out.push(r);
    });
    var lobby = document.querySelector('.v7-hero .rig.art');
    if (isMyRig(lobby) && out.indexOf(lobby) < 0) out.push(lobby);
    var player = document.querySelector('.show-art .rig.art');
    if (isMyRig(player) && out.indexOf(player) < 0) out.push(player);
    return out;
  }
  /* v9.25 — 표정 기호에 맞춰 고정틀 머리 레이어(눈썹·입)도 바꾼다. 얼굴 위에 덧그리지 않는다.
     v9.27 — 기본 눈썹은 눈매를 따른다: 동그란 눈(round)=부드러운 눈썹(soft), 매서운 눈(sharp)=normal. */
  function faceSync(rig, mode) {
    var h = rig && rig.querySelector('.v925-head');
    if (!h) return;
    var soft = h.getAttribute('data-eyelook') === 'round' || h.getAttribute('data-eyes') === 'round';
    if (mode === 'serious') { h.setAttribute('data-brow', 'serious'); h.setAttribute('data-expr', 'serious'); }
    else if (mode === 'panic') { h.setAttribute('data-brow', soft ? 'soft' : 'normal'); h.setAttribute('data-expr', 'awkward'); }
    else { h.setAttribute('data-brow', soft ? 'soft' : 'normal'); h.setAttribute('data-expr', 'smile'); }
  }
  function sync(rig) {
    if (!rig) return null;
    var d = rig.querySelector('.v99-emo');
    if (!d) {
      /* 파츠와 같은 .art-anim 안에 넣는다 — 몸이 움직이는 연출에서도 기호가 머리와 함께 간다.
         좌표는 리그 공통(300×520) 좌표다 — 고정틀 머리(.v925-head)도 같은 좌표계 위에 얹힌다. */
      var host = rig.querySelector('.art-anim') || rig;
      d = document.createElement('div'); d.className = 'v99-emo'; d.innerHTML = SVG; host.appendChild(d);
      /* v9.32 — 완성 일러스트(얼굴이 한 장에 그려진 원화)는 머리 좌표가 달라 기호 SVG 의 viewBox 를
         얼굴 중심(150,132)으로 옮기고 0.62 배로 맞춘다 (그래야 볼 홍조·땀·집중선이 얼굴 옆에 온다) */
      var sv = d.querySelector('svg');
      if (sv && rig.classList.contains('v932-rig') && !rig.querySelector('.v925-head')) sv.setAttribute('viewBox', '-92 -48 484 839');
    }
    rig.classList.add('v99-emo-on');
    return d;
  }
  EMO.set = function (mode, opts) {
    var m = ['normal', 'smile', 'panic', 'serious'].indexOf(mode) >= 0 ? mode : 'normal';
    EMO.mode = m;
    var list = (opts && opts.only) ? [opts.only] : rigs();
    list.forEach(function (rig) {
      if (!rig) return;
      sync(rig);
      faceSync(rig, m);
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
        list.forEach(function (r) { sync(r); faceSync(r, EMO.mode); r.classList.remove('emo-normal', 'emo-smile', 'emo-panic', 'emo-serious'); r.classList.add('emo-' + EMO.mode); });
      } catch (e) { }
    });
  }
  try {
    new MutationObserver(scan).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
  } catch (e) { }
  if (!RM) setInterval(function () { try { EMO.auto(); } catch (e) { } }, 4000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
