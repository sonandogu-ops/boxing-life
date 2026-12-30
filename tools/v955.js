/* v9.55 원본: tools/v955.js — 고친 뒤 python3 tools/v955-embed.py
   복싱 연계 알바 — 알바 미니게임 3종을 복싱 감각·실제 능력치와 연결한다.
   ① 매핑: 주문·서빙(serve) → 순발력·스피드(spd) / 타이밍 작업(timing) → 코어·파워(pow) /
           분류·스피드(sort) → 시야·회피(def · 실제 코드의 '회피(디펜스)' 스탯)
   ② 성적 등급별 소폭 누적: PERFECT +0.3 · GOOD +0.1(빠른 마무리 포함) · 아쉬움 +0 · 간편히 하기 +0
      실제 S.stats[stat] 에 가산하고, 영수증 숫자는 실제 가산분(100 상한에서 잘린 만큼 포함)만 표시.
      v9.50 의 분류 기술(tec +0.1~0.2)·동기·팁/수당·숙련도·인연 조우는 건드리지 않는다.
   ③ 화면: 알바 목록 카드 배지(⚡ 순발력 / 💥 파워 / 👁️ 회피) · 미니게임 배너 태그(훈련 겸용)
            · 결과 영수증 '복싱 감각' 보너스 줄 + 등급별 복싱 멘트 1줄
   ④ 새 저장 키 0 (S.stats 만 갱신) · 새 이미지/CDN/캔버스 0 · v9.51 SFX·v9.52 모션과 충돌 없음(애니메이션 없음) */
