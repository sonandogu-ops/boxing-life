/* ============================================================================
   v9.15 (Sprint 2) — 출생 특성  window.V99_TRAITS
   ----------------------------------------------------------------------------
   · 출생국(ISO3, S.birth.cc) → Tier A 12개국 소소한 초기 특성.
     Tier A 가 아닌 나라는 6권역(Tier B)으로 묶어 아주 조금만 준다.
   · 출생 시각(S.birth.t, HH:MM) → 새벽(00~05:59) · 주간(06~17:59) · 야간(18~23:59).
   · 이 파일은 값만 들고 있다. 세이브에는 아무것도 쓰지 않고, 효과는 index.html 의
     v915 레이어가 전역 함수를 감싸서(무파괴) 얹는다.
   · 구 세이브(birth === null)에서는 resolve() 가 null 을 돌려주고, 레이어는 아무 일도 하지 않는다.
   지키는 것: 메인 <script> 분할 없음 · BOX96 그대로 · 2D · 새 이미지 없음.
   ========================================================================== */
(function () {
  'use strict';
  if (window.V99_TRAITS) return;

  var T = window.V99_TRAITS = { ver: '9.15.0' };
  var STAT_KEYS = ['pow', 'spd', 'sta', 'tec', 'def'];
  var STAT_KO = { pow: '파워', spd: '스피드', sta: '체력', tec: '기술', def: '디펜스' };
  /* 포인트로 적는 효과(관장 신뢰 · 근성)와 비율(%)로 적는 효과를 따로 관리한다 —
     표기와 실제 적용이 어긋나지 않게 한 곳에서 만든다. */
  var POINT = [
    ['trust', '관장 신뢰'],
    ['motiv', '근성']
  ];
  var RATIO = [
    ['staEff', '스태미나 효율'],
    ['tecEff', '기술 효율'],
    ['prize', '파이트머니'],
    ['amaJudge', '아마 판정'],
    ['staRegen', '스태미나 회복'],
    ['sparFocus', '스파링 집중'],
    ['condEase', '컨디션 하락 완화']
  ];
  /* 값이 클수록 "더 줄어든다"는 뜻이라 표기는 -N% 로 바꿔 쓴다 */
  var CUT = [
    ['comboCost', '연타 소모'],
    ['cutStress', '계체 스트레스']
  ];

  function clampN(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* 빈 보정표 — 모든 칸을 항상 같은 모양으로 유지한다(합산할 때 편하다) */
  function zero() {
    var m = { stats: {} };
    STAT_KEYS.forEach(function (k) { m.stats[k] = 0; });
    POINT.forEach(function (r) { m[r[0]] = 0; });
    RATIO.forEach(function (r) { m[r[0]] = 0; });
    CUT.forEach(function (r) { m[r[0]] = 0; });
    m.roadFatigue = 0;                 /* 새벽형: 로드워크에서 줄어드는 피로(포인트) */
    return m;
  }
  T.zero = zero;

  function addInto(dst, src) {
    if (!src) return dst;
    STAT_KEYS.forEach(function (k) { if (src.stats && src.stats[k]) dst.stats[k] += src.stats[k]; });
    POINT.forEach(function (r) { if (src[r[0]]) dst[r[0]] += src[r[0]]; });
    RATIO.forEach(function (r) { if (src[r[0]]) dst[r[0]] += src[r[0]]; });
    CUT.forEach(function (r) { if (src[r[0]]) dst[r[0]] += src[r[0]]; });
    if (src.roadFatigue) dst.roadFatigue += src.roadFatigue;
    return dst;
  }

  function ent(name, title, o) {
    var m = addInto(zero(), o || {});
    return { name: name, title: title || '', m: m, line: lineOf(m) };
  }

  /* 보정표 → 사람이 읽는 한 줄 ("스태미나 효율 +2% · 체력 +1") */
  function lineOf(m) {
    var out = [];
    STAT_KEYS.forEach(function (k) {
      var v = m.stats[k] || 0;
      if (v) out.push(STAT_KO[k] + ' ' + (v > 0 ? '+' : '') + v);
    });
    POINT.forEach(function (r) {
      var v = m[r[0]] || 0;
      if (!v) return;
      out.push(r[1] + ' ' + (v > 0 ? '+' : '') + v);
    });
    RATIO.forEach(function (r) {
      var v = m[r[0]] || 0;
      if (!v) return;
      out.push(r[1] + ' ' + (v > 0 ? '+' : '-') + Math.round(Math.abs(v) * 100) + '%');
    });
    CUT.forEach(function (r) {
      var v = m[r[0]] || 0;
      if (!v) return;
      out.push(r[1] + ' ' + (v > 0 ? '-' : '+') + Math.round(Math.abs(v) * 100) + '%');
    });
    if (m.roadFatigue) out.push('로드워크 피로 ' + (m.roadFatigue > 0 ? '+' : '') + m.roadFatigue);
    return out.join(' · ');
  }
  T.lineOf = lineOf;

  /* ---------------- Tier A · 12개국 ---------------- */
  var A = {
    KOR: ent('대한민국', '관장님의 눈에 든 아이', { trust: 3 }),
    IND: ent('인도', '거리에서 기른 스태미나', { staEff: 0.02, stats: { sta: 1 } }),
    CHN: ent('중국', '기초 체력의 나라', { stats: { pow: 1, sta: 1 } }),
    NGA: ent('나이지리아', '타고난 폭발력', { stats: { pow: 1, spd: 1 } }),
    USA: ent('미국', '체계적인 기술 교실', { tecEff: 0.03, prize: 0.03 }),
    MEX: ent('멕시코', '링 위의 지구력', { staEff: 0.03, motiv: 1 }),
    PHL: ent('필리핀', '끊이지 않는 연타', { stats: { spd: 1 }, comboCost: 0.02 }),
    JPN: ent('일본', '정확한 기본기', { stats: { tec: 1, def: 1 }, cutStress: 0.03 }),
    GBR: ent('영국', '아마추어의 본고장', { stats: { spd: 1, tec: 1 } }),
    CUB: ent('쿠바', '아마 판정의 감각', { amaJudge: 0.02, stats: { tec: 1 } }),
    KAZ: ent('카자흐스탄', '파워의 나라', { stats: { pow: 2 } }),
    UZB: ent('우즈베키스탄', '단단한 몸', { stats: { pow: 1, sta: 1 } })
  };

  /* ---------------- Tier B · 6권역 ---------------- */
  var B = {
    EA: ent('동아시아·오세아니아', '기술의 기본기', { tecEff: 0.02 }),
    SA: ent('남아시아', '끈질긴 스태미나', { staRegen: 0.02 }),
    EU: ent('유럽', '단단한 디펜스', { stats: { def: 1 } }),
    AM: ent('아메리카', '주먹의 힘', { stats: { pow: 1 } }),
    MC: ent('중동·북아프리카', '더운 링의 체력', { stats: { sta: 1 } }),
    AF: ent('사하라 이남 아프리카', '빠른 발', { stats: { spd: 1 } })
  };

  /* ---------------- Tier A 가 아닌 108개국 → 권역 ----------------
     v9.9 출생 목록 120개국에서 Tier A 12개국을 뺀 나머지 전부. 새 나라가 목록에 붙으면
     resolve() 가 null 을 돌려주므로(특성 없음) 조용히 넘어간다 — 잘못된 특성을 주지 않는다. */
  var REGION_OF = {};
  function put(region, list) { list.split(' ').forEach(function (cc) { REGION_OF[cc] = region; }); }
  /* 동아시아 · 동남아 · 오세아니아 */
  put('EA', 'IDN VNM MMR THA MYS KHM PRK LAO TWN MNG SGP PNG AUS NZL');
  /* 남아시아 */
  put('SA', 'PAK BGD NPL LKA AFG');
  /* 유럽 · 중앙아시아 · 캅카스 */
  put('EU', 'RUS DEU FRA ITA ESP POL NLD BEL SWE CZE CHE AUT GRC DNK IRL NOR FIN TJK TKM KGZ AZE TUR');
  /* 중동 · 북아프리카 */
  put('MC', 'EGY SDN YEM IRN IRQ SAU SYR JOR ISR TUN LBY ARE LBN OMN KWT MRT DZA');
  /* 사하라 이남 아프리카 */
  put('AF', 'COD ETH TZA UGA KEN AGO MOZ ZAF NER MDG CIV CMR MLI GHA TCD SOM BFA ZMB MWI SEN ZWE GIN BEN BDI RWA SSD TGO SLE CAF COG LBR');
  /* 아메리카 */
  put('AM', 'BRA COL PER ARG VEN GTM CAN ECU BOL HTI HND DOM CHL PRY NIC SLV PAN CRI URY');

  /* ---------------- 출생 시각 3구간 ---------------- */
  var times = {
    dawn: { id: 'dawn', name: '새벽', range: '00:00~05:59', m: addInto(zero(), { roadFatigue: -1 }) },
    day: { id: 'day', name: '주간', range: '06:00~17:59', m: addInto(zero(), { condEase: 0.08 }) },
    night: { id: 'night', name: '야간', range: '18:00~23:59', m: addInto(zero(), { sparFocus: 0.02 }) }
  };
  times.dawn.line = '로드워크 피로 -1';
  times.day.line = '컨디션 하락 8% 완화';
  times.night.line = '스파링 집중 +2%';
  T.times = times;

  function bandOf(t) {
    var p = String(t || '').split(':');
    var h = parseInt(p[0], 10);
    if (isNaN(h)) return 'day';
    if (h < 6) return 'dawn';
    if (h < 18) return 'day';
    return 'night';
  }
  T.bandOf = bandOf;

  function entryOf(cc) {
    if (!cc) return null;
    if (A[cc]) return { tier: 'A', key: cc, e: A[cc] };
    var rg = REGION_OF[cc];
    if (rg && B[rg]) return { tier: 'B', key: rg, e: B[rg] };
    return null;
  }
  T.entryOf = entryOf;
  T.A = A; T.B = B; T.regionOf = REGION_OF;

  /* ---------------- 세이브의 출생값 → 보정표 ----------------
     birth 가 없으면(옛 BOX96 세이브) null. 이때 레이어는 아무 효과도 주지 않는다. */
  function resolve(birth) {
    if (!birth || typeof birth !== 'object' || !birth.cc) return null;
    var ce = entryOf(birth.cc);
    var band = bandOf(birth.t);
    var tm = times[band] || null;
    var m = zero();
    if (ce) addInto(m, ce.e.m);
    if (tm) addInto(m, tm.m);
    return {
      cc: birth.cc, tier: ce ? ce.tier : '', key: ce ? ce.key : '',
      country: ce ? ce.e : null, band: band, time: tm, m: m
    };
  }
  T.resolve = resolve;

  /* 머리말: "인도 · 새벽형" / 지도 카드처럼 좁은 곳에 쓰는 짧은 이름 */
  function short(birth) {
    var r = resolve(birth);
    if (!r) return '';
    var cn = r.country ? r.country.name : '기타 지역';
    return cn + ' · ' + (r.time ? r.time.name + '형' : '');
  }
  T.short = short;

  /* 한 줄: "인도 · 새벽형 — 스태미나 효율 +2% · 체력 +1 · 로드워크 피로 -1" */
  function describe(birth, extra) {
    var r = resolve(birth);
    if (!r) return '';
    var parts = [];
    if (r.country && r.country.line) parts.push(r.country.line);
    if (r.time && r.time.line) parts.push(r.time.line);
    if (extra) parts.push(extra);
    return short(birth) + (parts.length ? ' — ' + parts.join(' · ') : '');
  }
  T.describe = describe;

  /* ---------------- 새 게임 1회 가산 ----------------
     스탯 · 관장 신뢰 · 근성(동기부여)만 즉시 올린다. 나머지(효율·판정·머니)는 플레이 중에 계산. */
  function initial(st) {
    if (!st) return null;
    var r = resolve(st.birth);
    if (!r) return null;
    var m = r.m, said = [];
    STAT_KEYS.forEach(function (k) {
      var add = m.stats[k] || 0;
      if (!add) return;
      st.stats = st.stats || {};
      st.stats[k] = clampN((st.stats[k] || 0) + add, 1, 99);
      said.push(STAT_KO[k] + ' +' + add);
    });
    if (m.trust) {
      st.trust = clampN((st.trust || 0) + m.trust, 0, 100);
      said.push('관장 신뢰 +' + m.trust);
    }
    if (m.motiv) {
      var base = (typeof st.motiv === 'number') ? st.motiv : 65;
      st.motiv = clampN(base + m.motiv, 0, 100);
      said.push('근성 +' + m.motiv);
    }
    return { res: r, lines: said };
  }
  T.initial = initial;

  /* 목록 밖 나라(특성 없음)까지 포함해 지금 세이브에 걸린 보정표 */
  T.mods = function (birth) { var r = resolve(birth); return r ? r.m : zero(); };
})();
