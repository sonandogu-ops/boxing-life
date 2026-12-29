/* v9.43 — 코칭 스태프 4인 (고용 · 해고 · 승급 · 월 급여 + 실제 플레이 효과와 한마디)
   원본 함수는 감싸기만 한다. 새 저장값은 S.v943 안에만 두고, 고용한 사람이 없으면 어떤 화면도 달라지지 않는다. */
(function () {
  'use strict';
  var W = window;
  if (W.__v943 || !W.V933 || !W.V934 || !W.V937 || !W.V7SCENES) return;
  W.__v943 = true;

  /* 밸런스 수치는 전부 여기. 배열은 Lv.1 / Lv.2 / Lv.3 */
  var BAL = {
    mitt: { pay: [12000, 39000, 72000], up: [30000, 60000], fx: { score: [0.12, 0.25, 0.4], spd: [0.08, 0.15, 0.25] } },
    trainer: { pay: [14000, 45000, 82500], up: [34000, 68000], fx: { grow: [0.08, 0.15, 0.25], rest: [0.1, 0.2, 0.3], month: [2, 4, 6] } },
    cutman: { pay: [16000, 51000, 93000], up: [38000, 76000], fx: { hp: [4, 8, 12], injury: [0.2, 0.35, 0.5] } },
    manager: { pay: [18000, 57000, 105000], up: [42000, 86000], fx: { purse: [0.08, 0.15, 0.25], fame: [0.1, 0.2, 0.35] } },
    need: [1, 3]                                    /* 승급에 필요한 근무 달 수: Lv.1→2, Lv.2→3 */
  };
  var DIR = 'assets/v943/', IDS = ['mitt', 'trainer', 'cutman', 'manager'];
  var STAFF = {
    mitt: { name: '한태오', role: '미트 코치', img: 'staff-mitt.webp', fx: [['score', '미트 점수', '%'], ['spd', '스피드 성장', '%']] },
    trainer: { name: '서유진', role: '피지컬 트레이너', img: 'staff-trainer.webp', fx: [['grow', '근력·스태미나', '%'], ['rest', '휴식 회복', '%'], ['month', '월간 회복', '']] },
    cutman: { name: '오승민', role: '컷맨 / 의무닥터', img: 'staff-cutman.webp', fx: [['hp', '라운드 HP', ''], ['injury', '부상 위험', '-%']] },
    manager: { name: '윤지아', role: '매니저 / 에이전트', img: 'staff-manager.webp', fx: [['purse', '대전료', '%'], ['fame', '명성 획득', '%']] }
  };
  var V = W.V943 = { ver: '9.43.0', BAL: BAL, STAFF: STAFF, IDS: IDS, DIR: DIR };

  function $(s, r) { return (r || document).querySelector(s); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function won(n) { return '₩' + Math.round(num(n)).toLocaleString('en-US'); }
  function warn(w, e) { if (W.console) console.warn('[v943] ' + w, e); }
  function safely(w, f) { try { return f(); } catch (e) { warn(w, e); } }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function tell(t) { try { toast(t, '코칭 스태프'); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { warn('save', e); } }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  /* ======================================================================
     1. 저장 — S.v943 = { staff: { id: { lv, since, months, upAt?, was? } }, lastMonth, log }
        upAt · was: 승급한 달의 마감까지는 옛 레벨 급여를 내기 위한 표시
     ====================================================================== */
  V.state = function () {
    var s = W.S; if (!s) return null;
    var d = s.v943;
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = s.v943 = {};
    if (!d.staff || typeof d.staff !== 'object' || Array.isArray(d.staff)) d.staff = {};
    Object.keys(d.staff).forEach(function (id) {
      var x = d.staff[id];
      if (IDS.indexOf(id) < 0 || !x || typeof x !== 'object') { delete d.staff[id]; return; }
      x.lv = cl(Math.floor(num(x.lv)) || 1, 1, 3); x.since = num(x.since); x.months = Math.max(0, Math.floor(num(x.months)));
    });
    if (!d.lastMonth || !Array.isArray(d.lastMonth.paid) || !Array.isArray(d.lastMonth.unpaid)) d.lastMonth = { paid: [], unpaid: [] };
    if (!Array.isArray(d.log)) d.log = [];
    return d;
  };
  /* 읽기만 할 때는 저장값을 만들지 않는다 */
  function rec(id) { var s = W.S, d = s && s.v943, t = d && d.staff; return IDS.indexOf(id) >= 0 && t && has(t, id) && t[id] || null; }
  V.hired = function (id) { return !!rec(id); };
  V.lv = function (id) { var r = rec(id); return r ? cl(Math.floor(num(r.lv)) || 1, 1, 3) : 0; };
  V.team = function () { return IDS.filter(V.hired); };
  V.salary = function (id) { var l = V.lv(id); return l ? BAL[id].pay[l - 1] : 0; };
  /* key 효과의 지금 값. 고용하지 않았으면 언제나 0 */
  V.bonus = function (id, key) { var l = V.lv(id), f = l && BAL[id].fx[key]; return f ? f[l - 1] : 0; };
  /* m 월을 마감할 때 내야 하는 급여: 고용한 달은 0, 승급한 달은 옛 레벨 기준 */
  V.due = function (id, m) {
    var r = rec(id); if (!r) return 0;
    m = m === undefined ? num(S.months) : m;
    if (m <= num(r.since)) return 0;
    return BAL[id].pay[(r.upAt === m && r.was ? r.was : V.lv(id)) - 1];
  };
  V.dueSum = function (m) { return V.team().reduce(function (a, id) { return a + V.due(id, m); }, 0); };
  V.mittScore = function (n) { return Math.round(num(n) * (1 + V.bonus('mitt', 'score'))); };
  function note(d, t) { d.log.push({ m: num(S.months), t: t }); if (d.log.length > 12) d.log.shift(); }

  V.hire = function (id) {
    if (!W.S || S.ended || IDS.indexOf(id) < 0 || V.hired(id)) return false;
    var d = V.state(); d.staff[id] = { lv: 1, since: num(S.months), months: 0 };
    note(d, STAFF[id].name + ' 고용'); saveNow(); sfx('level'); changed();
    tell(STAFF[id].name + ' ' + STAFF[id].role + '와 계약했어요 · 첫 급여는 다음 달 마감부터');
    return true;
  };
  V.fire = function (id) {
    if (!V.hired(id)) return false;
    var d = V.state(); delete d.staff[id];
    note(d, STAFF[id].name + ' 해고'); saveNow(); sfx('card'); changed();
    tell(josa(STAFF[id].name, '과', '와') + ' 계약을 끝냈어요');
    return true;
  };
  /* 승급할 수 있는지와, 못 하면 이유 */
  V.canPromote = function (id) {
    var l = V.lv(id); if (!l) return { ok: false, why: '고용 전' };
    if (l >= 3) return { ok: false, max: true, why: '최고 레벨' };
    var c = BAL[id].up[l - 1], n = BAL.need[l - 1], w = num(rec(id).months), o = { ok: false, cost: c, need: n, why: '' };
    if (w < n) o.why = '근무 ' + w + '/' + n + '개월';
    else if (num(S.money) < c) o.why = won(c - num(S.money)) + ' 부족';
    else o.ok = true;
    return o;
  };
  V.promote = function (id) {
    var q = V.canPromote(id); if (!q.ok || S.ended) return false;
    var d = V.state(), r = d.staff[id], m = num(S.months);
    S.money = num(S.money) - q.cost;
    if (r.upAt !== m) { r.upAt = m; r.was = r.lv; }
    r.lv += 1;
    note(d, STAFF[id].name + ' Lv.' + r.lv + ' 승급'); saveNow(); sfx('level'); changed();
    tell(STAFF[id].name + ' Lv.' + r.lv + ' 승급! 새 급여는 다음 달 마감부터');
    return true;
  };

  /* ======================================================================
     2. 월 급여 — 집 · 월세 정산 바로 뒤, 월간 보고 전에
     ====================================================================== */
  function payday() {
    if (!W.S || !S.v943) return;
    var d = V.state(), m = num(S.months) - 1, L = d.lastMonth = { m: num(S.months), paid: [], unpaid: [] };
    IDS.forEach(function (id) {
      var r = d.staff[id], due = r ? V.due(id, m) : 0; if (!due) return;
      if (num(S.money) < due) {
        L.unpaid.push(id); delete d.staff[id];
        var t = STAFF[id].name + '에게 급여를 못 줘서 계약이 끝났다';
        note(d, t); if (Array.isArray(S.log)) S.log.push({ when: todayLabel(), text: t });
        return;
      }
      S.money = num(S.money) - due; r.months += 1;
      L.paid.push({ id: id, lv: r.upAt === m && r.was ? r.was : r.lv, won: due });
      if (r.upAt === m) { delete r.upAt; delete r.was; }
    });
    var h = V.bonus('trainer', 'month');
    if (h) S.fatigue = cl(num(S.fatigue) - h, 0, 100);
    if (L.unpaid.length) setTimeout(function () { tell(L.unpaid.map(function (i) { return STAFF[i].name; }).join(' · ') + ' · 급여를 못 줘서 계약이 끝났다'); }, 700);
  }
  var _month = V937.month;
  V937.month = function () { var r = _month.apply(this, arguments); safely('payday', payday); return r; };

  var reporting = false;
  function lastPaid() { var L = S.v943 && S.v943.lastMonth; return L && L.m === num(S.months) && Array.isArray(L.paid) ? L : null; }
  /* 평소엔 이번 달 마감에 나갈 급여, 월간 보고 안에서는 방금 실제로 낸 급여 */
  function wages() { var L = reporting && lastPaid(); return reporting ? (L ? L.paid.reduce(function (a, x) { return a + x.won; }, 0) : 0) : V.dueSum(); }
  var _ledger = W.v93Ledger;
  W.v93Ledger = function () {
    var L = _ledger.apply(this, arguments);
    safely('ledger', function () { var n = wages(); if (n) { L.expense += n; L.net = L.income - L.expense; } });
    return L;
  };
  if (W.V921 && V921.monthExpense) {
    var _mx = V921.monthExpense;
    V921.monthExpense = function () { var n = _mx.apply(this, arguments); return n + (safely('expense', wages) || 0); };
  }
  function row(a, b, k) { return '<div class="mreport-row" data-v943-pay="' + k + '"><span class="mrr-n">' + a + '</span><span class="mrr-v down">' + b + '</span></div>'; }
  var _report = W.showMonthReport;
  W.showMonthReport = function () {
    reporting = true;
    var r; try { r = _report.apply(this, arguments); } finally { reporting = false; }
    safely('report', function () {
      var c = $('.mreport-card', OV), L = c && lastPaid(); if (!L) return;
      c.insertAdjacentHTML('beforeend', L.paid.map(function (x) { return row('코칭 스태프 · ' + STAFF[x.id].name + ' Lv.' + x.lv, '−' + won(x.won), x.id); }).join('') +
        L.unpaid.map(function (id) { return row('코칭 스태프 · ' + STAFF[id].name, '급여 미납 · 계약 종료', id); }).join(''));
    });
    return r;
  };
  var _money = UI.v93Money;
  if (_money) UI.v93Money = function () {
    var r = _money.apply(this, arguments);
    safely('money', function () {
      var n = V.dueSum(), rows = $('.mreport-card', OV), at = rows && rows.children[rows.children.length - 2];
      if (n && at) at.insertAdjacentHTML('beforebegin', row('코칭 스태프 급여', '-' + won(n), 'sum'));
    });
    return r;
  };

  /* ======================================================================
     3. 훈련 — 성장 · 휴식 · 부상
        실제 플레이의 훈련은 doAction(카드) · doActionSilent(빠른 진행)이고 applyMonth 는 옛 월 단위 정산이다. 셋 다 같은 규칙을 쓴다
     ====================================================================== */
  function before(tid) { var s = S.stats; return { tid: tid, pow: num(s.pow), sta: num(s.sta), spd: num(s.spd), inj: num(S.injury), info: S.injuryInfo, care: S.care }; }
  function growth(b, cap) {
    var out = {};
    [['spd', 'mitt', 'spd'], ['pow', 'trainer', 'grow'], ['sta', 'trainer', 'grow']].forEach(function (x) {
      var k = x[0], p = V.bonus(x[1], x[2]), now = num(S.stats[k]), d = now - b[k]; if (!p || d <= 0) return;
      S.stats[k] = Math.max(now, cl(now + d * p, 0, cap)); out[k] = S.stats[k] - now;
    });
    return out;
  }
  function rest(b, base) {                                       /* base: 원래 풀린 피로(양수) */
    var p = b.tid === 'rest' ? V.bonus('trainer', 'rest') : 0; if (!p || base <= 0) return 0;
    S.fatigue = cl(num(S.fatigue) - base * p, 0, 100);
    return base * p;
  }
  /* 새로 다쳤을 때만, 줄여 주기로 한 확률만큼 없던 일로 한다 → 부상 확률이 정확히 −20/−35/−50% */
  function averted(b) {
    var p = V.bonus('cutman', 'injury');
    if (!p || b.inj > 0 || !(num(S.injury) > 0) || W.rnd() >= p) return false;
    S.injury = b.inj; S.injuryInfo = b.info; S.care = b.care;
    return true;
  }
  V.saved = '접질릴 뻔했는데 오승민이 먼저 테이핑을 잡아 줬다. "됐어, 이 정도면 안 다친 거야."';

  var act = null;
  function settle(b, res) {
    var g = growth(b, 99), r1 = function (v) { return Math.round(v * 10) / 10; }, hit = false;
    Object.keys(g).forEach(function (k) { var d = num(S.stats[k]) - b[k]; if (d > 0.01) res.gains[k] = r1(d); hit = true; });
    var h = rest(b, -num(res.fatigue)); if (h) { res.fatigue = Math.round(num(res.fatigue) - h); hit = true; }
    res.v943 = { save: averted(b) };
    if (res.v943.save) { res.injury = null; res.lines = [V.saved].concat(res.lines || []); hit = true; }
    if (hit) saveNow();
  }
  var _do = W.doAction;
  W.doAction = function (tid) {
    var was = act; act = W.S && S.stats ? before(tid) : null;
    try { return _do.apply(this, arguments); } finally { act = was; }
  };
  UI.doAction = W.doAction;
  var _sar = W.showActionResult;
  W.showActionResult = function (res) {
    var b = act; act = null;
    if (b && res && res.tid === b.tid) safely('train', function () { settle(b, res); });
    return _sar.apply(this, arguments);
  };
  if (UI.showActionResult) UI.showActionResult = W.showActionResult;
  function restBase(tid) {
    return tid === 'rest' ? Math.max(0, -num(TRAININGS.rest.fat)) : 0;
  }
  var _silent = W.doActionSilent;
  W.doActionSilent = function (tid) {
    var b = W.S && S.stats ? before(tid) : null, r = _silent.apply(this, arguments);
    if (b) safely('silent', function () { growth(b, 99); rest(b, restBase(tid)); });
    return r;
  };
  var _apply = W.applyMonth;
  W.applyMonth = function (tid) {
    var b = W.S && S.stats ? before(tid) : null, r = _apply.apply(this, arguments);
    if (b && r) safely('month', function () {
      var g = growth(b, 100), h = HOUSES[S.house] || HOUSES[0];
      Object.keys(g).forEach(function (k) { r.gains[k] = num(r.gains[k]) + g[k]; });
      if (!b.inj) rest(b, restBase(tid) * (h.restMul || 1));     /* 재활 중인 달은 원본도 피로를 건드리지 않는다 */
      var cause = S.injuryInfo && S.injuryInfo.cause;
      if (averted(b)) r.lines = (r.lines || []).map(function (l) { return l === cause ? V.saved : l; });
    });
    return r;
  };

  /* ======================================================================
     4. 미트치기 — 점수 배율 · 가드/회피의 스피드 성장
     ====================================================================== */
  var MV = V933.mittView, _close = MV.close;
  MV.close = function (rh) {
    var m = V934.store().mitt, was = num(m[rh.k]), old = V934.last, r = _close.apply(this, arguments);
    safely('score', function () {
      var x = V934.last, p = V.bonus('mitt', 'score'); if (!x || x === old || !p) return;
      x.v943 = { base: x.score, add: V.mittScore(x.score) - x.score, pct: p };
      x.score += x.v943.add; x.best = x.score > was;
      if (x.best) m[rh.k] = x.score;                             /* 저장은 바로 뒤 finishRhythm 이 한다 */
    });
    return r;
  };
  var spd0 = null, _gain = V933.rhGain, _fin = V933.finishRhythm;
  V933.rhGain = function () { if (spd0 === 'on') spd0 = num(S.stats.spd); return _gain.apply(this, arguments); };
  V933.finishRhythm = function () {
    var grew = V.bonus('mitt', 'spd') > 0; spd0 = grew ? 'on' : null;
    try { return _fin.apply(this, arguments); } finally { spd0 = null; if (grew) saveNow(); }
  };
  var _result = MV.result;
  MV.result = function (r) {
    var x = V934.last && V934.last.v943, add = '';
    safely('mitt', function () {
      if (!V.hired('mitt')) return;
      if (r.paid && typeof spd0 === 'number') {
        var d = num(S.stats.spd) - spd0, i = r.got.findIndex(function (t) { return t.indexOf(STAT_NAMES.spd + ' +') === 0; });
        if (d > 0 && i >= 0) { addStat('spd', d * V.bonus('mitt', 'spd')); r.got[i] = STAT_NAMES.spd + ' +' + Math.round((S.stats.spd - spd0) * 100) / 100; }
      }
      add = V.say('mitt', 'mitt', { i: r.acc >= 0.7 ? 0 : 1, fx: x ? '한태오 코치 · 점수 +' + Math.round(x.pct * 100) + '% (+' + x.add.toLocaleString('en-US') + ')' : '' });
    });
    var h = _result.apply(this, arguments);
    return add ? h.replace('<p class="gain">', function (m) { return add + m; }) : h;
  };

  /* ======================================================================
     5. 시합 — 라운드 사이 회복 · 대전료 · 명성
     ====================================================================== */
  var _end = W.endRound;
  W.endRound = function () {
    var r = _end.apply(this, arguments);
    safely('corner', function () {
      var m = W.M, n = V.bonus('cutman', 'hp');
      if (!n || !m || !m.betweenRounds || m.finished || m.tutorial || (m.v943 && m.v943.r === m.round)) return;
      var hp = num(m.myHp); m.myHp = cl(hp + n, 0, 100); m.v943 = { r: m.round, hp: m.myHp - hp };
      var a = document.getElementById('mact'); if (a && $('.v9-corner', a)) a.innerHTML = W.v9CornerPanel();     /* '내 HP'에 회복한 값이 보이게 */
      if (W.updateHudV5) updateHudV5();
    });
    return r;
  };
  var _corner = W.v9CornerPanel;
  W.v9CornerPanel = function () {
    var h = _corner.apply(this, arguments);
    return safely('corner say', function () {
      var m = W.M, id = m && !m.tutorial && ['cutman', 'mitt', 'trainer', 'manager'].filter(V.hired)[0]; if (!id) return h;
      var x = m.v943 && m.v943.r === m.round ? m.v943 : null, s = V.say(id, 'corner', { i: m.round - 1, still: m.v943said === m.round, fx: id === 'cutman' && x ? (x.hp > 0 ? 'HP +' + Math.round(x.hp * 10) / 10 + ' 회복' : 'HP 가득') : '' });
      if (id !== 'cutman' || x) m.v943said = m.round;             /* 작전을 다시 고를 때마다 튀어나오지 않게 */
      return h.replace('<div class="v9-tactics">', function (t) { return s + t; });
    }) || h;
  };

  var purse = null;                                              /* 정산하는 동안만 열려, 대전료에 얹힌 몫을 적어 둔다 */
  var _prize = W.prizeFor;
  W.prizeFor = function () {
    var p = _prize.apply(this, arguments), b = V.bonus('manager', 'purse');
    if (!b || !(p > 0) || (W.M && M.tutorial)) return p;
    var q = Math.round(p * (1 + b)); if (purse) purse.money += q - p;
    return q;
  };
  var _finish = W.finishMatch;
  W.finishMatch = function () {
    var m = W.M, s = W.S, ok = !!(m && s && !m.tutorial), n = ok ? (s.fights || []).length : 0, fans = ok ? num(s.fans) : 0, rk = W.V926 && V926.lastRanked, mine = ok ? (purse = { money: 0, fans: 0 }) : null, r;
    try { r = _finish.apply(this, arguments); } finally { purse = null; }
    if (ok && s === W.S && (s.fights || []).length > n) safely('settle', function () {
      if (V.hired('manager')) {
        /* 랭킹전 파이트머니는 prizeFor 를 거치지 않으므로 따로 얹는다 */
        var L = m.ranked && W.V926 && V926.lastRanked, x = L && L !== rk && L.gained ? Math.round(num(L.gained.money) * V.bonus('manager', 'purse')) : 0;
        if (x > 0) { S.money = num(S.money) + x; mine.money += x; if (S.v933) S.v933.purse = num(S.v933.purse) + x; }
        var d = num(S.fans) - fans, was = num(S.fans);
        if (d > 0) { S.fans = cl(was + Math.round(d * V.bonus('manager', 'fame')), 0, 99999); mine.fans = S.fans - was; }
        saveNow();
      }
      V.lastSettle = mine; settleSay(m, mine);
    });
    return r;
  };
  if (UI.finishMatch) UI.finishMatch = W.finishMatch;
  function settleSay(m, x) {
    var id = ['manager', 'cutman', 'mitt', 'trainer'].filter(V.hired)[0], at = $('.arena .verdict'); if (!id || !at) return;
    var f = id === 'manager' ? [x.money ? '+' + won(x.money) : '', x.fans ? '명성 +' + x.fans : ''].filter(Boolean).join(' · ') : '';
    at.insertAdjacentHTML('afterend', V.say(id, 'settle', { i: id === 'manager' && m.result === 'win' ? S.fights.length : 0, fx: f }));
  }

  /* ======================================================================
     6. 한마디 — 초상 + 대사 한 줄 (고용한 사람만)
     ====================================================================== */
  var LINES = {
    mitt: {
      mitt: ['좋아, 그 리듬이야!', '손이 아직 살아 있어. 한 번 더 가자.'], train: ['발이 먼저 움직여야 주먹이 따라와.'],
      corner: ['숨 고르고, {n}라운드엔 원투부터 가자.'], settle: ['오늘 손은 내가 다 기억해 뒀어. 다음 미트에서 보자.'], other: ['오늘도 수고했어.']
    },
    trainer: {
      train: ['코어 잡히는 게 느껴져. 좋아!'], rest: ['쉬는 것도 훈련이야. 잘 쉬었어?'],
      corner: ['어깨 힘 빼! 숨 쉬면서 버텨.'], settle: ['오늘은 푹 쉬자. 회복까지가 시합이야.'], other: ['오늘도 수고했어.']
    },
    cutman: {
      corner: ['자, 코에 바람 넣을게. 숨 쉬어.', '부은 데는 내가 보겠다. 가서 싸워.'], save: ['삐끗할 뻔했어. 내가 잡았으니 걱정 마.'], hurt: ['움직이지 마. 어디가 아픈지부터 보자.'],
      settle: ['다친 데 없지? 이상하면 바로 말해.'], other: ['오늘도 수고했어.']
    },
    manager: {
      corner: ['관중이 다 널 보고 있어. 보여 줘.'], settle: ['대전료 계산서 확인했어. 이번 달은 괜찮았어.', '기자들 앞에서 한마디 남기고 가자.'], other: ['오늘도 수고했어.']
    }
  };
  V.LINES = LINES;
  /* cue: mitt | train | corner | settle. o = { i: 몇 번째 대사, key: 대사 묶음, fx: 효과 한 줄, still: 등장 효과 없이 } */
  V.say = function (id, cue, o) {
    if (!V.hired(id)) return '';
    o = o || {};
    var s = STAFF[id], a = LINES[id][o.key || cue] || LINES[id].other, t = a[Math.abs(num(o.i)) % a.length].replace('{n}', num(W.M && M.round) + 1);
    return '<div class="v943-say' + (o.still ? ' still' : '') + '" data-v943-staff="' + id + '" data-v943-cue="' + cue + '" role="status"><img src="' + DIR + s.img + '" alt="" draggable="false">' +
      '<div><b>' + s.name + '<i>' + s.role + '</i></b><p>' + t + '</p>' + (o.fx ? '<em>' + o.fx + '</em>' : '') + '</div></div>';
  };
  function trainSay(res) {
    var t = (W.TRAININGS || {})[res.tid]; if (!t || (res.tid !== 'rest' && !(t.eff && Object.keys(t.eff).length))) return '';
    var o = res.v943 || {}, tid = res.tid, g = res.gains || {};
    if (o.save) return V.say('cutman', 'train', { key: 'save', fx: '부상을 막았다' });
    if (res.injury) return V.say('cutman', 'train', { key: 'hurt' });          /* 다친 순간에 칭찬이 나오지 않게 */
    var who = tid === 'road' || tid === 'mitt' ? 'mitt' : 'trainer', key = who === 'mitt' || tid === 'strength' ? 'train' : tid === 'rest' ? 'rest' : 'other';
    if (!V.hired(who)) { who = ['trainer', 'mitt', 'cutman', 'manager'].filter(V.hired)[0]; key = 'other'; }
    if (!who) return '';
    var p = function (v) { return Math.round(v * 100) + '%'; }, f = [];
    if (who === 'mitt' && g.spd) f.push('스피드 성장 +' + p(V.bonus('mitt', 'spd')));
    if (who === 'trainer' && tid === 'rest') f.push('휴식 회복 +' + p(V.bonus('trainer', 'rest')));
    if (who === 'trainer' && (g.pow || g.sta)) f.push([g.pow && '근력', g.sta && '스태미나'].filter(Boolean).join('·') + ' 성장 +' + p(V.bonus('trainer', 'grow')));
    return V.say(who, 'train', { key: key, fx: f.join(' · ') });
  }
  var _res = W.v7ResHTML;
  W.v7ResHTML = function (res) {
    var h = _res.apply(this, arguments), s = res && safely('res', function () { return trainSay(res); }), i = s ? h.lastIndexOf('<button class="v7-cta"') : -1;
    return i >= 0 ? h.slice(0, i) + s + h.slice(i) : h;
  };

  /* ======================================================================
     7. 코칭 스태프 화면 · 입구
     ====================================================================== */
  var warm = null;
  function preload() { if (!warm) warm = IDS.map(function (id) { var i = new Image(); i.src = DIR + STAFF[id].img; return i; }); }
  V.preload = preload;
  function fxText(id, f, l) {
    var v = BAL[id].fx[f[0]][l - 1];
    return f[2] === '' ? '+' + v : (f[2] === '-%' ? '−' : '+') + Math.round(v * 100) + '%';
  }
  V.fxText = function (id, l) { return STAFF[id].fx.map(function (f) { return f[1] + ' ' + fxText(id, f, l || 1); }); };
  var ask = null, dirty = false;
  function btn(k, id, t, cls, off) { return '<button type="button" class="v933-btn ' + (cls || '') + '" data-v943-' + k + '="' + id + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'; }
  function foot(id, l) {
    if (!l) return '<div class="bt">' + btn('hire', id, '고용<small>계약금 없음</small>', 'hot') + '</div>';
    var q = V.canPromote(id);
    if (ask && ask.id === id) return '<p class="q">' + (ask.k === 'fire' ? '해고하면 다음엔 Lv.1부터예요' : won(q.cost) + '에 Lv.' + (l + 1) + ' 승급?') + '</p><div class="bt">' +
      (ask.k === 'fire' ? btn('ok', 'fire:' + id, '해고', 'hot') + btn('no', id, '취소') : btn('no', id, '취소') + btn('ok', 'promote:' + id, '승급', 'hot')) + '</div>';   /* 방금 누른 자리에는 늘 '취소'가 오게 해 연타로 넘어가지 않는다 */
    return '<div class="bt">' + btn('promote', id, (q.max ? '승급 완료' : '승급') + '<small>' + (q.max ? '최고 레벨' : q.ok ? won(q.cost) : q.why) + '</small>', 'hot', !q.ok) + btn('fire', id, '해고', 'sm') + '</div>';
  }
  function card(id) {
    var s = STAFF[id], l = V.lv(id), n = l || 1;
    return '<article class="v943-card' + (l ? ' on' : '') + '" data-v943-card="' + id + '" data-lv="' + l + '"><div class="ph"><img src="' + DIR + s.img + '" alt="' + s.name + ' ' + s.role + '" width="320" height="426" draggable="false">' +
      '<span class="lv">' + (l ? 'Lv.' + l : '미고용') + '</span><div class="nm"><b>' + s.name + '</b><small>' + s.role + '</small></div></div>' +
      '<div class="pay"><span>월급</span><b>' + won(BAL[id].pay[n - 1]) + '</b></div>' +
      '<ul class="fx">' + s.fx.map(function (f) { return '<li><span>' + f[1] + '</span><b>' + fxText(id, f, n) + '</b>' + (n < 3 ? '<i>→ ' + fxText(id, f, n + 1).slice(1) + '</i>' : '<i>최고</i>') + '</li>'; }).join('') + '</ul>' + foot(id, l) + '</article>';
  }
  V.html = function () {
    var t = V.team(), sum = t.reduce(function (a, id) { return a + V.salary(id); }, 0), due = V.dueSum();
    return '<header class="v943-hd"><div><small>COACHING STAFF</small><h3>코칭 스태프</h3></div><button type="button" class="v943-x" data-v943-close="1" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="v943-sum"><div><small>보유 머니</small><b data-v943-money="1">' + (S.money < 0 ? '−' : '') + won(Math.abs(num(S.money))) + '</b></div><div><small>월 급여 합계</small><b data-v943-sum="' + sum + '">' + won(sum) + '</b></div>' +
      '<p>' + (!t.length ? '고용하면 매달 월 마감에 급여가 나가요' : '다음 월 마감에 <b data-v943-due="' + due + '">' + won(due) + '</b> 차감' + (due !== sum ? ' · 새 계약과 승급분은 그다음 달부터' : ' · 못 내면 계약 종료')) + '</p></div>' +
      '<div class="v943-grid">' + IDS.map(card).join('') + '</div>';
  };
  function box() { return $('.v943-sheet', OV); }
  function paint() { var b = box(); if (b) b.innerHTML = V.html(); }
  function changed() { ask = null; dirty = true; preload(); if (box()) paint(); else relobby(); }
  function relobby() {
    if (!dirty || !W.G2 || G2.view !== 'game' || (W.V96 && V96.live)) return;
    dirty = false;
    safely('refresh', function () { if (V7.stack.length) v7Refresh(); else if ($('.v7-lobby')) renderHome(); });
  }
  V.open = function () {
    if (!W.S || S.ended || (W.V96 && V96.live)) return false;
    preload(); ask = null;
    OV.innerHTML = '<div class="overlay dark5 v933-ov v943-ov"><div class="sheet v933-sheet v936-dk v943-sheet" role="dialog" aria-modal="true" aria-label="코칭 스태프">' + V.html() + '</div></div>';
    OV.scrollTop = 0; sfx('card');
    return true;
  };
  V.close = function () { if (!box()) return false; closeSheet(); ask = null; relobby(); return true; };
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && box() && e.target.closest('.v943-sheet button'); if (!t || t.disabled) return;
    var g = function (k) { return t.getAttribute('data-v943-' + k); }, id;
    if (g('close')) { sfx('tap'); V.close(); }
    else if ((id = g('hire'))) V.hire(id);
    else if ((id = g('promote')) || (id = g('fire'))) { ask = { id: id, k: g('fire') ? 'fire' : 'promote' }; sfx('tap'); paint(); }
    else if (g('no')) { ask = null; sfx('tap'); paint(); }
    else if ((id = g('ok'))) { id = id.split(':'); if (!V[id[0]](id[1])) { ask = null; paint(); } }
  });

  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.500" cy="8" r="3.200"/><path d="M2.500 19.500c.4-4 2.800-6 6-6s5.600 2 6 6"/><path d="M15 5.200a3 3 0 0 1 0 5.700M17 14c2.500.6 4 2.400 4.500 5.500"/></svg>';
  function lobbyBtn() {
    var f = $('.v7-lobby .v932-float'), n = V.team().length; if (n) preload();
    if (f && !$('[data-v943-open]', f)) f.insertAdjacentHTML('afterbegin', '<button type="button" class="v943-fb" data-v943-open="lobby" onclick="V943.open()" aria-label="코칭 스태프">' + ICON + '<span>스태프</span>' + (n ? '<i>' + n + '</i>' : '') + '</button>');
  }
  var _lobby = W.v7Lobby;
  W.v7Lobby = function () { var r = _lobby.apply(this, arguments); safely('lobby', lobbyBtn); return r; };
  if (UI.v7Lobby) UI.v7Lobby = W.v7Lobby;
  var _player = V7SCENES.player.render;
  V7SCENES.player.render = function () {
    var r = _player.apply(this, arguments);
    safely('player', function () {
      var a = $('.v933-quick', APP) || $('.v930-p-stage', APP), t = V.team(); if (!a || $('[data-v943-open]', APP)) return;
      a.insertAdjacentHTML('afterend', '<button type="button" class="v943-pl" data-v943-open="player" onclick="V943.open()"><i>' + ICON + '</i><b>코칭 스태프</b><span>' + (t.length ? t.map(function (id) { return STAFF[id].name + ' Lv.' + V.lv(id); }).join(' · ') : '전담 코치 4인을 고용할 수 있어요') + '</span><em>›</em></button>');
    });
    return r;
  };
})();