(function () {
  'use strict';
  var W = window;
  if (W.__v955) return;
  W.__v955 = true;
  var V = W.V955 = { ver: '9.55.0' };
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function escH(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function warn(w, e) { if (W.console) console.warn('[v955] ' + w, e); }
  function saveNow() { try { if (typeof W.save === 'function') W.save(); } catch (e) { warn('save', e); } }

  var SN = W.STAT_NAMES || { pow: '파워', spd: '스피드', sta: '스태미나', tec: '기술', def: '디펜스' };

  /* ------------------------------------------------------------------ 1. 매핑 · 보너스 · 멘트 */
  var BOX = {
    serve: {
      kind: 'serve', stat: 'spd', statName: SN.spd || '스피드', sense: '순발력',
      icon: '\u26A1', badge: '순발력', tag: '순발력 훈련 겸용'
    },
    timing: {
      kind: 'timing', stat: 'pow', statName: SN.pow || '파워', sense: '코어·파워',
      icon: '\uD83D\uDCA5', badge: '파워', tag: '코어·파워 훈련 겸용'
    },
    sort: {
      kind: 'sort', stat: 'def', statName: SN.def || '디펜스', sense: '시야·회피',
      icon: '\uD83D\uDC41\uFE0F', badge: '회피', tag: '시야·회피 훈련 겸용'
    }
  };
  V.BOX = BOX;

  /* 등급별 누적 보너스 — 100% 성공(PERFECT) +0.3 · GOOD(+빠른 마무리) +0.1 · 아쉬움/간편 처리 +0 */
  var BONUS = { perfect: 0.3, good: 0.1, miss: 0, skip: 0 };
  V.BONUS = BONUS;

  var COMMENTS = {
    serve: {
      perfect: '쟁반 균형 감각이 그대로 풋워크가 됐다!',
      good: '주문 받던 손이 빨라졌어. 잽 스텝도 이 박자!',
      miss: '조금 엎었어도 손은 바빴다. 다음엔 더 빠르게!',
      skip: '빠르게 마무리. 풋워크는 다음에 제대로.'
    },
    timing: {
      perfect: '박자 맞춘 손맛, 카운터 타이밍에도 통한다!',
      good: '리듬은 잡혔다. 한 번 더 맞추면 펀치에 힘이!',
      miss: '박자가 조금 어긋났어. 코어에 힘 싣고 정확히!',
      skip: '적당히 넘겼다. 파워는 정면 한 방에서 나와.'
    },
    sort: {
      perfect: '손이 먼저 반응했어. 슬립 피하는 눈이 트였다!',
      good: '판단이 빨라졌어. 이 속도면 상대 펀치도 읽힌다!',
      miss: '헷갈렸어도 눈은 굴렀다. 다음엔 더 빠르게!',
      skip: '정리만 하고 끝. 방어 감각은 다음에 제대로.'
    }
  };
  V.COMMENTS = COMMENTS;

  V.boxOf = function (kind) { return BOX[kind] || null; };
  V.bonusFor = function (kind, grade, skip) {
    if (!BOX[kind] || skip) return 0;
    return num(BONUS[grade] != null ? BONUS[grade] : 0);
  };
  V.commentFor = function (kind, grade, skip) {
    var c = COMMENTS[kind] || COMMENTS.serve;
    var g = skip ? 'skip' : (c[grade] ? grade : 'good');
    return c[g];
  };
  function fmtAdd(n) {
    n = Math.round(num(n) * 10) / 10;
    if (n > 0) return '+' + n.toFixed(1);
    if (n < 0) return n.toFixed(1);
    return '0';
  }
  V.fmtAdd = fmtAdd;

  /* 순수 계산(테스트·확인용) — 실제 반영 전 기대값 */
  V.calc = function (job, raw) {
    var kind = (typeof job === 'string') ? job : ((W.V950 && V950.kindOf) ? V950.kindOf(job) : 'serve');
    var b = BOX[kind]; if (!b) return null;
    var skip = !!(raw && raw.skip);
    var grade = skip ? 'skip' : 'good';
    try {
      if (!skip && raw && raw.grade) grade = raw.grade;
      else if (!skip && W.V950 && typeof V950.computeResult === 'function' && job && typeof job === 'object') grade = V950.computeResult(job, raw || {}).grade;
    } catch (e) { grade = 'good'; }
    var add = V.bonusFor(kind, grade, skip);
    return {
      kind: kind, stat: b.stat, statName: b.statName, sense: b.sense, icon: b.icon, badge: b.badge, tag: b.tag,
      grade: grade, skip: skip, add: add, comment: V.commentFor(kind, grade, skip)
    };
  };

  /* ------------------------------------------------------------------ 2. 결과 반영 (V950.last 가 바뀌는 순간) */
  function onResult(res) {
    if (!res || typeof res !== 'object' || res.__v955) return;
    var kind = res.kind, b = BOX[kind];
    if (!b) return;
    if (res.jobId == null && !res.job) return;
    if (res.moneyAfter == null) return;                 /* 실제로 적용되지 않은 결과(조건 미달) */
    res.__v955 = true;
    var skip = !!res.skip;
    var grade = skip ? 'skip' : (res.grade || 'good');
    var want = V.bonusFor(kind, grade, skip);
    var cur = 0, applied = 0;
    try {
      if (!W.S) return;
      if (!W.S.stats) W.S.stats = {};
      cur = num(W.S.stats[b.stat]);
      var after = Math.round((cur + want) * 10) / 10;
      if (after > 100) after = 100;
      applied = Math.round((after - cur) * 10) / 10;
      if (applied > 0) { W.S.stats[b.stat] = after; saveNow(); }
    } catch (e) { warn('apply', e); }
    res.boxing = {
      kind: kind, stat: b.stat, statName: b.statName, sense: b.sense, icon: b.icon, badge: b.badge,
      grade: grade, skip: skip, want: want, add: applied, before: cur, after: Math.round((cur + applied) * 10) / 10,
      comment: V.commentFor(kind, grade, skip), tag: b.tag
    };
  }
  V.onResult = onResult;

  /* V950.last 는 v9.50 finishGame 이 결과를 적용한 직후(res.moneyAfter 확정 뒤) 대입한다.
     그 대입 순간에 복싱 보너스를 실제 S.stats 에 반영하고 res.boxing 을 붙인다. */
  try {
    var V95 = W.V950;
    if (V95) {
      var _last = V95.last;
      Object.defineProperty(V95, 'last', {
        configurable: true, enumerable: true,
        get: function () { return _last; },
        set: function (v) { _last = v; try { onResult(v); } catch (e) { warn('onResult', e); } }
      });
    }
  } catch (e) { warn('define last', e); }

  /* ------------------------------------------------------------------ 3. 알바 목록 카드 배지 */
  function badgeHTML(kind) {
    var b = BOX[kind]; if (!b) return '';
    return '<span class="v955-bbadge v955-bb-' + b.stat + '" data-v955-badge="' + b.stat + '" data-v955-sense="' + escH(b.sense) + '">' +
      b.icon + ' ' + escH(b.badge) + '</span>';
  }
  V.badgeHTML = badgeHTML;

  var CARD_RE = /(<span class="v950-cardcat" data-v950-cardcat="(serve|timing|sort)">[\s\S]*?<\/span>)<\/button>/g;
  function decorateCards(html) {
    if (typeof html !== 'string' || html.indexOf('v950-cardcat') < 0 || html.indexOf('v955-cardcats') >= 0) return html;
    return html.replace(CARD_RE, function (m, chip, kind) {
      return '<span class="v955-cardcats">' + chip + badgeHTML(kind) + '</span></button>';
    });
  }
  V.decorateCards = decorateCards;

  function wrapCardFns() {
    try {
      var D = W.V910; if (!D) return;
      if (typeof D.jobCard === 'function' && !D.jobCard.__v955) {
        var _jc = D.jobCard;
        var jc = function () { return decorateCards(_jc.apply(this, arguments)); };
        jc.__v955 = true; D.jobCard = jc;
      }
      if (typeof D.jobScene === 'function' && !D.jobScene.__v955) {
        var _js = D.jobScene;
        var js = function () { return decorateCards(_js.apply(this, arguments)); };
        js.__v955 = true; D.jobScene = js;
      }
    } catch (e) { warn('cards', e); }
  }
  wrapCardFns();

  /* ------------------------------------------------------------------ 4. 미니게임 배너 태그 · 영수증 줄/멘트 */
  function injectMinigameTag() {
    var sh = $('#v950sheet'); if (!sh) return;
    var kind = sh.getAttribute('data-v950-kind');
    if (!kind) {
      var h = sh.querySelector('[data-v950-hint-kind]');
      if (h) kind = h.getAttribute('data-v950-hint-kind');
    }
    if (!kind) { try { if (V950.job && !V950.job.done) kind = V950.job.kind; } catch (e) { } }
    var b = BOX[kind]; if (!b) return;
    var bans = sh.querySelectorAll('.v950-ban');
    for (var i = 0; i < bans.length; i++) {
      if (bans[i].querySelector('[data-v955-mtag]')) continue;
      var el = document.createElement('span');
      el.className = 'v955-mtag v955-mt-' + b.stat;
      el.setAttribute('data-v955-mtag', b.stat);
      el.setAttribute('data-v955-sense', b.sense);
      el.textContent = '\uD83E\uDD4A ' + b.tag;
      bans[i].appendChild(el);
    }
  }

  function injectReceipt() {
    var sh = $('#v950sheet'); if (!sh) return;
    var rc = sh.querySelector('.v950-rc'); if (!rc) return;
    var res = null;
    try { res = W.V950 && V950.last; } catch (e) { res = null; }
    var box = res && res.boxing;
    if (!box) return;
    var rows = rc.querySelector('.v950-rc-rows');
    if (rows && !rows.querySelector('[data-v955-boxrow]')) {
      var row = document.createElement('div');
      row.className = 'rr v955-boxrow' + (box.add > 0 ? '' : ' zero');
      row.setAttribute('data-v955-boxrow', box.stat);
      row.setAttribute('data-v955-boxadd', String(box.add));
      row.innerHTML = '<span>복싱 감각 <i>' + escH(box.sense) + '</i></span><b' +
        (box.add > 0 ? ' class="up"' : '') + '>' + escH(box.statName) + ' ' + fmtAdd(box.add) + '</b>';
      var soft = rows.querySelector('.rr.soft');
      if (soft) rows.insertBefore(row, soft); else rows.appendChild(row);
    }
    if (!rc.querySelector('[data-v955-comment]')) {
      var cmt = document.createElement('div');
      cmt.className = 'v955-rc-cmt';
      cmt.setAttribute('data-v955-comment', box.kind + ':' + box.grade);
      cmt.innerHTML = '<span class="em">\uD83E\uDD4A</span><p>' + escH(box.comment) + '</p>';
      var rws = rc.querySelector('.v950-rc-rows');
      if (rws && rws.parentNode) rws.parentNode.insertBefore(cmt, rws.nextSibling);
      else rc.appendChild(cmt);
    }
  }

  function decorate() {
    try { injectMinigameTag(); } catch (e) { warn('mtag', e); }
    try { injectReceipt(); } catch (e) { warn('receipt', e); }
  }
  V.decorate = decorate;

  /* ------------------------------------------------------------------ 5. 동기화 훅 (v9.52 래퍼 바깥을 감싼다) */
  function wrapFn(obj, key) {
    if (!obj || typeof obj[key] !== 'function' || obj[key].__v955) return false;
    var orig = obj[key];
    var f = function () {
      var r = orig.apply(this, arguments);
      try { decorate(); } catch (e) { warn('decorate', e); }
      return r;
    };
    f.__v955 = true;
    obj[key] = f;
    return true;
  }
  try {
    var V9 = W.V950;
    if (V9) ['pick', 'tap', 'sortSide', 'skipJob', 'autoJob', 'finishGame', 'hintDone', 'encDone', 'showReceipt'].forEach(function (k) { wrapFn(V9, k); });
    if (W.UI) ['v910Job', 'v93Work'].forEach(function (k) { wrapFn(W.UI, k); });
  } catch (e) { warn('hooks', e); }

  try {
    var ov = document.getElementById('overlay');
    if (ov && typeof MutationObserver === 'function') {
      var mo = new MutationObserver(function () { decorate(); });
      mo.observe(ov, { childList: true, subtree: true });
    }
  } catch (e) { warn('observer', e); }
})();
