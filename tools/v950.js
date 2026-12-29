/* v9.50 — 알바(Part-Time Job) 오버홀
   · 알바 미니게임 3종 (모든 권역 · 90개 알바 전부 매핑)
       ① 주문·서빙  — 주문표에 맞는 메뉴를 빠르게 톡톡 · 6개 / 7초 · 정확도+속도 → 팁 0~30%
       ② 타이밍 작업 — 좌우로 움직이는 막대가 금색 칸을 지날 때 탭 · 3번 / 약 6초 · 연속 GREAT → 수당 + 피로 감소
       ③ 분류·스피드 — 물건을 보고 왼쪽·오른쪽으로 분류 · 8개 / 7초 · 콤보 → 수당 + 기술(+0.1~0.2)·동기
   · 숙련도(카테고리별 Lv.1~5 · XP 바) · Lv.1→5 완만한 시급 보너스 0→12%
   · 결과 영수증: 기본 일당 + 팁/수당 + 숙련도 보너스 + (알바 레벨 보너스) + 피로 변화 + 숙련도 XP 바
   · 권역별 알바 배경 6종 (assets/v950/bg-*.webp) — 기존 bg-river.jpg 재사용 제거
   · 알바 중 자연스러운 인연 조우: 19세 이상 · 미보유 인연 풀(65인) · 첫 35% / 기본 18% / 10회 천장
       대화 4턴(탭 진행) + 선택지 2개 → 수락: 실제 v9.33 연인 카드(호감도 10 · v9.35 등급 버프) / 거절: 커피값 1,000원 + 동기 +1
   · 저장은 S.v950 하나만 추가 (기존 저장 키·BOX96·메인 스크립트·2D 그대로)
   · 기존 전역은 원본을 _o 로 잡고 apply 로 부른 뒤 위에 얹기만 한다 */
