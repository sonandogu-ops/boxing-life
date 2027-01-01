/* v9.47b — 장편 스토리 확장: CH.6~7 (31스테이지) · 3대 루트(정통 챔피언 / 코치·지도자 / 사고·부상 재기) · 엔딩 6종
   · V956 뒤에 붙는 마지막 레이어. V947DATA 의 장·스테이지·에피소드 배열에 CH.6·7 을 이어 붙인다(기존 44칸·번호 사다리·REMAP 그대로)
   · 새 저장 키 0개 — 신규 상태는 S.v947 한 곳(route · route2 · nights · lead · cwins · know · mentor · inj · flags · endings)
   · 새 이미지·소리 0KB — 기존 배경·초상 재사용. 외부 주소 없음
   · 6장 첫 칸 6-0 「챔피언의 갈림길」이 루트 게이트: A 프로(champ) · B 관장님 곁에(coach: 신뢰 70·스무 살↑) · C 밤일(night → 6N-1 위험 판정 → 사고면 injury)
   · 엔딩 6종: 불패의 챔피언 · 링 위의 계절 · 체육관을 이은 사람 · 돌아온 자 · 링 밖의 가족 · 아쉬운 은퇴 */
(function () {
  'use strict';
  var W = window;
  if (W.__v957) return;
  W.__v957 = true;
  var V = W.V947B = W.V947B || { ver: '9.47b' };

  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function escH(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wonE(n) { return '₩' + String(Math.round(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function st() { return W.S || null; }
  function mot(n) { try { S.motiv = cl(motivOf() + n, 0, 100); } catch (e) { } }
  function fat(n) { try { S.fatigue = cl(num(S.fatigue) + n, 0, 100); } catch (e) { } }
  function stat(k, n) { try { addStat(k, n); } catch (e) { } }
  function trust(n) { try { addTrust(n); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { } }
  function say(msg, kind) { try { toast(String(msg), kind || 'STORY'); } catch (e) { } }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function coachName() { try { var g = GYMS[S.gym] || GYMS.daeseong; return g.coach || '관장님'; } catch (e) { return '관장님'; } }
  function gymNm() { try { return (GYMS[S.gym] || GYMS.daeseong).name || '체육관'; } catch (e) { return '체육관'; } }

  /* ------------------------------------------------------------------ 1. S.v947 한 곳에만 (멱등 · 기존 세이브에 없으면 만든다) */
  function r9(s) {
    s = s || st(); if (!s || typeof s !== 'object') return {};
    if (!s.v947 || typeof s.v947 !== 'object' || Array.isArray(s.v947)) s.v947 = {};
    var r = s.v947;
    if (typeof r.v !== 'number') r.v = 1;
    if (typeof r.route !== 'string') r.route = '';
    if (typeof r.route2 !== 'string') r.route2 = '';
    if (typeof r.why !== 'string') r.why = '';
    ['nights', 'lead', 'cwins', 'inj'].forEach(function (k) { if (typeof r[k] !== 'number' || !isFinite(r[k])) r[k] = 0; });
    ['know', 'mentor', 'flags', 'carry', 'endings'].forEach(function (k) { if (!r[k] || typeof r[k] !== 'object' || Array.isArray(r[k])) r[k] = {}; });
    if (typeof r.ending !== 'string') r.ending = '';
    return r;
  }
  V.r9 = r9;
  function routeOf(s) { return r9(s).route || 'champ'; }
  function strictRoute(s) { return r9(s).route; }
  function clearOf(s, id) { try { return !!(r9(s) && s.v946 && s.v946.clear && s.v946.clear[id]); } catch (e) { return false; } }
  function stageOf(id) { try { var a = V946.stages; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; } catch (e) { } return null; }
  /* clear 마다 않은 cond 보스도 진행 중이면 'done' 으로 본다 */
  function doneOf(s, id) {
    try { var g = stageOf(id); if (g && W.V946 && V946.state(g) === 'done') return true; } catch (e) { }
    return clearOf(s, id);
  }
  /* 세계 벨트 방어전 횟수 — v926.defenses.world(실제 세계 타이틀 방어전 승리)만 센다.
     S.defenses 는 지역·전국·월간 시합 승리까지 섞여 있어(6-0 시점 16~26) 세계 방어 횟수로 쓰면
     7-5·7-6 이 같은 달에 함께 열려 「링 위의 계절」이 나오지 않는다 */
  function defsW(s) {
    try { return num(s && s.v926 && s.v926.defenses && s.v926.defenses.world); } catch (e) { return 0; }
  }
  /* v9.60 — 6-0 클리어 시점의 누적값(스파링·승수)을 기준선으로 남기고, cond 는 그 뒤의 '신규 실적'만 센다.
     상태는 S.v947.base 하나(새 저장 키 0). 옛 세이브에 base 가 없으면 처음 볼 때 현재 값부터 잰다 */
  function baseOf(s) {
    s = s || st();
    var r = r9(s), b = r.base;
    if (!b || typeof b !== 'object' || Array.isArray(b)) b = r.base = {};
    if (typeof b.spar !== 'number' || !isFinite(b.spar)) b.spar = num(s && s.sparCount);
    if (typeof b.wins !== 'number' || !isFinite(b.wins)) b.wins = num(s && s.wins);
    return b;
  }
  function captureBase(s) {
    s = s || st(); if (!s) return;
    var r = r9(s);
    r.base = { spar: num(s.sparCount), wins: num(s.wins), at: num(s.months) };
  }
  V.baseOf = baseOf; V.captureBase = captureBase;

  /* v9.60 — CH.6~7 월간 페이스: 한 달에 스토리 한 칸. 마지막으로 6·7장 칸을 확정한 달을 S.v947.pM 하나에만 적는다.
     pM 이 없으면(첫 칸 · 옛 세이브) 제한 없음 — 새 저장 키 0 */
  /* v9.61 — 밤일의 한 달(6N-1): 그 달에 이미 결정(hold)했으면 같은 달에는 다시 열지 않는다.
     flags.holdM 하나만 추가(새 저장 키 0). 같은 달 연타로 +₩120,000 · 피로 +14 · nights +1 을 반복 수령하던 익스플로잇 차단 */
  function nightHeld(stg, s) {
    if (!stg || stg.id !== '6N-1') return false;
    var f = s && s.v947 && s.v947.flags;
    return !!(f && typeof f.holdM === 'number' && isFinite(f.holdM) && num(s.months) <= f.holdM);
  }
  function paceOk(stg, s) {
    if (!stg || num(stg.ch) < 6 || stg.kind === 'end') return true;
    s = s || st(); if (!s) return true;
    if (s.v946 && s.v946.clear && s.v946.clear[stg.id]) return true;
    if (nightHeld(stg, s)) return false;
    var r = s.v947; if (!r || typeof r.pM !== 'number' || !isFinite(r.pM)) return true;
    return num(s.months) > r.pM;
  }
  function paceMark(stg, s) {
    if (!stg || num(stg.ch) < 6 || stg.kind === 'end') return;
    s = s || st(); if (!s) return;
    var r = r9(s);
    r.pM = num(s.months);
    if (stg.id === '6-0') captureBase(s);   /* 6-0 클리어 달에 누적값 기준선을 잡는다 */
  }
  function paceHint(stg) {
    if (!stg || num(stg.ch) < 6 || stg.kind === 'end') return '';
    var s = st(); if (!s || paceOk(stg, s)) return '';
    if (nightHeld(stg, s)) return '이번 달 밤일은 이미 정했다 · 다음 달에 다시 정해요';
    var pv = stg.need ? stageOf(stg.need) : null;
    if (!pv) { try { var a = V946.stages, i = a.indexOf(stg); pv = i > 0 ? a[i - 1] : null; } catch (e) { } }
    var k = pv ? V946.state(pv) : 'done';
    if (k === 'done' || k === 'skip') return '이번 달 이야기는 여기까지 · 다음 달에 이어가요';
    return '';
  }
  V.paceOk = paceOk; V.paceMark = paceMark; V.paceHint = paceHint;
  V.routeOf = routeOf;
  V.clearOf = clearOf;
  V.defsW = defsW;

  /* ------------------------------------------------------------------ 2. 루트·조건 (when) */
  function isChamp(s) { return strictRoute(s) === 'champ'; }
  function isCoach(s) { return strictRoute(s) === 'coach'; }
  function isNight(s) { return strictRoute(s) === 'night'; }
  function isInjury(s) { return strictRoute(s) === 'injury'; }
  function isRebranch(s) { return strictRoute(s) === 'injury' && r9(s).route2 === 'coach'; }
  function isBack(s) { return strictRoute(s) === 'injury' && r9(s).route2 === 'back'; }
  function coachOpen(s) { return isCoach(s) || isRebranch(s); }

  /* ------------------------------------------------------------------ 3. cond 11키 — v946 legacyDone 이 V947.cond[key](st) 를 부른다 */
  var COND = {
    protest: function (s) { return isChamp(s) && !!s.pro && (num(s.sparCount) - baseOf(s).spar) >= 3 && num(s.trust) >= 40; },
    away6: function (s) { return isChamp(s) && (num(s.sparCount) - baseOf(s).spar) >= 5 && (num(s.wins) - baseOf(s).wins) >= 10; },
    def1: function (s) { return isChamp(s) && !!s.worldTitle && defsW(s) >= 1; },
    worldrank: function (s) { return isChamp(s) && !!s.worldTitle && defsW(s) >= 2; },
    unify: function (s) { return isChamp(s) && !!s.worldTitle && defsW(s) >= 3; },
    defw: function (s) { return isChamp(s) && !!s.worldTitle && defsW(s) >= 4; },
    guide: function (s) { return isCoach(s) && num(r9(s).lead) >= 2; },
    pupil: function (s) { return coachOpen(s) && num(r9(s).lead) >= 6; },
    rope: function (s) { return isInjury(s) && num(r9(s).inj) >= 1 && num(s.injury) === 0 && num(s.fatigue) <= 40; },
    rehab: function (s) { return isInjury(s) && num(r9(s).inj) >= 1 && num(s.injury) === 0; },
    prove: function (s) { return isBack(s) && num(r9(s).cwins) >= 2; }
  };
  try { W.V947 = W.V947 || {}; W.V947.cond = COND; } catch (e) { }
  V.COND = COND;

  /* 위험 3종 — 피로 80↑ · 자금 ₩400,000 미만 · 누적(밤일 2개월↑ 또는 부상 이력 또는 유리몸) */
  function riskN(s) {
    s = s || st(); if (!s) return 0;
    var r = r9(s), n = 0;
    if (num(s.fatigue) >= 80) n++;
    if (num(s.money) < 400000) n++;
    var glass = false; try { glass = (typeof hasTrait === 'function') && hasTrait('glass'); } catch (e) { }
    if (num(r.nights) >= 2 || num(s.injury) > 0 || glass) n++;
    return n;
  }
  function accident(s) {
    s = s || st(); if (!s) return;
    var r = r9(s);
    r.route = 'injury'; r.inj = 1; s.injury = 3;
    saveNow();
  }
  V.riskN = riskN; V.accident = accident;
  try { if (W.V947) { W.V947.riskN = riskN; W.V947.accident = accident; } } catch (e) { }

  /* ------------------------------------------------------------------ 4. CH.6 · CH.7 데이터 — V947DATA 배열에 이어 붙인다 */
  var DAT = W.V947DATA || null;
  var CH6 = {
    n: 6, t: '챔피언의 갈림길', short: '갈림',
    get sub() {
      var rt = strictRoute(st());
      if (rt === 'coach') return '벨트 대신 열쇠를 쥔 손';
      if (rt === 'injury') return '한 번 꺾인 다리로 다시 서는 겨울';
      if (rt === 'night') return '통장과 링 사이, 아슬아슬한 한 달';
      return '벨트를 지킬 것인가, 내려놓을 것인가';
    },
    get title() {
      var rt = strictRoute(st());
      if (rt === 'coach' || isRebranch(st())) return '체육관의 열쇠';
      if (rt === 'injury') return '재활의 겨울';
      return '프로의 문';
    }
  };
  var CH7 = {
    n: 7, t: '마지막 라운드', short: '마지막',
    get sub() {
      var rt = strictRoute(st());
      if (rt === 'coach' || isRebranch(st())) return '스물일곱, 링 옆에 선 사람';
      if (rt === 'injury') return '한 번 잃고 다시 선 사람의 마지막 종';
      return '스물일곱, 링 위에 남을 이름';
    },
    get title() {
      var rt = strictRoute(st());
      if (rt === 'coach' || isRebranch(st())) return '체육관을 이은 사람';
      if (rt === 'injury') return '돌아온 자';
      return '불패의 챔피언';
    }
  };

  function WH(s) { return isChamp(s); }
  function WC(s) { return isCoach(s); }
  function WI(s) { return isInjury(s); }
  function WCC(s) { return coachOpen(s); }
  function WB(s) { return isBack(s); }
  function WN(s) { return isNight(s); }
  function needFor(id) { return function (s) { return doneOf(s, id); }; }
  function after27(id) { return function (s) { return clearOf(s, id) || num(s.age) >= 27; }; }

  var ST6 = [
    /* ===== CH.6 — 공통 게이트 · 밤일 판정 ===== */
    { id: '6-0', ch: 6, kind: 'event', src: 'fork', r: { money: 30000, shards: 5 } },
    { id: '6N-1', ch: 6, kind: 'event', src: 'night-month', when: function (s) { return isNight(s) || isInjury(s); }, skipHide: 1, r: { money: 30000, shards: 3 } },
    /* ===== CH.6 — 🏆 정통 챔피언 (6) ===== */
    { id: '6-1', ch: 6, kind: 'boss', title: '프로 테스트 — 라이선스 실기', when: WH, skipHide: 1, boss: { type: 'cond', key: 'protest', note: '프로 계약(S.pro) 뒤 자유 육성에서 스파링 3회 · 관장님 신뢰 40을 채우면 프로 라이선스 실기 합격' }, sub: '보스 테스트 · 프로 라이선스', extra: '합격하면 「프로의 문」이 열린다', r: { money: 30000, sp: 1, fans: 10 } },
    { id: '6-2', ch: 6, kind: 'event', src: 'purse', when: WH, skipHide: 1, r: { money: 30000, shards: 5 } },
    { id: '6-3', ch: 6, kind: 'event', src: 'cut', when: WH, skipHide: 1, r: { money: 20000 } },
    { id: '6-4', ch: 6, kind: 'boss', title: '동양 원정 6라운드 — 도쿄', when: WH, skipHide: 1, boss: { type: 'cond', key: 'away6', note: '자유 육성에서 스파링 5회를 버티고 통산 10승을 채우면 해외 원정 6라운드 매치가 잡힌다' }, sub: '보스 시합 · 원정 6라운드', extra: '관중도 판정도 전부 낯설다', r: { money: 50000, sp: 1, fans: 15 } },
    { id: '6-5', ch: 6, kind: 'event', src: 'presser', when: WH, skipHide: 1, r: { money: 30000, shards: 5 } },
    { id: '6-6', ch: 6, kind: 'boss', title: '동양·아시아 통합 타이틀 방어전', when: WH, skipHide: 1, boss: { type: 'cond', key: 'def1', note: '세계 벨트를 쥔 채 랭킹전 방어전(월 1회)이나 타이틀전을 한 번 더 이기면 1차 방어 성공' }, sub: '보스 시합 · 1차 방어전', extra: '지키면 「프로의 문」 칭호', r: { money: 100000, sp: 2, fans: 40, shards: 10 } },
    /* ===== CH.6 — 🧑‍🏫 코치·지도자 (4) ===== */
    { id: '6C-1', ch: 6, kind: 'cut', src: 'key', when: WC, skipHide: 1, r: { money: 20000 } },
    { id: '6C-2', ch: 6, kind: 'event', src: 'pupil-pick', when: WC, skipHide: 1, r: { money: 20000, fans: 3 } },
    { id: '6C-3', ch: 6, kind: 'event', src: 'pupil-first', when: WC, skipHide: 1, r: { money: 20000, fans: 5 } },
    { id: '6C-4', ch: 6, kind: 'boss', title: '첫 스파링 지도', when: WC, skipHide: 1, boss: { type: 'cond', key: 'guide', note: '코치 루트에서 자유 육성의 미트·스파링을 2회 하면(제자 지도) 첫 스파링 지도' }, sub: '보스 · 제자의 첫 스파링', extra: '지도 2회면 「체육관의 열쇠」', r: { money: 30000, sp: 1, fans: 5 } },
    /* ===== CH.6 — 🩹 사고·부상 재기 (4) ===== */
    { id: '6I-1', ch: 6, kind: 'event', src: 'that-night', when: WI, skipHide: 1, r: { shards: 3 } },
    { id: '6I-2', ch: 6, kind: 'event', src: 'bill', when: WI, skipHide: 1, r: { money: 20000 } },
    { id: '6I-3', ch: 6, kind: 'event', src: 'rehab-floor', when: WI, skipHide: 1, r: { money: 20000 } },
    { id: '6I-4', ch: 6, kind: 'boss', title: '첫 줄넘기 100개', when: WI, skipHide: 1, boss: { type: 'cond', key: 'rope', note: '부상이 0이 되고 피로가 40 이하로 내려오면, 1-2의 그 줄넘기 100개를 다시 넘는다' }, sub: '보스 · 재활의 마지막 문', extra: '통과하면 「재활의 겨울」', r: { money: 20000, sp: 1, fans: 5 } }
  ];
  var ST7 = [
    /* ===== CH.7 — 🏆 정통 챔피언 (7) ===== */
    { id: '7-1', ch: 7, kind: 'boss', title: '세계 랭킹전 — 도전권 사수', when: WH, skipHide: 1, need: '6-6', boss: { type: 'cond', key: 'worldrank', note: '세계 벨트 방어 2회를 채우면 세계 랭킹전 도전권이 유지된다' }, sub: '보스 시합 · 세계 랭킹전', extra: '도전권을 지키면 세계 무대가 다시 열린다', r: { money: 80000, sp: 1, fans: 20 } },
    { id: '7-2', ch: 7, kind: 'event', src: 'media', when: WH, skipHide: 1, r: { money: 30000, fans: 15 } },
    { id: '7-3', ch: 7, kind: 'event', src: 'cutman', when: WH, skipHide: 1, r: { money: 30000, shards: 5 } },
    { id: '7-4', ch: 7, kind: 'event', src: 'final-eve', when: WH, skipHide: 1, r: { money: 50000, fans: 10 } },
    { id: '7-5', ch: 7, kind: 'boss', title: '통합 타이틀전 12라운드', when: WH, skipHide: 1, boss: { type: 'cond', key: 'unify', note: '세계 벨트 방어 3회를 채우면 통합 타이틀전이 잡힌다' }, sub: '보스 시합 · 세계 타이틀 통합 12라운드', extra: '통합 12라운드의 마지막 1분', r: { money: 200000, sp: 2, fans: 60, shards: 10 } },
    { id: '7-6', ch: 7, kind: 'boss', title: '통합 챔피언 1차 방어전', when: WH, skipHide: 1, boss: { type: 'cond', key: 'defw', note: '세계 벨트 방어 4회를 채우면 통합 챔피언 1차 방어전이 잡힌다' }, sub: '보스 시합 · 1차 방어전', extra: '이 방어전을 이기면 「불패의 챔피언」', r: { money: 100000, sp: 2, fans: 30, shards: 5 } },
    { id: '7-7', ch: 7, kind: 'end', title: '엔딩 · 챔피언의 마지막 밤', when: WH, skipHide: 1, endWhen: function (s) { return doneOf(s, '7-5') || doneOf(s, '7-6'); }, endLock: '7-5 통합 타이틀전을 깨면 열려요' },
    /* ===== CH.7 — 🧑‍🏫 코치·지도자 (4) ===== */
    { id: '7C-1', ch: 7, kind: 'event', src: 'corner-debut', when: WC, skipHide: 1, need: '6C-4', r: { money: 30000, fans: 10 } },
    { id: '7C-2', ch: 7, kind: 'event', src: 'rent', when: WCC, skipHide: 1, r: { money: 30000, shards: 5 } },
    { id: '7C-3', ch: 7, kind: 'boss', title: '전국 신인전 세컨드', when: WCC, skipHide: 1, boss: { type: 'cond', key: 'pupil', note: '제자 지도(미트·스파링) 6회를 채우면 민준이가 전국 신인전 결승에 오른다' }, sub: '보스 · 제자의 결승', extra: '내가 아니라, 제자의 3라운드', r: { money: 40000, sp: 1, fans: 15, shards: 5 } },
    { id: '7C-E', ch: 7, kind: 'end', title: '엔딩 · 체육관을 이은 사람', when: WCC, skipHide: 1, endWhen: function (s) { return doneOf(s, '7C-3') || (num(s.age) >= 27 && doneOf(s, '7C-2')); }, endLock: '7C-3 전국 신인전 세컨드를 깨면 열려요' },
    /* ===== CH.7 — 🩹 사고·부상 재기 (4) ===== */
    { id: '7I-1', ch: 7, kind: 'boss', title: '바닥부터, 동네 링', when: WI, skipHide: 1, need: '6I-4', boss: { type: 'cond', key: 'rehab', note: '사고 뒤 부상(S.injury)이 0이 되면 다시 링에 설 수 있다' }, sub: '보스 · 재활 완료', extra: '낡은 링에서 글러브를 다시 낀다', r: { money: 40000, sp: 1 } },
    { id: '7I-2', ch: 7, kind: 'event', src: 'two-doors', when: WI, skipHide: 1, r: { money: 30000, fans: 15 } },
    { id: '7I-3', ch: 7, kind: 'boss', title: '두 번째 기회 — 언더독 증명전', when: WB, skipHide: 1, boss: { type: 'cond', key: 'prove', note: '복귀 후 2승(cwins)을 거두면 언더독 증명전이 잡힌다' }, sub: '보스 · 언더독 컴백전', extra: '한 번 잃고 다시 선 사람의 마지막 기회', r: { money: 60000, sp: 1, fans: 25, shards: 5 } },
    { id: '7I-E', ch: 7, kind: 'end', title: '엔딩 · 돌아온 자', when: WB, skipHide: 1, endWhen: function (s) { return doneOf(s, '7I-3'); }, endLock: '7I-3 언더독 증명전을 깨면 열려요' }
  ];

  if (DAT) {
    if (DAT.chapters && DAT.chapters.length === 5) { DAT.chapters.push(CH6, CH7); }
    if (DAT.stages && DAT.stages.length === 44) { for (var si = 0; si < ST6.length; si++) DAT.stages.push(ST6[si]); for (var sj = 0; sj < ST7.length; sj++) DAT.stages.push(ST7[sj]); }
    if (DAT.episodes) {
      DAT.episodes[6] = ['mentor-foot', 'mentor-counter', 'mentor-rehab', 'enc-study', 'enc-work'];
      DAT.episodes[7] = ['mentor-pace', 'enc-gym', 'enc-care', 'enc-walk', 'enc-food'];
    }
  }

  /* ------------------------------------------------------------------ 5. 컷 1편 — 6C-1 「관장님의 열쇠」 (기존 관장님 컷 엔진·초상 그대로, 새 이미지 0) */
  function coachCallN() { return coachName(); }
  var CUT_KEY = {
    ch: 5, title: '관장님의 열쇠', cast: 'c',
    act: [
      ['', '체육관 문을 닫고, 관장님이 서랍에서 무언가를 꺼냈다.'],
      ['', '녹슨 열쇠 한 개. 고리에 작은 이름표가 달려 있었다.'],
      ['c', '예비 열쇠다.'],
      ['c', '가르치는 건 맞는 것보다 어렵다.'],
      ['c', function () { return '네가 ' + S.name + ' 고, 내가 너를 가르쳐 봤으니 말해도 되겠지.'; }],
      ['me', '…저, 아직 싸우는 것도 제대로 못 가르쳐 봤는데요.'],
      ['c', '제일 먼저 가르칠 놈을 고르는 건 내 몫이다.'],
      ['c', '너는 링에 서는 것만 머리로 했지. 이제는 남을 봐야 한다.'],
      ['c', '왜 이 일을 하려고 하냐?'],
      'pick'
    ],
    opts: [
      { t: '“받은 걸 그대로 돌려주고 싶어요”', s: '“저를 키워 준 만큼, 그대로 넘겨 주고 싶어요.”', eff: function () { trust(3); mot(5); },
        re: [['me', '받은 걸 그대로 넘겨 주고 싶어요.'], ['c', '받은 걸 그대로 주면 남는 게 없다.'], ['c', '너만의 방식으로 줘라. 나처럼 하면 나 하나 더 늘 뿐이다.'], ['', '열쇠를 손바닥에 올려놓았다. 생각보다 무거웠다.']] },
      { t: '“동네 아이들이 링에 서는 걸 보고 싶어요”', s: '“여기서 운동하는 애들이 새로 글러브를 꼈으면 좋겠어요.”', eff: function () { stat('tec', .6); trust(2); },
        re: [['me', '여기서 운동하는 애들이 새로 글러브를 꼈으면 좋겠어요.'], ['c', '그 말은 됐다.'], ['c', '체육관은 관장 하나가 아니라, 오는 놈들로 굴러간다.'], ['', '관장님이 열쇠 고리의 이름표를 손끝으로 눌러 주었다.']] },
      { t: '“솔직히… 아직 잘 모르겠어요”', s: '모르는 걸 모른다고 말한다', eff: function () { mot(3); trust(4); },
        re: [['me', '솔직히… 아직 잘 모르겠어요.'], ['c', '모르는 게 정상이다.'], ['c', '열쇠는 줄 테니 들고는 다녀라. 쓸 마음은 나중에 들어도 된다.'], ['', '주머니에 넣은 열쇠가 꿀렁거렸다.']] }
    ],
    out: [['', '그날 밤, 관장님이 일찍 문을 닫았다. 링 위 조명 하나만 켜 둔 채였다.']]
  };
  try { if (W.V938 && V938.CUTS) V938.CUTS.key = CUT_KEY; } catch (e) { }

  /* ------------------------------------------------------------------ 6. 사건 27편 — V5_STORIES 에 잇는다 */
  var EV = [];

  /* ---- 6-0 루트 게이트 ---- */
  EV.push({
    id: 'fork', who: '체육관', title: '챔피언의 갈림길', img: 'assets/gym-interior.jpg',
    cond: function () { return false; },
    text: function () {
      return '세계 챔피언 벨트를 허리에 두른 다음 날 아침, 체육관 문은 여전히 삐걱거렸다.\n\n' +
        '관장님이 링 아래 의자에 앉아 장갑 끈을 묶다 말고 물었다. "벨트는 네가 들고 다니는 게 아니다. 다음 경기가 들고 다닌다. 그래서, 어쩔 건데."\n\n' +
        '의자 옆엔 체육관 임대료 고지서가, 가방 안엔 매니저 윤지아의 계약서가 접혀 있었다. 셋 중 하나는 접어야 했다.';
    },
    choices: [
      { label: '계속 링에 선다', note: '벨트를 지킨다 — 프로로서 다음 경기를 잡는다', eff: function () {
        r9().route = 'champ'; stat('pow', .5); mot(4);
        return { text: '"링에 더 있어 있을게요."\n\n관장님이 장갑 끈을 한 번 더 조였다. "그래. 벨트는 지키는 놈이 더 강한 법이다."' };
      } },
      { label: '글러브를 벗고 관장님 곁에 남는다', note: '관장님 신뢰 70 · 스무 살 이상',
        hint: (function () { var s = st(); return (num(s && s.trust) >= 70 && num(s && s.age) >= 19) ? '' : '아직 열쇠를 맡기지 않는다 · 신뢰 70 · 스무 살 이상'; })(),
        eff: function () {
          var s = st(), r = r9(s);
          if (num(s.trust) < 70 || num(s.age) < 19) {
            r.flags.hold = 1;
            r.flags.holdNote = '관장님이 고개를 저으셨다 — "지금은 아니다. 이 체육관을 이으려면, 먼저 사람이 되어야 해." (신뢰 70 · 스무 살 이상)';
            return { text: '"관장님, 저 여기 남고 싶어요."\n\n관장님이 한참 나를 보다가 고개를 저으셨다. "지금은 아니다. 네가 이 체육관을 이으려면, 먼저 사람이 되어야 해."' };
          }
          r.route = 'coach'; trust(2); mot(6);
          return { text: '"제가 이 체육관, 이어서 해 보고 싶어요."\n\n관장님이 장갑을 벗어 내려놓았다. "가르치는 건 맞는 것보다 어렵다. 각오하고 온 거냐."' };
        } },
      { label: '생활비 때문에 밤일을 더 뛴다', note: '링을 잠시 비운다 — 고지서가 산더미다', eff: function () {
        r9().route = 'night'; fat(6);
        return { text: '"체육관에 낼 돈이 있어서요. 밤에도 좀 더 뛰어야겠어요."\n\n관장님은 말리지 않았다. 대신 링 위 조명을 하나 더 꺼 주었다.' };
      } }
    ]
  });

  /* ---- 6N-1 밤일의 한 달 (위험 판정) ---- */
  EV.push({
    id: 'night-month', who: '새벽 물류센터', title: '밤일의 한 달', img: 'assets/v950/bg-warehouse.webp',
    cond: function () { return false; },
    text: function () {
      var s = st() || {}, r = r9(s), rk = riskN(s);
      var p2 = '지금 피로 ' + Math.round(num(s.fatigue)) + ' · 통장 ' + wonE(num(s.money)) + ' · 밤일 ' + num(r.nights) + '개월째. ' +
        (rk >= 2 ? '몸과 통장이 보내는 경고가 두 개 넘게 겹쳐 있다.' : '아직은 버틸 만하다.');
      return '새벽 다섯 시 물류센터. 파렛트를 끌고 계단을 오르는데 무릎이 제 것이 아니었다. 통장은 조금 두꺼워졌는데, 마지막으로 링에 선 게 언제였더라.\n\n' +
        p2 + '\n\n관장님 문자: "체육관 조명 꺼 놨다. 돌아올 거면 불 켜러 와라."';
    },
    choices: [
      { label: '한 달 더, 무리해서 뛴다', note: '피로 +14 · 통장 +₩120,000', eff: function () {
        var s = st(), r = r9(s);
        r.nights = num(r.nights) + 1;
        s.fatigue = cl(num(s.fatigue) + 14, 0, 100);
        s.money = num(s.money) + 120000;
        if (riskN(s) >= 2) {
          r.route = 'injury'; r.inj = 1; s.injury = 3; r.nights = num(r.nights);
          return { text: '그 달 마지막 밤, 배달 오토바이 옆으로 화물차가 비집고 들어왔다. 굉음이 났고, 그다음엔 천장 불빛만 보였다.\n\n"오른쪽 무릎… 한동안 링은 쉬어야 하겠습니다."' };
        }
        r.flags.hold = 1;
        r.flags.holdNote = '이번 달은 아슬아슬하게 넘겼다 · 피로 ' + Math.round(num(s.fatigue)) + ' · 밤일 ' + num(r.nights) + '개월째 — 다음 달에 다시 정한다';
        return { text: '이번 달은 아슬아슬하게 넘겼다. 통장은 두둑해졌지만, 계단을 오를 때 숨이 턱에 찼다.\n\n다음 달도 이대로 뛰면… 하고 생각하는데, 발은 벌써 물류센터 쪽으로 가고 있었다.' };
      } },
      { label: '밤일을 줄이고, 다시 링으로 돌아간다', note: '주 2회만 뛴다 — 조건 없음', eff: function () {
        var s = st(), r = r9(s);
        r.route = 'champ'; r.flags.rechallenge = 1; fat(-6); mot(6);
        return { text: '"관장님, 체육관 불 켜 주세요. 밤일은 주 두 번만 뛸게요."\n\n한 달 만에 링에 올랐다. 발이 낯설었는데, 종이 울리자 몸이 먼저 기억해 냈다.' };
      } },
      { label: '관장님 곁에 남는다', note: '관장님 신뢰 70 · 스무 살 이상',
        hint: (function () { var s = st(); return (num(s && s.trust) >= 70 && num(s && s.age) >= 19) ? '' : '아직 열쇠를 맡기지 않는다 · 신뢰 70 · 스무 살 이상'; })(),
        eff: function () {
          var s = st(), r = r9(s);
          if (num(s.trust) < 70 || num(s.age) < 19) {
            r.flags.hold = 1;
            r.flags.holdNote = '관장님이 고개를 저으셨다 — "밤일 그만두고 들어오라고 말할 수 있는 건, 네가 사람이 된 다음이다." (신뢰 70 · 스무 살 이상)';
            return { text: '"관장님… 체육관에 남고 싶어요."\n\n관장님이 고개를 저으셨다. "밤일 그만두고 들어오라고 말해 주고 싶다. 그런데 지금은, 네가 먼저 제 발로 서야 한다."' };
          }
          r.route = 'coach'; trust(2); mot(4);
          return { text: '"밤일 그만두겠습니다. 관장님 곁에 남을게요."\n\n관장님이 링 위 조명을 다시 켰다. "그래. 내일 아침, 여섯 시다."' };
        } }
    ]
  });

  /* ---- 🏆 6-2 파이트머니와 매니저 ---- */
  EV.push({
    id: 'purse', who: '매니저 윤지아', title: '파이트머니와 매니저', img: 'assets/v943/staff-manager.webp',
    cond: function () { return false; },
    text: function () {
      return '매니저 윤지아가 명세서를 탁자에 펼쳤다. "이번 파이트머니 90만 원. 여기서 제 수수료 10%가 빠지고, 체육관 몫 10%, 세금 3.3%, 장비·핸드랩·마우스피스…"\n\n' +
        '손가락이 종이 위를 미끄러졌다. "떼고 나면 통장에 들어오는 건 사십만 원대예요. 챔피언이란 이름값은 비싼데, 남는 건 생각보다 가벼워요."\n\n' +
        '윤지아가 펜을 내밀었다. "다음 계약, 어떻게 할까요."';
    },
    choices: [
      { label: '관장님 몫은 제대로 챙긴다', note: '체육관 10%는 그대로', eff: function () { trust(3); mot(3); return { text: '"체육관 몫은 빼지 마세요."\n\n윤지아가 고개를 끄덕이며 명세서에 동그라미를 그렸다. "그럼 제 수수료에서 조금 조정해 볼게요."' }; } },
      { label: '수수료율을 다시 협상한다', note: '숫자를 따진다 — 정산 +₩60,000', eff: function () { stat('tec', .4); S.money = num(S.money) + 60000; return { text: '"수수료 10%는 방어전까지 이기면 내려 주세요."\n\n윤지아가 웃었다. "계약서에 그렇게 적죠. 대신 이기셔야 해요."\n\n이번 달 정산에서 육만 원이 더 남았다.' }; } },
      { label: '장비와 재활 예산부터 잡는다', note: '몸이 먼저다', eff: function () { fat(-8); stat('def', .5); return { text: '"핸드랩, 마우스피스, 그리고 병원비까지. 예산을 따로 잡아 주세요."\n\n윤지아가 명세서 맨 아래에 \"몸\"이라는 항목을 새로 적었다.' }; } }
    ]
  });

  /* ---- 🏆 6-3 첫 감량 위기 ---- */
  EV.push({
    id: 'cut', who: '계체장', title: '첫 감량 위기', img: 'assets/stage.jpg',
    cond: function () { return false; },
    text: function () {
      return '계체 전날 밤, 저울 위에 올랐다. 목표 체중보다 2.3kg 초과. 숫자가 눈에 박혔다.\n\n' +
        '트레이너가 말했다. "사우나에서 땀 빼면 두 시간이면 1kg, 나머지는 물을 끊는 수밖에 없어."\n\n' +
        '5kg을 뺀 선수는 있다. 계체에서 실패한 선수는, 그 체급에서 다시 못 봤다.';
    },
    choices: [
      { label: '사우나에서 땀을 뺀다', note: '안전한 쪽 — 1kg', eff: function () { fat(8); stat('sta', .4); return { text: '사우나에서 한 시간 반. 저울은 1kg을 내줬다.\n\n남은 건 물 한 모금을 참는 일이었다. 잠은 여섯 시간도 못 잤다.' }; } },
      { label: '물을 끊고 버틴다', note: '위험한 쪽 — 2.3kg', eff: function () { fat(14); stat('pow', .6); return { text: '물을 끊었다. 입술이 갈라지고, 머리가 울렸다.\n\n계체는 통과했다. 대신 링 위 1라운드가 눈앞이 하얗게 질렸다.' }; } },
      { label: '체급을 한 단계 올린다', note: '물 대신 힘 — 다음 시합부터', eff: function () { stat('pow', .5); mot(2); trust(1); return { text: '"오늘 계체는 다음 체급에서 받겠습니다."\n\n관장님이 잠시 멈칫하다 고개를 끄덕였다. "체중 맞추느라 링에서 녹초가 되는 것보다 낫지."' }; } }
    ]
  });

  /* ---- 🏆 6-5 기자회견 ---- */
  EV.push({
    id: 'presser', who: '기자회견장', title: '기자회견 — 벨트까지 한 경기', img: 'assets/v940/arena-bg-v940.webp',
    cond: function () { return false; },
    text: function () {
      return '기자회견장. 플래시가 눈을 찔렀다. "세계 챔피언이 된 지 얼마 안 됐는데, 벌써 타이틀 방어전입니까?"\n\n' +
        '상대는 여덟 살이나 어린 신예. 나와 같은 게 아니라, 잘 자란 그릇이었다.\n\n' +
        '마이크가 내 앞으로 돌아왔다. "한마디 해 주시죠."';
    },
    choices: [
      { label: '"자신 있습니다"', note: '정면으로', eff: function () { mot(6); S.fans = num(S.fans) + 12; return { text: '"자신 있습니다."\n\n채널마다 그 한 마디가 나갔다. 팬도 조금 늘었다.' }; } },
      { label: '"상대를 존중합니다"', note: '차분하게', eff: function () { trust(3); S.fans = num(S.fans) + 6; return { text: '"좋은 선수입니다. 하지만 벨트는 제가 더 오래 들고 있을 겁니다."\n\n기자들이 웃었다. 관장님은 고개를 끄덕였다.' }; } },
      { label: '말없이 벨트를 본다', note: '행동으로', eff: function () { mot(4); stat('def', .4); return { text: '벨트를 들지 않고, 탁자 위에 놓았다. 플래시가 한꺼번에 터졌다.\n\n말보다 오래 남는 사진이었다.' }; } }
    ]
  });

  /* ---- 🧑‍🏫 6C-2 제자 선발 고민 ---- */
  EV.push({
    id: 'pupil-pick', who: '체육관', title: '제자 선발 고민', img: 'assets/gym-interior.jpg',
    cond: function () { return false; },
    text: function () {
      return '관장님이 수첩 두 권을 내밀었다. "먼저 가르칠 아이를 골라라."\n\n' +
        '한쪽은 동네 중학생 민준이. 재능은 평범한데, 눈빛이 죽어 있다. 맞아도 울지 않고, 맞은 날도 다음 날 또 온다. 다른 쪽은 학부모가 데려온 유망주. 발이 빠르고, 대회에서 상을 받은 적이 있다.\n\n' +
        '"둘 중 하나만 맡아라. 처음이 제일 중요하다."';
    },
    choices: [
      { label: '민준이를 맡는다', note: '재능보다 눈빛', eff: function () { trust(3); mot(4); return { text: '"민준이요. 걔가 더 오래 버틸 것 같아요."\n\n관장님이 수첩 한 권을 접어 나에게 건넸다. "그 눈은 나도 본 적 있다. 아마 네가 제일 잘 알 거다."' }; } },
      { label: '유망주를 맡는다', note: '발이 빠른 쪽', eff: function () { stat('tec', .5); S.fans = num(S.fans) + 3; return { text: '"발이 빠른 애요. 빨리 채워 줄 수 있을 것 같아요."\n\n관장님이 고개를 끄덕였다. "빠른 놈은 빠르게 는다. 대신 천천히 늘어야 할 것도 빨리 늘린다."' }; } },
      { label: '둘 다 맡겠다고 한다', note: '욕심', eff: function () { trust(1); fat(4); mot(2); return { text: '"둘 다 해 볼게요."\n\n관장님이 한숨을 쉬었다. "오케이. 대신 한 놈도 못 가르치면, 둘 다 놓친다."' }; } }
    ]
  });

  /* ---- 🧑‍🏫 6C-3 첫 제자 민준이 ---- */
  EV.push({
    id: 'pupil-first', who: '체육관', title: '첫 제자 민준이', img: 'assets/gym-interior.jpg',
    cond: function () { return false; },
    text: function () {
      return '민준이 앞에 섰다. 내가 아는 걸 다 꺼내고 싶었는데, 입을 열자 말이 순서를 잃었다.\n\n' +
        '"발… 스텝이 먼저예요. 아니, 가드가 먼저고…."\n\n' +
        '민준이가 나를 올려다봤다. 그 눈빛은, 예전 거울 앞의 내가 알던 눈빛이었다.';
    },
    choices: [
      { label: '손을 직접 잡아 자세를 만든다', note: '몸으로 가르친다', eff: function () { stat('tec', .4); trust(1); return { text: '말 대신 민준이 어깨를 돌려 놓고, 손을 턱 높이에 올렸다.\n\n"이 높이. 자, 한 번 와 봐."\n\n민준이가 한 번 움직였다. 틀렸는데, 눈이 살아났다.' }; } },
      { label: '따라 할 수 있는 것 하나만 준다', note: '한 번에 하나', eff: function () { stat('tec', .5); trust(2); return { text: '"오늘은 발만. 앞, 옆, 뒤. 이거 하나만 한다."\n\n민준이가 한 시간을 발만 옮겼다. 지루해하지 않았다.' }; } },
      { label: '관장님이 가르치는 걸 옆에서 배운다', note: '먼저 배우는 건 나', eff: function () { trust(2); mot(2); return { text: '"관장님, 한 번만 보여 주세요."\n\n관장님이 미트를 들었다. 같은 말도, 관장님 입에서 나오면 순서가 달랐다. 수첩에 받아 적었다.' }; } }
    ]
  });

  /* ---- 🩹 6I-1 그날 밤 ---- */
  EV.push({
    id: 'that-night', who: '새벽 골목', title: '그날 밤', img: 'assets/v950/bg-kr-night.webp',
    cond: function () { return false; },
    text: function () {
      return '굉음이 나고, 차 바퀴가 비명을 질렀다. 그다음엔 하얀 천장이었다.\n\n' +
        '"오른쪽 무릎… 한동안 링은 쉬어야 하겠습니다."\n\n' +
        '선수 생활을 접은 사람들이 이 말을 들었을 때 어떤 얼굴을 했는지, 이제는 알 것 같았다.';
    },
    choices: [
      { label: '"얼마나 쉬어야 해요?"', note: '숫자부터 묻는다', eff: function () { mot(2); return { text: '"수술하고 재활까지, 길면 일 년입니다."\n\n숫자를 듣고 나니, 오히려 마음이 조금 가라앉았다.' }; } },
      { label: '아무 말도 하지 않는다', note: '천장만 본다', eff: function () { fat(4); mot(-4); return { text: '천장을 봤다. 형광등이 하나 깜빡였고, 간호사가 커튼을 쳤다.' }; } },
      { label: '관장님께 전화를 건다', note: '먼저 알린다', eff: function () { trust(3); return { text: '전화는 두 번 울리고 받혔다. "어디 있나."\n\n"병원이요."\n\n그 말만 하고, 관장님이 끊지 않았다.' }; } }
    ]
  });

  /* ---- 🩹 6I-2 수술비 영수증 ---- */
  EV.push({
    id: 'bill', who: '병동', title: '수술비 영수증', img: 'assets/p2/bg-bedroom.webp',
    cond: function () { return false; },
    text: function () {
      return '병동 침대 옆, 영수증이 가지런히 놓여 있었다. 수술비, 입원비, 재활 치료비. 합치면 통장에 있던 숫자를 훌쩍 넘겼다.\n\n' +
        '엄마가 "그만하자"를 세 번째 꺼냈다. 아빠는 그 옆에서 아무 말 없이 계산기를 두드렸다.\n\n' +
        '접힌 영수증 종이가 손끝을 베었다.';
    },
    choices: [
      { label: '엄마에게 미안하다고 말한다', note: '솔직하게', eff: function () { mot(4); return { text: '"미안해요, 엄마."\n\n엄마가 고개를 저었다. "미안한 건… 네가 다친 몸으로 또 하겠다고 할 때 해라."' }; } },
      { label: '통장 잔고를 직접 확인한다', note: '숫자로 본다', eff: function () { mot(2); stat('tec', .3); return { text: '잔고를 세 번 읽었다. 아직 재활은 할 수 있다.\n\n숫자 하나에 기대를 걸기로 했다.' }; } },
      { label: '아빠 옆에 앉는다', note: '말없이', eff: function () { trust(2); mot(3); return { text: '아빠 옆에 앉았다. 계산기 화면에 작은 숫자가 떠 있었다.\n\n아빠가 아무 말 없이, 내 쪽으로 계산기를 살짝 밀었다.' }; } }
    ]
  });

  /* ---- 🩹 6I-3 재활의 바닥 ---- */
  EV.push({
    id: 'rehab-floor', who: '재활실', title: '재활의 바닥', img: 'assets/gym-interior.jpg',
    cond: function () { return false; },
    text: function () {
      return '한 달이 지나고, 또 한 달이 지났다. 물리치료실 바닥에 등을 대고 누워, 다리를 들어 올리는 시간이 제일 길었다.\n\n' +
        '거울 속 몸은 낯설었다. 어깨는 굳고, 다리 근육은 다 빠졌고, 링에 서 있던 사람 같지 않았다.\n\n' +
        '치료사가 말했다. "오늘은 스무 걸음. 넘어져도 제가 받쳐 줄게요."';
    },
    choices: [
      { label: '스무 걸음을 끝까지 걷는다', note: '한 걸음씩', eff: function () { stat('sta', .5); mot(4); return { text: '한 걸음에 땀이 났다. 스무 걸음을 걷고, 치료사의 어깨에 기댔다.\n\n오랜만에 발바닥이 바닥을 기억했다.' }; } },
      { label: '거울을 천천히 본다', note: '낯선 몸을 받아들인다', eff: function () { mot(3); fat(-6); return { text: '거울 앞에 오래 서 있었다. 예전 몸을 찾는 게 아니라, 지금 몸부터 받아들여야 했다.' }; } },
      { label: '링에 가서 관장님을 본다', note: '돌아갈 자리', eff: function () { trust(2); mot(5); return { text: '체육관 문을 열었다. 관장님이 링 청소를 하다 고개를 들었다.\n\n"…왔나."\n\n아무것도 못 하는 몸으로 링 가장자리에 걸터앉았다. 그래도 여기 있었다.' }; } }
    ]
  });

  /* ---- 🏆 7-2 언론 인터뷰와 SNS ---- */
  EV.push({
    id: 'media', who: '인터뷰 룸', title: '언론 인터뷰와 SNS', img: 'assets/arena-pro.webp',
    cond: function () { return false; },
    text: function () {
      return '방송 인터뷰가 끝나자 휴대폰이 울렸다. "우승 한 번은 영웅, 방어 한 번은 전설"이라는 제목의 기사가 벌써 댓글 천 개를 넘겼다.\n\n' +
        '누군가는 "운빨"이라 했고, 누군가는 "동네 체육관 출신이라 더 멋지다"고 했다. 둘 다 틀리지 않았다.\n\n' +
        '윤지아가 문자를 보냈다. "대응할까요, 무시할까요?"';
    },
    choices: [
      { label: '댓글은 안 보고 훈련에 집중한다', note: '링이 답이다', eff: function () { mot(4); stat('pow', .4); return { text: '휴대폰을 가방에 넣고 글러브를 꼈다.\n\n샌드백을 열 번 칠 때쯤, 댓글 소리가 들리지 않았다.' }; } },
      { label: '기사에 정면으로 답한다', note: 'SNS 한 줄', eff: function () { S.fans = num(S.fans) + 15; mot(3); return { text: '"운이면 한 번이죠. 전설은 두 번부터입니다."\n\n한 줄이 다시 화제가 됐다. 팬이 꽤 늘었다.' }; } },
      { label: '가족에게 전화해 안부를 묻는다', note: '링 밖의 사람들', eff: function () { mot(6); fat(-4); return { text: '엄마는 기사를 벌써 읽었다고 했다. "그 댓글들, 다 보지도 마."\n\n전화를 끊고 나니 마음이 한결 가라앉았다.' }; } }
    ]
  });

  /* ---- 🏆 7-3 합숙 — 컷맨 오승민 ---- */
  EV.push({
    id: 'cutman', who: '합숙 캠프', title: '합숙 — 컷맨 오승민의 판단', img: 'assets/v943/staff-cutman.webp',
    cond: function () { return false; },
    text: function () {
      return '합숙 스파링 셋째 날. 눈 위가 찢어졌다. 피가 눈썹을 타고 내려와, 오른쪽 눈이 잘 보이지 않았다.\n\n' +
        '컷맨 오승민이 거즈를 눌러 대며 말했다. "오늘은 스톱. 여기서 더 하면 눈꺼풀 지방이 터집니다. 시합 2라운드에서 출혈이 다시 시작되면, 그때는 심판이 경기를 끝냅니다."\n\n' +
        '관장님이 팔짱을 낀 채 나를 봤다. "네가 정해라."';
    },
    choices: [
      { label: '오늘은 스톱', note: '컷맨의 판단을 따른다', eff: function () { fat(-8); trust(1); return { text: '"여기서 멈추겠습니다."\n\n오승민이 붕대를 단단히 감았다. "잘 정했습니다. 시합 때 두 번 이기려면, 오늘 한 번 안 다치는 거예요."' }; } },
      { label: '한 라운드만 더', note: '할 수 있을 것 같다', eff: function () { fat(8); stat('pow', .4); return { text: '한 라운드를 더 섰다. 솜방망이 같은 잽 한 방에 눈앞이 번쩍였다.\n\n오승민이 고개를 저었다. "이건 제가 적어 뒀습니다."' }; } },
      { label: '상처를 테이프로 꽉 묶고 계속', note: '위험', eff: function () { fat(10); mot(3); return { text: '테이프를 한 겹 더 감았다. 피가 서툴게 멎었다.\n\n거울 속 눈썹은 예전과 달라 보였다. 그게 전부였다.' }; } }
    ]
  });

  /* ---- 🏆 7-4 세계를 앞두고 ---- */
  EV.push({
    id: 'final-eve', who: '호텔 방', title: '세계를 앞두고', img: 'assets/map/city-ny.webp',
    cond: function () { return false; },
    text: function () {
      return '호텔 창밖에 낯선 도시의 불빛이 걸려 있었다. 종이 울리기 전 마지막 밤.\n\n' +
        '관장님은 전화 대신 문자 한 줄을 보냈다. "네가 처음 글러브 낀 날, 손 떨던 거 기억하나. 오늘도 똑같이 떨려라."\n\n' +
        '천장을 보며 숨을 셌다. 하나, 둘. 이번에는 잠이 잘 오지 않았다.';
    },
    choices: [
      { label: '문자에 답한다', note: '"기억합니다"', eff: function () { mot(6); return { text: '"기억합니다. 내일도 그렇게 떨릴 것 같아요."\n\n답장이 바로 왔다. "그래. 떨면 발이 먼저 움직인다."' }; } },
      { label: '창밖의 도시를 오래 본다', note: '조용한 밤', eff: function () { fat(-8); return { text: '한 시간을 서 있었다. 낯선 도시의 불빛이 천천히 꺼져 갔다.' }; } },
      { label: '옛 경기 영상을 다시 본다', note: '눈으로 한 번 더', eff: function () { stat('tec', .5); fat(2); return { text: '이어폰을 꽂고 옛 경기 영상을 돌려 봤다. 그때 못 본 자리가, 이번엔 보였다.' }; } }
    ]
  });

  /* ---- 🧑‍🏫 7C-1 제자 데뷔전 ---- */
  EV.push({
    id: 'corner-debut', who: '대회장 코너', title: '제자 데뷔전 — 첫 세컨드', img: 'assets/arena-local.webp',
    cond: function () { return false; },
    text: function () {
      return '민준이의 첫 공식전. 링 아래 코너에 앉아 수건을 어깨에 걸었다. 손이 떨렸다. 링 위 민준이도 똑같이 떨고 있었다.\n\n' +
        '1라운드가 지나고 민준이가 돌아왔다. "코치님, 저… 상대가 안 보여요."\n\n' +
        '관장님은 옆에 앉아 아무 말도 하지 않았다. 이 코너는 이제 내가 말해야 하는 자리였다.';
    },
    choices: [
      { label: '"이기는 법보다, 지지 않는 법부터"', note: '관장님의 말을 그대로', eff: function () { trust(2); mot(3); return { text: '"지지 않는 법부터 해. 가드 들고, 한 발씩."\n\n민준이가 고개를 끄덕였다. 2라운드에, 처음으로 잽이 맞았다.' }; } },
      { label: '"상대 어깨 보고, 왼쪽으로 돌아"', note: '작전을 짠다', eff: function () { stat('tec', .5); S.fans = num(S.fans) + 5; return { text: '"상대 어깨 볼 수 있어? 왼쪽으로 돌아서, 오른손 들어."\n\n민준이 눈이 커졌다. 3라운드, 처음으로 상대가 한 걸음 물러섰다.' }; } },
      { label: '수건으로 얼굴을 닦아 준다', note: '말 대신', eff: function () { trust(1); mot(4); return { text: '말 대신 수건으로 민준이 이마를 닦았다.\n\n"숨 쉬어. 종 울리면 내 목소리만 들어."\n\n민준이가 처음으로 웃었다.' }; } }
    ]
  });

  /* ---- 🧑‍🏫 7C-2 체육관 위기 — 밀린 임대료 ---- */
  EV.push({
    id: 'rent', who: '체육관 사무실', title: '체육관 위기 — 밀린 임대료', img: 'assets/bg-gym.jpg',
    cond: function () { return false; },
    text: function () {
      return '관장님 책상 위에 고지서가 쌓여 있었다. 밀린 임대료 두 달치, 전기세, 그리고 수리비. 회원은 스무 명도 안 됐다.\n\n' +
        '관장님은 고지서를 뒤집어 놓으며 말했다. "체육관은 이래서 오래 못 간다. 나도 그 말을 수십 번 들었다."\n\n' +
        '윤지아가 말했다. "방법이 없진 않아요. 어떻게 할까요."';
    },
    choices: [
      { label: '제자 대회와 관장님 이름으로 후원을 모은다', note: '바깥에서 끌어온다', eff: function () { S.fans = num(S.fans) + 15; trust(2); return { text: '동네 가게 몇 곳이 후원을 보탰다. 상호가 적힌 티셔츠를 민준이가 입고 링에 올랐다.' }; } },
      { label: '동네 회원을 다시 모집한다', note: '작지만 꾸준하게', eff: function () { mot(3); trust(3); return { text: '전단지를 골목마다 돌렸다. 일주일에 네 명이 문을 열고 들어왔다.\n\n관장님이 고지서를 한 장씩 치웠다.' }; } },
      { label: '내 상금으로 관장님 몫을 낸다', note: '내가 번 돈 — ₩100,000', eff: function () { S.money = Math.max(0, num(S.money) - 100000); trust(5); return { text: '통장에서 십만 원을 꺼냈다. 관장님은 한참 그 돈을 보더니 조용히 받으셨다.\n\n"갚아라. 나중에 체육관 이름 값으로."' }; } }
    ]
  });

  /* ---- 🩹 7I-2 복귀전 — 두 개의 문 ---- */
  EV.push({
    id: 'two-doors', who: '동네 체육관', title: '복귀전 — 한 판만', img: 'assets/arena-local.webp',
    cond: function () { return false; },
    text: function () {
      return '동네 체육관의 낡은 링. 복귀전 종이 울렸다. 1라운드까진 좋았다. 2라운드, 상대의 훅이 턱을 스치자 다리가 굳었다.\n\n' +
        '판정은 졌다. 짐작하고 있었는데도, 숫자가 오르는 걸 보는 건 덤덤하지 않았다.\n\n' +
        '관장님이 링 아래에서 수건을 건넸다. "돌아갈 거냐. 아니면, 남을 거냐."';
    },
    choices: [
      { label: '다시 링으로 돌아간다', note: '한 번 잃었을 뿐이다', eff: function () { r9().route2 = 'back'; mot(8); return { text: '"한 번 졌을 뿐이에요."\n\n관장님이 수건으로 내 얼굴을 덮어 버렸다. 어둠 속에서 웃음이 났다.' }; } },
      { label: '제자를 키우는 쪽으로 간다', note: '관장님 곁에서', eff: function () { r9().route2 = 'coach'; trust(3); return { text: '"제가 링에 서는 대신, 다른 애를 세워 볼게요."\n\n관장님이 한참 나를 보다가, 수건 대신 미트를 내밀었다.' }; } }
    ]
  });

  /* ---- 귀인 4인 — 은퇴한 전 챔피언 (기존 oldMan + 4 = 4+1) ---- */
  function know(id, stKey, n) { try { var r = r9(); r.know[id] = 1; r.mentor[id] = 1; } catch (e) { } stat(stKey, n); }
  EV.push({
    id: 'mentor-foot', who: '전 동양 챔피언 · 배재훈', title: '스텝의 값', img: 'assets/bg-gym.jpg',
    cond: function (s) { s = s || st(); return !!s && clearOf(s, '6-0') && !s.story['mentor-foot']; },
    text: function () {
      return '체육관 구석에서 낡은 트레이닝복 차림의 남자가 줄넘기를 하고 있었다. 관장님이 말했다. "저분이 내가 처음 만난 동양 챔피언이다. 발놀림이 지금도 살아 있어."\n\n' +
        '남자가 줄을 접으며 웃었다. "챔피언이고 뭐고, 나는 발이 늦어서 진 경기가 더 많았어. 한 판만 해 볼까?"';
    },
    choices: [
      { label: '스텝을 배운다', note: '귀인 · 노하우 「스텝」', eff: function () { know('foot', 'spd', 1.2); return { text: '발을 끌지 말고, 밀어 낸다. 한 시간 만에 다리가 뻐근해졌다.\n\n"발이 먼저 가 있으면, 주먹은 따라오게 되어 있다."' }; } },
      { label: '옛 시합 이야기를 듣는다', note: '값을 묻는다', eff: function () { know('foot', 'tec', .8); mot(4); return { text: '"그때 뭘 잘못했어요?"\n\n남자가 웃었다. "이기려고 급했다. 발이 늦은 게 아니라, 마음이 먼저 뛰어나갔지."' }; } },
      { label: '같이 줄넘기만 한다', note: '말 없이', eff: function () { know('foot', 'sta', .9); fat(4); return { text: '아무 말 없이 줄을 잡았다. 남자의 박자에 맞춰 백 개, 이백 개.\n\n끝나고 남자가 엄지를 들었다. "체력은 거짓말을 안 한다."' }; } }
    ]
  });
  EV.push({
    id: 'mentor-counter', who: '전 한국 챔피언 · 문성식', title: '받아치는 손', img: 'assets/gym-interior.jpg',
    cond: function (s) { s = s || st(); return !!s && (clearOf(s, '6-2') || clearOf(s, '6C-3') || clearOf(s, '6I-3')) && !s.story['mentor-counter']; },
    text: function () {
      return '관장님이 미트를 들고 말했다. "내 선배 중에 카운터 하나로 한국 타이틀을 찬 사람이 있다. 오늘 한 번 봐 줄 거다."\n\n' +
        '문성식이라 불리는 남자는 말이 없었다. 미트를 들고, 내 잽이 들어오는 순간에만 "지금."이라고 했다. 세 번에 한 번, 내 손이 먼저 나가 있었다.';
    },
    choices: [
      { label: '카운터 타이밍을 익힌다', note: '귀인 · 노하우 「카운터」', eff: function () { know('counter', 'tec', 1.2); return { text: '"지금." 그 소리에 손이 먼저 나가는 순간을 몸에 새겼다.\n\n남자가 처음으로 웃었다. "그거다. 생각보다 반 박자 늦게 나가야 맞는다."' }; } },
      { label: '맞아 가며 감각을 익힌다', note: '몸으로 외운다', eff: function () { know('counter', 'def', .8); stat('tec', .4); fat(4); return { text: '몇 번은 그대로 맞았다. 턱이 울릴 때마다, 상대 어깨가 먼저 움직인다는 게 보였다.' }; } },
      { label: '왜 그 타이밍인지 묻는다', note: '이유를 안다', eff: function () { know('counter', 'tec', .6); mot(3); return { text: '"왜 하필 그 순간이에요?"\n\n남자가 잠깐 생각했다. "상대가 제일 자신 있는 순간에, 제일 안 보이는 곳이 열린다."' }; } }
    ]
  });
  EV.push({
    id: 'mentor-rehab', who: '재활원 원장 · 한정호', title: '몸을 다시 읽는 법', img: 'assets/gym-interior.jpg',
    /* v9.62 — 버그 5번: 정통 코치 루트에는 6I-3(재기)·7-3(정통) 이 없어 코치 10판 미노출 → 코치 루트 CH.6 제자 이야기 6C-4(첫 스파링 지도)를 조건에 더한다 */
    cond: function (s) { s = s || st(); return !!s && (clearOf(s, '6I-3') || clearOf(s, '7-3') || clearOf(s, '6C-4')) && !s.story['mentor-rehab']; },
    text: function () {
      return '재활실 구석, 흰 가운을 걸친 남자가 내 무릎을 오래 들여다봤다. "나도 선수였다. 국가대표까지 갔다가, 네 나이쯤에 두 번 접었지."\n\n' +
        '그는 내가 걷는 걸 보며 말했다. "아픈 데를 참는 건 선수의 미덕이 아니다. 몸이 보내는 신호를 읽는 게 진짜 실력이야."';
    },
    choices: [
      { label: '재활 루틴을 배운다', note: '귀인 · 노하우 「재활」', eff: function () { know('rehab', 'sta', .9); fat(-10); return { text: '무릎을 아끼는 스트레칭과 걷기 자세를 하나씩 배웠다. 그날 밤, 오랜만에 계단을 편하게 올랐다.' }; } },
      { label: '부상 예방을 배운다', note: '다시 다치지 않게', eff: function () { know('rehab', 'def', .6); mot(3); return { text: '"훈련 전 십 분이 열 달을 아낍니다."\n\n그 말을 수첩 첫 장에 적었다.' }; } },
      { label: '선수 시절 이야기를 듣는다', note: '같은 자리의 사람', eff: function () { know('rehab', 'def', .5); mot(6); return { text: '그가 자기 무릎의 흉터를 보여 줬다. "링에 서지 못하는 게 끝은 아니더라. 네가 날 여기서 만났으니."' }; } }
    ]
  });
  EV.push({
    id: 'mentor-pace', who: '전 세계 챔피언 · 루이스 오르테가', title: '12라운드의 페이스', img: 'assets/arena-world.webp',
    cond: function (s) { s = s || st(); return !!s && (clearOf(s, '7-1') || clearOf(s, '7C-1') || clearOf(s, '7I-1')) && !s.story['mentor-pace']; },
    text: function () {
      return '원정지 체육관에서 늙은 남자가 벽에 기대어 내 스파링을 보고 있었다. 통역이 속삭였다. "저분, 전 세계 챔피언이에요."\n\n' +
        '남자가 손가락으로 자기 관자놀이를 두드렸다. "12라운드는 빠른 놈이 아니라, 안 지치는 놈이 가져간다. 넌 3라운드를 12라운드처럼 싸우고 있어."';
    },
    choices: [
      { label: '라운드 운영을 배운다', note: '귀인 · 노하우 「페이스」', eff: function () { know('pace', 'sta', 1.2); return { text: '1라운드는 견제만, 2라운드는 발로, 3라운드에 승부. 머리로 그린 순서대로 몸이 움직였다.' }; } },
      { label: '페이스를 재는 법을 묻는다', note: '숫자로 안다', eff: function () { know('pace', 'tec', .8); mot(3); return { text: '"호흡이 무너지기 전에 스스로 쉬는 법부터 배워라."\n\n그가 숨을 세는 박자를 알려 줬다.' }; } },
      { label: '같이 12라운드 그림자 복싱을 한다', note: '몸으로 안다', eff: function () { know('pace', 'sta', .9); fat(6); return { text: '열두 라운드를 나눠 섰다. 마지막 라운드에도 가드가 올라와 있었다.\n\n남자가 웃으며 어깨를 두드렸다.' }; } }
    ]
  });

  /* ---- 자연 연애 조우 6종 — 기존 65인 인연 풀 · 등급 버프(v935) 재활용 ---- */
  function loveBusy(s) { try { return !!(s.love || s.married || (s.v933 && s.v933.partner)); } catch (e) { return false; } }
  function meetLove() {
    try {
      var V950 = W.V950; if (!V950 || typeof V950.pickPartner !== 'function') return null;
      var l = V950.pickPartner(); if (!l) return null;
      var d = (W.V933 && typeof V933.data === 'function') ? V933.data() : null;
      if (!d) return null;
      if (!d.owned || typeof d.owned !== 'object') d.owned = {};
      if (!d.owned[l.id]) d.owned[l.id] = { n: 1, aff: 10, at: num(S.months) };
      if (num(S.age) >= 19 && !S.love && !S.married && !d.partner && (!W.V933 || !V933.romanceOk || V933.romanceOk(l))) d.partner = l.id;
      saveNow();
      return l;
    } catch (e) { return null; }
  }
  V.meetLove = meetLove;
  function encNeed(s, id) { s = s || st(); return !!s && num(s.age) >= 19 && !loveBusy(s) && !s.story[id]; }
  function meetText(place) {
    var l = meetLove();
    if (!l) return '이름을 적어 두려는데, 손이 멈췄다. 지금은 누군가를 곁에 둘 때가 아닌가 보다.';
    return l.name + ' — ' + (l.job || '') + '. 웃으며 연락처를 적어 건넸다. ' + place + ' 연인 카드가 손에 들어왔다. 곁에 두면 호감도 10부터 시작한다.';
  }
  function encEvent(id, who, title, img, p1, p2, p3, accLabel, accNote, altLabel, altNote) {
    EV.push({
      id: id, who: who, title: title, img: img,
      cond: function (s) { return encNeed(s, id); },
      text: function () { return p1 + '\n\n' + p2 + '\n\n' + p3; },
      choices: [
        { label: accLabel, note: accNote, eff: function () { return { text: meetText('자연스레 이름과 연락처를 주고받았다.') }; } },
        { label: altLabel, note: altNote, eff: function () { mot(3); return { text: altNote === '짧은 인사' ? '고개만 살짝 끄덕이고 지나쳤다. 나쁘지 않은 저녁이었다.' : p3 }; } },
        { label: '그냥 웃고 지나간다', note: '짧은 인사', eff: function () { mot(2); return { text: '고개만 살짝 끄덕이고 지나쳤다. 나쁘지 않은 저녁이었다.' }; } }
      ]
    });
  }
  encEvent('enc-study', '도서관 열람실', '야자 끝, 같은 자리', 'assets/v950/bg-study-desk.webp',
    '도서관 열람실, 마감 종이 울리기 전. 자리마다 스탠드가 하나씩 꺼지고 있었다.',
    '옆자리 사람이 책을 덮으며 말을 걸었다. "매일 이 시간에 오시죠? 시합 영상 보시던데."',
    '형광등이 꺼져 가는 열람실에서, 두 사람의 책상만 아직 밝았다.',
    '이름을 묻는다', '연인 카드 · 호감도 10', '같이 나가는 길에 몇 마디', '도서관 앞에서 짧게 인사');
  encEvent('enc-work', '동네 카페', '같은 시간의 단골', 'assets/v950/bg-market-day.webp',
    '알바를 마치고 나오는 길, 같은 시간에 같은 자리에 앉아 노트북을 두드리는 사람이 있었다.',
    '오늘은 그쪽이 먼저 컵을 놓고 웃었다. "여기 알바생이셨죠? 마감할 때마다 커피 두 잔씩 시키셔서 기억에 남았어요."',
    '카페 불빛이 하나씩 꺼지는 시간이었다.',
    '이름을 묻는다', '연인 카드 · 호감도 10', '커피 한 잔 산다', '마감 커피 두 잔');
  encEvent('enc-gym', '체육관 링 앞', '물병을 건네는 사람', 'assets/gym-interior.jpg',
    '훈련을 마치고 링 밖에 앉아 있는데, 누군가 차가운 물병을 옆에 놓았다.',
    '"방금 그 스파링, 대단하시던데요. 저는 옆 반에서 배우고 있어요."',
    '체육관 형광등 아래, 물병에 맺힌 물방울이 천천히 아래로 흘렀다.',
    '이름을 묻는다', '연인 카드 · 호감도 10', '다음 스파링 같이 하자고 한다', '같은 시간 링 약속');
  encEvent('enc-care', '병원 대기실', '대기실의 같은 번호', 'assets/bg-gym.jpg',
    '진료 대기 번호가 하나씩 불리고 있었다. 옆자리 사람이 팔에 붕대를 감고 나를 힐끗 봤다.',
    '"혹시 복싱하세요? 저도 배우다가 손목을 다쳐서요."',
    '번호가 우리를 두 번 건너뛰었다. 기다리는 동안 말이 길어졌다.',
    '이름을 묻는다', '연인 카드 · 호감도 10', '재활 정보를 나눈다', '재활 정보 교환');
  encEvent('enc-walk', '강변 산책로', '로드워크와 강아지 목줄', 'assets/bg-river.jpg',
    '새벽 로드워크를 마치고 걷는 강변 길, 목줄이 발에 감긴 작은 강아지가 내 앞을 막았다.',
    '"죄송해요! 얘가 사람 보면 반가워서… 매일 이 시간에 뛰시죠?"',
    '해가 막 떠오르는 강가에서, 강아지가 내 운동화 냄새를 맡았다.',
    '이름을 묻는다', '연인 카드 · 호감도 10', '강아지를 한 번 안아 본다', '강아지와 잠깐 인사');
  encEvent('enc-food', '동네 국밥집', '국물 두 그릇', 'assets/v950/bg-west-diner.webp',
    '이른 아침 국밥집. 자리가 하나뿐이라, 낯선 사람과 마주 앉았다.',
    '국물을 부르던 사람이 나를 보고 웃었다. "아침부터 훈련 다니세요? 저도 이 집에서 제일 자주 보는 얼굴이에요."',
    '김이 오르는 국물 사이로, 이야기가 조금씩 식어 갔다.',
    '이름을 묻는다', '연인 카드 · 호감도 10', '국물 한 그릇 더 시킨다', '국밥 한 그릇 더');

  if (W.V5_STORIES) { for (var ei = 0; ei < EV.length; ei++) V5_STORIES.push(EV[ei]); }
  V.events = EV;

  /* ------------------------------------------------------------------ 7. 엔딩 6종 (9.4 우선순위) */
  function loveName(s) {
    try {
      if (s.love && W.LOVES && LOVES[s.love.id]) return LOVES[s.love.id].name;
      if (s.v933 && s.v933.partner && W.V933DATA) {
        var its = V933DATA.lovers.items;
        for (var i = 0; i < its.length; i++) if (its[i].id === s.v933.partner) return its[i].name;
      }
    } catch (e) { }
    return '';
  }
  function loverBadge(s) {
    var n = loveName(s);
    if (s.married) return n ? n + '와 결혼' : '결혼';
    if (n) return n + '와 연인';
    return '';
  }
  var E = {
    unbeaten: { k: 'unbeaten', kind: 'unbeaten', title: '불패의 챔피언', route: '🏆 정통 챔피언', cond: '정통 챔피언 루트 · 7-6 1차 방어전 클리어', hint: '네 번의 방어전을 지켜낸 챔피언. 칭호 「불패의 챔피언」',
      body: function () { return '통합 타이틀을 지키고, 첫 방어전에서도 벨트는 허리에 남았다.\n\n방송 카메라는 나를 "불패"라고 불렀다. 나는 그 말이 무섭지 않다고 답했지만, 사실은 매일 아침 거울 앞에서 그 말이 떨리게 했다.\n\n스물일곱, 벨트를 내려놓는 날에도 마지막으로 체육관 계단을 오르며 숨을 셌다. 하나, 둘. 그 박자는 처음 글러브를 낀 날의 그대로였다.'; },
      got: function (s) { return doneOf(s, '7-6') || r9(s).endings.unbeaten === 1; } },
    season: { k: 'season', kind: 'season', title: '링 위의 계절', route: '🏆 정통 챔피언', cond: '정통 챔피언 루트 · 7-5 통합 타이틀 클리어 (방어전 전 은퇴) / 스물일곱', hint: '통합 타이틀을 차지했지만 방어전은 치르지 않았다. 칭호 「링 위의 계절」',
      body: function () { return '통합 타이틀 12라운드의 마지막 1분, 종이 울렸다. 세계는 내 것이었다.\n\n방어전은 치르지 않았다. 몸이 더 버티지 못했고, 더 버티게 두고 싶지도 않았다. 관장님은 "잘 내려왔다"고만 하셨다.\n\n스물일곱, 링 위의 계절이 지나갔다. 글러브를 벽에 걸고도, 새벽이면 발은 먼저 계단을 오른다.'; },
      got: function (s) { return doneOf(s, '7-5') || r9(s).endings.season === 1; } },
    coach: { k: 'coach', kind: 'coach', title: '체육관을 이은 사람', route: '🧑‍🏫 코치·지도자', cond: '코치 루트 · 7C-3 전국 신인전 세컨드 클리어 / 스물일곱', hint: '관장님의 미트를 이어받아 체육관의 열쇠를 쥐었다. 칭호 「체육관을 이은 사람」',
      body: function () { return '관장님이 미트를 내려놓고 의자에 앉았다. 간판 아래, 이름 옆에 내 이름이 붙었다.\n\n민준이는 전국 신인전 결승에서 졌다. 이틀 뒤, 다시 체육관 문을 열고 들어왔다. 그게 내가 가르친 전부였다.\n\n스물일곱, 나는 링 위가 아니라 링 옆에 선다. 언젠가 누군가 다시 이 자리에 서면, 그때는 이 열쇠를 넘겨주면 된다.'; },
      got: function (s) { return doneOf(s, '7C-E') || doneOf(s, '7C-3') || r9(s).endings.coach === 1; } },
    comeback: { k: 'comeback', kind: 'comeback', title: '돌아온 자', route: '🩹 사고·부상 재기', cond: '재기 루트 · 7I-2 「다시 링으로」 → 7I-3 언더독 증명전 클리어', hint: '한 번 잃고 다시 선 언더독. 칭호 「돌아온 자」',
      body: function () { return '한 번 잃고, 다시 섰다. 언더독이라는 말이 이렇게 무겁다는 걸 그때 처음 알았다.\n\n마지막 라운드에서 종이 울렸을 때, 관중석은 조용했다. 그리고 누군가 먼저 손뼉을 쳤다. 관장님이었다.\n\n스물일곱, 나는 세 번 넘어지고 네 번 일어난 사람이다. 그걸로 충분했다.'; },
      got: function (s) { return doneOf(s, '7I-E') || doneOf(s, '7I-3') || r9(s).endings.comeback === 1; } },
    family: { k: 'family', kind: 'family', title: '링 밖의 가족', route: '💍 사랑·일상', cond: '결혼한 채 루트 엔딩(1~4)에 닿지 못한 채 스물일곱', hint: '결혼 · 링 밖의 계절. 칭호 「링 밖의 가족」',
      body: function () { return '링에서 멀어진 뒤에도 아침은 어김없이 왔다.\n\n식탁에 마주 앉아 밥을 먹고, 누군가의 이름을 부르고, 그 이름이 대답하는 하루. 트로피보다 오래 남는 건 그 소리였다.\n\n링 밖에도 계절은 돌았다. 나는 그 계절을, 링 위보다 오래 지켜냈다.'; },
      got: function (s) { return r9(s).endings.family === 1 || !!(s.married && num(s.age) >= 27); } },
    quiet: { k: 'quiet', kind: '', title: '아쉬운 은퇴', route: '🌙 링 밖의 사람', cond: '스물일곱에 위 어느 엔딩에도 닿지 못함 (정상급 선수 / 링 옆의 사람)', hint: '아쉬운 은퇴 · 정상급 선수 또는 링 옆의 사람',
      body: function (s) { return '스물일곱, 글러브를 벗었다. 링에 선 날보다 링 옆에 있던 날이 더 많아진 계절이었다.\n\n마지막 경기 뒤에도 체육관 조명은 그대로였다. 관장님이 미트를 들어 주었고, 나는 그 소리가 크게 울리는 걸 들었다.\n\n' + (num(s.titles) >= 1 ? '우승 ' + num(s.titles) + '번. 이름은 남았고, 벨트는 다음 사람에게 갔다.' : '벨트는 끝내 허리에 걸지 못했다. 그래도 이 계단을 오르는 법은 배웠다.'); },
      got: function (s) { return r9(s).endings.quiet === 1; } }
  };
  var ENDS = [E.coach, E.comeback, E.unbeaten, E.season, E.family, E.quiet];
  V.ENDS = ENDS; V.E = E;

  function endingOf(s) {
    s = s || st(); if (!s) return E.quiet;
    var r = r9(s), rt = r.route || 'champ', r2 = r.route2 || '';
    var c = function (id) { return doneOf(s, id); };
    /* v9.60 — 엔딩 카드(7-7·7C-E·7I-E)의 클리어 자체를 루트 달성으로 세지 않는다.
       카드를 열었다는 이유만으로 루트 엔딩(「링 위의 계절」·「돌아온 자」)이 덮이던 자기 충족 판정을 없애고,
       실제 마지막 칸(7-5·7-6 / 7C-3 / 7I-3)과 스물일곱 낙관(코치는 7C-2)만 본다 → 못 채우면 「아쉬운 은퇴」 */
    if (rt === 'coach' || (rt === 'injury' && r2 === 'coach')) {
      if (c('7C-3')) return E.coach;
      if (num(s.age) >= 27 && c('7C-2')) return E.coach;
    }
    if (rt === 'injury' && r2 === 'back' && c('7I-3')) return E.comeback;
    if (rt === 'champ') {
      if (c('7-6')) return E.unbeaten;
      if (c('7-5')) return E.season;
    }
    if (s.married) return E.family;
    return E.quiet;
  }
  V.endingOf = endingOf;

  /* ------------------------------------------------------------------ 8. 엔딩 카드 (V946.endCard 교체) */
  function stageOfUnused() { return null; }
  function isDone(id, s) { try { return V946.state(stageOf(id)) === 'done'; } catch (e) { return clearOf(s, id); } }
  function grantChTitle(chN, out) {
    try {
      var s = st(), v = V946.ensure(s), CH = V946.chapters, ST = V946.stages, i;
      var ok = true;
      for (i = 0; i < ST.length; i++) {
        if (ST[i].ch !== chN) continue;
        var k = V946.state(ST[i]);
        var res = (k === 'done' || k === 'skip') || (ST[i].kind === 'end' && V946.endReady(s, ST[i]));
        if (!res) { ok = false; break; }
      }
      if (ok) {
        var t = CH[chN - 1].title;
        if (v.titles.indexOf(t) < 0) { v.titles.push(t); if (out) out.push('칭호 「' + t + '」'); }
      }
    } catch (e) { }
  }
  function end56HTML(s) {
    var recap = ''; try { recap = v93Recap(); } catch (e) { }
    var t5 = '링 위의 계절'; try { t5 = V946.chapters[4].title; } catch (e) { }
    return '<div class="kicker-sm">ENDING · ' + escH(s.age) + '세</div><h3>링 위의 계절</h3>' +
      '<div class="body" style="color:#e6edf3;font-size:14px;line-height:1.8">' + escH('세계 타이틀까지 지나온 링. 벨트를 내려놓는 날에도, 발은 아직 계단을 오르는 법을 기억하고 있다.\n\n' + recap) + '</div>' +
      '<div class="v946-rv"><div class="row"><span>칭호</span><b>' + escH(t5) + '</b></div></div>' +
      '<div class="v946-bnote">5장의 끝 · 하지만 링은 끝나지 않았다. 6장 「챔피언의 갈림길」에서 이야기가 이어져요.</div>' +
      '<button class="cta" onclick="UI.closeSheet()">계속' + icon('arrow') + '</button>';
  }
  function endRouteHTML(s, e) {
    var lb = loverBadge(s);
    return '<div class="kicker-sm">ENDING · ' + escH(s.age) + '세</div><h3>' + escH(e.title) + '</h3>' +
      '<div class="body" style="color:#e6edf3;font-size:14px;line-height:1.8">' + escH(e.body(s)) + '</div>' +
      '<div class="v946-rv">' +
      '<div class="row"><span>칭호</span><b>' + escH(e.title) + '</b></div>' +
      '<div class="row"><span>루트</span><b>' + escH(e.route) + '</b></div>' +
      (lb ? '<div class="row"><span>곁의 사람</span><b>♥ ' + escH(lb) + '</b></div>' : '') +
      '</div>' +
      '<div class="v946-bnote">' + escH(e.hint) + ' · 이 엔딩은 스토리 보드의 「엔딩 도감」에 남아요.</div>' +
      '<button class="cta" onclick="UI.closeSheet()">계속' + icon('arrow') + '</button>';
  }
  function endCard(id) {
    var s = st(); if (!s) return;
    var v = V946.ensure(s); var stg = stageOf(id); if (!stg) return;
    if (isDone(id, s)) { say('이미 지나온 계절이에요', 'STORY'); return; }
    v.clear[id] = 1;
    var out = [];
    try { grantChTitle(stg.ch, out); } catch (e) { }
    var e = endingOf(s);
    if (id !== '5-6') { try { r9(s).endings[e.k] = 1; r9(s).ending = e.k; } catch (e1) { } }
    saveNow();
    try { showSheetDark(id === '5-6' ? end56HTML(s) : endRouteHTML(s, e)); } catch (e2) { }
    try { V946._onClose = function () { V946.open(); }; } catch (e3) { }
    sfx(id === '5-6' ? 'win' : 'card');
  }
  if (W.V946) V946.endCard = endCard;

  /* ------------------------------------------------------------------ 9. 엔딩 도감 + 귀인 노하우 (스토리 보드 아래) */
  var MENTORS = [
    { id: 'foot', name: '배재훈 · 전 동양 챔피언', know: '스텝' },
    { id: 'counter', name: '문성식 · 전 한국 챔피언', know: '카운터' },
    { id: 'pace', name: '루이스 오르테가 · 전 세계 챔피언', know: '페이스' },
    { id: 'rehab', name: '한정호 · 재활원 원장', know: '재활' }
  ];
  function dexHTML(s) {
    if (!s) return '';
    var r = r9(s), i, got = 0, rows = '';
    for (i = 0; i < ENDS.length; i++) {
      var e = ENDS[i], on = false;
      try { on = !!e.got(s); } catch (er) { on = false; }
      if (on) got++;
      rows += '<div class="v947-ende' + (on ? ' on' : '') + '" data-v947-end="' + e.k + '"><b><i>' + (on ? '달성' : '미달성') + '</i>' + escH(e.title) + '</b><span>' + escH(e.cond) + '</span></div>';
    }
    var mrows = '', mk = 0;
    for (i = 0; i < MENTORS.length; i++) {
      var m = MENTORS[i], has = !!r.know[m.id];
      if (has) mk++;
      mrows += '<div class="v947-ende' + (has ? ' on' : '') + '" data-v947-mentor="' + m.id + '"><b><i>' + (has ? '전수' : '미조우') + '</i>' + escH(m.name) + '</b><span>노하우 「' + escH(m.know) + '」 · ' + (has ? '능력치 보너스를 받았다' : '스토리 보드 에피소드에서 만난다') + '</span></div>';
    }
    var rt = r.route, rb = '';
    if (rt) rb = '<div class="v946-titles"><small>이번 생의 길</small><b>' + escH({ champ: '🏆 정통 챔피언', coach: '🧑‍🏫 코치·지도자', injury: '🩹 사고·부상 재기', night: '🌙 밤일의 한 달' }[rt] || rt) + '</b>' +
      (r.nights ? '<b>밤일 ' + num(r.nights) + '개월</b>' : '') + (r.lead ? '<b>제자 지도 ' + num(r.lead) + '회</b>' : '') + (r.cwins ? '<b>복귀 후 ' + num(r.cwins) + '승</b>' : '') + '</div>';
    return rb +
      '<details class="v947-dex" data-v947-dex="1"><summary><b>엔딩 6종</b><span>도달한 엔딩 도감</span><em>' + got + ' / ' + ENDS.length + '</em></summary><div class="list">' + rows + '</div></details>' +
      '<details class="v947-dex" data-v947-mentor-box="1"><summary><b>귀인 · 노하우</b><span>은퇴한 전 챔피언 4인</span><em>' + mk + ' / ' + MENTORS.length + '</em></summary><div class="list">' + mrows + '</div></details>';
  }
  V.dexHTML = function () { return dexHTML(st()); };
  if (W.V946 && typeof V946.html === 'function') {
    var _html = V946.html;
    V946.html = function () {
      var h = _html.apply(this, arguments);
      try { if (h && h.indexOf('data-v946="1"') >= 0) h = h.replace(/<\/div>\s*$/, dexHTML(st()) + '</div>'); } catch (e) { }
      return h;
    };
    try {
      if (W.V7SCENES && V7SCENES.v946story) {
        V7SCENES.v946story.sub = 'STORY · ' + V946.chapters.length + '장 · ' + V946.stages.length + '스테이지';
        V7SCENES.v946story.html = function () { return V946.html(); };
      }
    } catch (e) { }
  }

  /* ------------------------------------------------------------------ 10. 진행 적립 — lead(coach) · cwins(injury→back) */
  function beforeAct(tid) {
    var o = { ap: 0, tc: 0 };
    try { o.ap = (typeof apLeft === 'function') ? num(apLeft()) : num(S && S.ap); o.tc = num(S && S.trainCount && S.trainCount[tid]); } catch (e) { }
    return o;
  }
  function countLead(tid, b) {
    try {
      if (!W.S || !S) return;
      if (tid !== 'mitt' && tid !== 'spar') return;
      var rt = r9(S).route; if (!(rt === 'coach' || (rt === 'injury' && r9(S).route2 === 'coach'))) return;
      var apAfter = (typeof apLeft === 'function') ? num(apLeft()) : num(S.ap);
      var ran = apAfter < b.ap || num(S.trainCount && S.trainCount[tid]) > b.tc;
      if (!ran) return;
      r9(S).lead = num(r9(S).lead) + 1;
    } catch (e) { }
  }
  V.countLead = countLead;
  ['doAction', 'doActionSilent'].forEach(function (fn) {
    if (typeof W[fn] !== 'function' || W[fn].__v957) return;
    var orig = W[fn];
    var w = function (tid) { var b = beforeAct(tid); var r = orig.apply(this, arguments); countLead(tid, b); return r; };
    w.__v957 = true;
    W[fn] = w;
    try { if (W.UI && typeof UI[fn] === 'function') UI[fn] = w; } catch (e) { }
  });
  function countWin(delta) {
    try {
      if (!W.S || !S || !(delta > 0)) return 0;
      var r = r9(S);
      if (r.route === 'injury' && r.route2 === 'back') { r.cwins = num(r.cwins) + delta; saveNow(); return r.cwins; }
    } catch (e) { }
    return 0;
  }
  V.countWin = countWin;
  if (typeof W.finishMatch === 'function' && !W.finishMatch.__v957) {
    var _fm = W.finishMatch;
    var fm = function () {
      var w0 = num(W.S && S.wins);
      var r = _fm.apply(this, arguments);
      try { countWin(num(W.S && S.wins) - w0); } catch (e) { }
      return r;
    };
    fm.__v957 = true;
    W.finishMatch = fm;
    try { if (W.UI && typeof UI.finishMatch === 'function') UI.finishMatch = fm; } catch (e) { }
  }

  /* ------------------------------------------------------------------ 11. hold — 조건에 막힌 선택은 클리어를 되돌린다 */
  function hold(stg, i) {
    try {
      var r = r9();
      if (!r.flags.hold) return false;
      r.flags.hold = 0;
      /* v9.61 — 밤일의 한 달(6N-1) 보류는 그 달을 소진한다: 같은 달 재탭 차단용으로 결정한 달을 남긴다 */
      if (stg && stg.src === 'night-month') r.flags.holdM = num(st() && st().months);
      try { if (S.story && stg && stg.src) delete S.story[stg.src]; } catch (e) { }
      try { if (S.ev && stg && stg.src) delete S.ev[stg.src]; } catch (e2) { }
      return true;
    } catch (e) { return false; }
  }
  function holdNote() { try { return r9().flags.holdNote || '아직 때가 아니에요'; } catch (e) { return '아직 때가 아니에요'; } }
  V.hold = hold; V.holdNote = holdNote;

  /* ------------------------------------------------------------------ 12. 27세 엔딩 · 명예의 전당 연결 (기존 ending() 위에 씌운다) */
  if (typeof W.lifeKindLabel === 'function' && !W.lifeKindLabel.__v957) {
    var _lkl = W.lifeKindLabel;
    var lkl = function (k) {
      if (k === 'coach') return '체육관을 이은 사람';
      if (k === 'comeback') return '돌아온 자';
      if (k === 'unbeaten') return '불패의 챔피언';
      if (k === 'season') return '링 위의 계절';
      if (k === 'family') return '링 밖의 가족';
      return _lkl.apply(this, arguments);
    };
    lkl.__v957 = true;
    W.lifeKindLabel = lkl;
  }
  if (typeof W.legacyOfRec === 'function' && !W.legacyOfRec.__v957) {
    var _lgr = W.legacyOfRec;
    var lgr = function (rec) {
      var base = _lgr.apply(this, arguments);
      try {
        if (rec && rec.kind === 'coach') base += 25;
        else if (rec && rec.kind === 'comeback') base += 22;
        else if (rec && rec.kind === 'unbeaten') base += 30;
        else if (rec && rec.kind === 'season') base += 20;
      } catch (e) { }
      return base;
    };
    lgr.__v957 = true;
    W.legacyOfRec = lgr;
  }
  if (typeof W.archiveLife === 'function' && !W.archiveLife.__v957) {
    var _arch = W.archiveLife;
    var arch = function (kind) {
      var k2 = kind;
      try {
        if (kind !== 'partway') {
          var e = endingOf(W.S);
          if (e && e.kind) k2 = e.kind;
        }
      } catch (e1) { }
      var rec = _arch.call(this, k2);
      try {
        if (rec && rec.married && !rec.love && W.S && W.S.v933 && W.S.v933.partner && !W.S.love) {
          var pn = loveName(W.S);
          if (pn) {
            rec.love = pn;
            var ha = readHall();
            if (ha.length && ha[ha.length - 1].run === rec.run) { ha[ha.length - 1].love = pn; writeHall(ha); }
          }
        }
      } catch (e2) { }
      return rec;
    };
    arch.__v957 = true;
    W.archiveLife = arch;
  }
  if (typeof W.ending === 'function' && !W.ending.__v957) {
    var _ending = W.ending;
    var endW = function () {
      var s = st(), e = null;
      try { e = endingOf(s); r9(s).ending = e.k; r9(s).endings[e.k] = 1; saveNow(); } catch (e1) { }
      var r = _ending.apply(this, arguments);
      try {
        if (e && e.k && e.k !== 'quiet') {
          var box = document.querySelector('.ending-in');
          if (box) {
            var h1 = box.querySelector('h1'); if (h1) h1.textContent = e.title;
            var divs = box.querySelectorAll('div'), bodyEl = null;
            for (var i = 0; i < divs.length; i++) { if (divs[i].style && divs[i].style.whiteSpace === 'pre-wrap') { bodyEl = divs[i]; break; } }
            if (bodyEl) bodyEl.textContent = e.body(s);
            try { s.ending = e.title; } catch (e2) { }
            if (!box.querySelector('[data-v947-end]')) {
              var lb = loverBadge(s);
              var blk = document.createElement('div');
              blk.setAttribute('data-v947-end', '1');
              blk.style.cssText = 'margin-top:12px;padding:11px 13px;border-radius:13px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.18);color:#eef4fb;font-size:12px;line-height:1.7';
              blk.innerHTML = '<div style="font-size:9px;letter-spacing:.22em;color:#ffd873;font-weight:900">ENDING COLLECTION · ' + escH(e.cond) + '</div>' +
                '<div style="margin-top:3px">다음 회차에 이어지는 것 — ' + escH(e.k === 'coach' ? '관장님 신뢰 +10으로 시작 · 신뢰 획득 +10%' : e.k === 'comeback' ? '부상 회복이 한 달 빨라진다' : e.k === 'unbeaten' ? '팬 +5로 시작 · 유산 +10P' : '팬 +5로 시작') + '</div>' +
                (lb ? '<div style="margin-top:3px">♥ ' + escH(lb) + ' — 곁의 사람과 함께한 계절</div>' : '');
              var anchor = box.querySelector('.card.tight');
              if (anchor && anchor.parentNode === box) box.insertBefore(blk, anchor); else box.appendChild(blk);
            }
          }
        }
      } catch (e3) { }
      return r;
    };
    endW.__v957 = true;
    W.ending = endW;
  }

  /* ------------------------------------------------------------------ 13. S.v947 부팅 — ensureState 래핑 (멱등) */
  if (typeof W.ensureState === 'function' && !W.ensureState.__v957) {
    var _ens = W.ensureState;
    var ens = function () { var r = _ens.apply(this, arguments); try { r9(arguments[0] || r || W.S); } catch (e) { } return r; };
    ens.__v957 = true;
    W.ensureState = ens;
  }
  try { if (W.S) r9(W.S); } catch (e) { }

  /* ------------------------------------------------------------------ 14. v9.59 — 「링 밖의 가족」 결혼 경로 (S.v933.partner ↔ UI.marry 일원화) */
  var V959 = W.V959 = W.V959 || { ver: '9.59' };
  function v933Item(id) {
    try {
      var its = (W.V933DATA && V933DATA.lovers && V933DATA.lovers.items) || [];
      for (var i = 0; i < its.length; i++) if (its[i].id === id) return its[i];
    } catch (e) { }
    return null;
  }
  function v933Img(it) {
    var base = 'assets/v933/';
    try { if (W.V933DATA && V933DATA.basePath) base = V933DATA.basePath; } catch (e) { }
    return base + (it && it.file ? it.file : '');
  }
  /* 지금 곁에 있는 사람 — S.love(고정 인연 · v9.7 50인) 우선, 없으면 v9.33 자연 연애 파트너(S.v933.partner) */
  function partnerOf(s) {
    s = s || st(); if (!s || s.love) return null;
    var d = s.v933; if (!d || !d.partner) return null;
    var it = v933Item(d.partner); if (!it || it.fixed) return null;
    var o = d.owned && d.owned[d.partner];
    return { id: it.id, name: it.name, img: v933Img(it), job: it.job || '', where: it.job || '', aff: cl(Math.round(num(o && o.aff)), 0, 100), tier: it.tier || 'F', from: 'partner', item: it };
  }
  function loverOf(s) {
    s = s || st(); if (!s) return null;
    if (s.love && s.love.id) {
      var aff = cl(Math.round(num(s.love.aff)), 0, 100);
      var L = null; try { L = W.LOVES && LOVES[s.love.id] ? LOVES[s.love.id] : null; } catch (e) { L = null; }
      if (L) return { id: s.love.id, name: L.name, img: L.img || '', where: L.where || '', aff: aff, from: 'love' };
      var it = v933Item(s.love.id);
      if (it) return { id: it.id, name: it.name, img: v933Img(it), job: it.job || '', where: it.job || '', aff: aff, tier: it.tier || 'F', from: 'love', item: it };
      return { id: s.love.id, name: '연인', img: '', where: '', aff: aff, from: 'love' };
    }
    return partnerOf(s);
  }
  function canMarry(s) {
    s = s || st(); if (!s || s.married) return false;
    var lv = loverOf(s); if (!lv) return false;
    return lv.aff >= 70 && num(s.house) >= 2 && num(s.age) >= 20;
  }
  V959.loverOf = loverOf; V959.partnerOf = partnerOf; V959.canMarry = canMarry;
  function tierNm(aff) { return aff >= 90 ? '한 사람' : aff >= 75 ? '깊어짐' : aff >= 50 ? '다정함' : aff >= 25 ? '가까워짐' : '첫 만남'; }
  function partnerInner(p) {
    var s = st(), m = !!(s && s.married), tier = p.tier || 'F';
    var html = '<div class="v97-h"><b>' + (m ? '배우자' : '연인') + '</b><span>BOND · ' + tierNm(p.aff) + '</span><i>' + escH(tier) + '급</i></div>' +
      '<div class="v97lv"><div class="v97lv-ph"><img src="' + escH(p.img) + '" alt="" style="object-position:50% 20%"></div>' +
      '<div class="v97lv-b"><div class="nm">' + escH(p.name) + ' <span class="v97-g ' + escH(tier) + '">' + escH(tier) + '</span></div>' +
      '<div class="sp">' + escH(p.job || '인연') + '</div>' +
      '<div class="af"><span style="font-size:9px;color:#93a3b8">호감</span><span class="b"><i style="width:' + p.aff + '%"></i></span><span class="n">' + p.aff + '</span></div></div></div>';
    if (m) html += '<div class="v97-note" data-v959-spouse="1">부부 · ' + escH(p.name) + '은 이제 링 밖의 가족이에요.</div>';
    else if (canMarry(s)) html += '<button class="v97-goldbtn" data-v959-propose="1" style="width:100%;margin-top:7px;height:34px;font-size:11.5px" onclick="UI.marry()">청혼하기</button>';
    else html += '<div class="v97-note" data-v959-need="1">청혼 조건 — 호감도 70(지금 ' + p.aff + ') · 독립한 집 · 스무 살 이상</div>';
    html += '<div class="v97-act"><button data-v959-visit="1" onclick="V933.visit(\'' + p.id + '\')">안부 전하기<small style="opacity:.7"> · +12</small></button>' +
      '<button data-v959-date="1" onclick="UI.v97Date()">🌇 데이트<small style="opacity:.7"> · 3만</small></button></div>';
    return html;
  }
  function partnerPanel(p) { return '<div class="v97p" data-v959-partner="1">' + partnerInner(p) + '</div>'; }
  /* 청혼 — S.love 가 없어도 v9.33 파트너면 UI.marry 한 곳에서 결혼한다 (새 저장 키 0) */
  function marry959() {
    var s = st(); if (!s) return false;
    var lv = loverOf(s);
    if (!lv) { say('아직은 때가 아니에요', '결혼'); return false; }
    if (s.married) { say('이미 결혼했어요', '결혼'); return false; }
    if (!canMarry(s)) { say('아직은 때가 아니에요', '결혼'); return false; }
    s.married = true; s.money = num(s.money) - 300000;
    var nc = null; try { nc = grantCard('marriage'); } catch (e) { }
    if (lv.from === 'partner') {
      try {
        ensureState(s);
        var v = s.v97;
        if (v) {
          if (v.snap && typeof v.snap === 'object') v.snap.married = true;
          if (Object.prototype.toString.call(v.tl) === '[object Array]') v.tl.push({ n: num(s.months), a: num(s.age), k: 'love', t: '결혼', s: lv.name + '와 서약했다' });
        }
      } catch (e) { }
    }
    saveNow(); sfx('win');
    var body = lv.name + '와 작은 예식장에서 서약했다.\n\n링 위가 아닌 곳에서 울린 벨이었다. 관장님이 맨 뒷줄에 앉아 계셨다.\n\n그날 밤, 두 사람은 신혼집 창문을 열고 오래 이야기했다.';
    try {
      showSheet('<div class="kicker-sm">결혼</div><h3>' + escH(lv.name) + '와</h3>' +
        '<img src="' + escH(lv.img) + '" alt="" style="width:100%;max-height:240px;object-fit:cover;object-position:50% 20%;border-radius:16px;margin:6px 0 10px">' +
        '<div class="body" style="color:var(--ink)">' + escH(body) + '</div>' +
        (nc ? '<div class="pill gold" style="margin-bottom:10px">새 카드 · 결혼</div>' : '') +
        '<button class="cta" onclick="UI.closeSheet(); UI.renderAdult()">계속' + icon('arrow') + '</button>');
    } catch (e) { }
    return true;
  }
  V959.marry = marry959;
  try {
    W.marry = marry959;
    if (W.UI) UI.marry = marry959;
  } catch (e) { }
  /* 파트너 데이트 — S.love 가 없을 때 UI.v97Date 가 v9.33 파트너를 본다 (기존 S.v97.dateAt 재사용) */
  function partnerDate() {
    var s = st(), p = partnerOf(s); if (!p) return false;
    var v = null; try { ensureState(s); v = s.v97; } catch (e) { v = null; }
    if (!v) return false;
    if (num(v.dateAt) === num(s.months)) { say('이번 달은 이미 만났어요', '데이트'); return false; }
    if (num(s.money) < 30000) { say('데이트 비용이 모자라요 · ' + wonE(30000), '데이트'); return false; }
    var o = s.v933 && s.v933.owned && s.v933.owned[p.id]; if (!o) return false;
    s.money = num(s.money) - 30000;
    o.aff = cl(num(o.aff) + 14, 0, 100);
    s.motiv = cl(num(s.motiv) + 5, 0, 100);
    v.dateAt = num(s.months);
    saveNow(); sfx('card');
    var aff = cl(Math.round(num(o.aff)), 0, 100);
    var txts = [p.name + '와 강변을 걸었다. 라운드 이야기를 하다가, 어느새 웃고 있었다.', p.name + '가 내 손을 잡았다. "다음 경기도 볼 거야."', '영화를 봤다. 내용은 기억나지 않고, 옆자리 온도만 기억났다.'];
    var txt = txts[Math.floor(Math.random() * txts.length) % txts.length];
    try {
      showSheetDark('<div class="kicker-sm">DATE · ' + escH(p.name) + '</div><h3>' + escH(p.name) + '와 시간을 보냈다</h3>' +
        '<div class="v97p" data-v959-date-res="1">' +
        '<div class="v97lv"><div class="v97lv-ph"><img src="' + escH(p.img) + '" alt="" style="object-position:50% 20%"></div>' +
        '<div class="v97lv-b"><div class="nm">' + escH(p.name) + ' <span class="v97-g ' + escH(p.tier || 'F') + '">' + escH(p.tier || 'F') + '</span></div>' +
        '<div class="sp">' + escH(p.job || '인연') + '</div>' +
        '<div class="af"><span style="font-size:9px;color:#93a3b8">호감</span><span class="b"><i style="width:' + aff + '%"></i></span><span class="n">' + aff + '</span></div></div></div>' +
        '<div class="v97-note" style="color:#dbe7f3">' + escH(txt) + '</div>' +
        '<div class="v97-note">호감 +14 · 마음 ' + aff + ' / 100</div></div>' +
        '<button class="cta" style="margin-top:8px" onclick="UI.closeSheet()">계속</button>');
    } catch (e) { }
    return true;
  }
  V959.date = partnerDate;
  try {
    var _v97Date = UI.v97Date;
    UI.v97Date = function () {
      var s = st();
      if (s && !s.love && partnerOf(s)) return partnerDate();
      return _v97Date.apply(this, arguments);
    };
  } catch (e) { }
  function swapV97Box(h, marker, html) {
    var i = h.indexOf(marker); if (i < 0) return h;
    var start = h.lastIndexOf('<div class="v97p"', i); if (start < 0) return h;
    var re = /<div\b|<\/div>/g, depth = 0, m, end = 0; re.lastIndex = start;
    while ((m = re.exec(h))) { if (m[0] === '</div>') depth--; else depth++; if (depth === 0) { end = re.lastIndex; break; } }
    if (!end) return h;
    return h.slice(0, start) + html + h.slice(end);
  }
  /* 선수 화면의 인연 패널 — 파트너가 있는데 '곁에 사람이 없어요'로 보이지 않게 */
  try {
    var _pb959 = W.v9PlayerBody;
    if (typeof _pb959 === 'function' && !_pb959.__v959) {
      var pb959 = function () {
        var h = _pb959.apply(this, arguments);
        try {
          var s = st();
          if (h && s && !s.love) {
            var p = partnerOf(s);
            if (p) {
              if (h.indexOf('아직 곁에 사람이 없어요') >= 0) h = swapV97Box(h, '아직 곁에 사람이 없어요', partnerPanel(p));
              else if (h.indexOf('혼자 지내기로 했어요') >= 0) h = swapV97Box(h, '혼자 지내기로 했어요', partnerPanel(p));
            }
          }
        } catch (e) { }
        return h;
      };
      pb959.__v959 = true;
      W.v9PlayerBody = pb959;
    }
  } catch (e) { }
  /* 인연 화면(UI.v97Love) — S.love 가 없고 파트너가 있으면 '지금은 혼자예요' 자리에 파트너 카드 */
  try {
    var _love959 = UI.v97Love;
    if (typeof _love959 === 'function' && !_love959.__v959) {
      var love959 = function () {
        var r = _love959.apply(this, arguments);
        try {
          var s = st();
          if (s && !s.love) {
            var p = partnerOf(s);
            var sheet = document.querySelector('.overlay .sheet');
            if (p && sheet) {
              var ps = sheet.querySelectorAll('.v97p');
              for (var i = 0; i < ps.length; i++) if (ps[i].textContent.indexOf('지금은 혼자예요') >= 0) { ps[i].setAttribute('data-v959-partner', '1'); ps[i].innerHTML = partnerInner(p); break; }
            }
          }
        } catch (e) { }
        return r;
      };
      love959.__v959 = true;
      UI.v97Love = love959;
    }
  } catch (e) { }
  /* 인연 도감 상세(V933.showLover) — 지금 곁에 둔 파트너면 청혼/부부 안내 */
  function loverMarryBlock(id) {
    var s = st(), d = s && s.v933; if (!d) return;
    var p = partnerOf(s); if (!p || p.id !== id) return;
    var sheet = document.querySelector('.v933-sheet'); if (!sheet || sheet.querySelector('[data-v959-marry]')) return;
    var box = document.createElement('div'); box.setAttribute('data-v959-marry', '1');
    box.style.cssText = 'display:flex;flex-direction:column;gap:7px';
    if (s.married) box.innerHTML = '<p class="v933-note" data-v959-spouse="1">부부 · ' + escH(p.name) + '과 링 밖의 가족이 되었어요. 호감도 ' + p.aff + '</p>';
    else if (canMarry(s)) box.innerHTML = '<button type="button" class="v933-btn hot wide" data-v959-propose="1" onclick="UI.marry()">청혼하기<small>결혼 · 링 밖의 가족</small></button>';
    else box.innerHTML = '<p class="v933-note" data-v959-need="1">청혼 조건 — 호감도 70(지금 ' + p.aff + ') · 독립한 집 · 스무 살 이상</p>';
    var btns = sheet.querySelectorAll('button'), close = null;
    for (var i = btns.length - 1; i >= 0; i--) if (String(btns[i].getAttribute('onclick') || '').indexOf('closeSheet') >= 0) { close = btns[i]; break; }
    if (close && close.parentNode === sheet) sheet.insertBefore(box, close); else sheet.appendChild(box);
    if (s.married) { var pb = sheet.querySelector('[data-v933-partner]'); if (pb) pb.innerHTML = '배우자<small>결혼 · 링 밖의 가족</small>'; }
  }
  try {
    var _show959 = W.V933 && V933.showLover;
    if (typeof _show959 === 'function' && !_show959.__v959) {
      var show959 = function (id) {
        var r = _show959.apply(this, arguments);
        try { if (r) loverMarryBlock(id); } catch (e) { }
        return r;
      };
      show959.__v959 = true;
      V933.showLover = show959;
    }
  } catch (e) { }
  /* v9.60 — 조건 보스를 이번 달 몫으로 먼저 정산한 뒤 칸을 연다(월간 페이스) */
  try {
    if (W.V946 && typeof V946.tap === 'function' && !V946.tap.__v960) {
      var _tap960 = V946.tap;
      var tap960 = function (id) { try { V946.sync(false); } catch (e) { } return _tap960.apply(this, arguments); };
      tap960.__v960 = true;
      V946.tap = tap960;
    }
  } catch (e) { }

  /* ------------------------------------------------------------------ v9.63
     설계 개선 1번 — 「아슬아슬 패배 표시 (So Close)」
     패배 리포트(renderReportV5) 맨 위에 한 줄 + 미니 바 하나만 얹는다. 새 저장 키 0 · 새 이미지 0 · 외부 주소 0.
     · KO/TKO 패배: 상대 남은 체력 %(M.oppHp) · 25% 이하 → 「아슬아슬했다!」 강조 + 얇은 잔여 바
     · 판정패: 3심 채점표 합계 차이(Σ M.judgeSum) · 1~3점 차 → 「아슬아슬했다!」 강조 + 내/상대 점유 바 */
  function soCloseData(m, victory) {
    if (!m) return null;
    if (victory === true || m.result === 'win') return null;
    if (!(m.result === 'loss' || victory === false)) return null;
    var method = String(m.method || '');
    if (method === 'KO' || method === 'TKO') {
      var pct = Math.round(cl(num(m.oppHp), 0, 100));
      return { kind: 'ko', pct: pct, near: pct <= 25 };
    }
    if (method.indexOf('판정') >= 0) {
      var js = m.judgeSum || [], me = 0, opp = 0, n = 0;
      for (var i = 0; i < js.length; i++) {
        var a = num(js[i] && js[i][0]), b = num(js[i] && js[i][1]);
        if (a || b) { me += a; opp += b; n++; }
      }
      if (!n) return null;
      var d = opp - me;
      return { kind: 'decision', me: me, opp: opp, judges: n, diff: d > 0 ? d : 0, near: d >= 1 && d <= 3 };
    }
    return null;
  }
  function soCloseInner(d) {
    var near = !!d.near, line, bar = '', legend = '';
    if (d.kind === 'ko') {
      line = (near ? '조금만 더! ' : '') + '상대 체력 <em>' + d.pct + '%</em> 남았어!';
      bar = '<div class="v963-bar" data-v963-bar="ko" aria-hidden="true"><i style="width:' + d.pct + '%"></i></div>';
    } else {
      line = d.diff ? ('판정 <em>' + d.diff + '점</em> 차로 ' + (near ? '아쉽게 졌어!' : '졌어!')) : '판정으로 아쉽게 졌어!';
      if (d.diff) {
        var total = d.me + d.opp, share = total ? Math.round(d.me / total * 1000) / 10 : 50;
        bar = '<div class="v963-bar v963-bar-dual" data-v963-bar="decision" aria-hidden="true"><i class="me" style="width:' + share + '%"></i><i class="op"></i></div>' +
          '<div class="v963-legend"><span>3심 합계 · 나 <b>' + d.me + '</b></span><span>상대 <b>' + d.opp + '</b></span></div>';
      }
    }
    return '<div class="v963-head"><b class="v963-title">' + (near ? '아슬아슬했다!' : '다음엔 잡자') + '</b><span class="v963-tag">SO CLOSE</span></div>' +
      '<div class="v963-line">' + line + '</div>' + bar + legend;
  }
  function soCloseHTML(m, victory) {
    var d = soCloseData(m, victory);
    if (!d) return '';
    return '<div class="v963-close' + (d.near ? ' near' : '') + '" data-v963-close="' + d.kind + '" data-v963-near="' + (d.near ? '1' : '0') + '">' + soCloseInner(d) + '</div>';
  }
  function injectSoClose(victory) {
    try {
      var m = W.M;
      if (!m) return;
      var host = document.querySelector('.arena-inner') || document.querySelector('.arena');
      if (!host || host.querySelector('[data-v963-close]')) return;
      var d = soCloseData(m, victory);
      if (!d) return;
      var box = document.createElement('div');
      box.className = 'v963-close' + (d.near ? ' near' : '');
      box.setAttribute('data-v963-close', d.kind);
      box.setAttribute('data-v963-near', d.near ? '1' : '0');
      if (d.kind === 'ko') box.setAttribute('data-v963-pct', String(d.pct));
      else { box.setAttribute('data-v963-diff', String(d.diff)); box.setAttribute('data-v963-me', String(d.me)); box.setAttribute('data-v963-opp', String(d.opp)); box.setAttribute('data-v963-judges', String(d.judges)); }
      box.innerHTML = soCloseInner(d);
      var anchor = host.querySelector('.verdict') || host.querySelector('.arena-top');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
      else host.insertBefore(box, host.firstChild);
    } catch (e) { }
  }
  W.V963 = { data: soCloseData, html: soCloseHTML, inject: injectSoClose };
  try {
    var _rr963 = W.renderReportV5;
    if (typeof _rr963 === 'function' && !_rr963.__v963) {
      var rr963 = function (victory) {
        var r = _rr963.apply(this, arguments);
        try { injectSoClose(victory); } catch (e) { }
        return r;
      };
      rr963.__v963 = true;
      W.renderReportV5 = rr963;
      try { if (W.UI && UI.renderReportV5) UI.renderReportV5 = rr963; } catch (e) { }
    }
  } catch (e) { }

  /* ------------------------------------------------------------------ v9.64
     설계 개선 2번 — 「다음 목표 1줄 예고 (One More Turn)」
     로비 무대 위 1줄 배너(.v964-next) 하나. 기존 상태만 읽는다 — 새 저장 키 0 · 새 이미지 0 · 외부 주소 0.
     우선순위: ① 월간 페이스로 다음 달에 열리는 CH.6~7 칸 → ② 청혼 호감 70까지 남은 만큼
              ③ CH.6~7 조건 보스(세계 방어 등)·엔딩 직전 → ④ 다음 스토리 칸 → 다음 레벨 XP */
  function v9n(v){v=+v;return isFinite(v)?v:0}
  function v9S(){try{return (W.V946&&V946.stages)||[]}catch(e){return[]}}
  function v9i(id){var a=v9S();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
  function v9s(g,s){try{return V946.state(g,s)}catch(e){return''}}
  function v9rq(g,s){var p=g.need?v9i(g.need):null;if(!p){var a=v9S();for(var i=0;i<a.length;i++)if(a[i].id===g.id){p=i>0?a[i-1]:null;break}}if(!p)return true;var k=v9s(p,s);return k==='done'||k==='skip'}
  function v9nx(s,min){
    var a=v9S();
    for(var i=0;i<a.length;i++){
      var g=a[i],k;if(min&&v9n(g.ch)<min)continue;
      try{if(g.when&&!g.when(s))continue}catch(e){continue}
      k=v9s(g,s);if(k==='done'||k==='skip'||!v9rq(g,s))continue;
      return{stg:g,state:k};
    }
    return null;
  }
  function v9pc(s){
    var a=v9S();
    for(var i=0;i<a.length;i++){
      var g=a[i],p;if(v9n(g.ch)<6||g.kind==='end')continue;
      try{if(g.when&&!g.when(s))continue}catch(e){continue}
      if(v9s(g,s)!=='lock'||!v9rq(g,s))continue;
      try{p=V947B.paceOk(g,s)}catch(e){p=true}
      if(p===false)return g;
    }
    return null;
  }
  function v9t(ch,s){try{var c=W.V947DATA&&V947DATA.chapters&&V947DATA.chapters[ch-1];return (c&&c.title)||''}catch(e){return''}}
  function v9end(g,s){var ct=v9t(g.ch,s)||'엔딩';return{kind:'ending',go:'story',stage:g.id,ch:g.ch,text:'엔딩 「'+escH(ct)+'」 <em>열림!</em>'}}
  function v9cd(g,s){
    var b=g&&g.boss;if(!b||b.type!=='cond')return null;
    var r=(s.v947&&typeof s.v947==='object')?s.v947:{},d=0;try{d=v9n(s.v926.defenses.world)}catch(e){}
    var l=v9n(r.lead),w=v9n(r.cwins),M={
      def1:['세계 방어',d,1,'회'],worldrank:['세계 방어',d,2,'회'],unify:['세계 방어',d,3,'회'],defw:['세계 방어',d,4,'회'],
      guide:['제자 지도',l,2,'회'],pupil:['제자 지도',l,6,'회'],prove:['복귀 승리',w,2,'승']
    }[b.key];
    if(!M)return null;
    var rem=M[2]-M[1];if(!(rem>=1))return null;
    return{kind:'defense',go:'match',stage:g.id,ch:g.ch,cond:b.key,rem:rem,text:M[0]+' <em>'+rem+M[3]+'</em> 더 → '+escH(v9t(g.ch,s)||'칭호')+'!'};
  }
  function v964Goal(s){
    s=s||st();if(!s||s.ended)return null;
    /* ① 월간 페이스 — 이번 달엔 막혔지만 다음 달에 열리는 CH.6~7 스토리 칸 */
    var pg=v9pc(s);
    if(pg)return{kind:'story_pace',go:'story',stage:pg.id,ch:pg.ch,text:'다음 달 「'+escH(pg.id)+'」 <em>열림!</em>'};
    /* ② 청혼 — 미혼 연인이 있고 호감 70까지 가까울 때(집·나이 조건도 채운 경우) */
    var lv=null;try{lv=(W.V959&&V959.loverOf)?V959.loverOf(s):null}catch(e){}
    if(lv&&!s.married){
      var can=false;try{can=(W.V959&&V959.canMarry)?V959.canMarry(s):false}catch(e){}
      if(can)return{kind:'marry',go:'love',lover:lv.id||'',need:0,text:'「'+escH(lv.name)+'」에게 <em>청혼</em>할 수 있어!'};
      var na=70-v9n(lv.aff);
      if(na>=1&&na<=30&&v9n(s.age)>=20&&v9n(s.house)>=2)return{kind:'marry',go:'love',lover:lv.id||'',need:na,text:'청혼까지 호감 <em>'+na+'</em> 남음!'};
    }
    /* ③ CH.6~7 조건 보스·엔딩 직전 → ④ 다음 스토리 칸 → 다음 레벨 XP */
    var n7=v9nx(s,6),g=n7&&n7.stg;
    if(g&&g.kind==='end'&&n7.state==='open')return v9end(g,s);
    if(g){var cg=v9cd(g,s);if(cg)return cg}
    var nx=v9nx(s,0);
    if(nx){
      var x=nx.stg;
      if(x.kind==='end'&&nx.state==='open')return v9end(x,s);
      if(nx.state==='open')return{kind:'story',go:'story',stage:x.id,ch:x.ch,text:'다음 스토리 「'+escH(x.id)+'」 <em>도전 가능</em>'};
    }
    try{
      var d=s.v940;
      if(d&&V940&&V940.xpForLevel){
        var xp=v9n(d.xp),L=V940.levelForXp(xp),mx=(V940.XP&&V940.XP.curve)?V940.XP.curve.max:99;
        if(L<mx){var rx=Math.round(V940.xpForLevel(L+1)-xp);if(rx>0)return{kind:'xp',go:'player',xp:rx,text:'다음 레벨까지 XP <em>'+rx+'</em> 남음'}}
      }
    }catch(e){}
    return null;
  }
  function v9hm(g){
    if(!g)return'';
    return '<button type="button" class="v964-next" data-v964-next="'+g.kind+'" data-v964-go="'+g.go+'"'+
      (g.stage?' data-v964-stage="'+escH(g.stage)+'"':'')+(g.lover?' data-v964-lover="'+escH(g.lover)+'"':'')+
      ' onclick="V964.tap(event)"><span class="v964-lab">다음 목표</span><span class="v964-tx">'+g.text+'</span><i class="v964-chev" aria-hidden="true">›</i></button>';
  }
  function v9dr(lob){var e=(lob||document).querySelectorAll('.v964-next');for(var i=0;i<e.length;i++)if(e[i].parentNode)e[i].parentNode.removeChild(e[i])}
  function v9dc(){
    try{
      var lob=document.querySelector('.v7-lobby'),sg=lob&&lob.querySelector('.v7-stage');if(!sg)return;
      var g=(W.S&&!S.ended)?v964Goal(S):null;
      if(!g){v9dr(lob);return}
      var cur=sg.querySelector('.v964-next'),sig=g.kind+'|'+(g.stage||'')+'|'+(g.lover||'')+'|'+g.text;
      if(cur&&cur.getAttribute('data-v964-sig')===sig&&lob.querySelectorAll('.v964-next').length===1)return;
      v9dr(lob);sg.insertAdjacentHTML('beforeend',v9hm(g));
      var el=sg.querySelector('.v964-next');if(el)el.setAttribute('data-v964-sig',sig);
    }catch(e){}
  }
  function v9tp(ev){
    try{if(ev&&ev.stopPropagation)ev.stopPropagation()}catch(e){}
    var g=null;try{g=v964Goal(W.S)}catch(e){}
    if(!g)return false;
    sfx('tap');
    try{
      if(g.go==='story'){var t=v9i(g.stage);try{if(t&&W.V946&&V946.tab)V946.tab(v9n(t.ch)-1)}catch(e){}try{V946.open()}catch(e){}}
      else if(g.go==='love'){try{if(W.UI&&UI.v97Love)UI.v97Love()}catch(e){}}
      else if(g.go==='match'){try{if(W.V930U&&V930U.nav)V930U.nav('fight');else if(W.UI&&UI.openMatchDetail)UI.openMatchDetail()}catch(e){}}
      else if(g.go==='player'){try{if(W.UI&&UI.go)UI.go('player')}catch(e){}}
    }catch(e){}
    return true;
  }
  W.V964={goal:v964Goal,html:v9hm,decorate:v9dc,tap:v9tp};
  try{
    var _l9=W.v7Lobby;
    if(typeof _l9==='function'&&!_l9.__v964){
      var l9=function(){var r=_l9.apply(this,arguments);try{v9dc()}catch(e){}setTimeout(function(){try{v9dc()}catch(e){}},60);return r};
      l9.__v964=true;W.v7Lobby=l9;if(W.UI&&UI.v7Lobby)UI.v7Lobby=l9;
    }
  }catch(e){}
})();
