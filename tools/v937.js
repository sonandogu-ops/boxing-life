/* v9.37 — 집안 · 부동산
   ① 출발 집안(출생 분위와 한 몸) ② 지역별 집값 배율 ③ 5단계 거처 · 월세/보증금/전세/매매 · 수익형 투자
   ④ 로비 실내 배경 · 부동산 화면 · 지도 카드
   집은 여기 하나로 본다. 월세는 예전부터 있던 '월세 · 생활비' 줄(HOUSES[S.house].rentMoney)로만 빠지고
   그 값을 이 파일이 정한다 — 그래서 두 번 빠지지 않는다. 새 저장값은 S.v937 안에만. */
(function () {
  'use strict';
  if (window.__v937 || !window.V933 || !window.V936 || !window.V937DATA) return;
  window.__v937 = true;

  var D = window.V937DATA, V = window.V937 = { DATA: D };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function warn(w, e) { if (window.console) console.warn('[v937] ' + w, e); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { warn('save', e); } }
  function say(t, k) { try { toast(t, k); } catch (e) { } }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* ₩25만 · ₩3,000만 · ₩2억 4,000만. 만 원 아래가 섞이면 원 단위로 */
  function won2(n) {
    n = Math.round(num(n));
    var s = n < 0 ? '-₩' : '₩'; n = Math.abs(n);
    if (n < 10000 || n % 10000) return s + comma(n);
    var m = n / 10000, e = Math.floor(m / 10000), r = m % 10000;
    return s + (e ? comma(e) + '억' + (r ? ' ' : '') : '') + (r || !e ? comma(r) + '만' : '');
  }
  V.won = won2;
  function img(list, tier) { return D.basePath + D[list].filter(function (x) { return x.tier === tier; })[0].file; }
  V.interior = function (t) { return img('interiors', t); };
  V.exterior = function (t) { return img('exteriors', t); };

  /* ======================================================================
     1. 값 표 — 기준가는 지방 ×1.0
     ====================================================================== */
  var TIERS = V.TIERS = [null,
    { tier: 1, name: '반지하', kind: '월세', up: 0, rent: 250000, hp: 5, mot: 0, stat: 0, train: 0 },
    { tier: 2, name: '원룸', kind: '보증금', up: 1000000, rent: 400000, hp: 10, mot: 2, stat: 0, train: 0 },
    { tier: 3, name: '오피스텔', kind: '전세', up: 5000000, rent: 0, hp: 15, mot: 0, stat: 2, train: 0 },
    { tier: 4, name: '아파트', kind: '매매', up: 30000000, rent: 0, hp: 22, mot: 0, stat: 5, train: 5 },
    { tier: 5, name: '펜트하우스', kind: '매매', up: 100000000, rent: 0, hp: 30, mot: 0, stat: 10, train: 10 }
  ];
  /* train · sponsor 는 %, fans 는 매달, fame 은 명성에 더하는 값 */
  var REGIONS = V.REGIONS = [
    { id: 'local', name: '지방', area: '가성비 출발', mul: 1, train: 0, sponsor: 0, fame: 0, fans: 0, stat: 0 },
    { id: 'metro', name: '광역시', area: '부산 · 대구 · 광주', mul: 1.6, train: 1, sponsor: 0, fame: 0, fans: 0, stat: 0 },
    { id: 'capital', name: '수도권', area: '경기 · 인천', mul: 2.4, train: 3, sponsor: 10, fame: 3, fans: 1, stat: 0 },
    { id: 'seoul', name: '서울 핵심지', area: '마포 · 강남 · 한남', mul: 4, train: 5, sponsor: 25, fame: 10, fans: 5, stat: 3 }
  ];
  /* 수익형 투자: 내 명의로 산 집(매매)이 있으면 1칸, 펜트하우스를 사면 2칸 */
  var INVEST = V.INVEST = [
    { id: 'villa', name: '소형 빌라', price: 12000000, income: 90000 },
    { id: 'shop', name: '동네 상가', price: 20000000, income: 160000 }
  ];
  /* 집안은 출생 카드의 가구 소득 분위를 세 갈래로 묶은 이름이다. 초기 자금 · 용돈은 분위가 정한다 */
  var ORIGINS = V.ORIGINS = {
    dirt: { id: 'dirt', name: '흙수저', tier: 1, dec: [1, 2], line: '빠듯해도 근성', bonus: '체력 +2 · 동기 +6', sta: 2, mot: 6, fat: 0 },
    normal: { id: 'normal', name: '평범', tier: 2, dec: [3, 8], line: '무난한 살림', bonus: '기본 밸런스', sta: 0, mot: 0, fat: 0 },
    gold: { id: 'gold', name: '금수저', tier: 3, dec: [9, 10], line: '넉넉한 자금', bonus: '피로 없이 시작', sta: 0, mot: 0, fat: -10 }
  };
  var LATE = { hp: 12, mot: 6 };
  function region(id) { return REGIONS.filter(function (r) { return r.id === id; })[0] || REGIONS[0]; }
  V.region = region;
  V.originOf = function (dec) { dec = num(dec); return !dec ? 'normal' : dec <= 2 ? 'dirt' : dec >= 9 ? 'gold' : 'normal'; };
  V.quote = function (tier, rid) {
    var t = TIERS[tier], m = region(rid).mul;
    return t ? { tier: tier, region: region(rid).id, kind: t.kind, up: Math.round(t.up * m), rent: Math.round(t.rent * m) } : null;
  };
  V.investQuote = function (id, rid) {
    var x = INVEST.filter(function (i) { return i.id === id; })[0], m = region(rid).mul;
    return x ? { id: id, region: region(rid).id, paid: Math.round(x.price * m), income: Math.round(x.income * m) } : null;
  };

  /* ======================================================================
     2. 저장 — S.v937 = { v, origin, home, inv, late }
        home.own = 0 은 부모님 명의: 월세 · 보증금을 부모님이 내고, 나갈 때 돌려받을 돈도 없다
     ====================================================================== */
  function family(origin) {
    var t = ORIGINS[origin].tier;
    return { tier: t, region: 'local', kind: TIERS[t].kind, own: 0, rent: 0, paid: 0, at: 0 };
  }
  V.fresh = function (origin) {
    origin = ORIGINS[origin] ? origin : 'normal';
    return { v: 1, origin: origin, home: family(origin), inv: [], late: 0 };
  };
  /* v9.37 전에 S.house 로 맺은 계약은 조건(월세 · 보증금 · 혜택)을 그대로 이어받는다 */
  function adopt(st) {
    var i = cl(st.house | 0, 1, 5), b = BASE[i], k = st.contract || '월세';
    return { tier: i, region: 'local', kind: k, own: 1, rent: k === '월세' ? num(b.rentMoney) : 0, paid: k === '매매' ? num(b.value) : 0, at: num(st.months), old: 1 };
  }
  var busy = false;
  function ck(st) {
    st = st || window.S; if (!st) return null;
    var d = st.v937;
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = st.v937 = V.fresh('normal');
    if (!ORIGINS[d.origin]) d.origin = 'normal';
    if (!Array.isArray(d.inv)) d.inv = [];
    d.late = Math.max(0, num(d.late));
    if (!d.home || !TIERS[d.home.tier]) d.home = family(d.origin);
    if (!busy) {
      var h = st.house | 0;
      if (h > 0 && (!d.home.own || d.home.tier !== h)) d.home = adopt(st);
      else if (h <= 0 && d.home.own) d.home = family(d.origin);
    }
    return d;
  }
  V.state = ck;
  V.home = function () { var d = ck(); return d && d.home; };
  /* 지금 집에서 나갈 때 돌려받는 돈: 맡긴 돈 전액 + 산 값 전액 */
  V.refund = function () { var h = V.home(); return h && h.own ? num(S.deposit) + num(h.paid) : 0; };
  V.slots = function () { var h = V.home(); return !h || !h.own || h.kind !== '매매' ? 0 : h.tier >= 5 ? 2 : 1; };
  V.investIncome = function () { var d = ck(); return d ? d.inv.reduce(function (a, x) { return a + num(x.income); }, 0) : 0; };
  /* 집 + 지역이 주는 것. 지역 보너스는 내 이름으로 계약한 집에만 붙는다 */
  V.buff = function () {
    var h = V.home(); if (!h) return null;
    var t = TIERS[h.tier], r = h.own ? region(h.region) : REGIONS[0];
    return { hp: t.hp, mot: t.mot, stat: t.stat + r.stat, train: t.train + r.train, sponsor: r.sponsor, fame: r.fame, fans: r.fans };
  };
  function buffs(b) {
    var o = [];
    if (b.hp) o.push('매달 HP +' + b.hp);
    if (b.mot) o.push('동기 +' + b.mot);
    if (b.stat) o.push('능력치 +' + b.stat);
    if (b.train) o.push('훈련 +' + b.train + '%');
    if (b.fame) o.push('명성 +' + b.fame);
    if (b.fans) o.push('매달 팬 +' + b.fans);
    if (b.sponsor) o.push('스폰서 +' + b.sponsor + '%');
    return o;
  }

  /* ======================================================================
     3. 옛 HOUSES 표에 연결 — 살림표 · 월 마감 · 방 · 선수 화면이 모두 이 값을 읽는다
     ====================================================================== */
  var BASE = HOUSES.map(function (h) { var o = {}; for (var k in h) o[k] = h[k]; return o; }), signing = null;
  function cur(i) {
    try { var s = window.S; if (!s || (s.house | 0) !== i) return null; var h = ck(s).home; return h.own && h.tier === i ? h : null; } catch (e) { return null; }
  }
  HOUSES.forEach(function (row, i) {
    if (!i) return;
    var b = BASE[i], t = TIERS[i];
    function link(k, f) {
      Object.defineProperty(row, k, { configurable: true, enumerable: true, get: function () { if (signing && signing.tier === i) { var q = f(null, signing); if (q !== undefined) return q; } var h = cur(i); return h ? f(h) : b[k]; }, set: function (v) { b[k] = v; } });
    }
    link('name', function () { return t.name; });
    link('rentMoney', function (h, q) { return num((h || q).rent); });
    link('deposit', function (h, q) { return q ? q.up : b.deposit; });
    link('value', function (h, q) { return q ? q.up : h.kind === '매매' ? num(h.paid) : b.value; });
    link('buff', function (h, q) { return q ? undefined : buffs(V.buff()).join(' · ') + (h.old && b.buff ? ' · ' + b.buff : ''); });
    link('trainMul', function (h, q) { if (q) return undefined; var m = 1 + V.buff().train / 100; return h.old ? Math.max(m, num(b.trainMul) || 1) : m; });
    link('restMul', function (h, q) { return q ? undefined : h.old ? b.restMul : 1; });
  });

  var _wealth = window.wealthOf;
  window.wealthOf = function (st) {
    var r = _wealth.apply(this, arguments);
    try { if (st && st.v937 && Array.isArray(st.v937.inv)) st.v937.inv.forEach(function (x) { r += num(x.paid); }); } catch (e) { }
    return r;
  };
  var _eff = window.effStats;
  window.effStats = function () {
    var out = _eff.apply(this, arguments);
    try { var n = V.buff().stat; if (n) STAT_KEYS.forEach(function (k) { out[k] = cl(num(out[k]) + n, 0, 100); }); } catch (e) { warn('eff', e); }
    return out;
  };
  var _fame = window.fameOf;
  window.fameOf = function () { var f = _fame.apply(this, arguments); try { return cl(f + V.buff().fame, 0, 99); } catch (e) { return f; } };

  /* 달마다 더 들어오는 돈: 임대 수입 + 지역 스폰서 가산 */
  V.extraIncome = function () {
    var sp = S.promoter && S.promoter.sponsor ? Math.round(num(S.promoter.sponsor) * V.buff().sponsor / 100) : 0;
    return { rent: V.investIncome(), sponsor: sp, sum: V.investIncome() + sp };
  };
  var _ledger = window.v93Ledger;
  window.v93Ledger = function () {
    var L = _ledger.apply(this, arguments);
    try { L.income += V.extraIncome().sum; L.net = L.income - L.expense; } catch (e) { warn('ledger', e); }
    return L;
  };
  if (window.V921 && V921.monthIncome) {
    var _mi = V921.monthIncome;
    V921.monthIncome = function () { var n = _mi.apply(this, arguments); try { return n + V.extraIncome().sum; } catch (e) { return n; } };
  }

  /* 월 마감: 회비 · 월세가 빠진 바로 뒤, 월간 보고가 그려지기 전에 정산한다 */
  V.month = function () {
    var d = ck(), h = d.home, b = V.buff(), x = V.extraIncome(), out = { rent: h.own ? num(h.rent) : 0, income: x.sum, late: 0 };
    S.money = num(S.money) + x.sum;
    if (h.own && h.rent > 0 && S.money < 0) {
      out.late = d.late = d.late + 1;
      S.fatigue = cl(num(S.fatigue) + LATE.hp, 0, 100);
      S.motiv = cl(motivOf() - LATE.mot, 0, 100);
      S.log.push({ when: todayLabel(), text: '월세가 ' + d.late + '달 밀렸다' });
      setTimeout(function () { say('월세가 ' + out.late + '달 밀렸어요 · HP −' + LATE.hp + ' · 동기 −' + LATE.mot, '체납'); }, 700);
    } else {
      d.late = 0;
      S.fatigue = cl(num(S.fatigue) - b.hp, 0, 100);
      if (b.mot) S.motiv = cl(motivOf() + b.mot, 0, 100);
    }
    if (b.fans) S.fans = cl(num(S.fans) + b.fans, 0, 99999);
    return (V.lastMonth = out);
  };
  var _roll = window.v93MonthRollover;
  window.v93MonthRollover = function () {
    try { if (window.S && !S.ended) V.month(); } catch (e) { warn('month', e); }
    return _roll.apply(this, arguments);                       /* 저장은 원본이 한다 */
  };
  var _report = window.showMonthReport;
  window.showMonthReport = function () {
    var r = _report.apply(this, arguments);
    try {
      var c = $('.mreport-card', OV), m = V.lastMonth, h = V.home();
      if (c && m) c.insertAdjacentHTML('beforeend', '<div class="mreport-row" data-v937-report="1"><span class="mrr-n">집 · ' + TIERS[h.tier].name + '</span><span class="mrr-v' + (m.late ? ' down' : '') + '">' +
        (m.late ? '월세 ' + m.late + '달 밀림' : (m.rent ? '월세 −' + won2(m.rent) + ' · ' : '') + 'HP +' + V.buff().hp) + '</span></div>' +
        (m.income ? '<div class="mreport-row"><span class="mrr-n">임대 · 지역 스폰서</span><span class="mrr-v up">+' + won2(m.income) + '</span></div>' : ''));
    } catch (e) { warn('report', e); }
    return r;
  };

  /* v9.31 의 거처 승급은 달이 넘어갈 때 저절로 이사비를 빼 갔다. 집은 여기 하나이므로 자동 차감은 멈추고,
     직접 사는 '살림(휴식 · 부재중 수입)'으로만 남긴다. 이미 올려 둔 단계와 효과는 그대로다 */
  var _end = window.endMonth;
  window.endMonth = function () {
    var v = window.S && S.v931, m = window.S ? S.months : 0, p = v ? v.resProg : 0;
    if (v) v.resProg = -1000;
    try { return _end.apply(this, arguments); }
    finally { if (v) { v.resProg = window.S && S.months !== m ? 0 : p; if (window.S && S.months !== m) saveNow(); } }
  };

  /* ======================================================================
     4. 계약 · 이사 · 퇴거 · 매도 · 투자 — 모두 게임 머니(S.money)
     ====================================================================== */
  /* 이사하면 지금 집에 묶인 돈을 먼저 돌려받고 새 집 목돈을 낸다 */
  V.check = function (tier, rid) {
    var q = V.quote(tier, rid); if (!q) return null;
    var h = V.home(), back = V.refund(), after = num(S.money) + back - q.up;
    q.back = back; q.after = after; q.lack = Math.max(0, -after);
    q.here = !!(h.own && h.tier === tier && h.region === q.region && !h.old);
    return q;
  };
  V.sign = function (tier, rid) {
    if (!window.S || S.ended) return false;
    var q = V.check(tier, rid);
    if (!q || q.here) return false;
    if (q.lack) { say('목돈이 ' + won2(q.lack) + ' 모자라요', TIERS[tier].name); sfx('tap'); return false; }
    S.money = num(S.money) + q.back; S.deposit = 0;
    busy = true; signing = q;
    try { window.moveIn(tier, q.kind); }                        /* 카드 · 기록 · 첫 계약 이야기는 예전 길 그대로 */
    finally { signing = null; busy = false; }
    S.v937.home = { tier: tier, region: q.region, kind: q.kind, own: 1, rent: q.rent, paid: q.kind === '매매' ? q.up : 0, at: num(S.months) };
    S.v937.late = 0;
    S.prevPct = S.pct; S.pct = percentile(wealthOf(S));
    saveNow();
    say(region(q.region).name + ' ' + TIERS[tier].name + ' · ' + q.kind + ' 계약 완료', '이사');
    V.open();
    return true;
  };
  V.leave = function () {
    var h = V.home(); if (!h || !h.own || S.ended) return false;
    if (S.married) { say('함께 사는 집이라 비울 수는 없어요. 이사는 할 수 있어요', '집'); return false; }
    var back = V.refund(), nm = TIERS[h.tier].name, sold = h.kind === '매매';
    S.money = num(S.money) + back; S.deposit = 0; S.house = 0; S.contract = null; S.independent = false;
    S.v937.home = family(S.v937.origin); S.v937.late = 0;
    if (S.v97 && S.v97.snap) { S.v97.snap.house = 0; S.v97.snap.indep = false; }      /* 연표가 '내 이름으로 된 집'으로 적지 않게 */
    S.log.push({ when: todayLabel(), text: nm + (sold ? ' 매도 · ' : ' 퇴거 · ') + won2(back) + ' 돌려받고 부모님 집으로' });
    S.prevPct = S.pct; S.pct = percentile(wealthOf(S));
    saveNow(); closeSheet(); sfx('coin');
    say((sold ? '매도 · ' : '퇴거 · ') + won2(back) + ' 돌려받았어요', nm);
    refresh();
    return true;
  };
  V.invest = function (id, rid) {
    var d = ck(), q = V.investQuote(id, rid || V.market());
    if (!q || S.ended) return false;
    if (d.inv.length >= V.slots()) { say(V.slots() ? '투자 칸이 찼어요' : '집을 매매로 사면 투자 칸이 열려요', '수익형 투자'); return false; }
    if (num(S.money) < q.paid) { say('투자금이 ' + won2(q.paid - num(S.money)) + ' 모자라요', '수익형 투자'); sfx('tap'); return false; }
    S.money -= q.paid; d.inv.push(q);
    S.pct = percentile(wealthOf(S)); saveNow(); sfx('coin'); refresh();
    return true;
  };
  V.sellInvest = function (i) {
    var d = ck(), x = d.inv[i]; if (!x || S.ended) return false;
    S.money = num(S.money) + num(x.paid); d.inv.splice(i, 1);
    S.pct = percentile(wealthOf(S)); saveNow(); sfx('coin'); say(won2(x.paid) + ' 돌려받았어요', '투자 매도'); refresh();
    return true;
  };

  /* ======================================================================
     5. 부동산 화면
     ====================================================================== */
  var KIND = 'v937home', pick = null;
  V.market = function () { return pick || V.home().region; };
  V.setRegion = function (id) { pick = region(id).id; sfx('tap'); refresh(); };
  function top() { var t = window.V7 && V7.stack[V7.stack.length - 1]; return t && t.kind; }
  function refresh() { if (top()) { var b = $('.v7-scene-body', V7.stack[V7.stack.length - 1].el), y = b ? b.scrollTop : 0; v7Refresh(); if (b) b.scrollTop = y; } else renderHome(); }
  V.open = function () {
    if (!window.S || S.ended) return;
    closeSheet(); pick = null;
    if (top() === KIND && V7.stack[V7.stack.length - 1].el.isConnected) { refresh(); return; }
    if (V7.stack.some(function (x) { return !x.el.isConnected; })) V7.stack.length = 0;      /* 로비를 새로 그리면 떠 있던 화면은 사라진다 */
    if (!$('.v7-lobby')) renderHome();
    UI.tab = 'home';
    v7Open(KIND);
  };
  /* UI.go('room') 은 다른 화면이 떠 있으면 새로 고치기만 한다 → 방 화면을 위에 연다. 방에서 넘어왔다면 뒤로 돌아간다 */
  V.room = function () {
    var b = V7.stack[V7.stack.length - 2];
    if (top() === KIND && b && b.kind === 'room') { UI.v7Back(); return; }
    UI.tab = 'home';
    v7Open('room');
  };
  function mulTxt(r) { return '×' + r.mul.toFixed(1); }
  function kindTag(k) { return '<i class="v937-k" data-k="' + k + '">' + k + '</i>'; }
  function chips(a) { return '<span class="v937-bf">' + a.map(function (t) { return '<i>' + t + '</i>'; }).join('') + '</span>'; }
  function priceTxt(q) {
    return q.kind === '월세' ? '월 <b>' + won2(q.rent) + '</b>' : q.kind === '보증금' ? '보증금 <b>' + won2(q.up) + '</b> · 월 <b>' + won2(q.rent) + '</b>' :
      q.kind + ' <b>' + won2(q.up) + '</b> · 월세 0원';
  }
  function homeTxt(h) {
    return !h.own ? '부모님 명의 · 월세 걱정 없음' : (h.rent ? '월 ' + won2(h.rent) : '월세 0원') + (V.refund() ? ' · ' + (h.kind === '매매' ? '되팔면 ' : '나갈 때 ') + won2(V.refund()) : '');
  }
  function nowHTML() {
    var d = ck(), h = d.home, t = TIERS[h.tier], r = region(h.region);
    return '<section class="v937-now" data-v937-now="' + h.tier + '"><img src="' + V.exterior(h.tier) + '" alt="' + t.name + ' 외관"><div class="tx"><small>지금 사는 집</small><b>' + t.name + '</b>' +
      '<span class="ln">' + kindTag(h.kind) + r.name + ' ' + mulTxt(r) + '</span><span class="ln">' + homeTxt(h) + '</span></div>' + chips(buffs(V.buff())) +
      (d.late ? '<p class="v937-late">월세가 ' + d.late + '달 밀렸어요. 밀린 동안은 쉬어도 회복되지 않고 HP와 동기가 깎여요.</p>' : '') +
      '<div class="v937-row">' + (h.own ? '<button type="button" class="v933-btn" data-v937-leave="1" onclick="V937.askLeave()">' + (h.kind === '매매' ? '집 팔기' : '방 빼기') + '</button>' : '') +
      '<button type="button" class="v933-btn" data-v937-room="1" onclick="V937.room()">내 방 · 살림</button></div></section>';
  }
  function cardHTML(t, rid) {
    var q = V.check(t.tier, rid), r = region(rid);
    return '<button type="button" class="v937-card' + (q.here ? ' on' : '') + '" data-v937-card="' + t.tier + '" onclick="V937.ask(' + t.tier + ')"' + (q.here ? ' disabled' : '') + '>' +
      '<img src="' + V.exterior(t.tier) + '" alt="' + t.name + ' 외관"><span class="tx"><span class="nm"><b>' + t.name + '</b>' + kindTag(t.kind) + '<em>' + r.name + ' ' + mulTxt(r) + '</em></span>' +
      '<span class="pr">' + priceTxt(q) + '</span>' + chips(buffs(t)) +
      '<span class="st' + (q.here ? ' me' : q.lack ? ' no' : '') + '">' + (q.here ? '지금 사는 집' : q.lack ? won2(q.lack) + ' 모자라요' : '계약할 수 있어요') + '</span></span></button>';
  }
  function investHTML(rid) {
    var d = ck(), n = V.slots(), h = '<section class="v937-box" data-v937-slots="' + n + '"><div class="v937-h"><b>수익형 투자</b><span>' + (n || d.inv.length ? d.inv.length + ' / ' + Math.max(n, d.inv.length) + '칸' : '잠김') + '</span></div>';
    d.inv.forEach(function (x, i) {
      var b = INVEST.filter(function (y) { return y.id === x.id; })[0] || INVEST[0];
      h += '<div class="v937-iv" data-v937-own="' + x.id + '"><span><b>' + region(x.region).name + ' ' + b.name + '</b><small>매달 +' + won2(x.income) + '</small></span><button type="button" class="v933-btn" onclick="V937.sellInvest(' + i + ')">팔기<small>' + won2(x.paid) + '</small></button></div>';
    });
    if (d.inv.length < n) INVEST.forEach(function (b) {
      var q = V.investQuote(b.id, rid);
      h += '<div class="v937-iv" data-v937-buy="' + b.id + '"><span><b>' + region(rid).name + ' ' + b.name + '</b><small>매달 임대 수입 +' + won2(q.income) + '</small></span><button type="button" class="v933-btn' + (S.money >= q.paid ? ' hot' : '') + '" onclick="V937.invest(\'' + b.id + '\')"' + (S.money < q.paid ? ' disabled' : '') + '>사기<small>' + won2(q.paid) + '</small></button></div>';
    });
    if (!n) h += '<p class="v937-note">집을 매매로 한 채 사면 투자 칸이 1개, 펜트하우스를 사면 2개 열려요.</p>';
    return h + '</section>';
  }
  V.html = function () {
    var rid = V.market(), r = region(rid), rb = buffs({ train: r.train, sponsor: r.sponsor, fame: r.fame, fans: r.fans, stat: r.stat });
    return '<div class="v937" data-v937-market="' + rid + '">' + nowHTML() +
      '<div class="v937-h"><b>지역과 집값</b><span>가진 돈 ' + won2(S.money) + '</span></div>' +
      '<div class="v937-reg" role="tablist">' + REGIONS.map(function (x) {
        return '<button type="button" role="tab" aria-selected="' + (x.id === rid) + '" class="' + (x.id === rid ? 'on' : '') + '" data-v937-region="' + x.id + '" onclick="V937.setRegion(\'' + x.id + '\')"><b>' + x.name + '</b><span>' + mulTxt(x) + '</span></button>';
      }).join('') + '</div>' +
      '<p class="v937-note">' + r.area + ' · ' + (rb.length ? rb.join(' · ') : '집값이 가장 싸요') + '</p>' +
      TIERS.slice(1).map(function (t) { return cardHTML(t, rid); }).join('') + investHTML(rid) +
      '<p class="v937-note">보증금 · 전세금 · 매입가는 나갈 때 그대로 돌려받아요. 내 이름으로 계약하면 매달 생활비 6만원이 함께 들어요. 모두 게임 머니예요.</p></div>';
  };
  V7SCENES[KIND] = { title: '부동산', sub: 'HOME · 이사 · 계약 · 투자', html: function () { return V.html(); } };

  function sheet(html, cls) {
    OV.innerHTML = '<div class="overlay dark5 v933-ov"><div class="sheet v933-sheet v937-sheet ' + (cls || '') + '">' + html + '</div></div>';
    OV.scrollTop = 0;
  }
  function kv(a) { return '<div class="v937-kv">' + a.filter(Boolean).map(function (x) { return '<div' + (x[2] ? ' class="' + x[2] + '"' : '') + '><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>'; }
  V.ask = function (tier, rid) {
    rid = rid || V.market();
    var q = V.check(tier, rid); if (!q || q.here || S.ended) return;
    var t = TIERS[tier], r = region(rid), b = { hp: t.hp, mot: t.mot, stat: t.stat + r.stat, train: t.train + r.train, sponsor: r.sponsor, fame: r.fame, fans: r.fans };
    sheet('<div class="v937-top"><img src="' + V.exterior(tier) + '" alt="' + t.name + ' 외관"><span>' + kindTag(t.kind) + r.name + ' ' + mulTxt(r) + '</span></div><h3>' + t.name + ' ' + t.kind + ' 계약</h3>' +
      kv([q.up ? [{ '보증금': '맡기는 보증금', '전세': '맡기는 전세금', '매매': '매매가' }[t.kind], won2(q.up)] : null,
        q.back ? ['지금 집에서 돌려받는 돈', '+' + won2(q.back), 'up'] : null,
        ['매달 월세', q.rent ? won2(q.rent) : '0원'],
        ['계약 뒤 가진 돈', won2(q.after), q.lack ? 'no' : 'sum']]) + chips(buffs(b)) +
      '<p class="v937-note">' + (t.kind === '월세' ? '밀리면 HP와 동기가 깎여요.' : t.kind === '매매' ? '되팔면 산 값을 그대로 돌려받아요.' : '방을 빼면 전액 돌려받아요.') +
      (num(S.age) < 19 && !S.independent ? ' 열아홉 전에는 보호자 동의를 받아 계약하고, 그때부터 월세와 생활비는 내가 내요.' : '') + '</p>' +
      '<button type="button" class="v933-btn hot big" data-v937-sign="' + tier + '" onclick="V937.sign(' + tier + ',\'' + rid + '\')"' + (q.lack ? ' disabled' : '') + '>' + (q.lack ? won2(q.lack) + ' 모자라요' : '계약서에 도장 찍기') + '</button>' +
      '<button type="button" class="v933-btn big" onclick="closeSheet()">더 둘러보기</button>');
    sfx('card');
  };
  V.askLeave = function () {
    var h = V.home(); if (!h.own) return;
    var t = TIERS[h.tier], sold = h.kind === '매매', back = V.refund();
    sheet('<h3>' + t.name + (sold ? ' 팔기' : ' 방 빼기') + '</h3>' + kv([['돌려받는 돈', '+' + won2(back), 'up'], ['정리한 뒤 가진 돈', won2(num(S.money) + back), 'sum']]) +
      '<p class="v937-note">부모님 집(' + TIERS[ORIGINS[ck().origin].tier].name + ')으로 돌아가요. 월세와 생활비가 들지 않는 대신 이 집의 혜택은 사라져요.</p>' +
      '<button type="button" class="v933-btn hot big" data-v937-leaveok="1" onclick="V937.leave()">' + (sold ? '팔고' : '방 빼고') + ' 돌아가기</button><button type="button" class="v933-btn big" onclick="closeSheet()">그대로 살기</button>');
    sfx('card');
  };

  /* 예전 '집 알아보기' 입구도 모두 이 화면으로 */
  window.openHouse = UI.openHouse = V.open;
  var _indep = UI.doIndependent;
  UI.doIndependent = function (tier) { if (!tier) return _indep.apply(this, arguments); closeSheet(); renderHome(); V.open(); V.ask(tier, 'local'); };
  var _adult = UI.startAdult;
  window.startAdult = UI.startAdult = function () {
    var r = _adult.apply(this, arguments);
    try {
      var b = $('[onclick="UI.doIndependent(1)"]', OV), q = V.quote(1, 'local');
      if (b) {
        b.innerHTML = '독립한다 · 반지하 월세방<small>보증금 없이 월 ' + won2(q.rent) + '</small>';
        var t = $('.body', OV); if (t) t.textContent = '부모님 집에 더 머물러도 되고, 이제 내 돈으로 방을 얻어도 된다. 반지하 월세방은 월 ' + won2(q.rent) + '부터 시작한다.';
      }
    } catch (e) { warn('adult', e); }
    return r;
  };

  /* ======================================================================
     6. 로비 — 실내 배경 · 거처 칩
     ====================================================================== */
  /* 그림의 바닥(위에서 68%)이 발밑에 오도록 올린다. 성인 로비는 아래 단이 높아 인물이 더 위에 선다 */
  function floor() {
    var lob = $('.v7-lobby'), im = lob && $('.v937-in img', lob), hero = lob && $('.v7-hero', lob); if (!im || !hero) return;
    var a = lob.getBoundingClientRect(), f = hero.getBoundingClientRect().bottom - a.top;
    im.style.transform = 'translateY(' + Math.round(Math.min(0, f - a.height * 0.68)) + 'px)';
  }
  V.floor = floor;
  window.addEventListener('resize', floor);
  function dressLobby() {
    var lob = $('.v7-lobby'); if (!lob || !window.S) return;
    var h = V.home(), t = TIERS[h.tier], bg = $('.v7-bg', lob);
    if (bg && !$('.v937-in', lob)) bg.insertAdjacentHTML('afterend', '<div class="v937-in" data-v937-in="' + h.tier + '" aria-hidden="true"><img src="' + V.interior(h.tier) + '" alt="" draggable="false"></div>');
    lob.setAttribute('data-v937', h.tier);
    var res = $('.v931-resbar', lob);
    if (res && !$('.v937-chip', res)) {
      var k = $('.v931-res-k', res), s = k && ($('span', k) || k);
      if (s) s.textContent = t.name;
      res.insertAdjacentHTML('beforeend', '<span class="v937-chip">' + region(h.region).name + ' · ' + (h.own ? h.kind : '부모님 집') + (h.own && h.rent ? ' 월 ' + won2(h.rent) : '') + '</span><em class="v937-go">이사 ›</em>');
      res.setAttribute('aria-label', '거처 ' + t.name + ' · 부동산 열기');
      res.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('.v931-gbtn')) return;
        e.stopImmediatePropagation(); V.open();
      }, true);
    }
  }
  var _lobby = window.v7Lobby;
  window.v7Lobby = function () { var r = _lobby.apply(this, arguments); try { dressLobby(); floor(); requestAnimationFrame(floor); } catch (e) { warn('lobby', e); } return r; };
  if (UI.v7Lobby) UI.v7Lobby = window.v7Lobby;

  /* ======================================================================
     7. 지도 카드 · 화면 옷 입히기 · '거처' 이름 정리
     ====================================================================== */
  function mapCard() {
    var h = V.home(), r = region(h.region);
    return '<div class="v937 v937-map" data-v937-map="1"><div class="v937-h"><b>동네 부동산</b><span>지금 · ' + r.name + ' ' + TIERS[h.tier].name + '</span></div><div class="v937-strip">' +
      TIERS.slice(1).map(function (t) {
        var q = V.quote(t.tier, h.region);
        return '<button type="button" class="' + (t.tier === h.tier ? 'on' : '') + '" data-v937-ext="' + t.tier + '" onclick="V937.open()"><img src="' + V.exterior(t.tier) + '" alt="' + t.name + ' 외관"><b>' + t.name + '</b>' + kindTag(t.kind) + '<span>' + (q.up ? won2(q.up) : '월 ' + won2(q.rent)) + '</span></button>';
      }).join('') + '</div><button type="button" class="v933-btn big" data-v937-mapgo="1" onclick="V937.open()">시세 보고 이사하기<small>' + r.name + ' ' + mulTxt(r) + '</small></button></div>';
  }
  function dressTop() {
    var t = window.V7 && V7.stack[V7.stack.length - 1]; if (!t || !window.S) return;
    var b = $('.v7-scene-body', t.el); if (!b) return;
    if (t.kind === KIND) {
      t.el.classList.add('v936-dk', 'v937-scene');
      var h = $('.v7-scene-t', t.el);
      if (h && !$('.v936-hi', h)) h.insertAdjacentHTML('afterbegin', '<img class="v934-ic v936-hi" src="' + V936.url('navIcons', 'nav-home') + '" alt="">');
    } else if (t.kind === 'map' && !$('.v937-map', b)) {
      var m = $('.v930-map-regions', b); if (m) m.insertAdjacentHTML('afterend', mapCard());
    } else if (t.kind === 'room') living(b);
  }
  /* v9.31 카드: 집 이름 대신 '살림' 단계로 읽히게 한다(값 · 버튼은 그대로) */
  function living(b) {
    var c = $('.v931-rescard', b); if (!c || c.classList.contains('v937-liv')) return;
    c.classList.add('v937-liv');
    var i = num(c.getAttribute('data-v931-res')), tag = $('.v931-rescard-tag', c), nx = $('.v931-rescard-next > span', c), up = $('[data-v931-up]', c);
    if (tag) tag.textContent = '살림 · ' + (i + 1) + ' / 5';
    $('.nm', c).textContent = '살림 ' + (i + 1) + '단계';
    if (nx) nx.textContent = i < 4 ? '가구와 가전을 들이면 휴식과 부재중 수입이 늘어요' : '더 들일 살림이 없어요';
    var bf = $('.buff', c); if (bf) bf.textContent = bf.textContent.replace('기본 거처 · ', '');
    if (up) up.textContent = up.textContent.replace('이사하기', '들이기');
    if (!$('.v937-to', b)) c.insertAdjacentHTML('beforebegin', '<button type="button" class="v937-to" onclick="V937.open()"><img src="' + V.exterior(V.home().tier) + '" alt=""><span><b>' + TIERS[V.home().tier].name + '</b><small>' + homeTxt(V.home()) + '</small></span><em>부동산 ›</em></button>');
  }
  ['v7Open', 'v7Refresh'].forEach(function (fn) {
    var _o = window[fn];
    window[fn] = function () { var r = _o.apply(this, arguments); try { dressTop(); } catch (e) { warn('dress', e); } setTimeout(function () { try { dressTop(); } catch (e) { warn('dress', e); } }, 0); return r; };
    if (UI[fn]) UI[fn] = window[fn];
  });
  var _staff = V7SCENES.v933staff.html;
  V7SCENES.v933staff.html = function () {
    var h = _staff.apply(this, arguments), i = V931U.resInfo().idx;
    h = h.replace(/<small>거처<\/small><b>[^<]*<\/b>/, '<small>살림</small><b>' + (i + 1) + '단계</b>').replace('거처 올리기', '살림 들이기');
    V931.RES.forEach(function (r, k) { h = h.split('잠김<small>' + r.name + ' 이상').join('잠김<small>살림 ' + (k + 1) + '단계'); });
    return h;
  };
  var _pass = V933.passives;
  V933.passives = function () {
    var a = _pass.apply(this, arguments);
    try {
      var i = V931U.resInfo().idx, h = V.home();
      a.forEach(function (p) { if (/^거처 · /.test(p.nm)) { p.nm = '살림 ' + (i + 1) + '단계'; if (!p.on) p.d = '내 방에서 살림을 들이면 열려요'; } });
      a.unshift({ em: '🏠', nm: '집 · ' + TIERS[h.tier].name, on: true, d: buffs(V.buff()).join(' · ') });
    } catch (e) { warn('passive', e); }
    return a;
  };
  var _idle = V931U.checkIdle;
  V931U.checkIdle = function () {
    var r = _idle.apply(this, arguments), s = $('.v931-idle-amt span', OV);
    if (s) s.textContent = s.textContent.replace(/^.*거처 패시브/, '살림 ' + (V931U.resInfo().idx + 1) + '단계');
    return r;
  };

  /* ======================================================================
     8. 출발 집안 — 출생 카드 안에서 고르거나 뽑는다
     ====================================================================== */
  function deal(dec) {
    var B = window.V99B, b = B && B.cur; if (!b) return;
    b.dec = dec; b.tier = B.tierOf(dec); B.renderBirth(); sfx('card');
  }
  V.pickOrigin = function (id) {
    var o = ORIGINS[id]; if (!o || !window.V99B || !V99B.cur) return;
    if (V.originOf(V99B.cur.dec) === id) return;
    deal(o.dec[0] + Math.floor(Math.random() * (o.dec[1] - o.dec[0] + 1)));
  };
  V.rollOrigin = function () { var k = Object.keys(ORIGINS); deal((function (o) { return o.dec[0] + Math.floor(Math.random() * (o.dec[1] - o.dec[0] + 1)); })(ORIGINS[k[Math.floor(Math.random() * 3)]])); };
  function dressBirth() {
    var w = $('#app .bp-wrap'), card = w && $('.bp-card', w), B = window.V99B;
    if (!card || !B || !B.cur || $('.v937-org', w)) return;
    var on = V.originOf(B.cur.dec), t = TIERS[ORIGINS[on].tier];
    $$('.bp-row', card).forEach(function (r) {
      if ($('.k', r).textContent !== '가족 주거') return;
      $('.v', r).textContent = t.name + ' ' + (t.kind === '보증금' ? '보증금 + 월세' : t.kind) + ' · 부모님 명의'; $('.x', r).textContent = ORIGINS[on].name;
    });
    card.insertAdjacentHTML('afterend', '<div class="v937-org" role="radiogroup" aria-label="출발 집안"><div class="v937-h"><b>출발 집안</b><button type="button" data-v937-orgroll="1" onclick="V937.rollOrigin()">랜덤으로 뽑기</button></div><div class="g">' +
      Object.keys(ORIGINS).map(function (k) {
        var o = ORIGINS[k], h = TIERS[o.tier];
        return '<button type="button" role="radio" aria-checked="' + (k === on) + '" class="' + (k === on ? 'on' : '') + '" data-v937-origin="' + k + '" onclick="V937.pickOrigin(\'' + k + '\')"><img src="' + V.exterior(o.tier) + '" alt=""><b>' + o.name + '</b><span>' + h.name + ' ' + (h.kind === '보증금' ? '보증금+월세' : h.kind) + '</span><small>' + o.line + '</small><em>' + o.bonus + '</em></button>';
      }).join('') + '</div></div>');
  }
  if (window.MutationObserver) new MutationObserver(function () { try { dressBirth(); } catch (e) { warn('birth', e); } }).observe(document.getElementById('app'), { childList: true });

  var _new = window.newState;
  window.newState = function () {
    var st = _new.apply(this, arguments);
    try { if (st) st.v937 = V.fresh(st.birth ? V.originOf(st.birth.dec) : 'normal'); } catch (e) { warn('new', e); }
    return st;
  };
  var _gym = UI.pickGym;
  UI.pickGym = function () {
    var was = window.S, r = _gym.apply(this, arguments);
    try {
      if (window.S && S !== was) {                              /* 새 인생 한 번만 */
        var o = ORIGINS[ck().origin];
        S.stats.sta = cl(num(S.stats.sta) + o.sta, 0, 100);
        S.motiv = cl(motivOf() + o.mot, 0, 100);
        S.fatigue = cl(num(S.fatigue) + o.fat, 0, 100);
        saveNow();
      }
    } catch (e) { warn('origin', e); }
    return r;
  };
})();