(function () {
  'use strict';
  if (window.__v950) return;
  window.__v950 = true;
  var W = window;
  var V = W.V950 = W.V950 || { ver: '9.50.0' };

  /* ------------------------------------------------------------------ 도우미 */
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function escH(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { var x = Math.round(num(n)); return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
  function sfx(n) { try { if (W.SFX && SFX.play) SFX.play(n); } catch (e) { } }
  function buzz(ms) { try { if (typeof W.buzz === 'function') W.buzz(ms); } catch (e) { } }
  function saveNow() { try { if (typeof W.save === 'function') W.save(); } catch (e) { } }
  function toastNow(m, k) { try { if (typeof W.toast === 'function') W.toast(m, k); } catch (e) { } }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function mb(p) { try { if (typeof W.mbImg === 'function') return W.mbImg(p); } catch (e) { } return p; }
  function warn(w, e) { if (W.console) console.warn('[v950] ' + w, e); }
  function ic(name) { try { return (typeof W.icon === 'function') ? W.icon(name) : ''; } catch (e) { return ''; } }
  function ovEl() { return W.OV || document.getElementById('overlay'); }
  function apNow() { try { return (typeof W.apLeft === 'function') ? W.apLeft() : num(W.S && W.S.ap); } catch (e) { return 0; } }
  function apMax() { try { return (typeof W.AP_MAX === 'number') ? W.AP_MAX : 5; } catch (e) { return 5; } }
  function raf(fn) {
    try {
      if (W.requestAnimationFrame) return W.requestAnimationFrame(fn);
    } catch (e) { }
    return setTimeout(function () { fn(nowMs()); }, 16);
  }
  function craf(id) { try { if (W.cancelAnimationFrame) W.cancelAnimationFrame(id); else clearTimeout(id); } catch (e) { } }

  /* ------------------------------------------------------------------ 0. 저장 S.v950 */
  var KEYS = ['serve', 'timing', 'sort'];
  var M_XP = [0, 30, 80, 140, 210];     /* Lv.1~5 누적 XP 문턱 */
  var M_PCT = [0, 3, 6, 9, 12];         /* Lv.1~5 시급 보너스 % (완만한 현실 곡선) */

  function boot(st) {
    st = st || W.S || null;
    if (!st || typeof st !== 'object') return null;
    var d = st.v950;
    if (!d || typeof d !== 'object' || Object.prototype.toString.call(d) === '[object Array]') d = st.v950 = {};
    if (typeof d.v !== 'number') d.v = 1;
    if (!d.m || typeof d.m !== 'object') d.m = {};
    KEYS.forEach(function (k) {
      var o = d.m[k];
      if (!o || typeof o !== 'object') o = d.m[k] = {};
      if (typeof o.xp !== 'number' || !isFinite(o.xp)) o.xp = 0;
      if (typeof o.runs !== 'number' || !isFinite(o.runs)) o.runs = 0;
    });
    if (!d.hint || typeof d.hint !== 'object') d.hint = {};
    ['encPity', 'encTotal', 'encNext'].forEach(function (k) { if (typeof d[k] !== 'number' || !isFinite(d[k])) d[k] = 0; });
    return d;
  }
  function ck(st) { return boot(st || W.S); }
  V.boot = boot;

  if (typeof W.ensureState === 'function' && !W.ensureState.__v950) {
    var _ensure = W.ensureState;
    var ensure950 = function (st) {
      var r = _ensure.apply(this, arguments);
      try { boot(r || st); } catch (e) { warn('ensureState', e); }
      return r;
    };
    ensure950.__v950 = true;
    W.ensureState = ensure950;
  }

  /* ------------------------------------------------------------------ 1. 3종 미니게임 · 90개 알바 매핑 */
  var KIND = {
    serve: { key: 'serve', nm: '주문·서빙', short: '서빙', em: '🍽', tag: 'SERVE',
      desc: '주문표에 맞는 메뉴를 빠르게 톡톡 · 정확할수록 팁이 붙어요 (최대 +30%)' },
    timing: { key: 'timing', nm: '타이밍 작업', short: '타이밍', em: '🔨', tag: 'TIMING',
      desc: '막대가 금색 칸을 지날 때 탭! 3번 중 연속 GREAT면 수당·피로 보너스' },
    sort: { key: 'sort', nm: '분류·스피드', short: '분류', em: '📦', tag: 'SORT',
      desc: '물건을 보고 왼쪽·오른쪽으로 빠르게 분류 · 콤보로 수당이 붙어요' }
  };
  V.KIND = KIND;

  /* 모든 권역 90개 알바 → 3종 */
  var KIND_BY_ID = {
    /* 대한민국 */
    kr_flyer: 'timing', kr_mart: 'sort', kr_conv: 'serve', kr_dish: 'serve', kr_cafe: 'serve', kr_chicken: 'timing', kr_logi: 'timing',
    /* 일본 */
    jp_paper: 'timing', jp_conv: 'serve', jp_fast: 'serve', jp_ramen: 'serve', jp_dept: 'sort', jp_izaka: 'serve',
    /* 미국 */
    us_lawn: 'timing', us_baby: 'sort', us_dog: 'timing', us_bagger: 'sort', us_fast: 'serve', us_life: 'timing',
    /* 영국 */
    gb_paper: 'timing', gb_car: 'timing', gb_cafe: 'serve', gb_shop: 'sort', gb_super: 'sort', gb_chip: 'serve',
    /* 멕시코 */
    mx_shoe: 'timing', mx_market: 'timing', mx_car: 'timing', mx_taco: 'serve', mx_oxxo: 'serve', mx_deliv: 'timing',
    /* 인도 */
    in_paper: 'timing', in_chai: 'serve', in_kirana: 'sort', in_dish: 'serve', in_tutor: 'sort', in_deliv: 'timing',
    /* 동남아 */
    sea_night: 'serve', sea_warung: 'serve', sea_conv: 'serve', sea_cafe: 'serve', sea_hotel: 'serve', sea_ojol: 'timing',
    /* 브라질 */
    br_car: 'timing', br_market: 'timing', br_pack: 'sort', br_shop: 'serve', br_fast: 'serve', br_bike: 'timing',
    /* 라틴아메리카 */
    la_car: 'timing', la_market: 'timing', la_super: 'sort', la_cafe: 'serve', la_deliv: 'timing',
    /* 유럽 */
    eu_paper: 'timing', eu_baby: 'sort', eu_wash: 'timing', eu_mart: 'sort', eu_cafe: 'serve', eu_fest: 'serve',
    /* 러시아·중앙아시아 */
    cis_paper: 'timing', cis_car: 'timing', cis_market: 'timing', cis_mart: 'sort', cis_deliv: 'timing',
    /* 중동·북아프리카 */
    me_tea: 'serve', me_market: 'timing', me_cafe: 'serve', me_deliv: 'timing', me_hotel: 'serve',
    /* 아프리카 */
    af_cart: 'timing', af_car: 'timing', af_veg: 'serve', af_shop: 'sort', af_boda: 'timing',
    /* 중국 */
    cn_flyer: 'timing', cn_conv: 'serve', cn_rest: 'serve', cn_sort: 'sort', cn_rider: 'timing',
    /* 오세아니아 */
    oc_paper: 'timing', oc_lawn: 'timing', oc_fast: 'serve', oc_mart: 'sort', oc_cafe: 'serve',
    /* 해외(기타) */
    gl_flyer: 'timing', gl_shop: 'sort', gl_market: 'timing', gl_conv: 'serve', gl_deliv: 'timing'
  };
  V.KIND_BY_ID = KIND_BY_ID;

  /* 나중에 추가되는 알바를 위한 뜻풀이 규칙 */
  var FALLBACK = [
    ['sort', /sort|분류|진열|재고|inventory|stock|office|사무|tutor|과외|baby|시팅|kirana|키라나|bagger|배거|dept|식품관|pack|포장|shop|숍|잡화/i],
    ['timing', /flyer|paper|전단|신문|배달|deliv|rider|ojol|boda|bike|자전거|chicken|치킨|lawn|잔디|정원|wash|car|세차|logi|상하차|cart|카트|짐|market|시장|dog|산책|shoe|구두|life|리프/i]
  ];
  function kindOf(job) {
    if (!job) return 'serve';
    var id = String(job.id || '');
    if (KIND_BY_ID[id]) return KIND_BY_ID[id];
    var t = id + ' ' + String(job.n || '') + ' ' + String(job.em || '');
    for (var i = 0; i < FALLBACK.length; i++) if (FALLBACK[i][1].test(t)) return FALLBACK[i][0];
    return 'serve';
  }
  function kindMeta(job) { return KIND[kindOf(job)] || KIND.serve; }
  V.kindOf = kindOf;
  V.kindMeta = kindMeta;

  /* ------------------------------------------------------------------ 2. 권역 배경 6종 */
  var BG = {
    'kr-night': 'assets/v950/bg-kr-night.webp',
    'jp-alley': 'assets/v950/bg-jp-alley.webp',
    'west-diner': 'assets/v950/bg-west-diner.webp',
    'warehouse': 'assets/v950/bg-warehouse.webp',
    'market-day': 'assets/v950/bg-market-day.webp',
    'study-desk': 'assets/v950/bg-study-desk.webp'
  };
  var BG_NM = {
    'kr-night': '한국 · 밤 골목 상점가', 'jp-alley': '일본 · 이자카야 골목', 'west-diner': '서구권 · 다이너 카운터',
    'warehouse': '물류창고 · 하역장', 'market-day': '시장 · 항구', 'study-desk': '정리 · 사무 데스크'
  };
  var TROP = { MEX: 1, IND: 1, SEA: 1, BRA: 1, LATAM: 1, MENA: 1, AFR: 1, CHN: 1, GLOBAL: 1 };
  var WEST = { USA: 1, GBR: 1, EUR: 1, OCE: 1, CIS: 1 };
  function rkNow(rk) {
    if (rk) return rk;
    try { if (W.V910 && V910.routeKey) return V910.routeKey(); } catch (e) { }
    return 'KOR';
  }
  function sceneOf(job, routeKey) {
    var k = kindOf(job), rk = rkNow(routeKey);
    if (k === 'timing') {
      if (/lawn|잔디|정원|farm|농/i.test(String(job && job.id || '') + ' ' + String(job && job.n || ''))) return 'market-day';
      return TROP[rk] ? 'market-day' : 'warehouse';
    }
    if (k === 'sort') return 'study-desk';
    if (rk === 'KOR') return 'kr-night';
    if (rk === 'JPN') return 'jp-alley';
    if (WEST[rk]) return 'west-diner';
    return 'market-day';
  }
  function routeScene(routeKey) {
    var rk = rkNow(routeKey);
    if (rk === 'KOR') return 'kr-night';
    if (rk === 'JPN') return 'jp-alley';
    if (WEST[rk]) return 'west-diner';
    return 'market-day';
  }
  function bgOf(job, routeKey) { return BG[sceneOf(job, routeKey)]; }
  function routeBg(routeKey) { return BG[routeScene(routeKey)]; }
  V.BG = BG; V.BG_NM = BG_NM;
  V.sceneOf = sceneOf; V.routeScene = routeScene; V.bgOf = bgOf; V.routeBg = routeBg;

  /* ------------------------------------------------------------------ 3. 숙련도 */
  function mastery(cat) {
    var d = W.S ? ck() : null;
    var o = (d && d.m && d.m[cat]) || { xp: 0, runs: 0 };
    var xp = Math.max(0, Math.round(num(o.xp)));
    var lv = 1; for (var i = 0; i < M_XP.length; i++) if (xp >= M_XP[i]) lv = i + 1;
    var base = M_XP[lv - 1], next = lv < M_XP.length ? M_XP[lv] : 0;
    return {
      cat: cat, xp: xp, runs: num(o.runs), lv: lv, pct: M_PCT[lv - 1],
      cur: xp - base, need: next ? next - base : 0, next: next, max: lv >= M_XP.length
    };
  }
  V.mastery = mastery;
  V.M_XP = M_XP; V.M_PCT = M_PCT;

  /* ------------------------------------------------------------------ 4. 결과 계산 */
  var GRADE_LABEL = { perfect: 'PERFECT', good: 'GOOD', miss: '아쉬움', skip: '간편 처리' };

  function qualityOf(kind, raw) {
    if (!raw || raw.skip) return 0;
    if (kind === 'timing') return cl((num(raw.greats) + num(raw.goods) * 0.5) / 3, 0, 1);
    return raw.n ? cl(num(raw.hits) / num(raw.n), 0, 1) : 0;
  }
  function bonusPctOf(kind, raw) {
    if (!raw || raw.skip) return 0;
    if (kind === 'serve') {
      var acc = raw.n ? num(raw.hits) / num(raw.n) : 0;
      /* 빨리 끝낼수록(제한 시간의 45% 안에 끝내면 만점) 속도 가산 */
      var speed = cl(1 - num(raw.usedMs) / (num(raw.limitMs) * 0.55), 0, 1);
      return cl(Math.round(30 * acc * (0.55 + 0.45 * speed)), 0, 30);
    }
    if (kind === 'timing') return cl(num(raw.greats) * 9 + num(raw.goods) * 3, 0, 26);
    /* sort — 정확도 × 콤보 */
    var a = raw.n ? num(raw.hits) / num(raw.n) : 0;
    var cm = raw.n ? num(raw.comboMax) / num(raw.n) : 0;
    return cl(Math.round(26 * a * cm), 0, 26);
  }
  function fatCutOf(kind, raw) {
    if (!raw || raw.skip || kind !== 'timing') return 0;
    var st = num(raw.maxStreak);
    return st >= 3 ? 3 : (st >= 2 ? 1 : 0);
  }
  function statOf(kind, raw) {
    if (!raw || raw.skip || kind !== 'sort') return { tec: 0, motiv: 0 };
    var acc = raw.n ? num(raw.hits) / num(raw.n) : 0;
    if (acc >= 1) return { tec: 0.2, motiv: 2 };
    if (acc >= 0.75) return { tec: 0.1, motiv: 1 };
    return { tec: 0, motiv: 0 };
  }
  function gradeOf(kind, raw) {
    if (!raw || raw.skip) return 'skip';
    if (kind === 'timing') {
      if (num(raw.greats) >= 3) return 'perfect';
      return (num(raw.greats) + num(raw.goods) >= 2) ? 'good' : 'miss';
    }
    var n = num(raw.n), h = num(raw.hits);
    if (n > 0 && h >= n) return 'perfect';
    return (h >= Math.ceil(n * 0.6)) ? 'good' : 'miss';
  }

  function computeResult(job, raw) {
    var kind = kindOf(job);
    var base = Math.max(0, Math.round(num(job && job.pay)));
    var m = mastery(kind);
    var bonusPct = bonusPctOf(kind, raw);
    var bonus = Math.round(base * bonusPct / 100);
    var mPct = m.pct;
    var mBonus = Math.round(base * mPct / 100);
    var pay = base + bonus + mBonus;
    var fatCut = fatCutOf(kind, raw);
    var fat = Math.max(0, Math.round(num(job && job.fat)) - fatCut);
    var stat = statOf(kind, raw);
    var q = qualityOf(kind, raw);
    var xpGain = (raw && raw.skip) ? 10 : 10 + Math.round(q * 14);
    var grade = gradeOf(kind, raw);
    return {
      job: job, jobId: job && job.id, jobName: job && job.n, jobEm: job && job.em,
      kind: kind, skip: !!(raw && raw.skip), grade: grade, label: GRADE_LABEL[grade] || grade,
      base: base, bonusPct: bonusPct, bonus: bonus,
      masteryLv: m.lv, masteryPct: mPct, masteryBonus: mBonus,
      pay: pay, fatCut: fatCut, fatDelta: fatCut ? -fatCut : 0, fat: fat, motAdd: stat.motiv, stat: stat,
      xpGain: xpGain, beforeLv: m.lv, beforeXp: m.xp, afterLv: m.lv, afterXp: m.xp + xpGain, lvUp: false,
      n: num(raw && raw.n), hits: num(raw && raw.hits), greats: num(raw && raw.greats), goods: num(raw && raw.goods),
      comboMax: num(raw && raw.comboMax), maxStreak: num(raw && raw.maxStreak),
      extra: 0, raw: raw || null
    };
  }
  V.computeResult = computeResult;

  /* ------------------------------------------------------------------ 5. 알바 목록 화면 (배경·분류·숙련도) */
  var JOB_AC = { ac: '#ffd76a', wash: 'rgba(255,215,106,.12)', edge: 'rgba(255,215,106,.42)' };
  var CAT_CLS = { serve: 'serve', timing: 'timing', sort: 'sort' };
  function catChipHTML(job, withXp) {
    var k = kindOf(job), K = KIND[k], m = mastery(k);
    var s = '<i class="v950-cat cat-' + k + '" data-v950-cat="' + k + '"><b>' + K.em + ' ' + K.short + '</b><em>Lv.' + m.lv + '</em></i>';
    if (withXp) s += '<span class="v950-xp"><i style="width:' + (m.max ? 100 : Math.round(m.cur / Math.max(1, m.need) * 100)) + '%"></i></span>';
    return s;
  }

  function masteryStripHTML(rk) {
    var sc = routeScene(rk);
    var h = '<div class="v950-mstrip" data-v950-mstrip="1" data-v950-thumb="' + sc + '"><div class="ms-h">' +
      '<img class="ms-thumb" src="' + BG[sc] + '" alt=""><div class="ms-ht"><b>알바 숙련도</b>' +
      '<span>' + escH(BG_NM[sc]) + ' · 같은 종류의 일을 하면 시급이 조금씩 붙어요</span></div></div><div class="ms-row">';
    KEYS.forEach(function (k) {
      var K = KIND[k], m = mastery(k);
      var pct = m.max ? 100 : Math.round(m.cur / Math.max(1, m.need) * 100);
      h += '<div class="ms-chip cat-' + k + '" data-v950-ms="' + k + '" data-lv="' + m.lv + '">' +
        '<span class="nm">' + K.em + ' ' + K.short + '</span>' +
        '<b>Lv.' + m.lv + '</b>' +
        '<span class="bar"><i style="width:' + pct + '%"></i></span>' +
        '<em>' + (m.pct ? '+' + m.pct + '%' : (m.max ? 'MAX' : '기본')) + '</em></div>';
    });
    return h + '</div></div>';
  }

  function jobCardHTML(j) {
    var D = W.V910;
    var ok = D.jobOpen(j), cost = j.ap || 2;
    var dis = !ok || apNow() < cost || (W.S && W.S.injury > 0);
    var kind = kindOf(j), K = KIND[kind];
    var meta = '<span class="v8-mt"><i class="ap">' + cost + ' AP</i>' +
      '<i class="ok">+' + won(j.pay) + '</i>' +
      '<i>피로 +' + (j.fat || 0) + '</i>' +
      (ok ? '' : '<i style="color:#ff9b85">만 ' + j.minAge + '세부터</i>') + '</span>';
    var body = '<span class="v8-nm">' + escH(j.n) + '</span>' +
      '<span class="v8-ds">' + escH(ok ? j.d : D.jobLockText(j)) + '</span>';
    var cls = 'v8-card v950-jc' + (dis ? ' off' : '') + ' rc-' + kind;
    var style = ' style="--ac:' + JOB_AC.ac + ';--wash:' + JOB_AC.wash + ';--edge:' + JOB_AC.edge + '"';
    return '<button class="' + cls + '" data-v950-jobcard="' + escH(j.id) + '" data-v950-kind="' + kind + '"' + style +
      (dis ? ' disabled' : ' onclick="UI.v910Job(\'' + j.id + '\')"') + '>' +
      '<span class="v8-med">' + j.em + '</span>' + body + meta +
      '<span class="v950-cardcat" data-v950-cardcat="' + kind + '">' + K.em + ' ' + K.nm + '<em>Lv.' + mastery(kind).lv + '</em></span>' +
      '</button>';
  }

  function jobSceneHTML() {
    var D = W.V910;
    var r = D.route(), js = r.jobs;
    var open = js.filter(function (j) { return D.jobOpen(j); }).length;
    var rk = rkNow();
    var sc = routeScene(rk), bg = BG[sc];
    var self = D.isSelf ? D.isSelf() : false;
    var h = '<div class="v8-tr v950-jsc" data-v950-scene="' + sc + '" data-v950-route="' + escH(rk) + '"><img class="v8-tr-bg" src="' + bg + '" alt="">';
    h += '<div class="v8-tr-hero"><img src="' + bg + '" alt="" data-v950-hero-bg="' + sc + '">' +
      '<div class="v8-trh"><div class="k">PART TIME · ' + escH(D.countryName()) + '</div>' +
      '<div class="t">' + W.S.age + '세 · ' + (self ? '용돈 0원 자립' : '용돈 + 알바') + '</div>' +
      '<div class="s">' + escH(r.n) + ' · ' + open + '/' + js.length + '개 열림 · 1칸(짧은 일) / 2칸(한 나절)</div></div>' +
      '<button class="ap" onclick="UI.openAPInfo()"><b>' + apNow() + '</b><i>/ ' + apMax() + ' AP</i></button></div>';
    h += '<div class="v8-tabs">';
    var groups = W.V8_GROUPS || [];
    groups.forEach(function (g) {
      var icn = '';
      try { icn = (typeof W.tIcon === 'function') ? W.tIcon(g.ic) : ''; } catch (e) { icn = ''; }
      h += '<button class="v8-tab ' + (g.id === 'job' ? 'on' : '') + '" onclick="UI.v8TrainTab(\'' + g.id + '\')">' + icn + escH(g.nm) + '</button>';
    });
    h += '</div>';
    h += '<div class="note v950-rnote" style="margin:2px 14px 0;color:#c9b697">' + escH(r.note) + '</div>';
    h += masteryStripHTML(rk);
    h += '<div class="v8-grid">' + js.map(jobCardHTML).join('') + '</div>';
    var gyms = W.GYMS || {};
    var coachImg = '';
    try { coachImg = (typeof W.gymCoachImg === 'function') ? W.gymCoachImg(W.S.gym) : ''; } catch (e) { coachImg = ''; }
    var gymName = ((gyms[W.S.gym] || {}).name) || '체육관';
    h += '<div class="v8-tr-coach"><img src="' + coachImg + '" alt="">' +
      '<div class="tc"><span>COACH · ' + escH(gymName) + '</span><b>\u201c' +
      escH(self ? '돈은 몸으로 벌어라. 그 돈으로 회비 내고, 글러브 사고. 그게 네 자리다.' : '알바는 훈련을 망치지 않는 선에서. 잠은 줄이지 마라.') + '\u201d</b></div></div>';
    h += '<div class="v8-tr-note">이번 달 번 돈 <b>' + won((W.S.v910 && W.S.v910.earned) || 0) + '</b> · 한 달 알바는 AP 2칸을 써요 · 같은 분류를 계속 하면 숙련도가 올라요</div>';
    h += '</div>';
    return h;
  }

  /* V910 화면 덮어쓰기 */
  if (W.V910) {
    W.V910.jobScene = jobSceneHTML;
    W.V910.jobCard = jobCardHTML;
  }

  /* ------------------------------------------------------------------ 6. 미니게임 공통 뼈대 */
  var SERVE_ITEMS = [
    { key: 'coffee', em: '☕', nm: '커피' },
    { key: 'cola', em: '🥤', nm: '콜라' },
    { key: 'ramen', em: '🍜', nm: '라면' },
    { key: 'cake', em: '🍰', nm: '케이크' }
  ];
  var SORT_THEMES = {
    stock: { l: '가벼움', r: '무거움', items: [
      { em: '🍎', nm: '사과', s: 'l' }, { em: '🧱', nm: '벽돌', s: 'r' }, { em: '🥛', nm: '우유', s: 'l' }, { em: '🔩', nm: '못 상자', s: 'r' },
      { em: '🧸', nm: '인형', s: 'l' }, { em: '📦', nm: '책 상자', s: 'r' }, { em: '🥯', nm: '빵', s: 'l' }, { em: '🧊', nm: '얼음', s: 'l' }
    ] },
    study: { l: '맞음', r: '틀림', items: [
      { t: '12 × 3 = 36', s: 'l' }, { t: '7 + 8 = 16', s: 'r' }, { t: '24 ÷ 6 = 4', s: 'l' }, { t: '9 × 9 = 81', s: 'l' },
      { t: '15 − 6 = 8', s: 'r' }, { t: '6 × 7 = 42', s: 'l' }, { t: '18 ÷ 3 = 5', s: 'r' }, { t: '11 + 12 = 23', s: 'l' }
    ] }
  };
  function sortTheme(job) {
    var t = String(job && job.id || '') + ' ' + String(job && job.n || '');
    return /tutor|과외|baby|시팅|school|학원|study|공부/i.test(t) ? 'study' : 'stock';
  }

  var HINTS = {
    serve: { title: '주문이 나오면, 맞는 버튼을 톡!', li: [
      '주문표에 뜬 메뉴를 아래 버튼에서 찾아 누른다',
      '6개를 7초 안에 — 빠르고 정확할수록 팁이 커진다',
      '틀려도 다음 주문은 바로 나온다'
    ], tip: '팁 최대 +30% · 남은 시간이 넉넉하면 팁이 더 붙어요' },
    timing: { title: '금색 칸을 지나는 순간, 톡!', li: [
      '막대가 좌우로 움직인다. 가운데 금색 칸을 노린다',
      '세 번 중 연속 GREAT면 피로가 줄고 수당이 붙는다',
      '2.2초 안에 안 누르면 MISS — 큰 버튼이나 SPACE'
    ], tip: 'GREAT 3번이면 +26% · 피로 −3 · 숙련 Lv.2부터 빠른 마무리' },
    sort: { title: '빠르게 나눠서 콤보를 쌓아!', li: [
      '가운데 물건을 보고 왼쪽·오른쪽 버튼으로 나눈다',
      '8개를 7초 안에 — 콤보가 길수록 수당이 붙는다',
      '잘하면 기술 +0.1~0.2 · 동기도 조금 오른다'
    ], tip: '전부 맞히면 수당 +26% · 숙련 Lv.2부터 빠른 마무리' }
  };

  function pipsHTML(st) {
    var n = st.n || 0, h = '';
    for (var i = 0; i < n; i++) {
      var g = st.grades[i];
      h += '<i class="' + (g === 'perfect' || g === 'great' ? 'p' : (g === 'good' ? 'g' : (g === 'miss' ? 'm' : ''))) + '"></i>';
    }
    return h;
  }
  function topHTML(st) {
    var m = mastery(st.kind);
    var extraBtn = (m.lv >= 2 && st.mode !== 'adult')
      ? '<button type="button" class="v950-quit auto" data-v950-auto="1" onclick="V950.autoJob()">빠른 마무리</button>' : '';
    return '<div class="v950-top"><div class="v950-topl"><span class="v950-k">PART TIME · ' + escH(st.K.tag) + '</span>' +
      '<span class="v950-mchip" data-v950-m="' + m.lv + '">숙련 Lv.' + m.lv + (m.pct ? ' · +' + m.pct + '%' : '') + '</span></div>' +
      extraBtn +
      '<button type="button" class="v950-quit" data-v950-skip="1" onclick="V950.skipJob()">간편히 하기</button></div>';
  }
  function bannerHTML(st) {
    var rn = '';
    try { rn = W.V910.route().n; } catch (e) { rn = ''; }
    var sub = st.kind === 'serve' ? '주문 6개 · 7초 · 맞히면 팁'
      : st.kind === 'timing' ? '타이밍 3번 · 연속 GREAT 보너스'
      : (st.kind === 'sort' ? '분류 8개 · 7초 · 콤보 보너스' : '');
    return '<div class="v950-ban" data-v950-scene="' + st.scene + '"><img src="' + st.bg + '" alt="">' +
      '<div class="v950-ban-in"><span class="v950-cat cat-' + st.kind + '">' + st.K.em + ' ' + escH(st.K.nm) + '</span>' +
      '<b class="v950-jt">' + (st.job.em || '') + ' ' + escH(st.job.n || '') + '</b>' +
      '<small>' + escH(rn) + ' · ' + sub + '</small></div></div>';
  }
  function hudHTML(st) {
    var cnt = (st.idx || 0) + '/' + (st.n || 0);
    return '<div class="v950-hud"><div class="v950-time"><i id="v950bar" style="width:100%"></i></div>' +
      '<span class="v950-combo" id="v950combo">COMBO ×' + (st.combo || 0) + '</span>' +
      '<span class="v950-count" id="v950count">' + cnt + '</span></div>';
  }
  function sumHTML(st) {
    var K = st.K;
    var tail = st.kind === 'serve' ? '최대 팁 +30%' : (st.kind === 'timing' ? '최대 수당 +26% · 피로 −3' : '최대 수당 +26% · 기술 +0.2');
    return '<div class="v950-sum" id="v950sum">기본 일당 ' + won(st.job.pay || 0) + ' · ' + tail + '</div>';
  }
  function gameInnerHTML(st) {
    var stage = '', ctl = '';
    if (st.kind === 'serve') {
      stage = '<div class="v950-order" id="v950order"><div class="v950-order-k" id="v950orderk">ORDER · 1 / ' + st.n + '</div>' +
        '<div class="v950-order-n" id="v950ordern"></div>' +
        '<div class="v950-order-sub">손님이 기다려요 — 맞는 메뉴를 누르세요</div></div>';
      ctl = '<div class="v950-items">' + SERVE_ITEMS.map(function (it) {
        return '<button type="button" class="v950-item" data-v950-item="' + it.key + '" onclick="V950.pick(\'' + it.key + '\')">' +
          '<span class="em">' + it.em + '</span><b>' + it.nm + '</b></button>';
      }).join('') + '</div>';
    } else if (st.kind === 'timing') {
      stage = '<div class="v950-twrap"><div class="v950-rlab" id="v950rlab">ROUND 1 / 3</div>' +
        '<div class="v950-track" id="v950track"><div class="v950-zone good"></div><div class="v950-zone great"></div>' +
        '<div class="v950-needle" id="v950needle"></div></div>' +
        '<div class="v950-legend"><span class="g">GREAT · 금색 칸</span><span class="o">GOOD · 바깥 칸</span></div></div>';
      ctl = '<button type="button" class="v950-tap" id="v950tap" data-v950-tap="1" onclick="V950.tap()">지금!<small>금색 칸을 지날 때 탭 · SPACE</small></button>';
    } else {
      stage = '<div class="v950-itemcard" id="v950itemcard"><div class="v950-item-k" id="v950itemk">SORT · 1 / ' + st.n + '</div>' +
        '<div class="v950-item-n" id="v950itemn"></div></div>';
      var th = SORT_THEMES[st.theme] || SORT_THEMES.stock;
      ctl = '<div class="v950-two"><button type="button" class="l" data-v950-side="l" onclick="V950.sortSide(\'l\')">←<b>' + th.l + '</b></button>' +
        '<button type="button" class="r" data-v950-side="r" onclick="V950.sortSide(\'r\')"><b>' + th.r + '</b>→</button></div>';
    }
    return topHTML(st) + bannerHTML(st) + hudHTML(st) +
      '<div class="v950-stage" id="v950stage">' + stage + '<div class="v950-pop" id="v950pop"></div></div>' +
      '<div class="v950-pips" id="v950pips">' + pipsHTML(st) + '</div>' +
      '<div class="v950-ctl" id="v950ctl">' + ctl + '</div>' + sumHTML(st);
  }
  function hintInnerHTML(st) {
    var K = st.K, H = HINTS[st.kind];
    return topHTML(st) + bannerHTML(st) +
      '<div class="v950-hint" data-v950-hint="1" data-v950-hint-kind="' + st.kind + '">' +
      '<div class="k">처음 하는 알바 · ' + escH(K.nm) + '</div>' +
      '<h3>' + escH(H.title) + '</h3>' +
      '<ul>' + H.li.map(function (t, i) { return '<li><i>' + (i + 1) + '</i><span>' + escH(t) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="tip">' + escH(H.tip) + '</p>' +
      '<div class="bt"><button type="button" class="v950-btn gh" data-v950-hint-skip="1" onclick="V950.hintDone()">건너뛰기</button>' +
      '<button type="button" class="v950-btn" data-v950-hint-go="1" onclick="V950.hintDone()">시작</button></div></div>';
  }
  function sheetHTML(st, inner, cls) {
    return '<div class="overlay dark5"><div class="sheet v950mg' + (cls ? ' ' + cls : '') + '" id="v950sheet" data-v950-kind="' + st.kind + '" data-v950-job="' + escH(st.job.id) + '">' + inner + '</div></div>';
  }

  function closePrev() {
    var prev = V.job;
    V.job = null;
    if (!prev || prev.done) return;
    prev.done = true;
    if (prev.raf) { craf(prev.raf); prev.raf = 0; }
    clearTimers(prev);
  }
  function clearTimers(st) {
    for (var i = 0; i < st.timers.length; i++) clearTimeout(st.timers[i]);
    st.timers = [];
  }
  function later(st, fn, ms) {
    var id = setTimeout(function () {
      var i = st.timers.indexOf(id); if (i >= 0) st.timers.splice(i, 1);
      fn();
    }, ms);
    st.timers.push(id);
    return id;
  }
  function pop(st, text, cls) {
    var el = $('#v950pop'); if (!el) return;
    el.className = 'v950-pop ' + (cls || '');
    el.textContent = text;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }
  function updatePips(st) { var p = $('#v950pips'); if (p) p.innerHTML = pipsHTML(st); }
  function updateHud(st, el) {
    var bar = $('#v950bar');
    if (bar) {
      var left = st.limit ? cl(1 - el / st.limit, 0, 1) : 1;
      bar.style.width = (left * 100).toFixed(1) + '%';
      bar.className = left < 0.25 ? 'low' : '';
    }
    var c = $('#v950combo'); if (c) c.textContent = 'COMBO ×' + (st.combo || 0);
    var cnt = $('#v950count'); if (cnt) cnt.textContent = (st.idx || 0) + '/' + (st.n || 0);
  }
  function flashBtn(st, attr, val, cls) {
    var b = $('[' + attr + '="' + val + '"]', $('#v950ctl'));
    if (!b) return;
    b.classList.add(cls);
    later(st, function () { try { b.classList.remove(cls); } catch (e) { } }, 190);
  }

  /* ------------------------------------------------------------------ 7. 미니게임 열기 */
  function openJob(job, opts) {
    if (!job || !W.S || W.S.ended) return false;
    closePrev();
    opts = opts || {};
    var kind = kindOf(job);
    var st = {
      job: job, kind: kind, K: KIND[kind], mode: opts.mode || 'job', onDone: opts.onDone || null,
      scene: sceneOf(job), bg: bgOf(job), done: false, raf: 0, timers: [], phase: 'hint',
      n: 0, idx: 0, hits: 0, combo: 0, comboMax: 0, grades: [], limit: 0, t0: 0, waiting: false,
      order: '', orders: [], queue: [], theme: '', pos: 0, dir: 1, speed: 0.55, round: 0, roundStart: 0, lastTs: 0, streak: 0, maxStreak: 0
    };
    V.job = st;
    var d = ck();
    var needHint = !d.hint[kind] && st.mode !== 'adult';
    var ov = ovEl(); if (!ov) return false;
    if (needHint) {
      st.phase = 'hint';
      ov.innerHTML = sheetHTML(st, hintInnerHTML(st));
      ov.scrollTop = 0;
    } else {
      startGame(st);
    }
    return true;
  }
  V.openJob = openJob;

  function startGame(st) {
    if (!st || st.done) return;
    st.phase = 'play';
    st.t0 = nowMs(); st.lastTs = st.t0; st.roundStart = st.t0; st.pos = 0; st.dir = 1;
    if (st.kind === 'serve') {
      st.n = 6; st.limit = 7000; st.idx = 0; st.hits = 0; st.combo = 0; st.comboMax = 0; st.grades = [];
      st.orders = [];
      for (var i = 0; i < st.n; i++) st.orders.push(SERVE_ITEMS[Math.floor(Math.random() * SERVE_ITEMS.length)]);
      st.order = st.orders[0].key;
    } else if (st.kind === 'timing') {
      st.n = 3; st.limit = 0; st.round = 0; st.speed = 0.55; st.pos = 0; st.dir = 1; st.waiting = false; st.grades = [];
      st.streak = 0; st.maxStreak = 0;
    } else {
      st.theme = sortTheme(st.job);
      var th = SORT_THEMES[st.theme];
      st.n = 8; st.limit = 7000; st.idx = 0; st.hits = 0; st.combo = 0; st.comboMax = 0; st.grades = [];
      st.queue = th.items.slice(0, st.n).map(function (x) { return { em: x.em, nm: x.nm, t: x.t, s: x.s }; });
      for (var j = st.queue.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), tmp = st.queue[j]; st.queue[j] = st.queue[k]; st.queue[k] = tmp; }
    }
    var ov = ovEl(); if (!ov) return;
    ov.innerHTML = sheetHTML(st, gameInnerHTML(st));
    ov.scrollTop = 0;
    renderServeOrder(st); renderSortItem(st);
    st.t0 = nowMs(); st.lastTs = st.t0; st.roundStart = st.t0;
    if (st.kind === 'timing') renderTimingRound(st);
    st.raf = raf(loop);
  }

  function loop() {
    var st = V.job;
    if (!st || st.done || st.phase !== 'play') return;
    var now = nowMs(), el = now - st.t0;
    if (st.kind === 'timing') {
      if (!st.waiting) {
        var dt = Math.min(80, now - st.lastTs) / 1000; st.lastTs = now;
        st.pos += st.dir * dt * st.speed;
        if (st.pos >= 1) { st.pos = 1; st.dir = -1; }
        if (st.pos <= 0) { st.pos = 0; st.dir = 1; }
        var nd = $('#v950needle'); if (nd) nd.style.left = (st.pos * 100).toFixed(1) + '%';
        var bar = $('#v950bar'); if (bar) { var l = cl(1 - (now - st.roundStart) / 2200, 0, 1); bar.style.width = (l * 100).toFixed(1) + '%'; }
        if (now - st.roundStart >= 2200) { judgeTiming(st, 'miss'); }
      }
    } else {
      updateHud(st, el);
      if (el >= st.limit) { timeoutGame(st); return; }
    }
    st.raf = raf(loop);
  }

  function timeoutGame(st) {
    if (!st || st.done) return;
    if (st.kind === 'serve') {
      while (st.grades.length < st.n) st.grades.push('miss');
      finishGame(st, { hits: st.hits, n: st.n, comboMax: st.comboMax, usedMs: st.limit, limitMs: st.limit });
    } else if (st.kind === 'sort') {
      while (st.grades.length < st.n) st.grades.push('miss');
      finishGame(st, { hits: st.hits, n: st.n, comboMax: st.comboMax, usedMs: st.limit, limitMs: st.limit });
    }
  }

  /* ---- ① 주문·서빙 ---- */
  function renderServeOrder(st) {
    if (st.kind !== 'serve' || !st.orders.length) return;
    var it = null, cur = st.orders[Math.min(st.idx, st.n - 1)];
    for (var i = 0; i < SERVE_ITEMS.length; i++) if (SERVE_ITEMS[i].key === cur) it = SERVE_ITEMS[i];
    it = it || SERVE_ITEMS[0];
    st.order = it.key;
    var on = $('#v950ordern'); if (on) on.innerHTML = '<span class="em">' + it.em + '</span><b>' + it.nm + '</b><span class="q">1잔</span>';
    var ok = $('#v950orderk'); if (ok) ok.textContent = 'ORDER · ' + Math.min(st.idx + 1, st.n) + ' / ' + st.n;
    var oc = $('#v950count'); if (oc) oc.textContent = st.idx + '/' + st.n;
  }
  function pickServe(key) {
    var st = V.job;
    if (!st || st.done || st.phase !== 'play' || st.kind !== 'serve') return false;
    var ok = key === st.order;
    if (ok) {
      st.hits++; st.combo++; if (st.combo > st.comboMax) st.comboMax = st.combo;
      st.grades.push('perfect');
      pop(st, st.combo >= 3 ? 'PERFECT ×' + st.combo : 'ORDER OK!', 'perfect');
      sfx(st.combo >= 3 ? 'level' : 'coin'); buzz(ok && st.combo >= 3 ? 12 : 6);
      flashBtn(st, 'data-v950-item', key, 'ok');
    } else {
      st.combo = 0; st.grades.push('miss');
      pop(st, 'MISS', 'miss'); sfx('whoosh'); buzz(4);
      flashBtn(st, 'data-v950-item', key, 'bad');
    }
    st.idx++;
    updatePips(st);
    var cb = $('#v950combo'); if (cb) cb.textContent = 'COMBO ×' + st.combo;
    var cnt = $('#v950count'); if (cnt) cnt.textContent = Math.min(st.idx, st.n) + '/' + st.n;
    if (st.idx >= st.n) {
      finishGame(st, { hits: st.hits, n: st.n, comboMax: st.comboMax, usedMs: nowMs() - st.t0, limitMs: st.limit });
      return true;
    }
    renderServeOrder(st);
    return true;
  }
  V.pick = pickServe;

  /* ---- ② 타이밍 작업 ---- */
  function renderTimingRound(st) {
    var rl = $('#v950rlab'); if (rl) rl.textContent = 'ROUND ' + Math.min(st.round + 1, 3) + ' / 3';
    var nd = $('#v950needle'); if (nd) nd.style.left = (st.pos * 100).toFixed(1) + '%';
    var cnt = $('#v950count'); if (cnt) cnt.textContent = st.round + '/3';
  }
  function judgeTiming(st, forced) {
    if (!st || st.done || st.waiting) return;
    var g = forced || 'miss';
    if (!forced) {
      var d = Math.abs(st.pos - 0.5);
      g = d <= 0.055 ? 'great' : (d <= 0.12 ? 'good' : 'miss');
    }
    st.waiting = true;
    st.grades.push(g === 'great' ? 'perfect' : g);
    if (g === 'great') {
      st.streak++; if (st.streak > st.maxStreak) st.maxStreak = st.streak;
      pop(st, st.streak >= 2 ? 'GREAT ×' + st.streak : 'GREAT!', 'great');
      sfx(st.streak >= 2 ? 'level' : 'punch'); buzz(14);
    } else if (g === 'good') {
      st.streak = 0; pop(st, 'GOOD', 'good'); sfx('punch'); buzz(8);
    } else {
      st.streak = 0; pop(st, 'MISS', 'miss'); sfx('whoosh'); buzz(4);
    }
    updatePips(st);
    var cnt = $('#v950count'); if (cnt) cnt.textContent = (st.round + 1) + '/3';
    var tb = $('#v950tap'); if (tb) { tb.classList.add('flash'); later(st, function () { try { tb.classList.remove('flash'); } catch (e) { } }, 180); }
    later(st, function () { nextTimingRound(st); }, 430);
  }
  function nextTimingRound(st) {
    if (!st || st.done) return;
    st.round++;
    if (st.round >= 3) {
      finishGame(st, { greats: st.grades.filter(function (x) { return x === 'perfect'; }).length, goods: st.grades.filter(function (x) { return x === 'good'; }).length, maxStreak: st.maxStreak });
      return;
    }
    st.waiting = false;
    st.speed += 0.14;
    st.dir = (st.round % 2) ? -1 : 1;
    st.pos = st.dir > 0 ? 0 : 1;
    st.roundStart = nowMs(); st.lastTs = nowMs();
    var cb = $('#v950combo'); if (cb) cb.textContent = 'ROUND ' + (st.round + 1);
    renderTimingRound(st);
  }
  function tapTiming() {
    var st = V.job;
    if (!st || st.done || st.phase !== 'play' || st.kind !== 'timing' || st.waiting) return false;
    judgeTiming(st);
    return true;
  }
  V.tap = tapTiming;

  /* ---- ③ 분류·스피드 ---- */
  function renderSortItem(st) {
    if (st.kind !== 'sort' || !st.queue.length) return;
    var it = st.queue[Math.min(st.idx, st.n - 1)];
    var el = $('#v950itemn');
    if (el) el.innerHTML = it.t ? '<b class="q">' + escH(it.t) + '</b>' : '<span class="em">' + it.em + '</span><b>' + escH(it.nm) + '</b>';
    var k = $('#v950itemk'); if (k) k.textContent = 'SORT · ' + Math.min(st.idx + 1, st.n) + ' / ' + st.n;
    var c = $('#v950count'); if (c) c.textContent = st.idx + '/' + st.n;
  }
  function sortSide(side) {
    var st = V.job;
    if (!st || st.done || st.phase !== 'play' || st.kind !== 'sort' || st.waiting) return false;
    side = side === 'r' ? 'r' : 'l';
    var it = st.queue[Math.min(st.idx, st.n - 1)];
    var ok = it && side === it.s;
    if (ok) {
      st.hits++; st.combo++; if (st.combo > st.comboMax) st.comboMax = st.combo;
      st.grades.push('perfect');
      pop(st, st.combo >= 3 ? 'COMBO ×' + st.combo + '!' : 'OK!', 'perfect');
      sfx(st.combo >= 3 ? 'level' : 'coin'); buzz(st.combo >= 3 ? 12 : 6);
      flashBtn(st, 'data-v950-side', side, 'ok');
    } else {
      st.combo = 0; st.grades.push('miss');
      pop(st, 'MISS', 'miss'); sfx('whoosh'); buzz(4);
      flashBtn(st, 'data-v950-side', side, 'bad');
    }
    st.idx++;
    updatePips(st);
    var cb = $('#v950combo'); if (cb) cb.textContent = 'COMBO ×' + st.combo;
    var cnt = $('#v950count'); if (cnt) cnt.textContent = Math.min(st.idx, st.n) + '/' + st.n;
    if (st.idx >= st.n) {
      finishGame(st, { hits: st.hits, n: st.n, comboMax: st.comboMax, usedMs: nowMs() - st.t0, limitMs: st.limit });
      return true;
    }
    renderSortItem(st);
    return true;
  }
  V.sortSide = sortSide;

  /* ---- 첫 플레이 안내 ---- */
  function hintDone() {
    var st = V.job; if (!st || st.phase !== 'hint') return false;
    try { var d = ck(); d.hint[st.kind] = 1; saveNow(); } catch (e) { }
    sfx('tap');
    startGame(st);
    return true;
  }
  V.hintDone = hintDone;

  /* ---- 간편히 하기 · 빠른 마무리 ---- */
  function skipJob() {
    var st = V.job;
    if (!st || st.done) return false;
    finishGame(st, { skip: true });
    return true;
  }
  V.skipJob = skipJob;

  function autoJob() {
    var st = V.job;
    if (!st || st.done) return false;
    var m = mastery(st.kind);
    if (m.lv < 2) return false;
    var raw;
    if (st.kind === 'serve') raw = { hits: 4, n: 6, comboMax: 3, usedMs: 3500, limitMs: 7000 };
    else if (st.kind === 'timing') raw = { greats: 1, goods: 2, maxStreak: 1 };
    else raw = { hits: 5, n: 8, comboMax: 4, usedMs: 3500, limitMs: 7000 };
    finishGame(st, raw);
    return true;
  }
  V.autoJob = autoJob;

  /* ---- 끝: 결과 반영 ---- */
  function finishGame(st, raw) {
    if (!st || st.done) return;
    st.done = true; st.phase = 'done';
    if (st.raf) { craf(st.raf); st.raf = 0; }
    clearTimers(st);
    var job = st.job;
    var res = computeResult(job, raw);
    res.mode = st.mode;
    res.scene = st.scene;
    try { res.routeName = (W.V910 && V910.route) ? V910.route().n : ''; } catch (e) { res.routeName = ''; }

    if (st.mode === 'adult') {
      applyAdult(res);
    } else {
      applyJobJob(job, res);
    }
    V.last = res;

    var enc = null;
    if (st.mode !== 'adult') { try { enc = rollEncounter(job); } catch (e) { warn('encounter', e); enc = null; } }
    V._ctx = { res: res, st: st };
    if (enc) openEncounter(enc);
    else showReceipt(res, st);
  }
  V.finishGame = finishGame;

  function applyJobJob(job, res) {
    var D = W.V910;
    if (!job || !D || typeof D.doJob !== 'function') return false;
    try {
      if (!D.jobOpen(job) || apNow() < (job.ap || 2) || (W.S && W.S.injury > 0)) return false;
    } catch (e) { }
    res.mode = 'job';
    var pending = { id: job.id, pay: res.pay, fat: res.fat, mot: num(job.mot) + num(res.motAdd) };
    var _job = D.job;
    D.job = function (id, st2) {
      var jj = _job(id, st2);
      if (!jj || id !== job.id) return jj;
      var c = {}, k;
      for (k in jj) c[k] = jj[k];
      c.pay = pending.pay; c.fat = pending.fat; c.mot = pending.mot;
      return c;
    };
    try { D.doJob(job.id); } catch (e) { warn('doJob', e); } finally { D.job = _job; }

    /* 감각·멘탈 소폭 가산 (분류 잘했을 때) */
    try {
      if (res.stat && res.stat.tec > 0) W.S.stats.tec = cl(num(W.S.stats.tec) + res.stat.tec, 0, 100);
    } catch (e) { }

    /* 숙련도 기록 */
    try {
      var d = ck();
      var m0 = mastery(res.kind);
      d.m[res.kind].runs = num(d.m[res.kind].runs) + 1;
      d.m[res.kind].xp = num(d.m[res.kind].xp) + res.xpGain;
      var m1 = mastery(res.kind);
      res.afterLv = m1.lv; res.afterXp = m1.xp; res.masteryAfter = m1; res.lvUp = m1.lv > m0.lv;
    } catch (e) { warn('mastery', e); }

    /* v9.31 알바 레벨·거처·피버 보너스 (원본이 S.money 에 이미 더했다) */
    try {
      if (W.V931 && W.V931.lastJobBonus) {
        res.extra = num(W.V931.lastJobBonus.extra);
        res.jobLv = num(W.V931.lastJobBonus.lv);
      }
    } catch (e) { }
    res.moneyAfter = num(W.S.money);
    saveNow();
    return true;
  }

  function applyAdult(res) {
    try {
      var S = W.S;
      S.monthly.worked = S.months;
      S.ap = cl(apNow() - 2, 0, apMax());
      S.money = num(S.money) + res.pay;
      S.fatigue = cl(num(S.fatigue) + res.fat, 0, 100);
      S.motiv = cl(motivOfSafe() - 3 + num(res.motAdd), 0, 100);
      if (!S.trainCount) S.trainCount = {};
      S.trainCount.parttime = num(S.trainCount.parttime) + 1;
      if (res.stat && res.stat.tec > 0) S.stats.tec = cl(num(S.stats.tec) + res.stat.tec, 0, 100);
      var d = ck(); var m0 = mastery(res.kind);
      d.m[res.kind].runs = num(d.m[res.kind].runs) + 1;
      d.m[res.kind].xp = num(d.m[res.kind].xp) + res.xpGain;
      var m1 = mastery(res.kind);
      res.afterLv = m1.lv; res.afterXp = m1.xp; res.masteryAfter = m1; res.lvUp = m1.lv > m0.lv;
      res.moneyAfter = num(S.money);
      saveNow(); sfx('coin');
      toastNow('알바 · +' + won(res.pay) + ' · 피로 +' + res.fat, 'PART TIME');
    } catch (e) { warn('adult', e); }
  }
  function motivOfSafe() { try { return (typeof W.motivOf === 'function') ? W.motivOf() : num(W.S && W.S.motiv); } catch (e) { return num(W.S && W.S.motiv); } }

  /* ------------------------------------------------------------------ 8. 결과 영수증 */
  function gradeBadge(res) {
    if (res.skip) return '간편 처리 · 기본 일당';
    if (res.kind === 'timing') return res.label + ' · GREAT ' + res.greats + '/3' + (res.maxStreak >= 2 ? ' · 연속 ' + res.maxStreak : '');
    return res.label + ' ' + res.hits + '/' + res.n + (res.kind === 'sort' && res.comboMax >= 2 ? ' · 최대 콤보 ' + res.comboMax : '');
  }
  function bonusLabel(res) {
    if (res.kind === 'serve') return '팁';
    if (res.kind === 'timing') return '타이밍 수당';
    return '분류 수당';
  }
  function receiptHTML(res, st) {
    var job = res.job || {};
    var kind = res.kind, K = KIND[kind] || KIND.serve;
    var m = res.masteryAfter || mastery(kind);
    var xpPct = m.max ? 100 : Math.round(m.cur / Math.max(1, m.need) * 100);
    var gr = res.grade || 'good';
    var fatTxt = res.fatDelta < 0
      ? '+' + res.fat + ' <em>(−' + (-res.fatDelta) + ' 절약)</em>'
      : '+' + res.fat;
    var motBase = num(job.mot) + num(res.motAdd);
    var motTxt = (motBase > 0 ? '+' : '') + motBase;
    var h = '';
    h += '<div class="v950-rctop"><div class="v950-topl"><span class="v950-k">PAY SLIP · 영수증</span>' +
      '<span class="v950-mchip">숙련 Lv.' + res.afterLv + (m.pct ? ' · +' + m.pct + '%' : '') + '</span></div>' +
      '<button type="button" class="v950-quit" onclick="V950.closeReceipt()">닫기</button></div>';
    h += '<div class="v950-rcban"><img src="' + (BG[res.scene] || '') + '" alt=""><div class="v950-rcban-in">' +
      '<span class="v950-cat cat-' + kind + '">' + K.em + ' ' + K.nm + '</span>' +
      '<b>' + (job.em || '') + ' ' + escH(job.n || '') + '</b>' +
      '<small>' + escH(res.routeName || '') + ' · ' + escH(K.short) + ' 알바</small></div></div>';
    h += '<div class="v950-rc" data-v950-receipt="1" data-v950-grade="' + escH(gr) + '">' +
      '<div class="v950-rc-gr ' + escH(gr) + '"><b data-v950-badge="1">' + escH(gradeBadge(res)) + '</b>' +
      '<span>기본 일당 × 숙련 Lv.' + res.masteryLv + '</span></div>' +
      '<div class="v950-rc-rows">' +
      '<div class="rr"><span>기본 일당</span><b>' + won(res.base) + '</b></div>' +
      '<div class="rr bonus"><span>' + bonusLabel(res) + ' <i>' + res.bonusPct + '%</i></span><b data-v950-bonus="1">+' + won(res.bonus) + '</b></div>' +
      '<div class="rr bonus"><span>숙련도 보너스 <i>Lv.' + res.masteryLv + ' · +' + res.masteryPct + '%</i></span><b data-v950-mbonus="1">+' + won(res.masteryBonus) + '</b></div>' +
      (res.extra > 0 ? '<div class="rr bonus"><span>알바 레벨 보너스 <i>Lv.' + (res.jobLv || '') + '</i></span><b data-v950-extra="1">+' + won(res.extra) + '</b></div>' : '') +
      '<div class="rr total"><span>이번 알바 수입</span><b data-v950-pay="1">+' + won(res.pay + res.extra) + '</b></div>' +
      '<div class="rr"><span>피로</span><b class="dn" data-v950-fat="' + res.fat + '">' + fatTxt + '</b></div>' +
      '<div class="rr"><span>동기</span><b class="' + (motBase >= 0 ? 'up' : 'dn') + '">' + motTxt + '</b></div>' +
      (res.stat && res.stat.tec > 0 ? '<div class="rr"><span>감각</span><b class="up" data-v950-tec="' + res.stat.tec + '">기술 +' + res.stat.tec + '</b></div>' : '') +
      '<div class="rr soft"><span>가진 돈</span><b>' + won(res.moneyAfter != null ? res.moneyAfter : num(W.S && W.S.money)) + '</b></div>' +
      '</div>' +
      '<div class="v950-rc-xp" data-v950-xpbar="1"><div class="xcol"><span>' + K.em + ' ' + K.short + ' 숙련도</span>' +
      '<b class="lv">Lv.' + res.beforeLv + (res.lvUp ? ' <em>→ Lv.' + res.afterLv + '!</em>' : '') + '</b></div>' +
      '<div class="bar"><i style="width:' + xpPct + '%"></i></div>' +
      '<div class="xrow"><span>+' + res.xpGain + ' XP</span><span>' + (m.max ? 'MAX' : m.cur + ' / ' + m.need + ' XP') + '</span></div></div>';
    if (res.encounter) {
      var ec = res.encounter;
      h += '<div class="v950-rc-enc ' + (ec.accepted ? 'ok' : 'no') + '" data-v950-encchip="1"><b>' + escH(ec.name) + ' · ' + escH(ec.tier) + '급</b><span>' +
        (ec.accepted ? '연인 카드 획득 · 호감도 10' : '커피값 +1,000원 · 동기 +1') + '</span></div>';
    }
    h += '</div>';
    if (res.mode === 'adult') {
      h += '<button type="button" class="cta" style="margin-top:10px" onclick="V950.closeReceipt()">확인' + ic('arrow') + '</button>';
    } else {
      h += '<button type="button" class="cta" style="margin-top:10px" onclick="UI.afterAction()">다음 · AP ' + apNow() + ' / ' + apMax() + ic('arrow') + '</button>';
    }
    return h;
  }

  function showReceipt(res, st) {
    var ov = ovEl(); if (!ov) return;
    ov.innerHTML = '<div class="overlay dark5"><div class="sheet v950mg v950mg-rc" id="v950sheet" data-v950-receipt="1">' + receiptHTML(res, st) + '</div></div>';
    ov.scrollTop = 0;
    sfx(res.grade === 'miss' ? 'card' : 'level');
  }
  V.showReceipt = showReceipt;
  V.closeReceipt = function () {
    try { closeSheet(); } catch (e) { }
    try { if (W.UI && UI.afterAction) UI.afterAction(); else renderHome(); } catch (e) { }
  };

  /* ------------------------------------------------------------------ 9. 알바 중 인연 조우 */
  var ENC_CFG = { base: 0.18, first: 0.35, pity: 10, declineCash: 1000 };
  var TIER_W = { A: 1, B: 9, C: 25, D: 25, E: 22, F: 18 };
  var TIER_ORDER = ['A', 'B', 'C', 'D', 'E', 'F'];
  var TIER_ACC = { S: '#E8B84B', A: '#D9C2E8', B: '#9CC4F5', C: '#9BE0C4', D: '#C4B5A5', E: '#C99A6B', F: '#B58BE0' };
  V.ENC = ENC_CFG;

  function loverList() {
    try { return (W.V933DATA && W.V933DATA.lovers && W.V933DATA.lovers.items) || []; } catch (e) { return []; }
  }
  function ownedMap() {
    try { if (W.V933 && typeof V933.data === 'function') { var d = V933.data(); if (d && d.owned) return d.owned; } } catch (e) { }
    try { return (W.S && W.S.v933 && W.S.v933.owned) || {}; } catch (e) { return {}; }
  }
  function eligiblePool() {
    var owned = ownedMap();
    return loverList().filter(function (l) { return l && !l.fixed && l.tier !== 'S' && num(l.age) >= 19 && !owned[l.id]; });
  }
  V.eligiblePool = eligiblePool;

  function pickPartner(rnd) {
    var pool = eligiblePool();
    if (!pool.length) return null;
    var r = (typeof rnd === 'number') ? rnd : Math.random();
    var avail = [], total = 0;
    TIER_ORDER.forEach(function (t) {
      var has = false; for (var i = 0; i < pool.length; i++) if (pool[i].tier === t) { has = true; break; }
      if (has) { avail.push([t, TIER_W[t]]); total += TIER_W[t]; }
    });
    if (!avail.length || total <= 0) return pool[Math.floor(r * pool.length) % pool.length];
    var x = r * total, take = avail[0][0], acc = 0;
    for (var i = 0; i < avail.length; i++) { acc += avail[i][1]; if (x < acc) { take = avail[i][0]; break; } }
    var cand = pool.filter(function (l) { return l.tier === take; });
    var r2 = Math.random();
    return cand[Math.floor(r2 * cand.length) % cand.length] || pool[0];
  }
  V.pickPartner = pickPartner;

  function encChance() {
    if (!W.S || num(W.S.age) < 19) return 0;
    if (!eligiblePool().length) return 0;
    var d = ck();
    if (num(d.encNext)) return 1;
    if (num(d.encPity) >= ENC_CFG.pity - 1) return 1;
    return num(d.encTotal) > 0 ? ENC_CFG.base : ENC_CFG.first;
  }
  V.encChance = encChance;

  function rollEncounter(job) {
    if (!W.S || num(W.S.age) < 19) return null;
    var cand = pickPartner(); if (!cand) return null;
    var d = ck();
    var chance = encChance();
    var r = (V._nextRoll != null) ? V._nextRoll : Math.random();
    if (V._nextRoll != null) V._nextRoll = null;
    if (!(r < chance)) { d.encPity = num(d.encPity) + 1; saveNow(); return null; }
    d.encPity = 0; d.encTotal = num(d.encTotal) + 1; d.encNext = 0;
    var kind = kindOf(job);
    var enc = {
      partner: cand, kind: kind, lines: encounterLines(kind, cand), step: 0, resolved: false, accepted: null,
      resultText: '', jobId: job && job.id, jobName: job && job.n, jobEm: job && job.em, scene: sceneOf(job)
    };
    V.enc = enc;
    saveNow();
    return enc;
  }
  V.rollEncounter = rollEncounter;

  function batchim(w) {
    w = String(w || ''); if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return ((c - 0xAC00) % 28) > 0;
  }
  function withYeyo(name) { return String(name || '') + (batchim(name) ? '이에요' : '예요'); }
  function withRaseo(w) { return String(w || '') + (batchim(w) ? '이라서' : '라서'); }
  function encounterLines(kind, l) {
    var nm = l.name, jb = l.job || '아르바이트';
    var who = '저 ' + withYeyo(nm) + '. ';
    if (kind === 'serve') return [
      { who: 'narr', text: '점심 피크가 막 끝난 참이었다. 쟁반 끝이 기울어, 뜨거운 컵 하나가 바닥에 쏟아졌다.' },
      { who: 'them', text: '괜찮아요? 손 안 데었어요? … 잠깐만요, 제가 닦아 드릴게요.' },
      { who: 'me', text: '죄송해요… 오늘 첫날이라 손이 아직 안 익었네요.' },
      { who: 'them', text: who + '요즘 ' + withRaseo(jb) + ' 이 근처를 자주 지나다녀요. 다음엔 조심조심 들고 오세요.' }
    ];
    if (kind === 'timing') return [
      { who: 'narr', text: '늦은 밤, 마지막 상자를 옮기다 발이 미끄러졌다. 누군가 반대편을 얼른 받쳐 줬다.' },
      { who: 'them', text: '으앗, 위험해요! … 이거 혼자 들면 허리 나가요.' },
      { who: 'me', text: '아, 감사합니다… 거의 끝나서 한 번에 들려고 했어요.' },
      { who: 'them', text: who + '요즘 ' + withRaseo(jb) + ' 여기 자주 오게 돼요. 다음엔 꼭 같이 들어요.' }
    ];
    return [
      { who: 'narr', text: '정리하던 종이 뭉치가 발밑으로 쏟아졌다. 옆자리에서 누군가가 먼저 주워 건넨다.' },
      { who: 'them', text: '이거 순서대로 놓여야 하는 거 아니에요? … 제가 반은 주워 놨어요.' },
      { who: 'me', text: '으아, 감사합니다. 빨리 정리해야 하는데 손이 모자라네요.' },
      { who: 'them', text: who + '요즘 ' + withRaseo(jb) + ' 이 근처를 자주 지나다녀요. 다음엔 같이 정리해요.' }
    ];
  }
  function encChoices(kind, l) {
    var nm = l.name;
    if (kind === 'serve') return [
      { label: '커피 한 잔 대접할게요', sub: '이름을 물어보고 연락처를 주고받는다', accept: true },
      { label: '정리부터 마칠게요', sub: '고맙다고 인사만 하고 돌아선다', accept: false }
    ];
    if (kind === 'timing') return [
      { label: '그럼 다음엔 같이 들어요', sub: '이름을 물어보고 연락처를 주고받는다', accept: true },
      { label: '정리 마치고 갈게요', sub: '고맙다고 인사만 하고 돌아선다', accept: false }
    ];
    return [
      { label: '같이 정리해요, 이름이 뭐예요?', sub: '이름을 물어보고 연락처를 주고받는다', accept: true },
      { label: '정리 마치고 갈게요', sub: '고맙다고 인사만 하고 돌아선다', accept: false }
    ];
  }
  function tierLabel(t) { return String(t || '') + '급'; }
  function loverImg(l) {
    var base = 'assets/v933/';
    try { if (W.V933DATA && V933DATA.basePath) base = V933DATA.basePath; } catch (e) { }
    return mb(base + (l.file || ''));
  }
  function encInnerHTML(enc) {
    var l = enc.partner, K = KIND[enc.kind] || KIND.serve;
    var acc = TIER_ACC[l.tier] || '#c4b5a5';
    var h = '<div class="v950-top"><div class="v950-topl"><span class="v950-k">PART TIME · 알바 중 조우</span>' +
      '<span class="v950-mchip">' + K.em + ' ' + escH(K.nm) + '</span></div></div>';
    h += '<div class="v950-enc" data-v950-enc="1" data-v950-enc-id="' + escH(l.id) + '" data-v950-enc-tier="' + escH(l.tier) + '">';
    h += '<div class="v950-enc-card"><div class="v950-enc-ph"><img src="' + loverImg(l) + '" alt="' + escH(l.name) + '" data-v950-enc-img="1">' +
      '<span class="tier" style="--tc:' + acc + '">' + escH(tierLabel(l.tier)) + '</span></div>' +
      '<div class="v950-enc-info"><small>알바 중 조우 · ' + escH(K.nm) + '</small><b>' + escH(l.name) + '</b><span>' + escH(l.job || '') + '</span>' +
      '<p>' + escH(l.tagline || '') + '</p></div></div>';
    if (!enc.resolved) {
      var ln = enc.lines[Math.min(enc.step, enc.lines.length - 1)];
      var dots = '';
      for (var i = 0; i < enc.lines.length; i++) dots += '<i class="' + (i <= enc.step ? 'on' : '') + '"></i>';
      h += '<div class="v950-enc-box" data-v950-enc-box="1" onclick="V950.encTap()">' +
        '<div class="v950-enc-dots">' + dots + '</div>' +
        '<div class="v950-enc-line ' + escH(ln.who) + '">' +
        (ln.who === 'them' ? '<span class="who">' + escH(l.name) + '</span>' : (ln.who === 'me' ? '<span class="who">나</span>' : '<span class="who narr">그때</span>')) +
        '<p data-v950-enc-text="1">' + escH(ln.text) + '</p></div>';
      if (enc.step < enc.lines.length - 1) {
        h += '<div class="v950-enc-next">탭해서 계속 <b>›</b></div>';
      } else {
        var cs = encChoices(enc.kind, l);
        h += '<div class="v950-enc-choices">' + cs.map(function (c, i) {
          return '<button type="button" class="' + (c.accept ? 'hot' : '') + '" data-v950-choice="' + (c.accept ? 'accept' : 'decline') + '" onclick="event.stopPropagation();V950.encChoose(' + (c.accept ? 1 : 0) + ')">' +
            '<b>' + escH(c.label) + '</b><span>' + escH(c.sub) + '</span></button>';
        }).join('') + '</div>';
      }
      h += '</div>';
    } else {
      h += '<div class="v950-enc-box done" data-v950-enc-resolved="1"><div class="v950-enc-line narr"><p data-v950-enc-result="1">' + escH(enc.resultText) + '</p></div>' +
        (enc.accepted ? '<div class="v950-enc-gain ok" data-v950-enc-gain="card"><b>' + escH(l.name) + ' · ' + escH(tierLabel(l.tier)) + '</b><span>연인 카드 획득 · 호감도 10 · ' + escH(buffTxt(l)) + '</span></div>'
          : '<div class="v950-enc-gain no" data-v950-enc-gain="cash"><b>커피값 +1,000원 · 동기 +1</b><span>짧게 인사하고 돌아섰다</span></div>') +
        '<button type="button" class="v950-btn wide" data-v950-enc-done="1" onclick="V950.encDone()">확인</button></div>';
    }
    return h + '</div>';
  }
  function buffTxt(l) {
    try {
      if (W.V935 && typeof V935.calc === 'function') {
        var b = V935.calc(l.tier, 10);
        return '전 능력치 +' + b.stat + ' · 동기 +' + b.motiv + ' · 훈련 +' + b.train + '%';
      }
    } catch (e) { }
    return '등급 버프';
  }
  function openEncounter(enc) {
    V.enc = enc;
    var ov = ovEl(); if (!ov) return;
    ov.innerHTML = '<div class="overlay dark5"><div class="sheet v950mg v950mg-enc" id="v950sheet" data-v950-enc-sheet="1">' + encInnerHTML(enc) + '</div></div>';
    ov.scrollTop = 0;
    sfx('card');
  }
  V.openEncounter = openEncounter;

  function encTap() {
    var enc = V.enc; if (!enc || enc.resolved) return false;
    if (enc.step >= enc.lines.length - 1) return false;
    enc.step++;
    sfx('tap');
    var sh = $('#v950sheet'); if (sh) sh.innerHTML = encInnerHTML(enc);
    return true;
  }
  V.encTap = encTap;

  function encChoose(accept) {
    var enc = V.enc; if (!enc || enc.resolved) return false;
    enc.resolved = true; enc.accepted = !!accept;
    var l = enc.partner;
    if (accept) {
      var d = null;
      try { d = (W.V933 && typeof V933.data === 'function') ? V933.data() : null; } catch (e) { d = null; }
      if (!d) { try { if (!W.S.v933) W.S.v933 = {}; d = W.S.v933; } catch (e2) { d = null; } }
      if (d) {
        if (!d.owned || typeof d.owned !== 'object') d.owned = {};
        if (!d.owned[l.id]) {
          d.owned[l.id] = { n: 1, aff: 10, at: num(W.S.months) };
          enc.unlocked = true;
          /* 곁에 사람이 없고 19세 이상이면 바로 곁에 둔다 → v9.35 등급 버프가 실제로 켜진다 */
          try {
            if (num(W.S.age) >= 19 && !W.S.love && !W.S.married && !d.partner && (!W.V933 || !V933.romanceOk || V933.romanceOk(l))) {
              d.partner = l.id; enc.partnered = true;
            }
          } catch (e3) { }
        } else {
          enc.unlocked = false;
        }
      }
      enc.resultText = '“' + l.name + '”이 웃으며 이름을 적어 건넸다. 다음에 또 이 시간에 보자고 했다. 연인 카드가 손에 들어왔다.';
    } else {
      try {
        W.S.money = num(W.S.money) + ENC_CFG.declineCash;
        W.S.motiv = cl(motivOfSafe() + 1, 0, 100);
      } catch (e4) { }
      enc.resultText = '고맙다고 인사하자 “수고했어요” 하고 커피값 천 원을 쥐여 줬다. 짧지만 기분 좋은 밤이었다.';
    }
    try {
      var res = V._ctx && V._ctx.res;
      if (res) {
        res.encounter = { id: l.id, name: l.name, tier: l.tier, accepted: !!accept, resultText: enc.resultText, partnered: !!enc.partnered };
        res.moneyAfter = num(W.S.money);
      }
      if (W.S) saveNow();
    } catch (e5) { warn('encChoose', e5); }
    sfx(accept ? 'card' : 'coin');
    var sh = $('#v950sheet'); if (sh) sh.innerHTML = encInnerHTML(enc);
    return true;
  }
  V.encChoose = encChoose;

  function encDone() {
    var enc = V.enc; if (!enc || !enc.resolved) return false;
    V.enc = null;
    var ctx = V._ctx || {};
    if (ctx.res) showReceipt(ctx.res, ctx.st);
    return true;
  }
  V.encDone = encDone;

  /* 테스트·검증용 */
  V.forceEncounter = function () { var d = ck(); if (d) d.encNext = 1; return !!d; };
  V.setRoll = function (r) { V._nextRoll = (typeof r === 'number') ? r : 0; };
  V.state = function () { return W.S ? JSON.parse(JSON.stringify(W.S.v950 || {})) : null; };
  V.enc = null; V.last = null; V.job = null;

  /* ------------------------------------------------------------------ 10. 입구 덮어쓰기 */
  if (W.UI && typeof UI.v910Job === 'function' && !UI.v910Job.__v950) {
    var _v910Job = UI.v910Job;
    var v910Job950 = function (id) {
      var D = W.V910;
      var job = D && D.job ? D.job(id) : null;
      if (!job || !W.S || W.S.ended) return _v910Job.apply(this, arguments);
      if (!D.jobOpen(job) || apNow() < (job.ap || 2) || (W.S.injury || 0) > 0) return _v910Job.apply(this, arguments);
      openJob(job, { mode: 'job' });
      return undefined;
    };
    v910Job950.__v950 = true;
    UI.v910Job = v910Job950;
  }
  if (W.UI && typeof UI.v93Work === 'function' && !UI.v93Work.__v950) {
    var _v93Work = UI.v93Work;
    var v93Work950 = function () {
      if (!W.S || W.S.ended) return _v93Work.apply(this, arguments);
      if (apNow() < 2 || (W.S.monthly && W.S.monthly.worked === W.S.months) || (W.S.injury || 0) > 0) return _v93Work.apply(this, arguments);
      var D = W.V910;
      var js = D && D.route ? D.route().jobs : [];
      var job = null;
      for (var i = 0; i < js.length; i++) if (D.jobOpen(js[i]) && /conv|편의점|mart|마트/.test(js[i].id + js[i].n)) { job = js[i]; break; }
      if (!job) for (var j = 0; j < js.length; j++) if (D.jobOpen(js[j])) { job = js[j]; break; }
      if (!job) return _v93Work.apply(this, arguments);
      openJob(job, { mode: 'adult' });
      return undefined;
    };
    v93Work950.__v950 = true;
    UI.v93Work = v93Work950;
  }
  /* 옛 호출(V914.skipJob)도 지금 v950 판이 열려 있으면 v950 쪽으로 넘긴다 */
  if (W.V914 && typeof V914.skipJob === 'function' && !V914.skipJob.__v950) {
    var _skip914 = V914.skipJob;
    var skip914to950 = function () {
      if (V.job && !V.job.done) return skipJob();
      return _skip914.apply(this, arguments);
    };
    skip914to950.__v950 = true;
    V914.skipJob = skip914to950;
  }

  /* 키보드 */
  try {
    W.addEventListener('keydown', function (e) {
      var st = V.job;
      if (!st || st.done || st.phase !== 'play') return;
      var k = e.key || '';
      if (st.kind === 'timing') {
        if (k === ' ' || k === 'Enter') { e.preventDefault(); tapTiming(); }
      } else if (st.kind === 'sort') {
        if (k === 'ArrowLeft' || k === '1' || k === 'a' || k === 'A') { e.preventDefault(); sortSide('l'); }
        else if (k === 'ArrowRight' || k === '2' || k === 'd' || k === 'D') { e.preventDefault(); sortSide('r'); }
      } else if (st.kind === 'serve') {
        var idx = { '1': 0, '2': 1, '3': 2, '4': 3 }[k];
        if (idx != null) { e.preventDefault(); pickServe(SERVE_ITEMS[idx].key); }
      }
    }, false);
  } catch (e) { }

  V.open = function (id) {
    var D = W.V910; var job = D && D.job ? D.job(id) : null;
    if (!job) return false;
    return openJob(job, { mode: 'job' });
  };
})();
