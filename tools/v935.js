/* ============================================================================
   v9.35 — 애인 등급별 능력치·동기·훈련 효율 버프 (호감도 0% → 100% 비례)
   S급으로 갈수록 뚜렷하게 좋다. 최소 보장(공짜 50%) 없음 — 호감도 비율 그대로.

     등급   전 능력치   매달 동기   훈련 효율      (호감도 100% 기준 최대치)
     S        +8         +10        +15%
     A        +6          +8        +10%
     B        +4          +6         +7%
     C        +3          +5         +5%
     D        +2          +4         +3%
     E        +1          +3         +2%
     F        +1          +2         +0%

   적용 대상: 지금 '곁에 두기' 한 파트너(S.v933.partner) 또는 기존 고정 인연
   S.love(김보라 → d-01 D급 · 윤서아 → b-02 B급). S.love 의 다른 인연은 v9.7
   연인 버프 그대로이고 이 등급 버프는 붙지 않는다.
   원칙: 메인 <script>·BOX96·localStorage 키는 그대로. 새 저장값은 만들지 않는다
   (S.v933 · S.love 를 읽기만 해서 계산한다).
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v935) return;
  if (!window.V933 || typeof window.effStats !== 'function') return;
  window.__v935 = true;

  var V = window.V935 = { ver: '9.35.0' };
  var TB = {
    S: { stat: 8, motiv: 10, train: 15 },
    A: { stat: 6, motiv: 8, train: 10 },
    B: { stat: 4, motiv: 6, train: 7 },
    C: { stat: 3, motiv: 5, train: 5 },
    D: { stat: 2, motiv: 4, train: 3 },
    E: { stat: 1, motiv: 3, train: 2 },
    F: { stat: 1, motiv: 2, train: 0 }
  };
  var ORDER = ['S', 'A', 'B', 'C', 'D', 'E', 'F'];
  /* 기존 고정 인연(S.love.id) → v9.33 도감 인연 id */
  var FIXED = { bora: 'd-01', seoa: 'b-02' };
  V.TABLE = TB; V.ORDER = ORDER; V.FIXED = FIXED;

  function $(s, r) { return (r || document).querySelector(s); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function fmt(v) { return String(r2(num(v))); }
  function warn(where, e) { if (window.console) console.warn('[v935 ' + where + ']', e); }
  function saveNow() { try { if (typeof window.save === 'function') window.save(); } catch (e) { } }

  var LOVERS = (V933.DATA && V933.DATA.lovers && V933.DATA.lovers.items) || [];
  var BYID = {};
  LOVERS.forEach(function (l) { BYID[l.id] = l; });
  V.item = function (id) { return BYID[id] || null; };

  /* ---------------------------------------------------------------- 계산 */
  /* 호감도는 0~100 정수 비율 그대로. 반올림은 능력치 소수 첫째 자리. */
  V.calc = function (tier, aff) {
    var t = TB[tier] || TB.F, key = TB[tier] ? tier : 'F';
    var a = cl(num(aff), 0, 100), r = a / 100;
    return {
      tier: key, aff: a, ratio: r,
      stat: r1(t.stat * r), motiv: r1(t.motiv * r), train: r2(t.train * r),
      max: { stat: t.stat, motiv: t.motiv, train: t.train }
    };
  };

  function pack(it, aff, via) {
    var c = V.calc(it.tier, aff);
    c.id = it.id; c.name = it.name; c.via = via || '';
    return c;
  }
  /* 고정 인연 호감도: 기존 인연 화면과 같은 값(본인·곁의 사람들 중 높은 쪽) */
  function fixedAff(k) {
    var b = S && S.v919 && S.v919.bond && S.v919.bond[k];
    var a = Math.max(b ? num(b.aff) : 0, S && S.love && S.love.id === k ? num(S.love.aff) : 0);
    return cl(Math.round(a), 0, 100);
  }
  V.fixedAff = fixedAff;

  /* 지금 버프를 받는 한 사람. 없으면 null */
  V.active = function () {
    try {
      if (!window.S || !S.v933) return null;
      if (S.love && S.love.id) {
        var fid = FIXED[S.love.id]; if (!fid) return null;
        var it0 = BYID[fid]; if (!it0) return null;
        return pack(it0, fixedAff(S.love.id), 'love');
      }
      var d = S.v933;
      if (d.partner && d.owned && d.owned[d.partner]) {
        if (num(S.age) < 19) return null;                         /* 미성년 서사 규칙: 곁에 두기는 열아홉 살부터 */
        var it = BYID[d.partner]; if (!it || it.fixed) return null;
        return pack(it, cl(Math.round(num(d.owned[d.partner].aff)), 0, 100), 'partner');
      }
    } catch (e) { warn('active', e); }
    return null;
  };

  /* 한 인연의 호감도 기준 버프 (도감 상세용) */
  V.buffAt = function (id) {
    var it = BYID[id]; if (!it) return null;
    var aff = 0;
    try { aff = num(V933.affOf(id)); } catch (e) { }
    return pack(it, cl(Math.round(aff), 0, 100), '');
  };

  /* 월 마감 동기 회복 — v9.33 endMonth 가 호감도 +5 를 더하기 전에 부른다 */
  V.monthly = function (id) {
    try {
      if (!window.S || !S.v933 || !S.v933.owned) return null;
      var o = S.v933.owned[id], it = BYID[id]; if (!o || !it) return null;
      return V.calc(it.tier, cl(Math.round(num(o.aff)), 0, 100));
    } catch (e) { return null; }
  };

  /* ---------------------------------------------------------------- 실제 게임플레이 */
  var _eff = window.effStats;
  window.effStats = function () {
    var out = _eff.apply(this, arguments);
    try {
      var b = V.active();
      if (b && b.stat > 0) STAT_KEYS.forEach(function (k) { out[k] = cl(num(out[k]) + b.stat, 0, 100); });
    } catch (e) { warn('eff', e); }
    return out;
  };

  var _tm = window.trainMulFor;
  if (typeof _tm === 'function') {
    window.trainMulFor = function (st) {
      var m = _tm.apply(this, arguments);
      try {
        if (!window.S || (st && st !== S)) return m;
        var b = V.active();
        if (b && b.train > 0) m *= 1 + b.train / 100;
      } catch (e) { warn('trainMul', e); }
      return m;
    };
  }

  /* 기존 고정 인연 S.love 월 동기 회복 (v9.33 의 d.partner 쪽은 v933.js 가 V935.monthly 를 부른다) */
  var _endMonth = window.endMonth;
  if (typeof _endMonth === 'function') {
    window.endMonth = function () {
      var pre = null;
      try {
        if (window.S && S.love && S.love.id && FIXED[S.love.id]) {
          pre = { m: num(S.months), id: FIXED[S.love.id], aff: fixedAff(S.love.id) };
        }
      } catch (e) { }
      var r = _endMonth.apply(this, arguments);
      try {
        if (pre && window.S && num(S.months) > pre.m) {
          var it = BYID[pre.id];
          if (it) {
            var b = V.calc(it.tier, pre.aff);
            if (b.motiv > 0) S.motiv = cl(motivOf() + b.motiv, 0, 100);
            saveNow();
          }
        }
      } catch (e) { warn('month', e); }
      return r;
    };
  }

  /* ---------------------------------------------------------------- UI 문구 */
  function sumTxt(b) {
    return '능력치 +' + fmt(b.stat) + ' · 동기 +' + fmt(b.motiv) + ' · 훈련 +' + fmt(b.train) + '%';
  }
  V.sumTxt = sumTxt;
  function passiveDesc(a) {
    return a.tier + '급 ' + a.name + ' · 호감도 ' + a.aff + ' · 전 능력치 +' + fmt(a.stat) + ' · 매달 동기 +' + fmt(a.motiv) + ' · 훈련 효율 +' + fmt(a.train) + '%';
  }

  function buffHTML(it, aff, b, on) {
    return '<div class="v935-buff" data-v935-buff="' + it.id + '" data-v935-active="' + (on ? 1 : 0) + '">' +
      '<div class="hd"><span class="v933-tier" data-tier="' + it.tier + '">' + it.tier + '</span><b>인연 버프</b>' +
      '<span class="st' + (on ? ' on' : '') + '" data-v935-state="' + (on ? 'on' : 'off') + '">' + (on ? '지금 적용 중' : '곁에 두면 적용') + '</span>' +
      '<em data-v935-aff="' + aff + '">호감도 ' + aff + '% 반영</em></div>' +
      '<div class="now" data-v935-now="1">' +
      '<div data-v935-stat="1"' + (b.stat ? '' : ' class="zero"') + '><small>전 능력치</small><b>+' + fmt(b.stat) + '</b></div>' +
      '<div data-v935-motiv="1"' + (b.motiv ? '' : ' class="zero"') + '><small>매달 동기</small><b>+' + fmt(b.motiv) + '</b></div>' +
      '<div data-v935-train="1"' + (b.train ? '' : ' class="zero"') + '><small>훈련 효율</small><b>+' + fmt(b.train) + '%</b></div></div>' +
      '<p class="max" data-v935-max="1">호감도 100 최대 · 전 능력치 +' + b.max.stat + ' · 매달 동기 +' + b.max.motiv + ' · 훈련 효율 +' + b.max.train + '%</p>' +
      '<p class="tip">호감도 0%면 버프도 0이에요. 호감도 비율만큼 그대로 적용돼요' + (it.fixed ? ' · 곁의 사람들에서 연인이 되면 적용' : '') + '.</p>' +
      '</div>';
  }
  /* 곁에 둘 수 있는 인연만(친구 인연·미성년은 버프 대상이 아니다) */
  function eligible(it) { return !!it && (it.fixed || num(it.age) >= 19); }
  V.buffHTML = function (id) {
    var it = BYID[id]; if (!eligible(it)) return '';
    var b = V.buffAt(id); if (!b) return '';
    var a = V.active();
    return buffHTML(it, b.aff, b, !!(a && a.id === id));
  };

  /* 도감 상세 카드: 현재 반영 버프 + 최대 버프 + 곁에 두기 버튼 문구 */
  function decorateLover(id) {
    var sheet = $('.v933-sheet'); if (!sheet) return;
    if ($('[data-v935-buff]', sheet)) return;
    var it = BYID[id]; if (!eligible(it)) return;
    var b = V.buffAt(id); if (!b) return;
    var a = V.active(), on = !!(a && a.id === id);
    var html = buffHTML(it, b.aff, b, on);
    var affEl = $('.v933-result .aff', sheet);
    if (affEl) affEl.insertAdjacentHTML('afterend', html);
    else { var res = $('.v933-result', sheet); if (res) res.insertAdjacentHTML('beforeend', html); }
    var btn = $('[data-v933-partner]', sheet);
    if (btn && !btn.disabled) {
      var sm = $('small', btn);
      if (sm) sm.textContent = (on ? '적용 중 · ' : '') + sumTxt(b);
    }
  }
  var _show = V933.showLover;
  V933.showLover = function () {
    var r = _show.apply(this, arguments);
    try { if (r) decorateLover(arguments[0]); } catch (e) { warn('showLover', e); }
    return r;
  };

  /* 패시브 '곁의 사람' 카드: 등급 · 호감도 · 지금 실제 버프 수치 */
  var _pass = V933.passives;
  if (typeof _pass === 'function') {
    V933.passives = function () {
      var out = _pass.apply(this, arguments) || [];
      try {
        if (window.S && S.love && S.love.id && !FIXED[S.love.id]) return out;   /* 옛 v9.7 인연은 기존 문구 그대로 */
        var a = V.active();
        out.forEach(function (p) {
          if (!p || p.nm !== '곁의 사람') return;
          if (a) { p.on = true; p.d = passiveDesc(a); }
          else { p.on = false; p.d = '곁에 두면 등급·호감도만큼 전 능력치·동기·훈련 효율이 올라요'; }
        });
      } catch (e) { warn('passives', e); }
      return out;
    };
  }
})();
