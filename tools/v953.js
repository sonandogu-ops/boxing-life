/* v9.53 원본: tools/v953.js — 고친 뒤 python3 tools/v953-embed.py
   50판 밸런스 봇 리포트(2026-12-29) 기반 전면 밸런스 개편.
   ① 성인 경제: 성인 월급을 기본+타이틀+팬 수익으로 재구성 · 프로모터 계약금/스폰서 축소(스폰서는 성인부터) ·
      월간 프로 시합(level 4) 상금 배율 · 벨트 파이트머니 축소 · 성인 월 생활비 신설 · 스파링 장려금 하향
   ② 상대 OVR: 레벨 4~7 스케일링(내 OVR 을 따라오게)·상한 확대 → 후반에도 패배·판정승이 나온다
   ③ v9.50 알바: 권역 시급 3.2배→1.9배 압축 · 완전 열위 잡 34→0 · 성인 알바(v93Work)가 권역 최고 시급 잡을 고른다
   ④ 저장값 S.v953 없음(계산만) · 새 저장 키·외부 주소·캔버스 없음 */
(function () {
  'use strict';
  var W = window;
  if (W.__v953) return;
  W.__v953 = true;
  var V = W.V953 = { ver: '9.53.0' };
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function warn(w, e) { if (W.console) console.warn('[v953] ' + w, e); }
  function saveNow() { try { if (typeof save === 'function') save(); } catch (e) { warn('save', e); } }
  function apNow() { try { return (typeof apLeft === 'function') ? num(apLeft()) : num(W.S && S.ap); } catch (e) { return 0; } }

  var BAL = {
    adultLiving: 180000,                 /* 19세 이상 월 생활비 — 기본 16,000원에 더해진다 */
    income: { base: 45000, pro: 55000, kor: 25000, orient: 40000, world: 55000, fanPer: 3, fanCap: 90000 },
    signMul: 0.35, sponsorMul: 0.45,     /* 프로모터 계약금·월 스폰서 배율 */
    monthlyPurseMul: 0.40,               /* 프로 월간 시합(level 4 · 랭킹전 아님) 상금 배율 */
    belts: { national: 60000, korean: 300000, orient: 600000, world: 1000000 },
    sparEarn: 8000,
    opp: { k: [1.15, 1.15, 1.15, 1.28, 1.28, 1.28, 1.28], base: [18, 32, 46, 58, 70, 80, 88],
      minMul: 0.8, capMul: 1.75, top: [98, 98, 98, 112, 112, 116, 116] },
    skipDmg: { my: 0.70, opp: 0.76 },
    jobAvg: { serve: 15.4, timing: 19.3, sort: 13.4 },   /* v9.53 보너스 상한(30/26/26%) 기준 기대 보너스 % */
    jobMul: { USA: 0.88, OCE: 0.9, JPN: 0.92, KOR: 0.97, EUR: 0.97, GBR: 0.97, MEX: 0.96, LATAM: 0.98,
      BRA: 1.0, GLOBAL: 1.02, CHN: 1.05, MENA: 1.05, SEA: 1.06, CIS: 1.06, IND: 1.15, AFR: 1.36 },
    jobFix: {                            /* [시급(원), 피로] — 0은 그대로 */
      kr_mart: [29200, 0], kr_dish: [30000, 0], jp_fast: [30300, 0], us_baby: [15000, 7], us_life: [0, 8],
      gb_cafe: [0, 12], gb_super: [28000, 0], mx_market: [12600, 0], mx_shoe: [0, 8], mx_taco: [21600, 15],
      in_paper: [7600, 6], in_chai: [8200, 7], in_kirana: [8800, 8], in_tutor: [9400, 6], in_dish: [19000, 14], in_deliv: [20600, 14],
      sea_night: [10000, 8], sea_warung: [21000, 18], sea_conv: [16200, 11], sea_cafe: [17000, 12], sea_hotel: [17600, 14], sea_ojol: [20600, 17],
      br_pack: [17600, 0], br_bike: [18400, 0], la_super: [18400, 0], la_market: [12800, 0],
      eu_baby: [0, 6], eu_wash: [18600, 0], eu_mart: [26200, 10], eu_fest: [0, 10], cis_market: [9600, 0], me_deliv: [17800, 0],
      af_shop: [22000, 11], af_boda: [22600, 15], cn_flyer: [8600, 8], cn_rest: [16800, 0],
      oc_fast: [29400, 12], oc_mart: [29600, 0], gl_flyer: [8400, 8], gl_shop: [9200, 9], gl_market: [9600, 0]
    }
  };
  V.BAL = BAL;

  /* ======================================================================
     1. 성인 경제
     ====================================================================== */
  /* 성인 월급 — 고정 정액 대신 기본 + 보유 타이틀 + 팬 수익 */
  V.income = function (s) {
    s = s || W.S;
    if (!s || s.stage !== 'adult') return 0;
    var I = BAL.income;
    var v = (s.pro ? I.pro : I.base) + (s.korTitle ? I.kor : 0) + (s.orientTitle ? I.orient : 0) + (s.worldTitle ? I.world : 0);
    v += Math.min(I.fanCap, Math.round(num(s.fans) * I.fanPer));
    return v;
  };
  if (typeof W.adultIncome === 'function') {
    W.adultIncome = function () { try { return V.income(); } catch (e) { return 0; } };
  }

  /* 성인 월 생활비 — 기본 16,000원 위에 더해진다(19세부터) */
  V.living = function (s) { s = s || W.S; return (s && s.stage === 'adult') ? BAL.adultLiving : 0; };
  V.youthSponsor = function (s) {
    s = s || W.S;
    if (!s || num(s.months) >= 72 || !(s.promoter && s.promoter.sponsor)) return 0;
    return num(s.promoter.sponsor);
  };

  /* 월 마감: 생활비는 달이 넘어가기 전에, 청소년 프로모터 스폰서는 돌려 놓는다 */
  if (typeof W.endMonth === 'function' && !W.endMonth.__v953) {
    var _end = W.endMonth;
    var end953 = function () {
      var willRoll = true;
      try { if (apNow() > 0 && !(W.S && S.flags && S.flags.confirmEnd)) willRoll = false; } catch (e) { }
      var cut = 0;
      try {
        if (willRoll && W.S && S) cut = V.living() + V.youthSponsor();
        if (cut) S.money = num(S.money) - cut;
      } catch (e) { warn('endMonth pre', e); }
      var r = _end.apply(this, arguments);
      if (cut && W.S && S) saveNow();
      return r;
    };
    end953.__v953 = true;
    W.endMonth = end953;
  }

  /* 살림표도 같은 식으로 보여 준다 */
  if (typeof W.v93Ledger === 'function' && !W.v93Ledger.__v953) {
    var _led = W.v93Ledger;
    var led953 = function () {
      var L = _led.apply(this, arguments);
      try {
        if (L && W.S && S) {
          var liv = V.living(), ysp = V.youthSponsor();
          if (ysp) L.income -= ysp;
          if (liv) L.expense += liv;
          L.net = L.income - L.expense;
        }
      } catch (e) { warn('ledger', e); }
      return L;
    };
    led953.__v953 = true;
    W.v93Ledger = led953;
  }
  try {
    if (W.V921 && typeof V921.monthExpense === 'function') {
      var _mx = V921.monthExpense;
      V921.monthExpense = function () { var n = _mx.apply(this, arguments); try { return num(n) + V.living(); } catch (e) { return n; } };
    }
  } catch (e) { }

  /* '한 달 살림' 시트에도 성인 생활비 줄을 보여 준다 */
  if (W.UI && typeof UI.v93Money === 'function' && !UI.v93Money.__v953) {
    var _v93m = UI.v93Money;
    var v93m953 = function () {
      var r = _v93m.apply(this, arguments);
      try {
        if (W.S && S.stage === 'adult' && W.OV && OV.innerHTML && OV.innerHTML.indexOf('남는 돈') >= 0 && OV.innerHTML.indexOf('성인 생활비') < 0) {
          var row = '<div class="mreport-row"><span class="mrr-n">성인 생활비</span><span class="mrr-v down">-' + (typeof won === 'function' ? won(BAL.adultLiving) : BAL.adultLiving) + '</span></div>';
          OV.innerHTML = OV.innerHTML.replace('<div class="mreport-row"><span class="mrr-n">남는 돈</span>', row + '<div class="mreport-row"><span class="mrr-n">남는 돈</span>');
        }
      } catch (e) { warn('v93Money', e); }
      return r;
    };
    v93m953.__v953 = true;
    UI.v93Money = v93m953;
  }

  /* 프로모터 계약금·스폰서 현실화 */
  if (typeof W.makePromoterOffers === 'function' && !W.makePromoterOffers.__v953) {
    var _mpo = W.makePromoterOffers;
    var mpo953 = function () {
      var arr = _mpo.apply(this, arguments) || [];
      for (var i = 0; i < arr.length; i++) {
        var o = arr[i]; if (!o) continue;
        o.sign = Math.round(num(o.sign) * BAL.signMul / 10000) * 10000;
        o.sponsor = Math.round(num(o.sponsor) * BAL.sponsorMul / 10000) * 10000;
      }
      return arr;
    };
    mpo953.__v953 = true;
    W.makePromoterOffers = mpo953;
  }

  /* 프로 월간 시합(level 4) 상금 배율 — 랭킹전·타이틀전 상금은 그대로 */
  if (typeof W.prizeFor === 'function' && !W.prizeFor.__v953) {
    var _pf = W.prizeFor;
    var pf953 = function (level, won) {
      var p = _pf.apply(this, arguments);
      try { if (num(level) === 4 && !(W.M && M.ranked)) p = Math.round(num(p) * BAL.monthlyPurseMul); } catch (e) { }
      return p;
    };
    pf953.__v953 = true;
    W.prizeFor = pf953;
  }

  /* 벨트 파이트머니(획득·방어 보너스) 축소 — 전국 랭커 벨트 방어 보너스가 매달 나오던 것 포함 */
  try {
    if (W.V926 && V926.BELTS) {
      for (var bi = 0; bi < V926.BELTS.length; bi++) {
        var b = V926.BELTS[bi];
        if (b && BAL.belts[b.id] != null) b.money = BAL.belts[b.id];
      }
    }
  } catch (e) { warn('belts', e); }

  /* 스파링 장려금 — 돈도 벌고 스탯도 오르던 지배 행동 완화 */
  try { if (W.TRAININGS && TRAININGS.spar) TRAININGS.spar.earn = BAL.sparEarn; } catch (e) { }

  /* ======================================================================
     2. 상대 OVR — 레벨 4 이상은 내 OVR 을 따라오고, 상한·상단 클램프를 연다
     ====================================================================== */
  V.center = function (level, myR) {
    var lv = cl(level | 0, 1, 7), O = BAL.opp, b = O.base[lv - 1];
    var c = b + O.k[lv - 1] * (myR - b);
    if (c < b) c = b;                              /* 챔피언·랭커는 내려오지 않는다 */
    return cl(c, b * O.minMul, b * O.capMul);
  };
  V.oppStats = function (level, myR, rnd) {
    var lv = cl(level | 0, 1, 7), c = V.center(lv, myR), top = BAL.opp.top[lv - 1];
    var o = {};
    (W.STAT_KEYS || ['pow', 'spd', 'sta', 'tec', 'def']).forEach(function (k) { o[k] = cl(c * (0.8 + rnd() * 0.4), 6, top); });
    return o;
  };
  if (typeof W.makeOpponent === 'function' && !W.makeOpponent.__v953) {
    var _mo = W.makeOpponent;
    var mo953 = function (level, avoidName) {
      var o = _mo.apply(this, arguments);
      try {
        if (!o || !W.S) return o;
        var myR = (typeof rating === 'function' && typeof effStats === 'function') ? rating(effStats()) : 50;
        var st = V.oppStats(level, myR, Math.random);
        if (W.G2 && G2.weigh && G2.weigh.upClass) for (var k in st) st[k] = cl(st[k] + 3, 6, BAL.opp.top[cl(level | 0, 1, 7) - 1]);
        for (var kk in st) o[kk] = st[kk];
      } catch (e) { warn('makeOpponent', e); }
      return o;
    };
    mo953.__v953 = true;
    W.makeOpponent = mo953;
  }

  /* 스킵(간편 진행) 피해식 — 양쪽 피해를 같은 비율로 낮춰 KO 가 100% 가까이 붙던 것을 줄인다.
     (실시간 V96 엔진과 마찬가지로 3라운드 판정까지 가는 경기가 나오게 · v9.26 의 다운·KO 시각 기록 재현) */
  var SM = BAL.skipDmg;
  if (typeof W.resolveSilent === 'function' && !W.resolveSilent.__v953) {
    var rs953 = function (cmd, grade) {
      var m = W.M; if (!m) return;
      var st = effStats(), o = m.opp || {};
      var c = (W.CMD || {})[cmd] || W.CMD.jab;
      var wasFin = !!m.finished;
      var tBefore = (W.V96 && V96.R && typeof V96.R.t === 'number') ? V96.R.t : 0;
      if (grade !== 'miss') {
        var base = (2.5 + st.pow * 0.058 + st.tec * 0.016) * c.mult * (grade === 'perfect' ? 1.55 : 1) * SM.my;
        base *= 1 - (o.def || 20) / 330;
        m.oppHp = cl(m.oppHp - base, 0, 100);
        m.roundMe += base; m.stats.landed++; m.stats.thrown++;
        if (grade === 'perfect') { m.perfect++; m.roundPerfect++; } else { m.good++; m.roundGood++; }
        m.combo++;
      } else { m.miss++; m.roundMiss++; m.combo = 0; m.stats.thrown++; }
      if (m.oppHp <= 0) { m.finished = true; m.result = 'win'; m.method = 'KO'; }
      else {
        var oDmg = (2.1 + (o.pow || 20) * 0.05) * (1 - st.def / 420) * (cmd === 'guard' ? 0.3 : 1) * SM.opp;
        m.myHp = cl(m.myHp - oDmg, 0, 100);
        m.roundOpp += oDmg;
        if (m.myHp <= 0) { m.finished = true; m.result = 'loss'; m.method = 'KO'; }
      }
      if (!wasFin && m.finished && m.result === 'win' && m.method === 'KO') {
        if (m.stats) m.stats.kd = 1;
        if (!m.koAt) { var rd = cl(m.round || 1, 1, 3); m.koAt = { round: rd, clock: (rd - 1) * 40 + tBefore }; }
      }
      try { updateHudV5(); } catch (e) { }
    };
    rs953.__v953 = true;
    W.resolveSilent = rs953;
  }

  /* ======================================================================
     3. v9.50 알바 표 — 권역 시급 격차 압축 + 열위 잡 정리
     ====================================================================== */
  try {
    if (W.V910 && V910.routes) {
      Object.keys(V910.routes).forEach(function (rk) {
        var mul = BAL.jobMul[rk] || 1;
        (V910.routes[rk].jobs || []).forEach(function (j) {
          if (!j || j.__v953) return;
          j.__v953 = 1;
          if (mul !== 1) j.pay = Math.round(num(j.pay) * mul / 100) * 100;
          var fx = BAL.jobFix[j.id];
          if (fx) { if (fx[0]) j.pay = fx[0]; if (fx[1]) j.fat = fx[1]; }
        });
      });
    }
  } catch (e) { warn('jobs', e); }

  /* 성인 로비 '알바'(UI.v93Work) — kr_mart 고정 대신 권역에서 지금 열린 최고 시급 2AP 잡 */
  V.bestAdultJob = function () {
    try {
      var D = W.V910, V9 = W.V950;
      if (!D || !D.route || !V9 || !V9.kindOf) return null;
      var js = D.route().jobs || [], best = null, bv = -1;
      for (var i = 0; i < js.length; i++) {
        var j = js[i]; if (!j || (j.ap || 2) !== 2 || !D.jobOpen(j)) continue;
        var avg = BAL.jobAvg[V9.kindOf(j)] || 0;
        var v = num(j.pay) * (1 + avg / 100) / (j.ap || 2);
        if (v > bv) { bv = v; best = j; }
      }
      return best;
    } catch (e) { warn('bestAdultJob', e); return null; }
  };
  if (W.UI && typeof UI.v93Work === 'function' && !UI.v93Work.__v953) {
    var _vw = UI.v93Work;
    var vw953 = function () {
      try {
        if (!W.S || S.ended) return _vw.apply(this, arguments);
        if (apNow() < 2 || (S.monthly && S.monthly.worked === S.months) || (S.injury || 0) > 0) return _vw.apply(this, arguments);
        if (!W.V950 || typeof V950.openJob !== 'function') return _vw.apply(this, arguments);
        var job = V.bestAdultJob();
        if (!job) return _vw.apply(this, arguments);
        V950.openJob(job, { mode: 'adult' });
        return undefined;
      } catch (e) { warn('v93Work', e); return _vw.apply(this, arguments); }
    };
    vw953.__v953 = true;
    UI.v93Work = vw953;
  }
})();
