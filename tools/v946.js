/* v9.46a — 스토리 모드 분리(5장 · 33스테이지) + 스토리 검수 결함·현실화 정리
   · 로비 우측 버튼 줄 / CH 띠 / 메뉴 → '스토리 모드'(전용 씬 v946story)
   · 달 흐름에서 스토리 자동 삽입 중단 (시즌 대회·계체·결산은 그대로)
   · 저장은 S.v946 = { v, mig, clear, paid, pick, lost, titles } 만 추가 (새 저장 키 0개)
   · 기존 플래그에서 진행도를 멱등 마이그레이션(기존 클리어는 보상 없음) · 보상은 1회만
   · 컷·사건은 스테이지에서 그 자리에서 실행 · 보스는 안내 카드 + 기존 대회·랭킹전 공용 플래그로 완료
   · 선택지 hint 출력 · 체육관 호칭(관장님 고정 → 박 관장님/최 코치님/오 감독님/강 관장님) ·
     내 체육관이 라이즈/강철이면 라이벌 체육관 이름 분기 · oldMan 3회 인사는 에피소드에서 이어서 */
(function () {
  'use strict';
  var W = window;
  if (W.__v946) return;
  W.__v946 = true;
  var V = W.V946 = W.V946 || { ver: '9.46a' };

  /* ------------------------------------------------------------------ 도우미 */
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function E(n) { return String(Math.round(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function wonE(n) { return '₩' + E(n); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { } }
  function say(msg, kind) { try { toast(String(msg), kind || 'STORY'); } catch (e) { } }
  function warn(w, e) { if (W.console) console.warn('[v946] ' + w, e); }
  function sv() { return W.S || null; }

  /* ------------------------------------------------------------------ 0. 동적 호칭 · 라이벌 체육관 */
  function coachCall() {
    try { var g = GYMS[S.gym] || GYMS.daeseong; return g.coach || g.title || '관장님'; } catch (e) { return '관장님'; }
  }
  var KEEP = ['라이즈 관장님', '강철 관장님', '한빛 관장님', '백호 관장님', '우리 관장님'];
  /* 관장님 고정 호칭 → 내 체육관 호칭 / 라이즈·강철 ↔ 내 체육관이 겹치면 라이벌 이름을 바꿔 부른다 */
  function dtxt(s) {
    s = String(s == null ? '' : s);
    if (!s || !sv()) return s;
    try {
      if (W.rivalGymName) {
        var sN = rivalGymName('seo'), yN = rivalGymName('yu'), sS = rivalGymShort('seo');
        if (sN !== RIVAL_GYM.seo) s = s.split('라이즈 복싱 클럽').join(sN).split('라이즈').join(sS);
        if (yN !== RIVAL_GYM.yu) s = s.split('강철 복싱 체육관').join(yN).split('강철 체육관').join(yN);
      }
      if (s.indexOf('관장님') >= 0) {
        var cc = coachCall();
        if (cc !== '관장님') {
          var k, t = s;
          for (k = 0; k < KEEP.length; k++) t = t.split(KEEP[k]).join('\u0001' + k + '\u0001');
          t = t.replace(/(박 관장님|강 관장님)|관장님/g, function (m, keep) { return keep ? keep : cc; });
          for (k = 0; k < KEEP.length; k++) t = t.split('\u0001' + k + '\u0001').join(KEEP[k]);
          s = t;
        }
      }
    } catch (e) { }
    return s;
  }
  V.dyn = dtxt;

  /* 화면에 뜬 글(관장님 고정 호칭·라이벌 체육관 이름)을 한 번 더 다듬는다 */
  function dynEl(el) {
    try {
      el = el || (W.OV || null); if (!el || !el.textContent) return;
      if (el.textContent.indexOf('관장님') < 0 && el.textContent.indexOf('라이즈') < 0 && el.textContent.indexOf('강철') < 0) return;
      var w = document.createTreeWalker(el, 4, null), n, arr = [];
      while ((n = w.nextNode())) arr.push(n);
      for (var i = 0; i < arr.length; i++) { var t = dtxt(arr[i].nodeValue); if (t !== arr[i].nodeValue) arr[i].nodeValue = t; }
    } catch (e) { }
  }

  /* 스토리 화면용 노드 사본 — 원본 데이터는 건드리지 않는다(새 인생이 다른 체육관이어도 글자가 안 섞임) */
  function viewChoice(c) {
    var o = { t: c && c.t };
    o.label = dtxt(String(c.label == null ? '' : c.label));
    if (c.note != null) o.note = dtxt(String(c.note));
    if (c.hint != null) o.hint = dtxt(String(c.hint));
    if (c.tag != null) o.tag = c.tag;
    if (typeof c.after === 'string') o.after = dtxt(c.after);
    else if (typeof c.after === 'function') {
      (function (f) { o.after = function () { return dtxt(String(f.apply(c, arguments))); }; })(c.after);
    }
    var ef = c.eff;
    o.eff = function () {
      var r = ef.apply(c, arguments);
      try { if (r && typeof r.text === 'string') r.text = dtxt(r.text); } catch (e) { }
      return r;
    };
    return o;
  }
  function viewNode(node) {
    if (!node || node.__v946view) return node;
    var o = {};
    try { for (var k in node) o[k] = node[k]; } catch (e) { }
    o.__v946view = 1;
    o.who = dtxt(String(node.who == null ? '' : node.who));
    o.title = dtxt(String(node.title == null ? '' : node.title));
    var tf = node.text;
    o.text = function () { return dtxt(String(typeof tf === 'function' ? tf.apply(node, arguments) : tf)); };
    var cs = [];
    try { cs = node.choices || []; } catch (e) { cs = []; }
    o.choices = Array.prototype.slice.call(cs).map(viewChoice);
    return o;
  }

  /* ------------------------------------------------------------------ 1. 장 · 스테이지 · 에피소드 데이터 */
  var CH = V.chapters = [
    { n: 1, t: '체육관 입문', short: '입문', sub: '체육관 문을 밀고 들어가 글러브를 빌린 날', title: '체육관 문을 연 아이' },
    { n: 2, t: '부모님의 허락', short: '허락', sub: '운동이 대회가 되려면 도장이 필요하다', title: '식탁 위의 도장' },
    { n: 3, t: '신인전과 라이벌', short: '신인전', sub: '처음으로 공식 링에 오르는 계절', title: '신인전의 링' },
    { n: 4, t: '지역에서 전국으로', short: '전국', sub: '이름이 도는 선수가 된다', title: '전국의 얼굴' },
    { n: 5, t: '성인 · 링 밖의 삶', short: '성인', sub: '월급과 월세, 그리고 같은 링', title: '링 위의 계절' }
  ];

  var ST = V.stages = [
    /* 1장 · 체육관 입문 */
    { id: '1-1', ch: 1, kind: 'cut', src: 'interview', r: { money: 10000, fans: 3 } },
    { id: '1-2', ch: 1, kind: 'cut', src: 'glove', r: { money: 10000, shards: 5 } },
    { id: '1-3', ch: 1, kind: 'event', src: 'firstSpar', r: { money: 15000, fans: 5 } },
    { id: '1-4', ch: 1, kind: 'event', src: 'c-mitt', r: { money: 10000, fans: 4 } },
    /* 2장 · 부모님의 허락 */
    { id: '2-1', ch: 2, kind: 'cut', src: 'permit', r: { money: 10000, shards: 3 } },
    { id: '2-2', ch: 2, kind: 'event', src: 'consent', r: { money: 5000 } },
    { id: '2-3', ch: 2, kind: 'cut', src: 'stamp', r: { money: 15000, fans: 4, shards: 5 } },
    { id: '2-4', ch: 2, kind: 'event', src: 'exam', r: { money: 15000 } },
    { id: '2-5', ch: 2, kind: 'event', src: 'growth', r: { money: 10000, fans: 3 } },
    /* 3장 · 신인전과 라이벌 */
    { id: '3-1', ch: 3, kind: 'cut', src: 'firstbout', need: '2-3', r: { money: 10000, fans: 5 } },
    { id: '3-2', ch: 3, kind: 'boss', title: '시·도 학생 신인 복싱대회', boss: { type: 'comp', level: 1, round: 1 }, rec: 18, sub: '보스 시합 · 1판 · 지역 신인 벨트', extra: '우승 상금 ₩10,000 · 지역 신인 벨트 · 타이틀 +1 · 카드 ‘지역 대회 우승’', r: { money: 20000, sp: 1, fans: 10, shards: 5 } },
    { id: '3-3', ch: 3, kind: 'event', src: 'v919-first', r: { money: 10000, fans: 3 } },
    { id: '3-4', ch: 3, kind: 'cut', src: 'rival', r: { money: 10000, shards: 3 } },
    { id: '3-5', ch: 3, kind: 'boss', title: '서도현 1차전', boss: { type: 'rival', rival: 'seo', n: 1 }, rec: 'x', sub: '보스 시합 · 라이벌 1차전', extra: '라이벌 상금(그 무대 상금 ×1.5) · 라이벌 전적 1승', r: { money: 15000, fans: 6 } },
    { id: '3-6', ch: 3, kind: 'event', src: 'seo-after', r: { money: 10000, fans: 4 } },
    /* 4장 · 지역에서 전국으로 */
    { id: '4-1', ch: 4, kind: 'cut', src: 'city', need: '3-2', r: { money: 20000, shards: 5 } },
    { id: '4-2', ch: 4, kind: 'cut', src: 'nation', r: { money: 20000, fans: 6 } },
    { id: '4-3', ch: 4, kind: 'boss', title: '소년체전 지역 선발전 준결승', boss: { type: 'comp', level: 2, round: 1 }, rec: 32, sub: '보스 시합 · 1판(준결승)', extra: '준결승 승리 상금 ₩20,000', r: { money: 15000, fans: 8 } },
    { id: '4-4', ch: 4, kind: 'boss', title: '소년체전 지역 선발전 결승', boss: { type: 'comp', level: 2, round: 2 }, rec: 32, sub: '보스 시합 · 결승', extra: '결승 승리 상금 ₩20,000 · 카드 ‘전국 제패’', r: { money: 25000, sp: 1, shards: 3 } },
    { id: '4-5', ch: 4, kind: 'boss', title: '서도현 2차전', boss: { type: 'rival', rival: 'seo', n: 2 }, rec: 'x', sub: '보스 시합 · 라이벌 2차전', extra: '라이벌 상금 ×1.5 · 2승을 거두면 유태건이 나선다', r: { money: 20000, fans: 8 } },
    { id: '4-6', ch: 4, kind: 'event', src: 'yu-meet', r: { money: 10000, shards: 3 } },
    { id: '4-7', ch: 4, kind: 'boss', title: '유태건 1차전', boss: { type: 'rival', rival: 'yu', n: 3 }, rec: 'x', sub: '보스 시합 · 라이벌 1차전', extra: '라이벌 상금 ×1.5', r: { money: 30000, fans: 10 } },
    { id: '4-8', ch: 4, kind: 'boss', title: '유태건 2차전', boss: { type: 'rival', rival: 'yu', n: 4 }, rec: 'x', sub: '보스 시합 · 라이벌 2차전', extra: '라이벌 상금 ×1.5', r: { money: 40000, fans: 12, shards: 5 } },
    { id: '4-9', ch: 4, kind: 'boss', title: '전국체전 지역 선발전 준결승', boss: { type: 'comp', level: 3, round: 1 }, rec: 46, sub: '보스 시합 · 1판(준결승)', extra: '준결승 승리 상금 ₩40,000', r: { money: 20000, fans: 10 } },
    { id: '4-10', ch: 4, kind: 'boss', title: '전국체전 지역 선발전 결승', boss: { type: 'comp', level: 3, round: 2 }, rec: 46, sub: '보스 시합 · 결승 · 프로 계약', extra: '결승 승리 상금 ₩40,000 · 프로 계약 · 카드 ‘전국 제패’', r: { money: 35000, sp: 1, shards: 5 } },
    { id: '4-11', ch: 4, kind: 'event', src: 'pro-eve', r: { money: 20000, fans: 5 } },
    { id: '4-12', ch: 4, kind: 'boss', title: '프로 데뷔전', boss: { type: 'comp', level: 4, round: 1 }, rec: 58, sub: '보스 시합 · 1판 · 프로 데뷔', extra: '데뷔전 승리 상금 ₩95,000 · 프로 데뷔', r: { money: 50000, sp: 2, fans: 15, shards: 5 } },
    /* 5장 · 성인 · 링 밖의 삶 */
    { id: '5-1', ch: 5, kind: 'event', src: 'title-eve', need: '4-12', adult: 1, r: { money: 30000, shards: 5 } },
    { id: '5-2', ch: 5, kind: 'boss', title: '한국 챔피언십 타이틀전', boss: { type: 'comp', level: 5, round: 1 }, rec: 70, sub: '보스 시합 · 1판 · 한국 챔피언 벨트', extra: '타이틀전 승리 상금 ₩160,000 · 한국 챔피언 벨트 · 카드 ‘챔피언’', r: { money: 60000, sp: 1, fans: 25, shards: 5 } },
    { id: '5-3', ch: 5, kind: 'boss', title: '동양 챔피언십 타이틀전', boss: { type: 'comp', level: 6, round: 1 }, rec: 80, sub: '보스 시합 · 1판 · 동양 챔피언 벨트', extra: '타이틀전 승리 상금 ₩260,000 · 동양 챔피언 벨트', r: { money: 100000, sp: 2, fans: 40, shards: 10 } },
    { id: '5-4', ch: 5, kind: 'event', src: 'world-eve', r: { money: 50000, fans: 10 } },
    { id: '5-5', ch: 5, kind: 'boss', title: '세계 챔피언십 타이틀전', boss: { type: 'comp', level: 7, round: 1 }, rec: 88, sub: '보스 시합 · 1판 · 세계 챔피언 벨트', extra: '타이틀전 승리 상금 ₩400,000 · 세계 챔피언 벨트', r: { money: 200000, sp: 2, fans: 60, shards: 10 } },
    { id: '5-6', ch: 5, kind: 'end', title: '링 위의 계절', r: {} }
  ];

  /* 조건 달성 시 열리는 에피소드 48편 — 장별로 나눠 접어 둔다 */
  var EP_CH = V.episodes = {
    1: ['m-taunt', 'm-rain', 'm-meal', 'm-gamble', 'm-bridge', 'oldMan', 'v919-bora-1', 'v919-seoa-1', 'v919-follow-co', 'v919-follow-rv', 'v919-follow-mt', 'v919-follow-lv'],
    2: ['dinner', 'teacher', 'lateFee', 'partTime', 'scholarship', 'call', 'hJudge', 'm-hustle', 'm-coach', 'm-suit', 'v97-allin', 'v97-night'],
    3: ['v919-rv-1', 'v919-rv-2', 'v919-bora-2', 'v919-seoa-2', 'heal-roof', 'heal-cat', 'heal-dinner', 'slump-night'],
    4: ['v919-rt-allin-1', 'v919-rt-allin-2', 'v919-rt-study-1', 'v919-rt-study-2', 'v919-rt-survive-1', 'v919-rt-survive-2', 'v919-rt-show-1', 'v919-rt-show-2', 'f-glove', 'v97-mic'],
    5: ['v919-rt-quiet-1', 'v919-rt-quiet-2', 'fatherGlove', 'injury-rehab', 'v97-exam', 'v97-solo']
  };

  function stageById(id) { for (var i = 0; i < ST.length; i++) if (ST[i].id === id) return ST[i]; return null; }
  function stageIndex(id) { for (var i = 0; i < ST.length; i++) if (ST[i].id === id) return i; return -1; }
  function prevStage(stg) { var i = stageIndex(stg.id); return i > 0 ? ST[i - 1] : null; }
  function findEvent(id) {
    var i;
    try { if (W.EVENTS) for (i = 0; i < EVENTS.length; i++) if (EVENTS[i] && EVENTS[i].id === id) return EVENTS[i]; } catch (e) { }
    try { if (W.V5_STORIES) for (i = 0; i < V5_STORIES.length; i++) if (V5_STORIES[i] && V5_STORIES[i].id === id) return V5_STORIES[i]; } catch (e) { }
    try { if (W.MICRO_EVENTS) for (i = 0; i < MICRO_EVENTS.length; i++) if (MICRO_EVENTS[i] && MICRO_EVENTS[i].id === id) return MICRO_EVENTS[i]; } catch (e) { }
    return null;
  }

  /* ------------------------------------------------------------------ 2. 저장 · 마이그레이션 */
  function blank() { return { v: 1, mig: 0, clear: {}, paid: {}, pick: {}, lost: {}, titles: [] }; }
  function lvWin(st, lv, round) {
    var fs = st.fights || [];
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i]; if (!f || num(f.level) !== lv || f.result !== '승') continue;
      var fin = /결승/.test(String(f.comp || ''));
      if (round === 2 ? fin : !fin) return true;
    }
    return false;
  }
  /* 기존 플래그만 읽는다(수정 없음) */
  function legacyDone(stg, st) {
    st = st || sv(); if (!st || !stg) return false;
    if (stg.kind === 'cut') {
      var c = st.v938 && st.v938.cut ? st.v938.cut[stg.src] : 0;
      return Math.abs(num(c)) >= 1;
    }
    if (stg.kind === 'event') {
      if (stg.src === 'consent') return !!(st.permission && ((st.story && st.story.consent) || (st.ev && st.ev.consent)));
      return !!((st.story && st.story[stg.src]) || (st.ev && st.ev[stg.src]));
    }
    if (stg.kind === 'boss') {
      var b = stg.boss;
      if (b.type === 'comp') {
        if (b.level === 1) return !!(st.flags && st.flags.cityChamp);
        if (b.level === 2) return lvWin(st, 2, b.round);
        if (b.level === 3) return !!(st.pro) || lvWin(st, 3, b.round);
        if (b.level === 4) return !!st.proDebutDone;
        if (b.level === 5) return num(st.korTitle) > 0;
        if (b.level === 6) return num(st.orientTitle) > 0;
        if (b.level === 7) return num(st.worldTitle) > 0;
      }
      if (b.type === 'rival') return num(st.rival && st.rival.wins) >= b.n;
      return false;
    }
    return false;
  }

  function ensure(st) {
    st = st || sv(); if (!st || typeof st !== 'object') return null;
    var v = st.v946;
    if (!v || typeof v !== 'object' || Array.isArray(v)) v = st.v946 = blank();
    if (typeof v.v !== 'number') v.v = 1;
    if (!v.clear || typeof v.clear !== 'object') v.clear = {};
    if (!v.paid || typeof v.paid !== 'object') v.paid = {};
    if (!v.pick || typeof v.pick !== 'object') v.pick = {};
    if (!v.lost || typeof v.lost !== 'object') v.lost = {};
    if (!Array.isArray(v.titles)) v.titles = [];
    if (typeof st.greetOldMan !== 'number' || !isFinite(st.greetOldMan)) st.greetOldMan = 0;
    if (!v.mig) {
      /* 옛 세이브(v9.38 이전)만: 컷 레거시(d.cut=-1)까지 읽을 수 있게 v938 상태를 만든다.
         새 인생(첫 달 전)은 v938 이 아직 없으므로 절대 만들지 않는다 — v938.cut 이 -1 로 깔리면 첫 면담·글러브를 건너뛰게 된다 */
      var pre38 = !st.v938 && (num(st.months) > 0 || (st.fights || []).length > 0 || !!st.permission || num(st.titles) > 0);
      if (pre38) { try { if (W.V938 && typeof V938.state === 'function') V938.state(st); } catch (e) { } }
      for (var i = 0; i < ST.length; i++) {
        var s = ST[i];
        if (s.kind === 'end') continue;
        if (legacyDone(s, st) && !v.clear[s.id]) { v.clear[s.id] = 1; v.paid[s.id] = 1; }
      }
      for (var j = 0; j < CH.length; j++) if (chDone(CH[j].n, st) && v.titles.indexOf(CH[j].title) < 0) v.titles.push(CH[j].title);
      v.mig = 1;
      if (st === W.S) saveNow();
    }
    return v;
  }
  V.ensure = ensure;
  V.legacy = legacyDone;

  var _ensure = W.ensureState;
  if (typeof _ensure === 'function' && !_ensure.__v946) {
    var ens946 = function (st) {
      var r = _ensure.apply(this, arguments);
      try { ensure(st || r || sv()); } catch (e) { warn('ensure', e); }
      return r;
    };
    ens946.__v946 = true;
    W.ensureState = ens946;
  }
  try { if (W.S) ensure(S); } catch (e) { }

  /* ------------------------------------------------------------------ 3. 진행도 · 보상 */
  function stageDone(stg, st) {
    st = st || sv(); if (!st || !stg) return false;
    var v = st.v946;
    if (v && v.clear && v.clear[stg.id]) return true;
    return legacyDone(stg, st);
  }
  function permitChosenLied(st) {
    st = st || sv(); if (!st) return false;
    var c = st.v938 && st.v938.cut ? num(st.v938.cut.permit) : 0;
    return c === 3 || (!!st.lied && !st.permission);
  }
  function unlocked(stg, st) {
    st = st || sv(); if (!st || !stg) return false;
    if (stg.id === '1-1') return true;
    if (stg.id === '2-2') return stageDone(stageById('2-1'), st) && permitChosenLied(st);
    if (stg.id === '2-3') return stageDone(stageById('2-2'), st) || !!st.permission;
    if (stg.id === '5-6') return stageDone(stageById('5-5'), st) || num(st.age) >= 27;
    if (stg.need) { if (!stageDone(stageById(stg.need), st)) return false; }
    else { var p = prevStage(stg); if (p && !stageDone(p, st)) return false; }
    if (stg.id === '5-1' && num(st.age) < 19) return false;
    return true;
  }
  function skipped(stg, st) {
    return stg.id === '2-2' && stageDone(stageById('2-1'), st) && !stageDone(stg, st) && !permitChosenLied(st);
  }
  function stageState(stg, st) {
    st = st || sv();
    if (stageDone(stg, st)) return 'done';
    if (skipped(stg, st)) return 'skip';
    if (!unlocked(stg, st)) return 'lock';
    return 'open';
  }
  V.state = stageState;
  function chDone(n, st) {
    for (var i = 0; i < ST.length; i++) {
      var s = ST[i]; if (s.ch !== n) continue;
      var k = stageState(s, st);
      if (k !== 'done' && k !== 'skip') return false;
    }
    return true;
  }
  function doneCount(st) {
    var n = 0;
    for (var i = 0; i < ST.length; i++) { var k = stageState(ST[i], st); if (k === 'done' || k === 'skip') n++; }
    return n;
  }
  function availCount() {
    if (!sv()) return 0;
    var n = 0;
    for (var i = 0; i < ST.length; i++) {
      var s = ST[i]; if (s.kind !== 'cut' && s.kind !== 'event') continue;
      if (stageState(s) === 'open') n++;
    }
    return n;
  }
  function curChDefault() {
    for (var c = 1; c <= CH.length; c++) if (!chDone(c)) return c - 1;
    return CH.length - 1;
  }

  function rText(stg) {
    var r = stg.r || {}, out = [];
    if (r.money) out.push(wonE(r.money));
    if (r.sp) out.push('SP +' + r.sp);
    if (r.fans) out.push('팬 +' + r.fans);
    if (r.shards) out.push('조각 +' + r.shards);
    return out.length ? out.join(' · ') : '칭호';
  }
  V.rewardText = rText;

  function grant(stg) {
    var v = ensure(stg && sv()); if (!v || v.paid[stg.id]) return null;
    var r = stg.r || {}, out = [];
    v.paid[stg.id] = 1;
    if (r.money) { S.money = num(S.money) + r.money; out.push(wonE(r.money)); }
    if (r.fans) { S.fans = cl(num(S.fans) + r.fans, 0, 99999); out.push('팬 +' + r.fans); }
    if (r.shards) {
      try { var d = W.V933 && V933.data ? V933.data() : (S.v933 || null); if (d) { d.shards = num(d.shards) + r.shards; out.push('조각 +' + r.shards); } } catch (e) { }
    }
    if (r.sp) {
      try {
        if (W.V922 && V922.api && typeof V922.api.grant === 'function') { V922.api.grant(r.sp, '스토리 ' + stg.id); out.push('SP +' + r.sp); }
        else { if (!S.v922) S.v922 = {}; S.v922.sp = num(S.v922.sp) + r.sp; out.push('SP +' + r.sp); }
      } catch (e) { }
    }
    saveNow();
    return out.length ? out : null;
  }
  V.grant = grant;

  function finishChapter(id, lines, st) {
    st = st || sv();
    var stg = stageById(id); if (!stg) return;
    var v = ensure(st); var ch = CH[stg.ch - 1];
    if (v && ch && chDone(stg.ch, st) && v.titles.indexOf(ch.title) < 0) {
      v.titles.push(ch.title);
      if (lines) lines.push('칭호 「' + ch.title + '」');
    }
  }

  /* 기존 플래그로 이미 깨진 스테이지(자유 육성의 대회·랭킹전·라이벌전 등)는 씬을 열 때 한 번만 정산 */
  function sync(notify) {
    var st = sv(); if (!st) return [];
    var v = ensure(st); if (!v) return [];
    var got = [], i;
    for (i = 0; i < ST.length; i++) {
      var s = ST[i]; if (s.kind === 'end') continue;
      if (!v.clear[s.id] && legacyDone(s, st)) v.clear[s.id] = 1;
      if (v.clear[s.id] && !v.paid[s.id] && notify) {
        var g = grant(s); if (g) got.push(titleOf(s) + ' · ' + g.join(' · '));
      }
    }
    for (i = 0; i < CH.length; i++) {
      if (chDone(CH[i].n, st) && v.titles.indexOf(CH[i].title) < 0) { v.titles.push(CH[i].title); if (notify) got.push('칭호 ' + CH[i].title); }
    }
    if (notify && got.length) saveNow();
    return got;
  }
  V.sync = sync;

  /* ------------------------------------------------------------------ 4. 스테이지 실행 */
  var _openCut = W.V938 && V938.openCut;
  if (typeof _openCut === 'function' && !_openCut.__v946) {
    var openCut946 = function (id, from) {
      var r = _openCut.apply(this, arguments);
      if (from === 'story' && r && V._cutPending) { V._cutFlow = V._cutPending; V._cutPending = null; }
      return r;
    };
    openCut946.__v946 = true;
    V938.openCut = openCut946;
  }
  var _cutEnd = W.UI && UI.v938CutEnd;
  if (typeof _cutEnd === 'function' && !_cutEnd.__v946) {
    var cutEnd946 = function () {
      var f = V._cutFlow; V._cutFlow = null; V._cutPending = null;
      var r = _cutEnd.apply(this, arguments);
      if (f) { try { afterCutStage(f.stage); } catch (e) { warn('cut', e); } }
      return r;
    };
    cutEnd946.__v946 = true;
    UI.v938CutEnd = cutEnd946;
  }
  var _chap = W.UI && UI.v93Chapters;
  if (typeof _chap === 'function' && !_chap.__v946) {
    var chap946 = function () {
      if (V._replay) { V._replay = 0; try { closeSheet(); } catch (e) { } V.open(); return; }
      return _chap.apply(this, arguments);
    };
    chap946.__v946 = true;
    UI.v93Chapters = chap946;
  }
  var _uics = W.UI && UI.closeSheet;
  if (typeof _uics === 'function' && !_uics.__v946) {
    var uics946 = function () {
      var cb = V._onClose; V._onClose = null;
      var r = _uics.apply(this, arguments);
      if (cb) { try { cb(); } catch (e) { warn('close', e); } }
      return r;
    };
    uics946.__v946 = true;
    UI.closeSheet = uics946;
  }

  function afterCutStage(id) {
    var stg = stageById(id); var v = ensure(sv()); if (!stg || !v) return;
    v.clear[id] = 1;
    var got = grant(stg) || [];
    finishChapter(id, got);
    saveNow();
    V.open();
    if (got.length) say('스토리 ' + id + ' ' + titleOf(stg) + ' · ' + got.join(' · '), 'STORY');
  }

  function addNote(t) {
    try {
      var sheet = $('.overlay .sheet'); if (!sheet) return;
      if ($('[data-v946-note]', sheet)) { $('[data-v946-note] span', sheet).textContent = t; return; }
      var d = document.createElement('div'); d.className = 'v946-note'; d.setAttribute('data-v946-note', '1');
      d.innerHTML = '<b>스토리</b><span></span>';
      $('span', d).textContent = t;
      var cta = sheet.querySelector('button.cta');
      if (cta && cta.parentNode === sheet) sheet.insertBefore(d, cta); else sheet.appendChild(d);
    } catch (e) { }
  }

  function afterStageEvent(id, node, i) {
    var stg = stageById(id); var v = ensure(sv()); if (!stg || !v) return;
    if (stg.src === 'consent' && !S.permission) {
      /* 관장님 신뢰 < 20 — 실제로 거절당했다. 완료로 세지 않고 다시 도전할 수 있게 되돌린다 */
      try { if (S.story) delete S.story.consent; if (S.ev) S.ev.consent = false; } catch (e) { }
      addNote('아직 도장은 받지 못했다 · 관장님 신뢰 20 이상이면 허락을 받는다');
      saveNow();
      V._onClose = function () { V.open(); };
      return;
    }
    v.clear[id] = 1;
    try { v.pick[id] = { i: i, l: String((node.choices[i] && node.choices[i].label) || '') }; } catch (e) { }
    var got = grant(stg) || [];
    finishChapter(id, got);
    saveNow();
    if (got.length) addNote('스토리 보상 · ' + got.join(' · '));
    V._onClose = function () { V.open(); };
  }

  function afterEpisode(id, node, i) {
    saveNow();
    if (id === 'oldMan') {
      var done = !!(S.ev && S.ev.oldManDone);
      addNote(done ? '숏 훅을 익혔다 · 히든 카드 ‘다리 밑 노인’을 받았다'
        : '관장님께 인사를 ' + num(S.greetOldMan) + '번 했어요 · 세 번 하면 배울 게 있어요');
    }
    V._onClose = function () { V.open(); };
  }

  var _choose = W.chooseV5;
  if (typeof _choose === 'function' && !_choose.__v946) {
    var choose946 = function (i) {
      var node = W.G2 && G2.storyNode;
      var st = V._evPending, ep = V._epPending;
      V._evPending = null; V._epPending = null;
      var r = _choose.apply(this, arguments);
      try { dynEl(); } catch (e) { }
      try {
        if (st && node) afterStageEvent(st, node, i);
        else if (ep) afterEpisode(ep, node, i);
      } catch (e) { warn('choose', e); }
      return r;
    };
    choose946.__v946 = true;
    W.chooseV5 = choose946;
    if (W.UI) UI.chooseV5 = choose946;
  }

  var _show = W.showStoryV5;
  if (typeof _show === 'function' && !_show.__v946) {
    var show946 = function (node) {
      var v = node && typeof node === 'object' ? viewNode(node) : node;
      var r = _show.apply(this, [v].concat(Array.prototype.slice.call(arguments, 1)));
      try { dynEl(); } catch (e) { }
      return r;
    };
    show946.__v946 = true;
    W.showStoryV5 = show946;
    if (W.UI && UI.showStoryV5) UI.showStoryV5 = show946;
  }

  function epAvail(id) {
    var ev = findEvent(id); if (!ev) return false;
    try {
      if (id.indexOf('m-') === 0) {
        var last = (S.evSeq || {})[id];
        if (last !== undefined && (num(S.seasonNo) - last) < (ev.cool || 5)) return false;
      }
      return !!ev.cond();
    } catch (e) { return false; }
  }
  V.epAvail = epAvail;

  V.ep = function (id) {
    if (!sv() || S.ended) return false;
    ensure(S);
    if (!epAvail(id)) { say(epHint(id), 'STORY'); return false; }
    if (id === 'oldMan' && typeof S.greetOldMan !== 'number') S.greetOldMan = 0;
    V._epPending = id;
    showEvent(id);
    return true;
  };

  V.replayCut = function (src) {
    if (!W.V938) return false;
    V._replay = 1;
    var ok = V938.openCut(src, 'replay');
    if (!ok) V._replay = 0;
    return ok;
  };

  V.tap = function (id) {
    if (!sv() || S.ended) return false;
    var stg = stageById(id); if (!stg) return false;
    ensure(S);
    if (stg.kind === 'end') { V.endCard(id); return true; }
    if (stg.kind === 'boss') return false;
    var st = stageState(stg);
    if (st === 'lock') { say(lockHint(stg), 'STORY'); return false; }
    if (st === 'skip') return false;
    if (stg.kind === 'cut') {
      if (stageDone(stg)) return V.replayCut(stg.src);
      V._cutPending = { stage: id };
      var ok = V938.openCut(stg.src, 'story');
      if (!ok) { V._cutPending = null; say('지금은 열 수 없는 장면이에요', 'STORY'); }
      return ok;
    }
    if (stageDone(stg)) { V.review(id); return true; }
    V._evPending = id;
    if (stg.src === 'oldMan' && typeof S.greetOldMan !== 'number') S.greetOldMan = 0;
    showEvent(stg.src);
    return true;
  };

  V.review = function (id) {
    var stg = stageById(id); if (!stg || !sv()) return;
    ensure(S);
    var v = S.v946, p = v.pick && v.pick[id];
    var line = '';
    try { if (p && typeof p.i === 'number' && W.V919 && typeof V919.afterFor === 'function') line = V919.afterFor(stg.src, p.i) || ''; } catch (e) { }
    var html = '<div class="kicker-sm">STORY · ' + esc(id) + '</div><h3>' + esc(titleOf(stg)) + '</h3>' +
      '<div class="v946-rv">' +
      '<div class="row"><span>내 대답</span><b>' + esc(p && p.l ? dtxt(p.l) : '이미 지나간 이야기예요') + '</b></div>' +
      (line ? '<div class="row"><span>그 뒤</span><b>' + esc(dtxt(line)) + '</b></div>' : '') +
      '<div class="row"><span>보상</span><b>' + esc(rText(stg)) + (v.paid[id] ? ' · 받음' : '') + '</b></div>' +
      '</div><button class="cta" onclick="UI.closeSheet()">닫기' + icon('arrow') + '</button>';
    showSheetDark(html);
    V._onClose = function () { V.open(); };
    sfx('card');
  };

  V.endCard = function (id) {
    if (!sv()) return;
    var v = ensure(S);
    if (stageDone(stageById(id))) { say('이미 지나온 계절이에요', 'STORY'); return; }
    v.clear[id] = 1;
    var lines = [];
    finishChapter(id, lines);
    saveNow();
    var recap = ''; try { recap = v93Recap(); } catch (e) { }
    var html = '<div class="kicker-sm">ENDING · ' + esc(S.age) + '세</div><h3>링 위의 계절</h3>' +
      '<div class="body" style="color:#e6edf3;font-size:14px;line-height:1.8">' + esc('세계 타이틀까지 지나온 링. 벨트를 내려놓는 날에도, 발은 아직 계단을 오르는 법을 기억하고 있다.\n\n' + recap) + '</div>' +
      '<div class="v946-rv"><div class="row"><span>칭호</span><b>' + esc(CH[4].title) + '</b></div></div>' +
      '<div class="v946-bnote">스물일곱 살이 되면 은퇴 크레딧과 함께 이 이야기가 마무리돼요.</div>' +
      '<button class="cta" onclick="UI.closeSheet()">계속' + icon('arrow') + '</button>';
    showSheetDark(html);
    V._onClose = function () { V.open(); };
    sfx('win');
  };

  /* ------------------------------------------------------------------ 5. 글자 · 힌트 */
  function titleOf(stg) {
    if (!stg) return '';
    if (stg.title) return dtxt(stg.title);
    if (stg.kind === 'cut') { try { return dtxt(V938.CUTS[stg.src].title); } catch (e) { return stg.src; } }
    var ev = findEvent(stg.src);
    return dtxt(ev && ev.title ? ev.title : (stg.src || ''));
  }
  V.titleOf = titleOf;
  function lockHint(stg) {
    if (stg.id === '2-2') return '2-1에서 ‘몰래 준비하기’를 고른 경우에만 열려요';
    if (stg.id === '2-3') return '부모님 동의서에 도장이 필요해요 · 2-2 대회 신청서에서 허락을 받아요';
    if (stg.id === '5-1') return '4-12 프로 데뷔전을 깨고, 성인(19세)이 되면 열려요';
    if (stg.id === '5-6') return '5-5 세계 챔피언십 타이틀전을 깨거나 스물일곱 살이 되면 열려요';
    if (stg.need) { var n = stageById(stg.need); var nm = n ? n.id + ' ' + titleOf(n) : '앞 스테이지'; return (typeof josa === 'function' ? josa(nm, '을', '를') : nm + '을') + ' 먼저 깨요'; }
    var p = prevStage(stg); var pm = p ? p.id + ' ' + titleOf(p) : '앞 스테이지';
    return (typeof josa === 'function' ? josa(pm, '을', '를') : pm + '을') + ' 먼저 깨요';
  }
  function epHint(id) {
    var why = '';
    try { if (W.V93_GATE && V93_GATE[id] && V93_GATE[id].why) why = V93_GATE[id].why; } catch (e) { }
    if (!why) {
      var ev = findEvent(id);
      why = ev && ev.cool ? '다음 이야기가 ' + ev.cool + '시즌 뒤에 열려요' : '아직 열리지 않은 이야기예요';
    }
    return dtxt(why);
  }
  V.epHint = epHint;

  /* ------------------------------------------------------------------ 6. 화면 */
  function baseR(level) { return level === 1 ? 18 : (level === 2 ? 32 : (level === 3 ? 46 : (level === 4 ? 58 : (level === 5 ? 70 : (level === 6 ? 80 : 88))))); }
  function odds(stg, myR) {
    var b = stg.boss;
    if (b.type === 'comp') {
      var base = baseR(b.level);
      var opp = cl(base + 0.4 * (myR - base), base * 0.8, base * 1.15);
      return { opp: opp, pct: cl(Math.round(50 + (myR - opp) * 2.6), 5, 95) };
    }
    var c = Math.max(myR * 1.06, 20);
    return { opp: c, pct: cl(Math.round(50 + (myR - c) * 2.6), 5, 95) };
  }
  function bossNote(stg) {
    var b = stg.boss;
    if (b.type === 'rival') return '시즌 대회의 마지막 판에 이 라이벌이 나서요. 이기면 라이벌 전적이 올라가요.';
    if (b.level === 1) return '자유 육성에서 3개월마다 열리는 시즌 대회(시·도 학생 신인전)에서 이 무대에 오르면 함께 깨져요.';
    if (b.level === 2) return b.round === 1 ? '유스 시즌 대회 ‘소년체전 지역 선발전’의 준결승에서 이겨요.' : '소년체전 지역 선발전 준결승을 이기면 결승이 열려요.';
    if (b.level === 3) return b.round === 1 ? '유스 시즌 대회 ‘전국체전 지역 선발전’의 준결승에서 이겨요.' : '전국체전 지역 선발전 준결승을 이기면 결승이 열려요.';
    if (b.level === 4) return '프로 계약 뒤 시즌 대회 프로 데뷔전(또는 성인 시합)에서 이 무대가 열려요.';
    return '프로 데뷔 후 랭킹전 타이틀전(1 AP · 월 1회)이나 시즌 대회에서 이 무대가 열려요.';
  }
  /* ---- v9.46b 스토리 보드: 다크 우드×브라스 · 배지 탭 · 장 배너 · 노드 타임라인 · 다음 보스전 ---- */
  var CBG = ['assets/gym-interior.jpg', 'assets/p2/bg-dining.webp', 'assets/stage.jpg', 'assets/v940/arena-bg-v940.webp', 'assets/arena-world.webp'];
  var ICO = {
    chk: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.6l3.1 3 6.5-7"/></svg>',
    lock: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.2" y="7" width="9.6" height="7.2" rx="1.8"/><path d="M5.4 7V5.2a2.6 2.6 0 0 1 5.2 0V7" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>',
    play: '<svg viewBox="0 0 16 16"><path d="M4.6 2.9l8.8 5.1-8.8 5.1z" fill="currentColor"/></svg>',
    cut: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="2.4" y="3.4" width="11.2" height="9.2" rx="1.8"/><path d="M6.8 5.8l3.7 2.2-3.7 2.2z" fill="currentColor" stroke="none"/></svg>',
    evt: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M8 2.2l6.2 10.6H1.8z"/><path d="M8 6.4v3" stroke-linecap="round"/><circle cx="8" cy="11.2" r="0.8" fill="currentColor" stroke="none"/></svg>',
    coin: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.8" fill="#f0bf55" stroke="#8a5718" stroke-width="1.2"/><circle cx="8" cy="8" r="4.4" fill="none" stroke="#fff0c2" stroke-width="1.1" opacity=".85"/><path d="M4.9 4.6a4.6 4.6 0 0 1 2.4-1" fill="none" stroke="#fff8e0" stroke-width="1.1" stroke-linecap="round" opacity=".9"/></svg>',
    fan: '<svg viewBox="0 0 16 16"><path d="M2.6 6.3h2.2L11.4 3v10L4.8 9.7H2.6z" fill="#f5a57f" stroke="#c2552c" stroke-width="1.2" stroke-linejoin="round"/><path d="M5.2 9.9l.8 3.3h1.6l-.8-3.2" fill="#f5a57f" stroke="#c2552c" stroke-width="1.2" stroke-linejoin="round"/><path d="M12.8 6.2c.7.5 1.1 1.1 1.1 1.8s-.4 1.3-1.1 1.8" fill="none" stroke="#c2552c" stroke-width="1.2" stroke-linecap="round"/></svg>',
    shard: '<svg viewBox="0 0 16 16"><path d="M8 1.7l3.5 4.5L8 14.3 4.5 6.2z" fill="#b692e2" stroke="#5e3f96" stroke-width="1.2" stroke-linejoin="round"/><path d="M4.7 6.2h6.6M8 1.9v12.2" stroke="#ecdcff" stroke-width=".9" fill="none"/></svg>',
    book: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8 3.6C6.6 2.5 4.4 2.3 2.6 2.8v9.6c1.8-.5 4-.3 5.4.8 1.4-1.1 3.6-1.3 5.4-.8V2.8C11.6 2.3 9.4 2.5 8 3.6z"/><path d="M8 3.6v9.6"/></svg>',
    cup: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 2.6h6v3a3 3 0 0 1-6 0z"/><path d="M5 3.8H3.2a2.1 2.1 0 0 0 2.1 2.6M11 3.8h1.8a2.1 2.1 0 0 1-2.1 2.6"/><path d="M8 8.7v2.5M5.7 13.4h4.6"/></svg>',
    shield: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M8 1.8l5.2 1.9v4.1c0 3-2 5.3-5.2 6.4-3.2-1.1-5.2-3.4-5.2-6.4V3.7z"/><path d="M8 5.1v3.4"/><circle cx="8" cy="10.8" r="0.7" fill="currentColor" stroke="none"/></svg>',
    star: '<svg viewBox="0 0 16 16"><path d="M8 1.6l1.95 4.1 4.45.55-3.3 3.05.88 4.4L8 11.52 4.02 13.7l.88-4.4L1.6 6.25l4.45-.55z" fill="currentColor"/></svg>',
    menu: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 4.5h10M3 8h10M3 11.5h6"/></svg>',
    chev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>'
  };
  function coachSrc() { try { return gymCoachImg(S.gym); } catch (e) { return 'assets/coach-npc.webp'; } }
  function parSrc(role) {
    var r = 'east';
    try { r = (W.P2 && P2.region && P2.region()) || 'east'; } catch (e) { }
    return 'assets/p2/npc-' + role + (r === 'east' ? '' : r === 'west' ? '-west' : '-warm') + '.webp';
  }
  function pfsHTML(stg) {
    if (stg.kind !== 'cut') return '<span class="v946-pfs"><span class="v946-seal">' + (stg.kind === 'end' ? ICO.star : ICO.evt) + '</span></span>';
    if (stg.src === 'permit') return '<span class="v946-pfs"><span class="v946-dual"><span class="pf a"><img src="' + parSrc('mom') + '" alt=""></span><span class="pf b"><img src="' + parSrc('dad') + '" alt=""></span></span></span>';
    var src = stg.src === 'rival' ? 'assets/rival-a.png' : stg.src === 'glove' ? 'assets/intro-gloves.jpg' : coachSrc();
    return '<span class="v946-pfs"><span class="v946-pf' + (stg.src === 'glove' ? ' g' : (stg.src === 'rival' || stg.src === 'permit' ? '' : ' c')) + '"><img src="' + src + '" alt=""></span></span>';
  }
  function chipsHTML(r) {
    var o = '';
    if (r.money) o += '<span class="v946-chip">' + ICO.coin + wonE(r.money) + '</span>';
    if (r.fans) o += '<span class="v946-chip">' + ICO.fan + '팬 +' + r.fans + '</span>';
    if (r.shards) o += '<span class="v946-chip">' + ICO.shard + '조각 +' + r.shards + '</span>';
    return o;
  }
  function nodeHTML(st, boss) {
    if (st === 'done') return '<span class="v946-nd' + (boss ? ' boss' : '') + ' done">' + ICO.chk + '</span>';
    if (st === 'open') return '<span class="v946-nd now">' + ICO.play + '</span>';
    if (st === 'skip') return '<span class="v946-nd skip">–</span>';
    return '<span class="v946-nd' + (boss ? ' boss' : '') + ' lock">' + (boss ? ICO.star : ICO.lock) + '</span>';
  }

  function stageRow(stg) {
    var st = stageState(stg), isCut = stg.kind === 'cut', isEnd = stg.kind === 'end';
    var title = titleOf(stg), r = stg.r || {};
    var badge = isEnd ? '<span class="v946-bd now">' + ICO.star + '엔딩</span>' : isCut ? '<span class="v946-bd cut">' + ICO.cut + '컷</span>' : '<span class="v946-bd evt">' + ICO.evt + '사건</span>';
    var now = st === 'open' ? '<span class="v946-bd now">' + ICO.play + '지금</span>' : '';
    var act, cls, oc = '';
    if (st === 'done') { act = isEnd ? '✓ 봄' : isCut ? '다시 보기' : '내 대답'; cls = isCut || isEnd ? 'wood' : 'coral'; oc = ' onclick="V946.tap(\'' + stg.id + '\')"'; }
    else if (st === 'open') { act = isEnd ? '보기' : '시작'; cls = 'brass'; oc = ' onclick="V946.tap(\'' + stg.id + '\')"'; }
    else if (st === 'skip') { act = '지나감'; cls = 'off'; }
    else { act = '잠김'; cls = 'off'; }
    var sub = '';
    if (st === 'lock') sub = '<span class="v946-sub">' + esc(lockHint(stg)) + '</span>';
    else if (st === 'skip') sub = '<span class="v946-sub">이번 생은 허락을 받아 지나갔어요</span>';
    else if (isEnd) sub = '<span class="v946-sub">' + esc(st === 'done' ? '칭호 「' + CH[4].title + '」' : '5-5를 깨면 열려요 · 칭호 「' + CH[4].title + '」') + '</span>';
    var rw = isEnd ? '' : '<div class="v946-rw">' + chipsHTML(r) + '</div>';
    return '<div class="v946-st ' + st + '" data-v946-st="' + stg.id + '" data-v946-kind="' + stg.kind + '">' + nodeHTML(st) + pfsHTML(stg) +
      '<div class="v946-tx"><div class="v946-meta"><span class="no">' + stg.id + '</span>' + badge + now + '</div>' +
      '<b class="nm">' + esc(title) + '</b>' + rw + sub + '</div>' +
      '<button type="button" class="v946-btn ' + cls + '" data-v946-go="' + stg.id + '"' + oc + (cls === 'off' ? ' disabled' : '') + '>' + (cls === 'brass' && !isEnd ? ICO.play : '') + act + '</button>' +
      '</div>';
  }

  function bossCard(stg) {
    var st = stageState(stg), b = stg.boss;
    var myR = Math.round(rating(effStats()) * 10) / 10;
    var o = odds(stg, myR);
    var recTxt = b.type === 'comp' ? String(stg.rec) : '×1.06';
    var act = st === 'done' ? '✓ 클리어' : st === 'lock' ? '잠김' : '자유 육성에서 도전';
    return '<div class="v946-boss ' + st + '" data-v946-st="' + stg.id + '" data-v946-boss="' + stg.id + '">' + nodeHTML(st, 1) +
      '<div class="bx"><div class="bh"><div class="bt"><small>BOSS · ' + stg.id + '</small><b>' + ICO.star + '<span>' + esc(titleOf(stg)) + '</span></b></div><em class="rk">보스</em></div>' +
      '<div class="bsub">' + esc(stg.sub || '보스 시합') + '</div>' +
      '<div class="bodds">' +
      '<span><small>권장 OVR</small><b>' + esc(recTxt) + '</b></span>' +
      '<span><small>내 OVR</small><b>' + esc(String(myR)) + '</b></span>' +
      '<span><small>예상 승률</small><b>' + o.pct + '%</b></span>' +
      '</div>' +
      '<div class="brow"><i>보상</i><span>' + esc(rText(stg)) + '</span></div>' +
      (stg.extra ? '<div class="brow"><i>함께</i><span>' + esc(stg.extra) + '</span></div>' : '') +
      '<div class="bnote">' + esc(st === 'lock' ? lockHint(stg) : bossNote(stg)) + '</div>' +
      '<div class="bfoot"><span class="bgo ' + st + '">' + act + '</span></div></div>' +
      '</div>';
  }

  function epsHTML(chN) {
    var ids = EP_CH[chN] || [], avail = 0, seenN = 0, rows = '';
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], ev = findEvent(id); if (!ev) continue;
      var seen = !!((S.story && S.story[id]) || (S.ev && S.ev[id]));
      var ok = epAvail(id);
      if (ok) avail++;
      if (seen) seenN++;
      var cls = ok ? 'open' : seen ? 'seen' : 'lock';
      var hint = ok ? (seen ? '이어서 볼 수 있어요' : '지금 볼 수 있어요') : (seen ? '이미 본 이야기예요' : epHint(id));
      rows += '<div class="v946-ep ' + cls + '" data-v946-ep="' + id + '">' +
        '<span class="dot">' + (ok ? '▶' : seen ? '✓' : '🔒') + '</span>' +
        '<div class="tx"><b>' + esc(dtxt(ev.title || id)) + '</b><span>' + esc(hint) + '</span></div>' +
        (ok ? '<button type="button" class="go" data-v946-epgo="' + id + '" onclick="V946.ep(\'' + id + '\')">' + (seen ? '이어서' : '보기') + '</button>' : '') +
        '</div>';
    }
    return '<details class="v946-eps" data-v946-eps="1"' + (V.epOpen ? ' open' : '') + ' ontoggle="V946.epToggle(this.open)">' +
      '<summary><span class="ic">' + ICO.book + '</span><div class="tx"><b>에피소드</b><span>조건을 채우면 열리는 이야기</span></div>' +
      '<span class="rt"><em>열림</em> ' + avail + ' · <em>봄</em> ' + seenN + ' / ' + ids.length + '</span>' +
      '<span class="chev">' + ICO.chev + '</span></summary>' +
      '<div class="v946-epl">' + rows + '</div></details>';
  }
  V.epToggle = function (open) { V.epOpen = !!open; };

  function nextBoss() {
    for (var i = 0; i < ST.length; i++) if (ST[i].kind === 'boss' && !stageDone(ST[i])) return ST[i];
    return null;
  }
  function bossEta(stg, st) {
    if (st === 'open') return '지금 열림';
    if (stg.id === '5-1') return '성인이 되면 열림';
    var u = stg.need ? stageById(stg.need) : prevStage(stg);
    return u ? u.ch + '장에서 열림' : lockHint(stg);
  }

  function html() {
    if (!sv() || S.ended) return '<div class="v946"><div class="v946-empty">스토리는 인생이 시작된 뒤에 열려요.</div></div>';
    var v = ensure(S);
    var got = sync(true);
    if (got && got.length) setTimeout(function () { say('스토리 보상 · ' + got[0] + (got.length > 1 ? ' 외 ' + (got.length - 1) + '건' : ''), 'STORY'); }, 160);
    var cur = V.curCh == null ? (V.curCh = curChDefault()) : cl(num(V.curCh), 0, CH.length - 1);
    var c = CH[cur];
    var dc = doneCount(), pctAll = Math.round(dc / ST.length * 100);
    var chSt = [], chDoneN = 0;
    for (var i = 0; i < ST.length; i++) {
      if (ST[i].ch !== c.n) continue;
      var k = stageState(ST[i]); chSt.push(ST[i]);
      if (k === 'done' || k === 'skip') chDoneN++;
    }
    var chPct = chSt.length ? Math.round(chDoneN / chSt.length * 100) : 0;

    var tabs = '';
    for (var t = 0; t < CH.length; t++) {
      var n = CH[t].n, first = null, list = [];
      for (var q = 0; q < ST.length; q++) if (ST[q].ch === n) { if (!first) first = ST[q]; list.push(ST[q]); }
      var dn = chDone(n), opened = first ? unlocked(first) : false, stI;
      if (t === cur) stI = '<span class="mp">' + list.map(function (s) { var x = stageState(s); return '<i' + (x === 'done' || x === 'skip' ? ' class="f"' : '') + '></i>'; }).join('') + '</span>';
      else if (dn) stI = ICO.chk;
      else if (opened) stI = '<span class="dot"></span>';
      else stI = ICO.lock;
      tabs += '<button type="button" role="tab" aria-selected="' + (t === cur) + '" class="v946-chp' + (t === cur ? ' on' : '') + (dn ? ' done' : opened ? ' open' : ' lock') + '" data-v946-ch="' + t + '" onclick="V946.tab(' + t + ')">' +
        '<small>' + n + '장</small><b>' + esc(CH[t].short) + '</b><span class="st">' + stI + '</span></button>';
    }

    var list = '';
    for (var j = 0; j < chSt.length; j++) {
      var stg = chSt[j];
      list += stg.kind === 'boss' ? bossCard(stg) : stageRow(stg);
    }

    var earned = v.titles.indexOf(c.title) >= 0;
    var nb = nextBoss(), bnext = '';
    if (nb) {
      var bs = stageState(nb);
      bnext = '<div class="v946-next" data-v946-next="' + nb.id + '"><span class="ic">' + ICO.shield + '</span>' +
        '<div class="tx"><small>다음 보스전 · ' + nb.id + '</small><b>' + esc(titleOf(nb)) + '</b></div>' +
        '<span class="lk">' + (bs === 'open' ? '' : ICO.lock) + esc(bossEta(nb, bs)) + '</span></div>';
    }
    var titles = v.titles.length ? '<div class="v946-titles"><small>스토리 칭호</small>' + v.titles.map(function (x) { return '<b>' + esc(x) + '</b>'; }).join('') + '</div>' : '';

    return '<div class="v946" data-v946="1">' +
      '<div class="v946-top"><div class="tk"><small>STORY MODE</small><b>링 위의 계절</b></div>' +
      '<div class="tp"><span>전체 진행</span><b>' + dc + ' <em>/ ' + ST.length + '</em></b></div></div>' +
      '<div class="v946-prog"><i style="width:' + pctAll + '%"></i></div>' +
      '<div class="v946-chaps" role="tablist" aria-label="장">' + tabs + '</div>' +
      '<section class="v946-ban" data-v946-ban="' + c.n + '">' +
      '<div class="bg" style="background-image:url(' + CBG[cur] + ')"></div><div class="ov"></div>' +
      '<div class="in"><div class="brow"><span class="chp">' + ICO.menu + 'CHAPTER ' + c.n + '</span>' +
      '<span class="tb' + (earned ? ' on' : '') + '"><span class="md">' + ICO.cup + '</span><span class="k">칭호</span>' + esc(c.title) + '</span></div>' +
      '<div class="bmid"><h2>' + esc(c.t) + '</h2><p class="sub">“' + esc(c.sub) + '”</p>' +
      '<div class="bp"><span class="lb">이 장 진행</span><span class="bar"><i style="width:' + chPct + '%"></i></span><b>' + chDoneN + ' <em>/ ' + chSt.length + '</em></b></div></div></div></section>' +
      '<div class="v946-tl" data-v946-list="' + cur + '">' + list + '</div>' +
      epsHTML(c.n) + bnext + titles +
      '</div>';
  }
  V.html = html;

  V.tab = function (n) {
    V.curCh = cl(num(n), 0, CH.length - 1);
    if (W.V7 && V7.stack && V7.stack.length && V7.stack[V7.stack.length - 1].kind === 'v946story') { v7Refresh(); sfx('tap'); }
  };

  V.open = function () {
    if (!sv() || S.ended) return;
    try { ensure(S); } catch (e) { }
    try { closeSheet(); } catch (e) { }
    if (V.curCh == null) V.curCh = curChDefault();
    try {
      if (V7.stack.some(function (x) { return !x.el.isConnected; })) V7.stack.length = 0;
      if (!$('.v7-lobby')) renderHome();
    } catch (e) { }
    try { UI.tab = 'home'; } catch (e2) { }
    v7Open('v946story');
  };

  if (W.V7SCENES) V7SCENES.v946story = { title: '스토리 모드', sub: 'STORY · 5장 · 33스테이지', html: function () { return html(); } };

  /* ------------------------------------------------------------------ 7. 달 흐름에서 스토리 자동 삽입 중단 */
  if (typeof W.v93MonthRollover === 'function' && !W.v93MonthRollover.__v946) {
    var _roll = W.v93MonthRollover;
    var roll946 = function () {
      var s = W.v93PickMonthStory;
      W.v93PickMonthStory = function () { return null; };
      try { return _roll.apply(this, arguments); } finally { W.v93PickMonthStory = s; }
    };
    roll946.__v946 = true;
    W.v93MonthRollover = roll946;
  }
  if (typeof W.buildSeasonQueue === 'function' && !W.buildSeasonQueue.__v946) {
    var _bsq = W.buildSeasonQueue;
    var bsq946 = function () {
      var s = W.v93PickMonthStory;
      W.v93PickMonthStory = function () { return null; };
      try { return _bsq.apply(this, arguments); } finally { W.v93PickMonthStory = s; }
    };
    bsq946.__v946 = true;
    W.buildSeasonQueue = bsq946;
  }

  /* ------------------------------------------------------------------ 8. 로비 · 메뉴 입구 */
  function decorateLobby() {
    try {
      if (!sv() || S.ended) return;
      var lob = $('.v7-lobby'); if (!lob) return;
      var n = availCount();
      var fl = $('.v932-float', lob);
      if (fl) {
        var btn = $('[data-v946-open]', fl);
        if (!btn) {
          fl.insertAdjacentHTML('afterbegin',
            '<button type="button" class="v946-fb" data-v946-open="1" onclick="V946.open()" aria-label="스토리 모드">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.6c2.6-.8 5.3-.6 8 .9 2.7-1.5 5.4-1.7 8-.9v12.2c-2.6-.8-5.3-.6-8 .9-2.7-1.5-5.4-1.7-8-.9Z"></path><path d="M12 6.5v12.2"></path></svg>' +
            '<span>스토리</span></button>');
          btn = $('[data-v946-open]', fl);
        }
        if (btn) {
          var bub = $('.v946-bub', btn);
          if (n && !bub) btn.insertAdjacentHTML('beforeend', '<i class="v946-bub">' + (n > 9 ? '9+' : n) + '</i>');
          else if (n && bub) { var tx = n > 9 ? '9+' : String(n); if (bub.textContent !== tx) bub.textContent = tx; }
          else if (!n && bub) bub.parentNode.removeChild(bub);
        }
      }
      /* CH 띠(가로·PC 레이아웃에서 보이는 자리) → 스토리 모드 버튼.
         글자는 바꾸지 않는다 — v932l 의 다음 할 일 카드가 이 띠의 글자를 읽어 쓰고, 바꾸면 카드가 'STORY'로 덮인다.
         (로비 카드 .tr1 은 대회 상세로 가는 기존 동작을 지킨다 — 스토리 입구는 우측 [스토리] 버튼과 메뉴) */
      $$('.v93-ch', lob).forEach(function (ch) {
        if (ch.getAttribute('data-v946-chbtn') === '1') return;
        ch.setAttribute('data-v946-chbtn', '1');
        ch.setAttribute('onclick', 'V946.open()');
        ch.setAttribute('aria-label', '스토리 모드 열기');
      });
    } catch (e) { warn('lobby', e); }
  }
  V.decorateLobby = decorateLobby;

  var _lob = W.v7Lobby;
  if (typeof _lob === 'function' && !_lob.__v946) {
    var lob946 = function () {
      var r = _lob.apply(this, arguments);
      try { decorateLobby(); } catch (e) { warn('lobby', e); }
      setTimeout(function () { try { decorateLobby(); } catch (e) { } }, 60);
      return r;
    };
    lob946.__v946 = true;
    W.v7Lobby = lob946;
    if (W.UI && UI.v7Lobby) UI.v7Lobby = lob946;
  }

  var _menu = W.UI && UI.v7Menu;
  if (typeof _menu === 'function' && !_menu.__v946) {
    var menu946 = function () {
      var r = _menu.apply(this, arguments);
      try {
        if (W.V7 && V7.menuEl) {
          var b = $('.v7-menu', V7.menuEl);
          if (b && !$('[data-v946-menu]', b)) {
            var n = availCount();
            b.insertAdjacentHTML('afterbegin',
              '<button data-v946-menu="1" onclick="v7MenuClose();V946.open()"><span class="v933-me"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.6c2.6-.8 5.3-.6 8 .9 2.7-1.5 5.4-1.7 8-.9v12.2c-2.6-.8-5.3-.6-8 .9-2.7-1.5-5.4-1.7-8-.9Z"></path><path d="M12 6.5v12.2"></path></svg></span>스토리 모드<span class="mr">' + (n ? '새 스테이지 ' + n : '5장 · 33스테이지') + '</span></button>');
          }
        }
      } catch (e) { warn('menu', e); }
      return r;
    };
    menu946.__v946 = true;
    UI.v7Menu = W.v7Menu = menu946;
  }

  /* 라이벌 체육관 이름 — 내 체육관이 라이즈/강철이면 바꿔 부른다 (V919 곁의 사람들 카드) */
  try {
    if (W.V919 && V919.PEOPLE && V919.PEOPLE.rv) {
      Object.defineProperty(V919.PEOPLE.rv, 'role', { configurable: true, enumerable: true, get: function () { return rivalGymName('seo') + ' · 라이벌'; } });
    }
  } catch (e) { }
})();
