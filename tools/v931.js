/* ============================================================================
   v9.31 — 모바일 세로 전용(390×844) · 참고3종 개편
   ① 거처 업그레이드(고시원→반지하→원룸→아파트→펜트하우스) · 부재중 수익 정산
   ② 알바 레벨업(1개 / 10개 / MAX · Lv.10·25·50 수익 x2) · 연타 COMBO · FEVER x1.2
   ③ 성장 카드 3택1 + 리롤(일반/레어/에픽)
   ④ 결정적 순간 직접 탭 피니시 찬스
   ⑤ 커리어 카드(요약/시즌/수상) · 명예의 전당 포디움
   ⑥ 시합 모션(돌진/스텝/넉백)·펀치 궤적 아크·충격파·스파크·콤보 데미지 팝업
   원칙: 기존 자산·세이브 5키·BOX96 그대로. 새 값은 S.v931 하나에만 모은다(기본값 자동 생성).
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v931) return;
  window.__v931 = true;

  var V = window.V931 = window.V931 || { ver: '9.31.0', fxLog: [], combo: 0, comboDmg: 0, lastHitAt: 0, enemyCombo: 0 };
  var U = window.V931U = window.V931U || { version: '9.31.0' };
  V.ver = '9.31.0';

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wonTxt(n) { n = Math.round(Number(n) || 0); try { return n.toLocaleString('en-US'); } catch (e) { return String(n); } }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function nowMs() { return Date.now(); }
  function toastNow(m, k) { try { if (typeof window.toast === 'function') window.toast(m, k); } catch (e) { } }
  function sfx(n) { try { if (window.SFX && SFX.play) SFX.play(n); } catch (e) { } }
  function saveNow() { try { if (typeof window.save === 'function') window.save(); } catch (e) { } }
  function ovEl() { return document.getElementById('overlay'); }
  function hasOverlay() { var o = ovEl(); return !!(o && String(o.innerHTML).trim()); }
  function closeOverlay() { try { if (typeof window.closeSheet === 'function') window.closeSheet(); else { var o = ovEl(); if (o) o.innerHTML = ''; } } catch (e) { } }

  /* ======================================================================
     0. 세이브 S.v931 — 없으면 기본값으로 만든다(멱등 · 옛 세이브 마이그레이션)
     ====================================================================== */
  function boot931(st) {
    if (!st || typeof st !== 'object') return st;
    var d = st.v931;
    if (!d || typeof d !== 'object') d = st.v931 = {};
    if (typeof d.res !== 'number' || !isFinite(d.res)) d.res = 0;
    d.res = cl(Math.round(d.res), 0, 4);
    if (typeof d.resProg !== 'number' || !isFinite(d.resProg)) d.resProg = 0;
    d.resProg = cl(Math.round(d.resProg), 0, 100);
    if (typeof d.resAt !== 'number') d.resAt = num(st.months);
    if (!d.growth || typeof d.growth !== 'object') d.growth = {};
    var g = d.growth;
    if (typeof g.pending !== 'number' || !isFinite(g.pending)) g.pending = 0;
    if (!Array.isArray(g.offers)) g.offers = [];
    if (!Array.isArray(g.taken)) g.taken = [];
    if (typeof g.rerollsLeft !== 'number') g.rerollsLeft = 2;
    if (typeof g.autoShownFor !== 'number') g.autoShownFor = -1;
    if (typeof g.lastOfferMonth !== 'number') g.lastOfferMonth = -1;
    if (!d.t || typeof d.t !== 'object') d.t = {};
    if (typeof d.t.lastSeen !== 'number') d.t.lastSeen = 0;
    if (!d.idle || typeof d.idle !== 'object') d.idle = {};
    if (typeof d.idle.pending !== 'number') d.idle.pending = 0;
    if (typeof d.idle.mins !== 'number') d.idle.mins = 0;
    if (typeof d.idle.claimed !== 'number') d.idle.claimed = 0;
    if (typeof d.maxOvr !== 'number') d.maxOvr = 0;
    if (typeof d.jobLvMax !== 'number') d.jobLvMax = 1;
    if (typeof d.feverBest !== 'number') d.feverBest = 0;
    if (typeof d.feverTriggers !== 'number') d.feverTriggers = 0;
    return st;
  }
  function ck() {
    if (!window.S) return null;
    if (!S.v931) boot931(S);
    return S.v931;
  }
  U.boot = boot931;

  if (typeof window.ensureState === 'function') {
    var _ens = window.ensureState;
    var ens = function (st) {
      var r = _ens.apply(this, arguments);
      try { boot931(st || r || window.S); } catch (e) { }
      return r;
    };
    ens.__v931 = true;
    window.ensureState = ens;
  }

  /* ======================================================================
     1. 거처 업그레이드 — 고시원 → 반지하 → 원룸 → 아파트 → 펜트하우스
     ====================================================================== */
  var RES = [
    { id: 'goshiwon', name: '고시원', bg: 'assets/room-t0.jpg', cost: 0, idle: 8, rest: 1.00, income: 1.00,
      buff: '기본 거처 · 부재중 수입 분당 8원 · 휴식 100%' },
    { id: 'banjiha', name: '반지하', bg: 'assets/room-t1.jpg', cost: 120000, idle: 14, rest: 1.05, income: 1.05,
      buff: '휴식 +5% · 부재중 수입 +5% · 분당 14원' },
    { id: 'oneroom', name: '원룸', bg: 'assets/room-t2.jpg', cost: 450000, idle: 24, rest: 1.10, income: 1.10,
      buff: '휴식 +10% · 부재중 수입 +10% · 분당 24원' },
    { id: 'apt', name: '아파트', bg: 'assets/room-t4.jpg', cost: 1600000, idle: 40, rest: 1.18, income: 1.20,
      buff: '휴식 +18% · 부재중 수입 +20% · 분당 40원' },
    { id: 'penthouse', name: '펜트하우스', bg: 'assets/room-t5.jpg', cost: 6000000, idle: 70, rest: 1.30, income: 1.35,
      buff: '휴식 +30% · 부재중 수입 +35% · 분당 70원' }
  ];
  V.RES = RES;
  function resIdx() { var d = ck(); return d ? cl(d.res, 0, 4) : 0; }
  function resDef() { return RES[resIdx()]; }
  function resProgPct() { var d = ck(); return d ? cl(Math.round(d.resProg), 0, 100) : 0; }

  /* 방 배경을 거처 단계로 — 기존 v8RoomArt(방 씬) 위에 덮는다 */
  if (typeof window.v8RoomArt === 'function' && !window.v8RoomArt.__v931) {
    var _art = window.v8RoomArt;
    var art931 = function (tier) {
      try { if (window.S && S.v931) return RES[cl(S.v931.res, 0, 4)].bg; } catch (e) { }
      return _art.apply(this, arguments);
    };
    art931.__v931 = true;
    window.v8RoomArt = art931;
  }

  U.resInfo = function () {
    var i = resIdx(), cur = RES[i], next = RES[Math.min(4, i + 1)];
    return { idx: i, cur: cur, next: next, prog: resProgPct(), max: i >= 4,
      cost: i >= 4 ? 0 : next.cost, canUp: i < 4 && (num(S.money) >= next.cost) };
  };
  U.upgradeRes = function () {
    if (!S || S.ended) return false;
    var d = ck(); var i = resIdx();
    if (i >= 4) { toastNow('이미 최상급 거처 · 펜트하우스예요', '거처'); return false; }
    var next = RES[i + 1];
    if (num(S.money) < next.cost) { toastNow(next.name + ' 이사비가 부족해요 · ₩' + wonTxt(next.cost), '거처'); sfx('tap'); return false; }
    S.money = num(S.money) - next.cost;
    d.res = i + 1; d.resProg = 0; d.resAt = num(S.months);
    saveNow(); sfx('level');
    toastNow('이사 완료! ' + next.name + ' · ' + next.buff, '거처 업그레이드');
    V.lastResUp = { at: nowMs(), from: RES[i].name, to: next.name, cost: next.cost };
    try { if (V7 && V7.stack && V7.stack.length && V7.stack[V7.stack.length - 1].kind === 'room') v7Refresh(); else if ($('.v7-lobby')) renderHome(); } catch (e) { }
    return true;
  };
  /* 상단 진행률 바 */
  function resBarHTML() {
    var ri = U.resInfo(), cur = ri.cur, next = ri.next;
    var p = ri.prog;
    return '<div class="v931-resbar" data-v931-resbar="1" data-v931-res="' + ri.idx + '" data-v931-prog="' + p + '">' +
      '<div class="v931-res-top"><span class="v931-res-k">🏠 ' + esc(cur.name) + '</span>' +
      '<span class="v931-res-lv">알바 Lv.' + U.jobLv() + '</span>' +
      '<span class="v931-res-pct" data-v931-prog-txt="1">' + p + '%</span></div>' +
      '<div class="v931-res-track"><i style="width:' + p + '%"></i></div>' +
      '<div class="v931-res-next">' + (ri.idx < 4
        ? '다음 · <b>' + esc(next.name) + '</b>까지 ' + Math.max(0, 100 - p) + '% · 이사비 ₩' + wonTxt(next.cost)
        : '최상급 거처 · <b>펜트하우스</b> · ' + esc(cur.buff)) + '</div>' +
      (U.growthPending() > 0 ? '<button type="button" class="v931-gbtn" data-v931-gbtn="1" onclick="V931U.openGrowth()">✦ 성장 카드 ' + U.growthPending() + '장 대기 — 고르러 가기</button>' : '') +
      '</div>';
  }
  function roomCardHTML() {
    var ri = U.resInfo(), cur = ri.cur, next = ri.next;
    var pips = '';
    for (var i = 0; i < 5; i++) pips += '<i class="' + (i <= ri.idx ? 'on' : '') + '"></i>';
    return '<div class="v931-rescard" data-v931-rescard="1" data-v931-res="' + ri.idx + '">' +
      '<div class="v931-rescard-img"><img src="' + cur.bg + '" alt="' + esc(cur.name) + '">' +
      '<span class="v931-rescard-tag">내 거처 · ' + (ri.idx + 1) + ' / 5</span></div>' +
      '<div class="v931-rescard-b"><div class="nm">' + esc(cur.name) + '</div>' +
      '<div class="buff">' + esc(cur.buff) + '</div>' +
      '<div class="v931-rescard-pips">' + pips + '</div>' +
      '<div class="v931-rescard-bar"><i style="width:' + ri.prog + '%"></i></div>' +
      '<div class="v931-rescard-next"><span>' + (ri.idx < 4
        ? '다음 <b>' + esc(next.name) + '</b> · 진행 ' + ri.prog + '% · 이사비 ₩' + wonTxt(next.cost)
        : '최상급 거처입니다 · 더 올릴 곳이 없어요') + '</span>' +
      (ri.idx < 4 ? '<button type="button" class="v931-upbtn" data-v931-up="1" onclick="V931U.upgradeRes()"' +
        (ri.canUp ? '' : ' disabled') + '>이사하기 ₩' + wonTxt(next.cost) + '</button>' : '') +
      '</div></div></div>';
  }

  /* ======================================================================
     2. 부재중 수익 정산 (최대 2시간 · [그대로 받기] / [광고 2배 받기] 준비 슬롯)
     ====================================================================== */
  var IDLE_CAP_MIN = 120, IDLE_MIN_SEC = 60;
  U.idleRate = function () {
    var r = resDef();
    var rate = r.idle * r.income;
    /* 알바 레벨 보정: Lv.10/25/50 마일스톤마다 +10% */
    rate *= 1 + 0.1 * U.jobMilestones();
    return Math.round(rate * 10) / 10;   /* 분당 코인 */
  };
  function idleModalHTML(amt, mins, rate) {
    return '<div class="overlay dark5 v931-idle-ov"><div class="sheet v931-idle" data-v931-idle="1">' +
      '<div class="k">OFFLINE REWARD · 부재중 수익</div>' +
      '<h3>다녀오신 사이 이만큼 모았어요</h3>' +
      '<div class="v931-idle-amt"><b data-v931-idle-amt="1">+' + wonTxt(amt) + '</b>' +
      '<span>' + esc(resDef().name) + ' 거처 패시브 · ' + mins + '분치 (최대 2시간)</span></div>' +
      '<div class="v931-idle-rows"><div><span>분당 수입</span><b>' + rate + '원</b></div>' +
      '<div><span>경과 시간</span><b>' + mins + '분</b></div>' +
      '<div><span>정산 상한</span><b>120분</b></div></div>' +
      '<button type="button" class="v931-idle-btn" data-v931-idle-claim="1" onclick="V931U.claimIdle(1)">그대로 받기 · +' + wonTxt(amt) + '</button>' +
      '<button type="button" class="v931-idle-btn ad" data-v931-idle-ad="1" disabled title="보상형 광고 연동은 출시 단계에서 준비됩니다">광고 2배 받기 · +' + wonTxt(amt * 2) + '<small>준비 중</small></button>' +
      '</div></div>';
  }
  U.checkIdle = function (force) {
    if (!S || S.ended) return null;
    var d = ck(); var now = nowMs();
    var last = num(d.t.lastSeen);
    var carry = num(d.idle.pending);
    /* 짧은 틈이면 저장을 건드리지 않는다(세이브 해시 안정 — BOX96·동기화 비교용) */
    if (last <= 0) { d.t.lastSeen = now; return d.idle; }
    var elapsed = now - last;
    if (elapsed < IDLE_MIN_SEC * 1000) return d.idle;
    var mins = Math.min(IDLE_CAP_MIN, elapsed / 60000);
    var rate = U.idleRate();
    var pay = Math.floor(mins * rate) + carry;
    if (pay < 1) return d.idle;
    d.idle = { pending: pay, mins: Math.floor(mins), rate: rate, at: now, claimed: num(d.idle.claimed) };
    d.t.lastSeen = now;
    saveNow();
    if (!hasOverlay()) U.showIdle();
    return d.idle;
  };
  U.showIdle = function () {
    var d = ck(); if (!d || !(d.idle.pending > 0)) return false;
    var o = ovEl(); if (!o) return false;
    o.innerHTML = idleModalHTML(d.idle.pending, d.idle.mins || 0, d.idle.rate || U.idleRate());
    return true;
  };
  U.claimIdle = function (mul) {
    var d = ck(); if (!d) return 0;
    var pay = num(d.idle.pending); if (pay <= 0) { closeOverlay(); return 0; }
    mul = mul === 2 ? 2 : 1;   /* 광고 2배는 출시 단계 슬롯 — 현재는 1배만 */
    S.money = num(S.money) + pay * mul;
    d.idle.pending = 0; d.idle.claimed = num(d.idle.claimed) + pay * mul;
    d.t.lastSeen = nowMs();
    saveNow(); sfx('coin');
    toastNow('부재중 수익 +' + wonTxt(pay * mul) + '원 받았어요', '정산');
    closeOverlay();
    try { if ($('.v7-lobby')) renderHome(); } catch (e) { }
    return pay * mul;
  };
  U.simulateIdle = function (minsAgo) {
    var d = ck(); if (!d) return null;
    d.t.lastSeen = nowMs() - Math.max(0, num(minsAgo) || 60) * 60000;
    saveNow();
    return U.checkIdle(true);
  };

  /* ======================================================================
     3. 알바 레벨업 (1개 / 10개 / MAX) · 마일스톤 Lv.10·25·50 수익 x2
     ====================================================================== */
  var JOB_STEP = 10, JOB_MAX_LV = 50;
  function jobCount() { return (window.S && S.v910 && num(S.v910.jobs)) || 0; }
  U.jobLv = function () { return Math.min(JOB_MAX_LV, Math.floor(jobCount() / JOB_STEP) + 1); };
  U.jobProgress = function () {
    if (U.jobLv() >= JOB_MAX_LV) return { max: true, cur: JOB_STEP, need: JOB_STEP, txt: 'MAX' };
    var cur = jobCount() % JOB_STEP;
    return { max: false, cur: cur, need: JOB_STEP, txt: cur + '개 / ' + JOB_STEP + '개' };
  };
  U.jobMilestones = function () {
    var lv = U.jobLv(), n = 0;
    if (lv >= 10) n++; if (lv >= 25) n++; if (lv >= 50) n++;
    return n;
  };
  U.jobMul = function () { return Math.pow(2, U.jobMilestones()); };
  U.jobInfo = function () {
    var lv = U.jobLv(), pr = U.jobProgress(), nextMs = lv < 10 ? 10 : lv < 25 ? 25 : lv < 50 ? 50 : 50;
    return { lv: lv, count: jobCount(), progress: pr, mul: U.jobMul(), milestones: U.jobMilestones(), nextMilestone: nextMs };
  };
  function jobPanelHTML() {
    var j = U.jobInfo();
    var pct = j.progress.max ? 100 : Math.round(j.progress.cur / j.progress.need * 100);
    function ms(lv, label) { return '<i class="' + (j.lv >= lv ? 'on' : '') + '">' + label + '</i>'; }
    return '<div class="v931-joblv" data-v931-joblv="1" data-lv="' + j.lv + '" data-mul="' + j.mul + '">' +
      '<div class="v931-joblv-top"><span>💼 알바 레벨</span><span class="lv">Lv.' + j.lv + '</span>' +
      '<span class="v931-joblv-mul" data-v931-jobmul="1">수익 x' + j.mul + '</span>' +
      '<span class="prog" data-v931-jobprog="1">' + esc(j.progress.txt) + '</span></div>' +
      '<div class="v931-joblv-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="v931-joblv-ms">' + ms(10, 'Lv.10 x2') + ms(25, 'Lv.25 x2') + ms(50, 'Lv.50 MAX x2') +
      '<span style="margin-left:auto">다음 마일스톤 Lv.' + j.nextMilestone + '</span></div></div>';
  }

  /* ======================================================================
     4. 연타 콤보 & 피버 타임 (COMBO → 5연타에 FEVER x1.2)
     ====================================================================== */
  V.feverUntil = 0;
  U.feverActive = function () { return nowMs() < V.feverUntil; };
  function burstParticles(x, y, kind) {
    if (!document.body) return;
    var n = kind === 'fever' ? 14 : 3;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i');
      p.className = kind === 'fever' ? (i % 3 === 0 ? 'v931-pspark' : 'v931-pcoin') : 'v931-pspark';
      p.textContent = i % 3 === 0 ? '✦' : '●';
      var ang = Math.random() * Math.PI * 2, dist = (kind === 'fever' ? 60 : 28) + Math.random() * 70;
      p.style.left = (x + (Math.random() * 18 - 9)) + 'px';
      p.style.top = (y + (Math.random() * 14 - 7)) + 'px';
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', (Math.sin(ang) * dist - 30) + 'px');
      document.body.appendChild(p);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900); })(p);
    }
  }
  U.tapFever = function (kind, ev) {
    if (!S || S.ended) return null;
    var d = ck(); var t = nowMs();
    if (t - (V.comboT || 0) <= 1100) V.combo++; else V.combo = 1;
    V.comboT = t;
    if (V.combo > (d.feverBest || 0)) d.feverBest = V.combo;
    var justFever = false;
    if (V.combo >= 5 && !U.feverActive()) {
      V.feverUntil = t + 8000; justFever = true;
      d.feverTriggers = num(d.feverTriggers) + 1;
      var bonus = 150 + resIdx() * 60;
      S.money = num(S.money) + bonus;
      V.lastFeverBonus = bonus;
      saveNow(); sfx('level');
      toastNow('FEVER x1.2! 연타 보너스 +' + wonTxt(bonus) + '원', 'FEVER');
      var box = $('#v931feverbox') || $('.v931-feverbox');
      var r = box ? box.getBoundingClientRect() : { left: 150, top: 400, width: 80 };
      burstParticles(r.left + r.width / 2, r.top + 20, 'fever');
    } else {
      var bx = null;
      try {
        var card = (ev && ev.target && ev.target.closest) ? ev.target.closest('.v8-card,.v931-tapbtn') : null;
        bx = card ? card.getBoundingClientRect() : null;
      } catch (e) { }
      burstParticles(bx ? bx.left + bx.width / 2 : 120, bx ? bx.top + bx.height / 2 : 420, 'tap');
    }
    updateFeverBox();
    V.lastTap = { at: t, combo: V.combo, fever: U.feverActive(), kind: kind || 'train' };
    return V.lastTap;
  };
  function updateFeverBox() {
    var box = $('.v931-feverbox'); if (!box) return;
    var cb = box.querySelector('.v931-combo'); if (cb) cb.textContent = 'COMBO ×' + (V.combo || 0);
    var fv = box.querySelector('.v931-fever');
    var on = U.feverActive();
    if (fv) fv.classList.toggle('on', on);
    var btn = box.querySelector('.v931-tapbtn'); if (btn) btn.classList.toggle('fever', on);
    box.setAttribute('data-combo', String(V.combo || 0));
    box.setAttribute('data-fever', on ? '1' : '0');
  }
  function feverBoxHTML() {
    var on = U.feverActive();
    return '<div class="v931-feverbox" id="v931feverbox" data-v931-feverbox="1" data-combo="' + (V.combo || 0) + '" data-fever="' + (on ? '1' : '0') + '">' +
      '<div class="tx"><b>🔥 연타 콤보</b><span>카드를 빠르게 연타 → COMBO → 5연타에 FEVER x1.2</span></div>' +
      '<span class="v931-combo" data-v931-combo="1">COMBO ×' + (V.combo || 0) + '</span>' +
      '<span class="v931-fever' + (on ? ' on' : '') + '" data-v931-fever="1">FEVER x1.2</span>' +
      '<button type="button" class="v931-tapbtn' + (on ? ' fever' : '') + '" data-v931-tap="1" onclick="V931U.tapFever(\'train\', event)">연타!</button>' +
      '</div>';
  }
  /* 실제 카드 연타도 콤보에 반영 */
  try {
    document.addEventListener('click', function (e) {
      try {
        var c = e.target && e.target.closest ? e.target.closest('.v8-card, .v931-tapbtn') : null;
        if (c && c.classList.contains('v8-card') && !c.disabled) U.tapFever(c.classList.contains('v8-card') ? 'card' : 'train', e);
      } catch (err) { }
    }, true);
  } catch (e) { }

  /* ======================================================================
     5. 성장 카드 3택1 + 리롤 (일반/레어/에픽)
     ====================================================================== */
  var GROWTH_POOL = [
    { id: 'g_pow_c', r: 'common', em: '💪', n: '근력 보강', d: '파워 +1.5', fx: { stat: { pow: 1.5 } } },
    { id: 'g_spd_c', r: 'common', em: '👟', n: '발놀림', d: '스피드 +1.5', fx: { stat: { spd: 1.5 } } },
    { id: 'g_sta_c', r: 'common', em: '🫁', n: '숨 고르기', d: '스태미나 +1.5', fx: { stat: { sta: 1.5 } } },
    { id: 'g_tec_c', r: 'common', em: '🎯', n: '정확한 잽', d: '기술 +1.5', fx: { stat: { tec: 1.5 } } },
    { id: 'g_def_c', r: 'common', em: '🛡', n: '가드 단단히', d: '디펜스 +1.5', fx: { stat: { def: 1.5 } } },
    { id: 'g_cash_c', r: 'common', em: '💵', n: '알바 수당', d: '소지금 +30,000원 · 피로 -8', fx: { money: 30000, fatigue: -8 } },
    { id: 'g_pow_r', r: 'rare', em: '🥊', n: '묵직한 한 방', d: '파워 +2.6 · 동기 +6', fx: { stat: { pow: 2.6 }, motiv: 6 } },
    { id: 'g_tec_r', r: 'rare', em: '🧠', n: '복싱 IQ', d: '기술 +2.6 · 디펜스 +1.2', fx: { stat: { tec: 2.6, def: 1.2 } } },
    { id: 'g_spd_r', r: 'rare', em: '⚡', n: '스텝의 달인', d: '스피드 +2.6 · HP +10', fx: { stat: { spd: 2.6 }, fatigue: -10 } },
    { id: 'g_rest_r', r: 'rare', em: '😴', n: '회복의 달인', d: 'HP +16 · 피로 -20', fx: { fatigue: -20, motiv: 8 } },
    { id: 'g_cash_r', r: 'rare', em: '🏦', n: '부업 정산', d: '소지금 +120,000원', fx: { money: 120000 } },
    { id: 'g_epic_all', r: 'epic', em: '🌟', n: '천재의 감각', d: '모든 능력치 +2.2', fx: { stat: { pow: 2.2, spd: 2.2, sta: 2.2, tec: 2.2, def: 2.2 } } },
    { id: 'g_epic_pow', r: 'epic', em: '🔥', n: '강철 주먹', d: '파워 +4.0 · 디펜스 +1.5', fx: { stat: { pow: 4, def: 1.5 } } },
    { id: 'g_epic_cash', r: 'epic', em: '💎', n: '큰 계약', d: '소지금 +400,000원 · 팬 +50', fx: { money: 400000, fans: 50 } }
  ];
  var RAR_LABEL = { common: '일반', rare: '레어', epic: '에픽' };
  function gcard(id) { for (var i = 0; i < GROWTH_POOL.length; i++) if (GROWTH_POOL[i].id === id) return GROWTH_POOL[i]; return null; }
  U.GROWTH_POOL = GROWTH_POOL;
  function rollOne(exclude) {
    var roll = Math.random(), want = roll < 0.07 ? 'epic' : (roll < 0.35 ? 'rare' : 'common');
    var pickList = GROWTH_POOL.filter(function (c) { return c.r === want && exclude.indexOf(c.id) < 0; });
    if (!pickList.length) pickList = GROWTH_POOL.filter(function (c) { return exclude.indexOf(c.id) < 0; });
    return pickList[Math.floor(Math.random() * pickList.length)];
  }
  function rollOffers() {
    var picked = [], ids = [];
    for (var i = 0; i < 3; i++) { var c = rollOne(ids); picked.push(c); ids.push(c.id); }
    return ids;
  }
  U.growthPending = function () { var d = ck(); return d ? Math.max(0, num(d.growth.pending)) : 0; };
  function growthModalHTML() {
    var d = ck(); var g = d.growth;
    if (!Array.isArray(g.offers) || g.offers.length !== 3) { g.offers = rollOffers(); g.rerollsLeft = 2; saveNow(); }
    var cards = '';
    g.offers.forEach(function (id, i) {
      var c = gcard(id); if (!c) return;
      cards += '<button type="button" class="v931-gcard" data-v931-gcard="' + i + '" data-id="' + c.id + '" data-rarity="' + c.r + '" onclick="V931U.pickGrowth(' + i + ')">' +
        '<span class="v931-gbadge" data-v931-badge="1">' + RAR_LABEL[c.r] + '</span>' +
        '<span class="em">' + c.em + '</span>' +
        '<span class="tx"><b>' + esc(c.n) + '</b><small>' + esc(c.d) + '</small></span>' +
        '<span class="pick">선택 ›</span></button>';
    });
    var left = num(g.rerollsLeft);
    return '<div class="overlay dark5 v931-growth-ov"><div class="sheet v931-growth" data-v931-growth="1" data-rerolls="' + left + '">' +
      '<div class="g-k">GROWTH CARD · 3장 중 1장</div>' +
      '<h3>다음 성장을 고르세요</h3>' +
      '<div class="g-sub">4개월마다 · 체급 승급 시 새 카드 3장이 열려요 — 이번 달 ' + esc(typeof monthLabel === 'function' ? monthLabel(S.months) : '') + '</div>' +
      '<div class="v931-gcards">' + cards + '</div>' +
      '<div class="v931-gfoot">' +
      '<button type="button" class="v931-reroll" data-v931-reroll="1" onclick="V931U.rerollGrowth()"' + (left > 0 ? '' : ' disabled') + '>↺ 리롤 · 다시 뽑기 (' + left + ')</button>' +
      '<button type="button" class="v931-gskip" data-v931-gskip="1" onclick="V931U.closeGrowth()">다음에 고르기</button>' +
      '</div>' +
      '<div class="g-taken">지금까지 고른 성장 ' + (g.taken || []).length + '장' + (U.growthPending() > 1 ? ' · 남은 카드 ' + (U.growthPending() - 1) + '장' : '') + '</div>' +
      '</div></div>';
  }
  U.openGrowth = function () {
    if (!S || S.ended) return false;
    var d = ck(); var o = ovEl(); if (!o) return false;
    if (!Array.isArray(d.growth.offers) || d.growth.offers.length !== 3) { d.growth.offers = rollOffers(); d.growth.rerollsLeft = 2; saveNow(); }
    o.innerHTML = growthModalHTML();
    return true;
  };
  U.rerollGrowth = function () {
    var d = ck(); var g = d.growth;
    if (num(g.rerollsLeft) <= 0) return false;
    g.rerollsLeft = num(g.rerollsLeft) - 1;
    g.offers = rollOffers();
    saveNow();
    var o = ovEl(); if (o) o.innerHTML = growthModalHTML();
    sfx('card');
    return true;
  };
  U.pickGrowth = function (i) {
    var d = ck(); var g = d.growth;
    var id = g.offers && g.offers[i]; var c = gcard(id);
    if (!c) return false;
    applyGrowthFx(c.fx);
    g.taken.push(c.id);
    g.pending = Math.max(0, num(g.pending) - 1);
    g.offers = []; g.rerollsLeft = 2; g.autoShownFor = num(S.months);
    saveNow(); sfx('level');
    toastNow(c.em + ' ' + c.n + ' · ' + c.d, RAR_LABEL[c.r] + ' 성장 카드');
    V.lastGrowth = { id: c.id, name: c.n, rarity: c.r, at: nowMs() };
    closeOverlay();
    if (num(g.pending) > 0) { setTimeout(function () { try { U.openGrowth(); } catch (e) { } }, 260); }
    else { try { if ($('.v7-lobby')) renderHome(); } catch (e) { } }
    return true;
  };
  U.closeGrowth = function () {
    var d = ck();
    if (d) { d.growth.autoShownFor = num(S.months); d.growth.offers = []; saveNow(); }
    closeOverlay();
  };
  function applyGrowthFx(fx) {
    if (!fx) return;
    if (fx.stat) Object.keys(fx.stat).forEach(function (k) {
      S.stats[k] = cl(num(S.stats[k]) + fx.stat[k], 1, 99);
    });
    if (fx.money) S.money = num(S.money) + fx.money;
    if (fx.fatigue) S.fatigue = cl(num(S.fatigue) + fx.fatigue, 0, 100);
    if (fx.motiv) S.motiv = cl(num(S.motiv) + fx.motiv, 0, 100);
    if (fx.fans) S.fans = num(S.fans) + fx.fans;
  }
  function maybeAutoGrowth() {
    if (!S || S.ended) return;
    var d = ck(); var g = d.growth;
    if (!(num(g.pending) > 0)) return;
    if (num(g.autoShownFor) === num(S.months)) return;
    if (hasOverlay()) return;
    g.autoShownFor = num(S.months);
    saveNow();
    U.openGrowth();
  }

  /* ======================================================================
     6. 결정적 순간 — 일시 슬로우 후 직접 탭 피니시 찬스
     ====================================================================== */
  var ZONES = {
    chin: { k: 'chin', label: '턱', sub: '한 방이면 끝', x: 70, y: 36 },
    body: { k: 'body', label: '바디', sub: '숨을 뺏는다', x: 52, y: 58 },
    temple: { k: 'temple', label: '관자놀이', sub: '눈이 번쩍', x: 58, y: 30 },
    gap: { k: 'gap', label: '가드 틈', sub: '빈틈을 판다', x: 78, y: 50 }
  };
  V.chance = null;
  V.chanceLog = [];
  V.chanceCd = 0;
  function chanceZonesHTML(weak) {
    var h = '<div class="v931-zones">';
    Object.keys(ZONES).forEach(function (k) {
      var z = ZONES[k];
      h += '<button type="button" class="v931-zone' + (k === weak ? ' weak' : '') + '" data-v931-zone="' + k + '"' +
        (k === weak ? ' data-v931-weak="1"' : '') + ' style="left:' + z.x + '%;top:' + z.y + '%" onclick="V931U.tapWeak(\'' + k + '\')">' +
        '<b>' + z.label + '</b><small>' + (k === weak ? '빈틈!' : z.sub) + '</small></button>';
    });
    return h + '</div>';
  }
  U.triggerChance = function (weakKey) {
    var R = window.V96 && V96.R;
    if (!R || !window.V96.live || R.over || V.chance) return null;
    var stage = document.getElementById('stage'); if (!stage) return null;
    var weak = weakKey || (R.op && R.op.guardT > R.w ? 'gap' : (R.op && R.op.stunT > R.w ? 'chin' : Object.keys(ZONES)[Math.floor(Math.random() * 4)]));
    V.chance = { weak: weak, at: nowMs(), until: nowMs() + 2400, done: false, result: null };
    try { V96.slow = Math.max(num(V96.slow), 2.3); } catch (e) { }
    var old = $('.v931-decide', stage); if (old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.className = 'v931-decide';
    d.setAttribute('data-v931-decide', '1');
    d.innerHTML = '<div class="v931-decide-h"><b>빈틈을 찾았습니다!</b><span>노릴 부위를 직접 탭하세요 · 빛나는 곳이 약점</span>' +
      '<div class="v931-decide-bar"><i></i></div></div>' + chanceZonesHTML(weak);
    stage.appendChild(d);
    sfx('card');
    V.chanceLog.push({ k: 'open', weak: weak, at: nowMs() });
    setTimeout(function () { if (V.chance && !V.chance.done && nowMs() >= V.chance.until - 20) U.tapWeak(null); }, 2420);
    return V.chance;
  };
  U.chanceData = function () { return V.chance ? { weak: V.chance.weak, done: V.chance.done, result: V.chance.result } : null; };
  U.tapWeak = function (key) {
    var c = V.chance; if (!c || c.done) return null;
    c.done = true;
    var stage = document.getElementById('stage');
    var ok = !!key && key === c.weak;
    var R = window.V96 && V96.R;
    c.result = ok ? 'perfect' : (key ? 'miss' : 'timeout');
    if (stage) {
      var res = document.createElement('div');
      res.className = 'v931-decide-res' + (ok ? '' : ' bad');
      res.setAttribute('data-v931-decide-res', c.result);
      res.textContent = ok ? '빈틈 적중!' : (key ? '빗나갔다' : '타임 업');
      stage.appendChild(res);
      setTimeout(function () { if (res.parentNode) res.parentNode.removeChild(res); }, 760);
      var d = $('.v931-decide', stage); if (d && d.parentNode) d.parentNode.removeChild(d);
    }
    if (window.M && R && !R.over) {
      if (ok) {
        var ovr = 20; try { ovr = ovrOf(); } catch (e) { }
        var dmg = Math.round(20 + ovr * 0.35);
        M.oppHp = cl(num(M.oppHp) - dmg, 1, 100);
        M.roundMe = num(M.roundMe) + dmg;
        M.stats.landed = num(M.stats.landed) + 1; M.stats.thrown = num(M.stats.thrown) + 1;
        M.momentum = cl(num(M.momentum) + 20, 0, 100);
        M.hyper = cl(num(M.hyper) + 25, 0, 100);
        try { V96.slow = 0.5; } catch (e) { }
        if (stage) {
          if (typeof window.v8Hit === 'function') window.v8Hit(stage, 64, 46, 'upper', 'perfect');
          if (typeof window.popText === 'function') window.popText(stage, '-' + dmg, '', 64, 58);
          try { if (typeof window.animateRig === 'function') window.animateRig(document.getElementById('fopp'), 'hurt', 600); } catch (e) { }
        }
        V.lastFinish = { ok: true, key: key, dmg: dmg, at: nowMs() };
      } else {
        if (stage && typeof window.popText === 'function') window.popText(stage, '휙!', 'sm', 58, 54);
        V.lastFinish = { ok: false, key: key, at: nowMs() };
      }
      try { if (typeof window.paintHud === 'function') window.paintHud(); } catch (e) { }
    }
    V.chanceLog.push({ k: 'tap', key: key || '', ok: ok, result: c.result, at: nowMs() });
    setTimeout(function () { if (V.chance && V.chance.done) { V.chance = null; V.chanceCd = nowMs() + 12000; } }, 500);
    return c.result;
  };
  function pollChance() {
    try {
      if (!window.V96 || !V96.live || !V96.R || V96.R.over) return;
      if (window.S && S.flags && S.flags.auto) return;     /* AUTO 는 건너뜀 — 직접 조작의 재미 */
      if (V.chance) return;
      if (nowMs() < (V.chanceCd || 0)) return;
      var R = V96.R;
      if (R.t < 6) return;
      if (!window.M || M.finished || M.oppHp <= 1 || M.myHp <= 0) return;
      if (!(num(M.stats && M.stats.thrown) > 0)) return;   /* 주먹을 한 번도 안 뻗었으면 건너뜀 */
      if (R.op && (R.op.danger || R.op.windup)) return;
      var used = 0; for (var i = 0; i < V.chanceLog.length; i++) if (V.chanceLog[i].k === 'open' && V.chanceLog[i].round === M.round) used++;
      if (V.lastChanceRound !== M.round) { V.lastChanceRound = M.round; V.roundChances = 0; }
      if ((V.roundChances || 0) >= 1) return;
      V.roundChances = (V.roundChances || 0) + 1;
      var c = U.triggerChance();
      if (c) V.chanceLog.push({ k: 'open-mark', round: M.round });
    } catch (e) { }
  }
  try { setInterval(pollChance, 220); } catch (e) { }

  /* ======================================================================
     7. 커리어 카드 · 명예의 전당 포디움
     ====================================================================== */
  function safeOvr() { try { return ovrOf(); } catch (e) { return 0; } }
  function beltList() {
    var out = [];
    if (S.flags && S.flags.cityChamp) out.push('지역 신인 벨트');
    if (S.pro) out.push('전국 랭커 벨트');
    if (num(S.korTitle)) out.push('한국 챔피언 벨트');
    if (num(S.orientTitle)) out.push('동양 챔피언 벨트');
    if (num(S.worldTitle)) out.push('세계 챔피언 벨트');
    return out;
  }
  function careerData() {
    var d = ck();
    var ovr = Math.max(num(d && d.maxOvr), safeOvr());
    var belts = beltList();
    var w = num(S.wins), l = num(S.losses), ko = num(S.koWins), t = num(S.titles);
    var wealth = 0; try { wealth = num(wealthOf(S)); } catch (e) { }
    var score = Math.round(ovr * 4 + w * 3 + ko * 2 + t * 18 + belts.length * 30 + Math.min(200, wealth / 25000) + num(S.trust) * 0.4);
    var topPct = cl(Math.round(100 - score * 0.85), 1, 99);
    return { ovr: ovr, belts: belts, w: w, l: l, ko: ko, t: t, wealth: wealth, score: score, topPct: topPct,
      fans: num(S.fans), age: num(S.age), name: S.name, gym: (typeof GYMS !== 'undefined' && GYMS[S.gym] ? GYMS[S.gym].name : '') };
  }
  U.careerData = careerData;
  V.cardTab = 'sum';
  U.setCardTab = function (t) { V.cardTab = (t === 'season' || t === 'award') ? t : 'sum'; try { v7Refresh(); } catch (e) { } };
  function careerCardHTML() {
    var c = careerData(), tab = V.cardTab || 'sum';
    var photo = '';
    try { photo = (typeof artOf === 'function') ? artOf({ src: 'assets/hero-sd.png', alt: c.name }) : '<img src="assets/hero-sd.png" alt="">'; }
    catch (e) { photo = '<img src="assets/hero-sd.png" alt="">'; }
    var tabs = [['sum', '요약'], ['season', '시즌'], ['award', '수상']];
    var th = '';
    tabs.forEach(function (t) {
      th += '<button type="button" class="v931-ctab' + (tab === t[0] ? ' on' : '') + '" data-v931-ctab="' + t[0] + '" onclick="V931U.setCardTab(\'' + t[0] + '\')">' + t[1] + '</button>';
    });
    var body = '';
    if (tab === 'sum') {
      body += '<div class="v931-crow"><span>최고 OVR</span><b data-v931-cc-ovr="1">' + c.ovr + '</b></div>';
      body += '<div class="v931-crow"><span>통산 전적</span><b data-v931-cc-rec="1">' + c.w + '승 ' + c.l + '패 · KO ' + c.ko + '</b></div>';
      body += '<div class="v931-crow"><span>획득 벨트</span><b data-v931-cc-belts="1">' + (c.belts.length ? c.belts.length + '개 · ' + esc(c.belts.join(', ')) : '아직 없음') + '</b></div>';
      body += '<div class="v931-crow"><span>커리어 점수</span><b data-v931-cc-score="1">' + wonTxt(c.score) + '점 · 상위 ' + c.topPct + '%</b></div>';
      body += '<div class="v931-crow"><span>재산 · 명성</span><b>₩' + wonTxt(c.wealth) + ' · 팬 ' + c.fans + '</b></div>';
    } else if (tab === 'season') {
      var fights = (S.fights || []).slice(-8).reverse();
      body += '<div class="v931-crow"><span>시즌</span><b>S' + (num(S.seasonNo) + 1) + ' · ' + esc(typeof seasonOf === 'function' ? seasonOf(S.months) : '') + ' · ' + c.age + '세</b></div>';
      if (!fights.length) body += '<div class="v931-crow"><span>경기 기록</span><b>아직 공식 경기가 없어요</b></div>';
      fights.forEach(function (f) {
        body += '<div class="v931-crow" data-v931-cc-fight="1"><span>' + esc(f.when || '') + ' · ' + esc(f.comp || '') + '</span><b>' +
          (f.result === '승' ? '승' : '패') + ' vs ' + esc(f.opp || '') + ' (' + esc(f.method || '') + ')</b></div>';
      });
    } else {
      body += '<div class="v931-crow"><span>벨트</span><b>' + (c.belts.length ? c.belts.map(function (b) { return '<i class="v931-ctag">🏆 ' + esc(b) + '</i>'; }).join('') : '<i class="v931-ctag">아직 없음</i>') + '</b></div>';
      body += '<div class="v931-crow"><span>타이틀</span><b>' + c.t + '회</b></div>';
      body += '<div class="v931-crow"><span>KO 승</span><b>' + c.ko + '승</b></div>';
      body += '<div class="v931-crow"><span>팬 · 신뢰</span><b>' + c.fans + ' · ' + Math.round(num(S.trust)) + '</b></div>';
      try {
        if (window.V926 && V926.achSummary) {
          var s = V926.achSummary();
          body += '<div class="v931-crow"><span>업적</span><b>' + s.done + ' / ' + s.total + '</b></div>';
        }
      } catch (e) { }
    }
    return '<div class="v931-career-card" data-v931-career-card="1" data-tab="' + tab + '">' +
      '<div class="v931-cc-top">' +
      '<div class="v931-cc-photo">' + photo + '</div>' +
      '<div class="v931-cc-id"><div class="k">CAREER CARD · 커리어 카드</div><div class="nm">' + esc(c.name) + '</div>' +
      '<div class="sub">' + esc(c.gym) + ' · ' + c.age + '세 · ' + c.w + '승 ' + c.l + '패</div></div>' +
      '<div class="v931-cc-score"><b data-v931-cc-total="1">' + wonTxt(c.score) + '</b><span>커리어 점수</span>' +
      '<em data-v931-cc-top="1">상위 ' + c.topPct + '%</em></div></div>' +
      '<div class="v931-cc-grid">' +
      '<div class="v931-cc-cell"><small>최고 OVR</small><b>' + c.ovr + '</b></div>' +
      '<div class="v931-cc-cell"><small>벨트</small><b>' + c.belts.length + '</b></div>' +
      '<div class="v931-cc-cell"><small>통산</small><b>' + c.w + '-' + c.l + '</b></div>' +
      '</div>' +
      '<div class="v931-ctabs" role="tablist">' + th + '</div>' +
      '<div class="v931-cbody" data-v931-cbody="' + tab + '">' + body + '</div>' +
      '</div>';
  }
  U.careerCardHTML = careerCardHTML;
  U.openCareerCard = function () {
    try {
      V7.careerTab = 'card'; UI.tab = 'card';
      if (V7.stack && V7.stack.length && V7.stack[V7.stack.length - 1].kind === 'career') v7Refresh();
      else v7Open('career');
    } catch (e) { }
  };

  /* 명예의 전당 포디움 */
  function recScore(r) {
    if (typeof r.careerScore === 'number') return r.careerScore;
    var ov = num(r.ovr) || (r.best && num(r.best.v) ? Math.round(num(r.best.v) * 2.2 + 10) : 20);
    return Math.round(ov * 4 + num(r.wins) * 3 + num(r.ko) * 2 + num(r.titles) * 18 + Math.min(200, num(r.wealth) / 25000) + num(r.trust) * 0.4);
  }
  U.recScore = recScore;
  function podiumHTML() {
    var all = [];
    try { all = readHall() || []; } catch (e) { all = []; }
    var ranked = all.map(function (r, i) { return { r: r, i: i, sc: recScore(r) }; })
      .sort(function (a, b) { return b.sc - a.sc; });
    var arts = ['assets/hero-sd.png', 'assets/opp-a.png', 'assets/rival-a.png'];
    function ped(rank) {
      var item = ranked[rank - 1];
      if (!item) {
        return '<div class="v931-ped empty" data-v931-ped="' + rank + '" data-rank="' + rank + '">' +
          '<div class="v931-ped-art"><img src="' + arts[(rank - 1) % 3] + '" alt=""></div>' +
          '<div class="v931-ped-nm">빈 자리</div><div class="v931-ped-sc">—</div>' +
          '<div class="v931-ped-stand">' + rank + '</div></div>';
      }
      return '<div class="v931-ped" data-v931-ped="' + rank + '" data-rank="' + rank + '">' +
        '<div class="v931-ped-art">' + '<img src="' + arts[(rank - 1) % 3] + '" alt="">' + '</div>' +
        '<div class="v931-ped-nm">' + esc(item.r.name || '선수') + '</div>' +
        '<div class="v931-ped-sc">' + wonTxt(item.sc) + '점</div>' +
        '<div class="v931-ped-stand">' + rank + '</div></div>';
    }
    var rest = '';
    for (var k = 3; k < 6; k++) {
      var it = ranked[k];
      rest += '<div data-v931-rest="' + (k + 1) + '"><b>' + (k + 1) + '위</b>' + (it ? esc(it.r.name || '선수') + ' · ' + wonTxt(it.sc) : '—') + '</div>';
    }
    return '<div class="v931-podium" data-v931-podium="1">' +
      '<div class="v931-podium-h"><b>명예의 전당 포디움</b><span>HALL OF FAME · TOP 6</span></div>' +
      '<div class="v931-ped-row">' + ped(2) + ped(1) + ped(3) + '</div>' +
      '<div class="v931-podium-rest">' + rest + '</div></div>';
  }
  U.podiumHTML = podiumHTML;

  /* 은퇴 기록에 OVR·커리어 점수 남기기 */
  if (typeof window.archiveLife === 'function' && !window.archiveLife.__v931) {
    var _arch = window.archiveLife;
    var arch931 = function () {
      var rec = _arch.apply(this, arguments);
      try {
        if (rec) {
          rec.ovr = Math.max(num(ck() && ck().maxOvr), safeOvr());
          rec.careerScore = recScore(rec);
          var a = readHall();
          if (a.length) { a[a.length - 1].ovr = rec.ovr; a[a.length - 1].careerScore = rec.careerScore; writeHall(a); }
        }
      } catch (e) { }
      return rec;
    };
    arch931.__v931 = true;
    window.archiveLife = arch931;
  }

  /* 기존 커리어 화면에 '커리어 카드' 탭 · 기록 탭에 카드 진입 버튼 · 전당에 포디움 */
  function careerSegs6(tab) {
    return '<div class="v7-segs v931-segs" style="grid-template-columns:repeat(6,1fr)">' +
      [['rank', '랭킹'], ['compare', '위치'], ['timeline', '연표'], ['hall', '전당'], ['record', '기록'], ['card', '카드']].map(function (t) {
        return '<button class="' + (tab === t[0] ? 'on' : '') + '"' + (t[0] === 'card' ? ' data-v931-careertab="card"' : '') +
          ' onclick="UI.v7CareerTab(\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>';
  }
  if (typeof window.v7CareerBody === 'function' && !window.v7CareerBody.__v931) {
    var _cb = window.v7CareerBody;
    var cb931 = function () {
      var tab = (window.V7 && V7.careerTab) || 'rank';
      if (tab === 'card') return careerSegs6('card') + careerCardHTML();
      var h = _cb.apply(this, arguments) || '';
      try {
        if (h.indexOf('class="v7-segs"') >= 0) h = h.replace(/<div class="v7-segs"[^>]*>[\s\S]*?<\/div>/, careerSegs6(tab));
        else h = careerSegs6(tab) + h;
      } catch (e) { }
      return h;
    };
    cb931.__v931 = true;
    window.v7CareerBody = cb931;
  }
  if (typeof window.v7RecordBody === 'function' && !window.v7RecordBody.__v931) {
    var _rb = window.v7RecordBody;
    var rb931 = function () {
      var h = _rb.apply(this, arguments) || '';
      try {
        var c = careerData();
        var box = '<button type="button" class="v931-reccard" data-v931-reccard="1" onclick="V931U.openCareerCard()">' +
          '<span class="em">🪪</span><span class="tx"><b>커리어 카드 · 최고 OVR ' + c.ovr + ' · 커리어 점수 ' + wonTxt(c.score) + '</b>' +
          '<span>요약 / 시즌 / 수상 3탭 한 장 카드 · 상위 ' + c.topPct + '%</span></span><span class="go">보기 ›</span></button>';
        return box + h;
      } catch (e) { return h; }
    };
    rb931.__v931 = true;
    window.v7RecordBody = rb931;
  }
  if (typeof window.v7HallBody === 'function' && !window.v7HallBody.__v931) {
    var _hb = window.v7HallBody;
    var hb931 = function () {
      var h = _hb.apply(this, arguments) || '';
      try { return podiumHTML() + h; } catch (e) { return h; }
    };
    hb931.__v931 = true;
    window.v7HallBody = hb931;
  }

  /* ======================================================================
     8. 시합 모션·이펙트 — 궤적 아크 · 충격파 · 스파크 · 콤보 숫자 팝업
     ====================================================================== */
  V.fxLog = [];
  function logFx(o) { o.at = nowMs(); V.fxLog.push(o); if (V.fxLog.length > 120) V.fxLog.shift(); }
  function qualityOff() { try { return !!(window.V98 && V98.quality === 'off') || !!V.fxOff; } catch (e) { return false; } }
  function animOff() { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  /* 이펙트는 무대 위 캔버스 하나(v931-fxcv)에 그린다 — DOM 애니메이션 레이어를 안 만들어
     CPU 느린 기기에서도 프레임을 잡아먹지 않는다. 테스트용 마커 DOM(.v931-arc 등)은 0크기로 재사용. */
  var FXC = { cv: null, ctx: null, st: null, w: 0, h: 0, dpr: 1, raf: 0, last: 0, items: [] };
  function fxLayer(stage) {
    var L = stage.querySelector(':scope > .v931-fxlayer');
    if (L) return L;
    L = document.createElement('div');
    L.className = 'v931-fxlayer';
    L.innerHTML = '<canvas class="v931-fxcv" aria-hidden="true"></canvas>' +
      '<div class="v931-arc" data-v931-arc=""></div>' +
      '<div class="v931-shock" data-v931-shock=""></div>' +
      '<div class="v931-spark" data-v931-spark=""></div>';
    stage.appendChild(L);
    return L;
  }
  function fxCanvas(stage) {
    fxLayer(stage);
    if (FXC.cv && FXC.cv.isConnected && FXC.st === stage) return FXC.cv;
    var cv = stage.querySelector('.v931-fxlayer .v931-fxcv');
    if (!cv) return null;
    FXC.cv = cv; FXC.ctx = cv.getContext('2d'); FXC.st = stage; FXC.w = 0; FXC.h = 0;
    FXC.items.length = 0;
    return cv;
  }
  function fxSize() {
    var cv = FXC.cv; if (!cv) return null;
    var r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(r.width), h = Math.round(r.height);
    if (w !== FXC.w || h !== FXC.h || dpr !== FXC.dpr) {
      FXC.w = w; FXC.h = h; FXC.dpr = dpr; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    return r;
  }
  function fxNow() { try { return performance.now(); } catch (e) { return Date.now(); } }
  function fxKick() {
    if (FXC.raf) return;
    FXC.last = 0;
    FXC.raf = requestAnimationFrame(fxTick);
  }
  function fxTick(ts) {
    FXC.raf = 0;
    var ctx = FXC.ctx; if (!ctx) return;
    var dt = FXC.last ? Math.min((ts - FXC.last) / 1000, 1 / 30) : 1 / 60;
    FXC.last = ts;
    var d = FXC.dpr, W = FXC.w, H = FXC.h;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var A = FXC.items;
    for (var i = A.length - 1; i >= 0; i--) {
      var it = A[i]; it.t += dt;
      if (it.t < 0) continue;
      if (it.t >= it.max) { A.splice(i, 1); continue; }
      var f = cl(it.t / it.max, 0, 1);
      ctx.globalAlpha = 1;
      if (it.k === 'arc') {
        var x0 = it.x * W, y0 = it.y * H, sx = it.dir * 0.22 * W, sy = 0.14 * H;
        var cx = it.x * W - it.dir * 0.03 * W, cy = it.y * H - 0.22 * H;
        var ex = it.x * W + it.dir * 0.24 * W, ey = it.y * H + (it.kind === 'upper' ? 0.16 * H : -0.02 * H);
        if (it.kind === 'jab') { sy = 0.05 * H; cy = it.y * H - 0.02 * H; ey = it.y * H - 0.04 * H; }
        ctx.globalAlpha = (1 - f * f) * 0.95;
        ctx.strokeStyle = it.crit ? '#ffc46a' : (it.kind === 'hook' ? '#ffe2a6' : '#fff4d6');
        ctx.lineWidth = (it.kind === 'hook' ? 6.5 : (it.kind === 'upper' ? 5.5 : 5)) * (1 - f * 0.3) * (it.crit ? 1.15 : 1);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x0 + (it.dir < 0 ? -sx : sx) * -1, y0 + sy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
        ctx.globalAlpha *= 0.5;
        ctx.lineWidth *= 0.45;
        ctx.beginPath(); ctx.moveTo((x0 + ex) / 2, (y0 + ey) / 2 + 2); ctx.lineTo(ex, ey); ctx.stroke();
      } else if (it.k === 'shock') {
        var cx2 = it.x * W, cy2 = it.y * H;
        var r = Math.max(0.5, it.r0 + (it.r1 - it.r0) * (1 - (1 - f) * (1 - f)));
        ctx.globalAlpha = (1 - f) * 0.95;
        ctx.strokeStyle = it.special ? '#ffe8aa' : (it.crit ? '#ffc878' : '#ffecC8');
        ctx.lineWidth = (it.special ? 6 : (it.crit ? 4.5 : 3.5)) * (1 - f * 0.5);
        ctx.beginPath(); ctx.arc(cx2, cy2, r, 0, Math.PI * 2); ctx.stroke();
      } else if (it.k === 'spark') {
        var cx3 = it.x * W, cy3 = it.y * H;
        ctx.globalAlpha = (1 - f) * (f < 0.24 ? f / 0.24 : 1);
        ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (var j = 0; j < it.lines.length; j++) {
          var ln = it.lines[j];
          var rr0 = 4 + ln.len * f * 0.35;
          var rr1 = rr0 + ln.len * (0.5 + f * 0.7);
          var ca = Math.cos(ln.a), sa = Math.sin(ln.a);
          ctx.beginPath(); ctx.moveTo(cx3 + ca * rr0, cy3 + sa * rr0); ctx.lineTo(cx3 + ca * rr1, cy3 + sa * rr1); ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    if (A.length) FXC.raf = requestAnimationFrame(fxTick);
    else { ctx.clearRect(0, 0, W, H); FXC.last = 0; }
  }
  V.fxLayer = fxLayer;

  V.arc = function (stage, xPct, yPct, kind, onOpp, grade) {
    if (!stage) return;
    logFx({ k: 'arc', kind: kind, onOpp: !!onOpp, crit: grade === 'perfect' });
    var L = fxLayer(stage);
    var m = L.querySelector('.v931-arc');
    m.className = 'v931-arc v931-arc-' + kind + (grade === 'perfect' ? ' crit' : '');
    m.setAttribute('data-v931-arc', kind);
    m.style.left = xPct + '%'; m.style.top = yPct + '%';
    if (qualityOff()) return;
    if (!fxCanvas(stage) || !fxSize()) return;
    FXC.items.push({ k: 'arc', kind: kind, x: xPct / 100, y: yPct / 100, dir: onOpp ? 1 : -1, crit: grade === 'perfect', t: 0, max: 0.38 });
    if (FXC.items.length > 24) FXC.items.shift();
    fxKick();
  };
  V.shock = function (stage, xPct, yPct, kind) {
    if (!stage) return;
    logFx({ k: 'shock', kind: kind || 'hit', x: xPct, y: yPct });
    var L = fxLayer(stage);
    var m = L.querySelector('.v931-shock');
    m.className = 'v931-shock ' + (kind || 'hit');
    m.setAttribute('data-v931-shock', kind || 'hit');
    m.style.left = xPct + '%'; m.style.top = yPct + '%';
    /* 필살기 연출에만 자체 흔들림 클래스(카운터 흔들림은 기존 shakeEl 경로가 맡는다) */
    if (kind === 'special') {
      try {
        stage.classList.remove('v931-shake'); void stage.offsetWidth;
        stage.classList.add('v931-shake');
        setTimeout(function () { stage.classList.remove('v931-shake'); }, 340);
      } catch (e) { }
    }
    if (qualityOff()) return;
    if (!fxCanvas(stage) || !fxSize()) return;
    var special = kind === 'special', crit = kind === 'crit';
    FXC.items.push({ k: 'shock', x: xPct / 100, y: yPct / 100, r0: 5, r1: special ? 96 : (crit ? 58 : 42), special: special, crit: crit, t: 0, max: special ? 0.6 : 0.46 });
    if (special) FXC.items.push({ k: 'shock', x: xPct / 100, y: yPct / 100, r0: 3, r1: 70, special: true, crit: false, t: -0.06, max: 0.52 });
    fxKick();
  };
  V.spark = function (stage, xPct, yPct, n) {
    if (!stage) return;
    logFx({ k: 'spark', n: n || 0 });
    var L = fxLayer(stage);
    var m = L.querySelector('.v931-spark');
    m.setAttribute('data-v931-spark', String(n || 0));
    m.style.left = xPct + '%'; m.style.top = yPct + '%';
    if (qualityOff()) return;
    if (!fxCanvas(stage) || !fxSize()) return;
    n = n || 8;
    var lines = [];
    for (var i = 0; i < n; i++) {
      lines.push({ a: (Math.PI * 2 / n) * i + (Math.random() * 0.5 - 0.25), len: 16 + Math.random() * 26 });
    }
    FXC.items.push({ k: 'spark', x: xPct / 100, y: yPct / 100, lines: lines, t: 0, max: 0.42 });
    fxKick();
  };
  V.comboChip = null;
  V.comboChipTimer = 0;
  V.popCombo = function (stage, dmg, combo, total) {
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
    var chip = stage.querySelector('.v931-combochip');
    if (!chip) { chip = document.createElement('div'); chip.className = 'v931-combochip'; chip.setAttribute('data-v931-combochip', '1'); stage.appendChild(chip); }
    chip.innerHTML = '<b>COMBO ×' + combo + '</b><span>누적 ' + total + ' DMG</span>';
    chip.classList.add('on'); chip.classList.toggle('big', combo >= 4);
    clearTimeout(V.comboChipTimer);
    V.comboChipTimer = setTimeout(function () { chip.classList.remove('on'); }, 1800);
    logFx({ k: 'cpop', dmg: dmg, combo: combo, total: total });
  };

  /* v8Move 감싸기 — 공격 돌진(런지)·스텝 */
  if (typeof window.v8Move === 'function' && !window.v8Move.__v931) {
    var _move = window.v8Move;
    var move931 = function (hostId, act, ms) {
      var r = _move.apply(this, arguments);
      try {
        var f = document.getElementById(hostId); if (!f) return r;
        var inn = f.querySelector('.fighter-in'); if (!inn) return r;
        if (act === 'jab' || act === 'hook' || act === 'upper' || act === 'counter') {
          inn.classList.remove('v931-lunge', 'v931-lunge-jab', 'v931-lunge-hook', 'v931-lunge-upper', 'v931-lunge-counter');
          void inn.offsetWidth;
          inn.classList.add('v931-lunge', 'v931-lunge-' + act);
          setTimeout(function () { inn.classList.remove('v931-lunge', 'v931-lunge-' + act); }, Math.max(300, num(ms)) + 60);
          logFx({ k: 'lunge', who: hostId, act: act });
        } else if (act === 'step') {
          inn.classList.remove('v931-step'); void inn.offsetWidth; inn.classList.add('v931-step');
          setTimeout(function () { inn.classList.remove('v931-step'); }, 480);
          logFx({ k: 'step', who: hostId });
        }
      } catch (e) { }
      return r;
    };
    move931.__v931 = true;
    window.v8Move = move931;
  }
  /* v8Hit 감싸기 — 궤적 아크 + 충격파 + 스파크 + 피격 넉백 */
  if (typeof window.v8Hit === 'function' && !window.v8Hit.__v931) {
    var _hit = window.v8Hit;
    var hit931 = function (stage, xPct, yPct, kind, grade) {
      var r = _hit.apply(this, arguments);
      try {
        if (V.fxOff) return r;
        if (stage && stage.id === 'stage') {
          var onOpp = xPct >= 50;
          var strong = kind === 'hook' || kind === 'upper' || grade === 'perfect';
          var tFx = nowMs();
          var doFx = (tFx - (V.lastFxAt || 0)) >= 110;   /* 한 프레임에 같은 이펙트 중복만 막음 */
          if (doFx) {
            V.lastFxAt = tFx;
            V.arc(stage, xPct, yPct, kind, onOpp, grade);
            if (strong || grade === 'perfect') {
              V.shock(stage, xPct, yPct, grade === 'perfect' ? 'crit' : 'hit');
              V.spark(stage, xPct, yPct, grade === 'perfect' ? 6 : 4);
            }
          } else logFx({ k: 'fx-throttle' });
          var def = document.getElementById(onOpp ? 'fopp' : 'fme');
          if (def) {
            var inn = def.querySelector('.fighter-in');
            if (inn) {
              inn.classList.remove('v931-knock'); void inn.offsetWidth; inn.classList.add('v931-knock');
              setTimeout(function () { inn.classList.remove('v931-knock'); }, 360);
            }
          }
          logFx({ k: 'hit', onOpp: onOpp, kind: kind, grade: grade || '' });
        }
      } catch (e) { }
      return r;
    };
    hit931.__v931 = true;
    window.v8Hit = hit931;
  }
  /* 필살기 — 큰 충격파 + 스파크 폭발 + 화면 흔들림 + 아크 */
  if (window.UI && typeof UI.v96Special === 'function' && !UI.v96Special.__v931) {
    var _sp = UI.v96Special;
    UI.v96Special = function () {
      var before = (window.M && num(M.special)) || 0;
      var r = _sp.apply(this, arguments);
      try {
        if (window.M && num(M.special) > before) {
          var st = document.getElementById('stage');
          if (st) {
            V.lastFxAt = 0;
            V.arc(st, 64, 52, 'upper', true, 'perfect');
            V.shock(st, 64, 50, 'special');
            V.spark(st, 64, 50, 18);
            if (typeof window.shakeEl === 'function') window.shakeEl(st, true);
          }
          logFx({ k: 'special' });
        }
      } catch (e) { }
      return r;
    };
    UI.v96Special.__v931 = true;
  }
  /* popText 감싸기 — 다단히트 콤보 데미지 팝업 */
  if (typeof window.popText === 'function' && !window.popText.__v931) {
    var _pop = window.popText;
    var pop931 = function (host, text, cls, xPct, yPct) {
      var r = _pop.apply(this, arguments);
      try {
        if (host && host.id === 'stage' && /^-?\d+$/.test(String(text))) {
          var incoming = String(cls || '').indexOf('bad') >= 0;
          var n = Math.abs(parseInt(text, 10));
          if (incoming) { V.combo = 0; V.comboDmg = 0; }
          else {
            var t = nowMs();
            if (t - (V.lastHitAt || 0) < 1500) { V.combo = (V.combo || 0) + 1; V.comboDmg = (V.comboDmg || 0) + n; }
            else { V.combo = 1; V.comboDmg = n; }
            V.lastHitAt = t;
            V.popCombo(host, n, V.combo, V.comboDmg);
            logFx({ k: 'pop', text: String(text), side: 'out', combo: V.combo });
          }
        }
      } catch (e) { }
      return r;
    };
    pop931.__v931 = true;
    window.popText = pop931;
  }

  /* ======================================================================
     9. 월 마감 훅 — 성장 카드 대기 · 거처 진행/월 보너스 · 최고 OVR
     ====================================================================== */
  if (typeof window.endMonth === 'function' && !window.endMonth.__v931) {
    var _end = window.endMonth;
    var end931 = function () {
      var bm = S ? num(S.months) : 0, bt = S ? num(S.tier) : 0;
      var r = _end.apply(this, arguments);
      try {
        if (window.S && num(S.months) > bm) {
          var d = ck();
          /* 거처 패시브: 회복 보너스(달마다 추가 피로 회수). 수입 보너스는 부재중 수입(idleRate)에 반영된다. */
          var rd = resDef();
          S.fatigue = cl(num(S.fatigue) - Math.round(4 * (rd.rest - 1)), 0, 100);
          /* 거처 진행률: 달마다 +25% (알바 1회 +10%) — 100% 면 자동 승급 */
          var add = 25 + (U.feverActive() ? 10 : 0);
          d.resProg = cl(num(d.resProg) + add, 0, 100);
          if (d.res < 4 && d.resProg >= 100) {
            var nx = RES[d.res + 1];
            if (num(S.money) >= nx.cost) {
              S.money = num(S.money) - nx.cost;
              d.res += 1; d.resProg = 0; d.resAt = num(S.months);
              toastNow('거처 승급! ' + nx.name + ' · ' + nx.buff, '거처 업그레이드');
              sfx('level');
            } else { d.resProg = 99; }
          }
          /* 최고 OVR · 마지막 확인 시각 */
          d.maxOvr = Math.max(num(d.maxOvr), safeOvr());
          d.t.lastSeen = nowMs();
          /* 성장 카드: 4개월마다 또는 체급 승급 시 */
          var due = (num(S.months) % 4 === 0) || (num(S.tier) > bt);
          if (due) {
            d.growth.pending = num(d.growth.pending) + 1;
            d.growth.lastOfferMonth = num(S.months);
            d.growth.autoShownFor = -1;
          }
          saveNow();
        }
      } catch (e) { if (window.console) console.warn('[v931 endMonth]', e); }
      return r;
    };
    end931.__v931 = true;
    window.endMonth = end931;
  }

  /* ======================================================================
     10. 로비·씬 장식 (v930 하단 6탭 위에 세로 전용 레이아웃·거처 바·알바 패널)
     ====================================================================== */
  function decorateLobby931() {
    var lob = $('.v7-lobby'); if (!lob || !window.S) return;
    ck();
    lob.setAttribute('data-v931', '1');
    /* 선수 탭 하단 6탭이 없으면 보충(v930 장식이 먼저 붙이지만 렌더 순서 방어) */
    if (!$('.v930-nav', lob) && window.V930U && V930U.navHTML) lob.insertAdjacentHTML('beforeend', V930U.navHTML('home'));
    var old = $('.v931-resbar', lob); if (old && old.parentNode) old.parentNode.removeChild(old);
    var hud = $('.v7-hud', lob);
    if (hud) hud.insertAdjacentHTML('afterend', resBarHTML());
    var oldG = $('.v931-dock-pad', lob); if (oldG && oldG.parentNode) oldG.parentNode.removeChild(oldG);
  }
  function decorateScene931(kind) {
    try {
      var sc = $$('.v7-scene:not(.out)').pop(); if (!sc || !window.S) return;
      ck();
      var k = kind || (window.V7 && V7.stack && V7.stack.length ? V7.stack[V7.stack.length - 1].kind : '');
      var body = $('.v7-scene-body', sc); if (!body) return;
      var oldNav = $('.v930-nav', sc);
      if (!oldNav && window.V930U && V930U.navHTML) sc.insertAdjacentHTML('beforeend', V930U.navHTML(k === 'train' ? 'train' : k === 'player' ? 'player' : k === 'map' ? 'map' : k === 'shop' ? 'shop' : ''));
      /* 방 씬: 거처 업그레이드 카드 */
      if (k === 'room') {
        sc.classList.add('v931-room');
        var oldRc = $('.v931-rescard', body); if (oldRc) oldRc.remove();
        var v8rm = $('.v8-rm', body);
        if (v8rm) v8rm.insertAdjacentHTML('afterbegin', roomCardHTML());
        else body.insertAdjacentHTML('afterbegin', roomCardHTML());
      }
      /* 훈련·알바 씬: 알바 레벨 패널 · 연타 콤보/피버 박스 */
      if (k === 'train') {
        var isJob = (window.V8 && V8.trainTab === 'job');
        var oldJ = $('.v931-joblv', body); if (oldJ) oldJ.remove();
        var oldF = $('.v931-feverbox', body); if (oldF) oldF.remove();
        var hero = $('.v8-tr-hero', body);
        var anchor = hero || $('.v8-tabs', body) || body.firstElementChild;
        var insert = (isJob ? jobPanelHTML() : '') + feverBoxHTML();
        if (anchor && anchor.parentNode) anchor.insertAdjacentHTML('afterend', insert);
        else body.insertAdjacentHTML('afterbegin', insert);
      }
    } catch (e) { if (window.console) console.warn('[v931 scene]', e); }
  }
  U.decorateLobby = decorateLobby931;
  U.decorateScene = decorateScene931;

  /* v7Lobby 래퍼 — 장식 + 부재중 정산 + 성장 카드 자동 열기 */
  if (typeof window.v7Lobby === 'function' && !window.v7Lobby.__v931) {
    var _lob = window.v7Lobby;
    var lob931 = function () {
      var r = _lob.apply(this, arguments);
      try {
        if (window.S) {
          ck();
          decorateLobby931();
          if (!V.idleChecked) { V.idleChecked = true; try { U.checkIdle(false); } catch (e) { } }
          maybeAutoGrowth();
        }
      } catch (e) { if (window.console) console.warn('[v931 lobby]', e); }
      return r;
    };
    lob931.__v931 = true;
    window.v7Lobby = lob931;
    try { if (window.UI && UI.v7Lobby) UI.v7Lobby = lob931; } catch (e) { }
  }
  /* v7Open · v7Refresh 래퍼 */
  if (typeof window.v7Open === 'function' && !window.v7Open.__v931) {
    var _open = window.v7Open;
    var open931 = function (kind) {
      var r = _open.apply(this, arguments);
      try { decorateScene931(kind); setTimeout(function () { try { decorateScene931(kind); } catch (e) { } }, 0); } catch (e) { }
      return r;
    };
    open931.__v931 = true;
    window.v7Open = open931;
    try { if (window.UI && UI.v7Open) UI.v7Open = open931; } catch (e) { }
  }
  if (typeof window.v7Refresh === 'function' && !window.v7Refresh.__v931) {
    var _ref = window.v7Refresh;
    var ref931 = function () {
      var r = _ref.apply(this, arguments);
      try { decorateScene931(); } catch (e) { }
      return r;
    };
    ref931.__v931 = true;
    window.v7Refresh = ref931;
    try { if (window.UI && UI.v7Refresh) UI.v7Refresh = ref931; } catch (e) { }
  }
  /* 훈련 씬 HTML 래퍼 — 알바 탭일 때 레벨 패널을 씬 본문에 미리 넣어 둔다(v7Fill 의 innerHTML 대입 유지) */
  if (typeof window.v7TrainBody === 'function' && !window.v7TrainBody.__v931) {
    var _tb = window.v7TrainBody;
    var tb931 = function () {
      var h = _tb.apply(this, arguments) || '';
      try {
        var isJob = (window.V8 && V8.trainTab === 'job');
        var insert = (isJob ? jobPanelHTML() : '') + feverBoxHTML();
        var marker = '</div>';   /* v8-tr 닫힌 뒤? → v8-tabs 뒤에 넣는다 */
        var idx = h.indexOf('<div class="v8-grid">');
        if (idx >= 0) h = h.slice(0, idx) + insert + h.slice(idx);
        else h = insert + h;
      } catch (e) { }
      return h;
    };
    tb931.__v931 = true;
    window.v7TrainBody = tb931;
  }

  /* 알바 결과 훅 — 레벨/마일스톤/피버 보너스 */
  if (window.V910 && typeof V910.doJob === 'function' && !V910.doJob.__v931) {
    var _doJob = V910.doJob;
    var doJob931 = function (id) {
      var before = jobCount();
      var j = null; try { j = V910.job ? V910.job(id) : null; } catch (e) { }
      var pay = j ? num(j.pay) : 0;
      var mulBefore = U.jobMul();
      var r = _doJob.apply(this, arguments);
      try {
        var after = jobCount();
        if (after > before && window.S) {
          var d = ck();
          var extra = Math.round(pay * (mulBefore - 1));
          if (U.feverActive()) extra += Math.round(pay * 0.2);
          if (extra > 0) { S.money = num(S.money) + extra; }
          var lvB = Math.min(JOB_MAX_LV, Math.floor(before / JOB_STEP) + 1);
          var lvA = Math.min(JOB_MAX_LV, Math.floor(after / JOB_STEP) + 1);
          d.jobLvMax = Math.max(num(d.jobLvMax), lvA);
          if (lvA > lvB) toastNow('알바 레벨 업! Lv.' + lvA + ' · ' + U.jobProgress().txt, 'PART TIME');
          if ([10, 25, 50].indexOf(lvA) >= 0) {
            toastNow('마일스톤 Lv.' + lvA + ' 달성 · 알바 수익 x' + U.jobMul() + '!', 'MILESTONE');
            sfx('level');
          }
          if (extra > 0) toastNow('알바 보너스 +' + wonTxt(extra) + '원 (수익 x' + mulBefore + (U.feverActive() ? ' · FEVER +20%' : '') + ')', 'BONUS');
          d.resProg = cl(num(d.resProg) + 10, 0, 100);
          saveNow();
          V.lastJobBonus = { pay: pay, extra: extra, mul: mulBefore, lv: lvA, fever: U.feverActive() };
        }
      } catch (e) { if (window.console) console.warn('[v931 job]', e); }
      return r;
    };
    doJob931.__v931 = true;
    V910.doJob = doJob931;
    /* UI.v910Job 은 v9.14 알바 미니게임 래퍼를 그대로 둔다 — 여기서 덮지 않는다 */
  }
  /* 훈련 실행 시 피버 보너스 */
  if (window.UI && typeof UI.v7Run === 'function' && !UI.v7Run.__v931) {
    var _run = UI.v7Run;
    UI.v7Run = function () {
      var r = _run.apply(this, arguments);
      try {
        if (window.S && U.feverActive()) {
          var b = 200;
          S.money = num(S.money) + b; saveNow();
          toastNow('FEVER 보너스 +' + wonTxt(b) + '원 · 연타 기세가 이어진다', 'FEVER');
          V.lastRunFever = { bonus: b, at: nowMs() };
        }
      } catch (e) { }
      return r;
    };
    UI.v7Run.__v931 = true;
  }

  /* 복귀 시 부재중 수익 확인 · 앱을 닫거나 배경으로 보낼 때 마지막 시각 기록 */
  /* 저장은 건드리지 않고 메모리 시각만 갱신한다(세이브 해시·클라우드 비교 안정) */
  function stampSeen() { try { if (window.S) { ck(); S.v931.t.lastSeen = nowMs(); } } catch (e) { } }
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { stampSeen(); return; }
      if (window.S && V.idleChecked) { try { U.checkIdle(false); } catch (e) { } }
    });
    window.addEventListener('pageshow', function () {
      if (window.S && V.idleChecked && !document.hidden) { try { U.checkIdle(false); } catch (e) { } }
    });
  } catch (e) { }

  /* 테스트·디버그용 최소 API */
  U.version = '9.31.0';
  U.state = function () { return window.S ? JSON.parse(JSON.stringify(ck())) : null; };
})();
