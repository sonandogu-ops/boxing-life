/* v9.54 원본: tools/v954.js — 고친 뒤 python3 tools/v954-embed.py
   스토리 사각지대 복구 — CH.5 칭호 「링 위의 계절」 · 미열림 에피소드 버그 4편
   ① CH.5 완료(칭호·44/44)는 tools/v946.js 에서 엔딩 카드(5-6) 수동 열람과 분리하고 기존 세이브 소급도 처리한다
   ② doAction/doActionSilent 에서 빠진 오후 훈련(afternoon.school) → S.school 누적 복구 (teacher · call)
   ③ partTime — v9.50 알바 개편 뒤 쓰지 않는 S.job 만 보던 조건에 실제 알바 횟수(trainCount.parttime ≥ 2)를 더한다
   ④ v97-exam 의 '시험을 챙긴다' 선택(0·1)도 flags.examKept 에 쌓이게 해 scholarship(examKept ≥ 2) 조건이 닿게 한다
   새 이미지·외부 CDN·새 저장 키 없음 (S.school · S.trainCount · S.flags.examKept · S.ev 는 원래 있던 칸) */
(function () {
  'use strict';
  var W = window;
  if (W.__v954) return;
  W.__v954 = true;
  var V = W.V954 = { ver: '9.54.0' };
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function warn(w, e) { if (W.console) console.warn('[v954] ' + w, e); }
  var BAL = { schoolPerAfternoon: 1, partTimeJobs: 2, partTimeFatigue: 70, examKeptMax: 2 };
  V.BAL = BAL;

  /* ---------- ② 오후 훈련 → 학교 빠진 횟수(S.school) ----------
     옛 applyMonth 는 `if (t.school) S.school += 1;` 를 했다(TRAININGS.afternoon.school = 1).
     v9.45 AP 행동 개편으로 라이브 경로가 doAction/doActionSilent 로 바뀌며 빠졌다. */
  function beforeAct(tid) {
    var o = { ap: 0, tc: 0 };
    try { o.ap = (typeof apLeft === 'function') ? num(apLeft()) : num(S && S.ap); o.tc = num(S && S.trainCount && S.trainCount[tid]); } catch (e) { }
    return o;
  }
  function tickSchool(tid, b) {
    try {
      if (!W.S || !S) return;
      var t = W.TRAININGS && TRAININGS[tid];
      if (!t || !t.school) return;
      var apAfter = (typeof apLeft === 'function') ? num(apLeft()) : num(S.ap);
      var ran = apAfter < b.ap || num(S.trainCount && S.trainCount[tid]) > b.tc;
      if (!ran) return;
      S.school = num(S.school) + num(t.school) * (BAL.schoolPerAfternoon || 1);
    } catch (e) { warn('school', e); }
  }
  if (typeof W.doAction === 'function' && !W.doAction.__v954) {
    var _do = W.doAction;
    var do954 = function (tid) { var b = beforeAct(tid); var r = _do.apply(this, arguments); tickSchool(tid, b); return r; };
    do954.__v954 = true;
    W.doAction = do954;
    if (W.UI) UI.doAction = do954;
  }
  if (typeof W.doActionSilent === 'function' && !W.doActionSilent.__v954) {
    var _dos = W.doActionSilent;
    var dos954 = function (tid) { var b = beforeAct(tid); var r = _dos.apply(this, arguments); tickSchool(tid, b); return r; };
    dos954.__v954 = true;
    W.doActionSilent = dos954;
    if (W.UI && typeof UI.doActionSilent === 'function') UI.doActionSilent = dos954;
  }

  /* ---------- ③④ 에피소드 조건 ---------- */
  function findEv(id) {
    try { var a = W.EVENTS || []; for (var i = 0; i < a.length; i++) if (a[i] && a[i].id === id) return a[i]; } catch (e) { }
    return null;
  }
  V.findEv = findEv;

  /* partTime — '알바를 병행한 지 두 달 · 몸이 먼저 신호를 보낸다'
     원래 조건: S.job && S.fatigue > 70 && !S.ev.partTime.
     S.job 은 v9.50 이전 편의점 알바(밀린 회비 에피소드 선택)에만 켜지는 낡은 플래그라
     새 알바(V950 · v93Work)를 아무리 뛰어도 이 장면이 열리지 않았다. */
  var pt = findEv('partTime');
  if (pt && typeof pt.cond === 'function' && !pt.__v954) {
    pt.cond = function () {
      try {
        if (!W.S || !S) return false;
        if (S.ev && S.ev.partTime) return false;
        var worked = !!S.job || num(S.trainCount && S.trainCount.parttime) >= BAL.partTimeJobs;
        return worked && num(S.fatigue) > BAL.partTimeFatigue;
      } catch (e) { return false; }
    };
    pt.__v954 = true;
  }

  /* v97-exam — 시험을 챙기는 선택(0: 시험을 먼저 잡고 대회는 다음에 · 1: 둘 다 한다)도
     '시험을 지킨 횟수'(S.flags.examKept)에 쌓는다. 2-8 'exam' 이벤트는 한 번뿐이라 그것만으로는 2에 닿지 못했다. */
  var ex = findEv('v97-exam');
  if (ex && ex.choices && !ex.__v954) {
    [0, 1].forEach(function (i) {
      var c = ex.choices[i]; if (!c || typeof c.eff !== 'function' || c.__v954) return;
      var _e = c.eff;
      c.eff = function () {
        var r = _e.apply(this, arguments);
        try {
          if (W.S && S) {
            S.flags = S.flags || {};
            if (num(S.flags.examKept) < BAL.examKeptMax) S.flags.examKept = num(S.flags.examKept) + 1;
          }
        } catch (e) { warn('examKept', e); }
        return r;
      };
      c.__v954 = true;
    });
    ex.__v954 = true;
  }
})();
