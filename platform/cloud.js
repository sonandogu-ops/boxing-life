/* ============================================================================
   platform/cloud.js — 클라우드 세이브 연결부
   · 켜지는 조건: window.BOX_CLOUD_CONFIG + window.BoxCloudAdapter(platform/firebase-rest.js) 가 있고,
       1) Capacitor 네이티브(window.Platform)이거나
       2) 설정에 emulator + allowWeb 이 있는 웹 개발 모드 (npm run cloud:dev)
     하나라도 없으면 아무것도 하지 않는다. 루트 index.html(웹/GitHub Pages)엔 이 스크립트 자체가 없다.
   · 업로드 훅은 save() 가 아니라 storageSet 을 감싼다 — 카드·전당·레거시·칭호는 save() 를 거치지 않기 때문.
   · 자동 병합·자동 덮어쓰기는 없다. 빈 기기 ↔ 클라우드, 서로 다른 진행이면 시트를 띄워 사용자가 고른다.
   ========================================================================== */
(function () {
  'use strict';
  var P = window.Platform, CFG = window.BOX_CLOUD_CONFIG;
  var webDev = !!(CFG && CFG.emulator && CFG.allowWeb);
  if (!((P && P.native) || webDev) || !CFG || !window.BoxCloudAdapter || !window.BoxCodec || !window.BoxSync) return;

  var A = window.BoxCloudAdapter, KEYS = BoxCodec.CODE_KEYS;
  var state = { uid: null, remote: null, remoteDoc: null, mode: 'idle', busy: false, uploads: 0, lastError: null };
  var device = (P && P.os) || 'web';

  function say(msg) { try { toast(msg); } catch (x) { } }
  function localData() {
    var r = BoxCodec.decode(BoxCodec.encode(localStorage).code);
    return r.err ? { data: {} } : { data: r.data };
  }

  function push(force) {
    if (!state.uid || state.busy) return Promise.resolve(false);
    if (!force && state.mode !== 'sync') return Promise.resolve(false);
    var local = localData();
    if (!force && !BoxSync.canAutoUpload(local.data, state.remote)) return Promise.resolve(false);
    if (state.remote && BoxSync.sameData(local.data, state.remote.data)) return Promise.resolve(false); /* 바뀐 게 없으면 안 올림 */
    var enc = BoxCodec.encode(localStorage), sum = BoxCodec.summary(local.data);
    var doc = { code: enc.code, format: 96, rev: BoxSync.nextRev(state.remote), device: device,
      age: Math.round(sum.age || 0), months: Math.round(sum.months || 0), run: Math.round(sum.run || 1), bytes: enc.code.length };
    state.busy = true;
    return A.put(state.uid, doc).then(function () {
      state.remote = { data: local.data, rev: doc.rev };
      state.mode = 'sync'; state.uploads++; state.lastError = null;
      return true;
    }, function (e) {
      state.lastError = String(e && e.message || e);
      /* rev 충돌 = 다른 기기가 먼저 올렸다 → 자동으로 덮지 않고, 다시 받아서 고르게 한다 */
      if (e && (e.status === 403 || e.status === 409 || e.status === 400)) { state.mode = 'conflict'; recheck(); }
      return false;
    }).then(function (ok) { state.busy = false; return ok; });
  }
  var sched = BoxSync.makeScheduler(function () { push(false); }, CFG.debounceMs || 8000);

  var _set = window.storageSet;
  window.storageSet = function (k, v) {
    var ok = _set(k, v);
    if (ok && KEYS.indexOf(k) >= 0) sched.touch();
    return ok;
  };
  /* 앱이 뒤로 가거나 탭이 숨으면 바로 올린다 */
  var App = P && P.plugin && P.plugin('App');
  if (App && App.addListener) App.addListener('pause', function () { sched.flush(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sched.flush(); });

  /* ── 사용자 선택 시트 ─────────────────────────────── */
  function line(label, data) {
    var s = BoxCodec.summary(data || {});
    if (!s.hasLife) return '<div style="opacity:.7">' + label + ': 진행 없음</div>';
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    return '<div>' + label + ': <b>' + esc(s.name || '이름 없음') + '</b> · ' + s.age + '세 · ' + s.months + '개월째 · ' + s.wins + '승 ' + s.losses + '패</div>';
  }
  function offer(kind) {
    var remote = state.remote && state.remote.data, local = localData().data;
    var html = '<div class="sheet-title" style="font-weight:800;font-size:18px;margin-bottom:10px">' +
      (kind === 'conflict' ? '진행이 두 개 있어요' : '클라우드에 저장된 진행이 있어요') + '</div>' +
      '<div style="line-height:1.7;margin-bottom:14px">' + line('클라우드', remote) + line('이 기기', local) + '</div>' +
      '<button class="btn btn-go" style="width:100%" onclick="BoxCloud.download()">클라우드 진행 불러오기</button>' +
      (kind === 'conflict' ? '<button class="btn btn-soft" style="width:100%;margin-top:8px" onclick="BoxCloud.keepLocal()">이 기기 진행으로 클라우드 덮기</button>' : '') +
      '<button class="btn btn-soft" style="width:100%;margin-top:8px" onclick="BoxCloud.later()">나중에</button>';
    try { showSheet(html); } catch (e) { }
  }

  function download() {
    if (!state.remote) return false;
    var data = state.remote.data;
    KEYS.forEach(function (k) {
      try { if (k in data) localStorage.setItem(k, data[k]); else localStorage.removeItem(k); } catch (e) { }
    });
    try { closeSheet(); } catch (e) { }
    state.mode = 'sync';
    if (!(CFG && CFG.noReload)) location.reload();  /* 게임 상태(S)는 부팅 때 읽으므로 다시 시작 */
    return true;
  }
  function keepLocal() {
    try { closeSheet(); } catch (e) { }
    return push(true).then(function (ok) { if (ok) say('이 기기 진행을 클라우드에 저장했어요'); return ok; });
  }
  function later() { try { closeSheet(); } catch (e) { } state.mode = 'paused'; }

  function recheck() {
    return A.get(state.uid).then(function (remoteDoc) {
      var remote = null;
      state.remoteDoc = remoteDoc;
      if (remoteDoc && remoteDoc.code) {
        var r = BoxCodec.decode(remoteDoc.code, { strict: true });
        if (!r.err) remote = { data: r.data, rev: remoteDoc.rev };
      }
      state.remote = remote;
      var d = BoxSync.decide(localData(), remote);
      state.mode = (d === 'upload-first' || d === 'in-sync' || d === 'noop') ? 'sync' : d;
      if (d === 'upload-first') push(false);
      if (d === 'offer-download' || d === 'conflict') offer(d);
      return d;
    });
  }

  var ready = A.signIn().then(function (uid) {
    state.uid = uid;
    return recheck();
  }).catch(function (e) { state.mode = 'offline'; state.lastError = String(e && e.message || e); });

  window.BoxCloud = { state: state, ready: ready, flush: function () { sched.flush(); }, push: push,
    download: download, keepLocal: keepLocal, later: later, recheck: recheck, kind: A.kind };
})();
