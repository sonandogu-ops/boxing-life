/* ============================================================================
   platform/firebase-rest.js — 클라우드 세이브용 Firebase 어댑터 (REST, SDK·번들러 없음)
   · window.BOX_CLOUD_CONFIG 가 있을 때만 window.BoxCloudAdapter 를 만든다. 없으면 아무것도 안 함.
   · Firebase JS SDK 는 bare import 라 빌드 없이 못 쓴다 → 세이브 1문서 읽기/쓰기는 REST 로 충분하다.
     (실시간 리스너가 필요한 톡방은 나중에 SDK 를 vendor/ 로 자체 호스팅해서 붙인다)
   · 같은 코드가 에뮬레이터와 실제 프로젝트에서 돈다. 주소만 다르다.
       BOX_CLOUD_CONFIG = { projectId, apiKey, emulator?: { auth: 'http://127.0.0.1:9099', firestore: 'http://127.0.0.1:8085' } }
   · 로그인: 익명 계정. refreshToken 을 'boxing-life.cloud.v1' 에 보관해 다음 실행에도 같은 uid 를 쓴다.
     이 키는 세이브 코드(CODE_KEYS 8개)에 들어가지 않는다 — 세이브 코드를 남에게 줘도 계정은 따라가지 않는다.
   · 어댑터 계약 (platform/cloud.js 가 씀): signIn() → uid, get(uid) → doc|null, put(uid, doc) → void
   ========================================================================== */
(function () {
  'use strict';
  var C = window.BOX_CLOUD_CONFIG;
  if (!C || !C.projectId || window.BoxCloudAdapter) return;

  var E = C.emulator || null;
  var KEY = encodeURIComponent(C.apiKey || 'fake-api-key');
  var AUTH = (E ? E.auth + '/' : 'https://') + 'identitytoolkit.googleapis.com/v1';
  var TOKEN = (E ? E.auth + '/' : 'https://') + 'securetoken.googleapis.com/v1';
  var DOC_ROOT = 'projects/' + C.projectId + '/databases/(default)/documents';
  var FS = (E ? E.firestore : 'https://firestore.googleapis.com') + '/v1/' + DOC_ROOT;
  var SESSION_KEY = 'boxing-life.cloud.v1';
  var sess = null; /* { uid, idToken, refreshToken, exp } */

  function http(method, url, body, headers) {
    return fetch(url, { method: method, headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}),
      body: body == null ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) })
      .then(function (res) {
        return res.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
          if (!res.ok) { var err = new Error((j && j.error && j.error.message) || ('HTTP ' + res.status)); err.status = res.status; throw err; }
          return j;
        });
      });
  }
  function keep(uid, idToken, refreshToken, expiresIn) {
    sess = { uid: uid, idToken: idToken, refreshToken: refreshToken, exp: Date.now() + (Number(expiresIn) || 3600) * 1000 };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ uid: uid, refreshToken: refreshToken })); } catch (e) { }
    return uid;
  }
  function refresh(rt) {
    return http('POST', TOKEN + '/token?key=' + KEY, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt),
      { 'Content-Type': 'application/x-www-form-urlencoded' })
      .then(function (j) { return keep(j.user_id, j.id_token, j.refresh_token, j.expires_in); });
  }
  function signUpAnon() {
    return http('POST', AUTH + '/accounts:signUp?key=' + KEY, { returnSecureToken: true })
      .then(function (j) { return keep(j.localId, j.idToken, j.refreshToken, j.expiresIn); });
  }
  function signIn() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { }
    if (saved && saved.refreshToken) {
      /* 토큰이 폐기됐으면(계정 삭제 등) 새 익명 계정으로 — 세이브는 기기에 남아 있으니 upload-first 로 다시 올라간다 */
      return refresh(saved.refreshToken).catch(function (e) { if (e.status === 400 || e.status === 401) return signUpAnon(); throw e; });
    }
    return signUpAnon();
  }
  function bearer() {
    if (!sess) return Promise.reject(new Error('not signed in'));
    if (sess.exp - Date.now() > 60000) return Promise.resolve(sess.idToken);
    return refresh(sess.refreshToken).then(function () { return sess.idToken; });
  }

  /* Firestore REST 값 <-> JS 값 (세이브 문서는 문자열·정수·시각만 쓴다) */
  function toValue(v) {
    if (typeof v === 'string') return { stringValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'boolean') return { booleanValue: v };
    return { nullValue: null };
  }
  function fromValue(v) {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('timestampValue' in v) return v.timestampValue;
    return null;
  }
  function path(uid) { return 'users/' + encodeURIComponent(uid) + '/saves/current'; }

  /* GET 대신 batchGet: 문서가 없을 때 404 대신 {missing} 으로 와서 콘솔에 에러가 찍히지 않는다 */
  function get(uid) {
    return bearer().then(function (t) {
      return http('POST', FS + ':batchGet', { documents: [DOC_ROOT + '/' + path(uid)] }, { Authorization: 'Bearer ' + t });
    }).then(function (j) {
      var hit = Array.isArray(j) ? j[0] : j;
      if (!hit || !hit.found) return null;
      var out = {}, f = hit.found.fields || {};
      Object.keys(f).forEach(function (k) { out[k] = fromValue(f[k]); });
      return out;
    });
  }

  /* updatedAt 은 서버 시각(REQUEST_TIME)으로 — 규칙이 updatedAt == request.time 을 요구한다.
     rev 1 은 "아직 없을 때만", 그 뒤는 "있을 때만" 쓴다. rev+1 검사는 규칙이 한다(오래된 기기는 거부됨). */
  function put(uid, doc) {
    var fields = {};
    Object.keys(doc).forEach(function (k) { if (k !== 'updatedAt') fields[k] = toValue(doc[k]); });
    return bearer().then(function (t) {
      return http('POST', FS + ':commit', { writes: [{
        update: { name: DOC_ROOT + '/' + path(uid), fields: fields },
        updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: doc.rev !== 1 }
      }] }, { Authorization: 'Bearer ' + t });
    }).then(function () { });
  }

  window.BoxCloudAdapter = { signIn: signIn, get: get, put: put, kind: E ? 'emulator' : 'firebase', _session: function () { return sess && { uid: sess.uid }; } };
})();
