/* ============================================================================
   platform/sync-core.js — localStorage ↔ 클라우드 세이브 결정 로직 (순수 함수, 부작용 없음)
   · 단위는 게임의 BOX96- 세이브 코드 그대로 (CODE_KEYS 8개). 새 포맷을 만들지 않는다.
   · 자동 병합은 하지 않는다. S 는 한 덩어리라 합칠 수 없다 → 둘 다 있으면 사용자가 고른다.
   ========================================================================== */
(function (root) {
  'use strict';

  function sameData(a, b) {
    var ka = Object.keys(a || {}).sort(), kb = Object.keys(b || {}).sort();
    if (ka.join('|') !== kb.join('|')) return false;
    for (var i = 0; i < ka.length; i++) if (a[ka[i]] !== b[ka[i]]) return false;
    return true;
  }
  function hasLife(data) { return !!(data && data['boxing-life.save.v1']); }

  /**
   * @param local  { data } | null   — 이 기기의 8개 키 (BoxCodec.decode(...).data)
   * @param remote { data, rev } | null — 클라우드 users/{uid}/saves/current
   * @returns 'noop' | 'upload-first' | 'offer-download' | 'in-sync' | 'conflict'
   */
  function decide(local, remote) {
    var lh = hasLife(local && local.data), rh = hasLife(remote && remote.data);
    if (!remote) return lh ? 'upload-first' : 'noop';
    if (!lh && rh) return 'offer-download';          /* 빈 기기가 클라우드를 덮지 않게 — 자동 업로드 금지 */
    if (lh && !rh) return 'upload-first';
    if (!lh && !rh) return 'noop';
    return sameData(local.data, remote.data) ? 'in-sync' : 'conflict';
  }

  /** 업로드해도 되는가: 빈 세이브(새 인생 시작 직후)로 클라우드의 인생을 덮지 않는다 */
  function canAutoUpload(localData, remote) {
    if (!remote) return hasLife(localData);
    if (!hasLife(localData) && hasLife(remote.data)) return false;
    return true;
  }

  /** Firestore 규칙과 같은 rev 규칙: current 는 1부터 시작해 정확히 1씩 오른다 */
  function nextRev(remote) { return remote && typeof remote.rev === 'number' ? remote.rev + 1 : 1; }

  /** 디바운스 업로드 스케줄러 (타이머 함수를 주입받아 테스트 가능) */
  function makeScheduler(fn, ms, timers) {
    /* setTimeout 을 객체 메서드로 부르면 브라우저에서 'Illegal invocation' — 반드시 감싸서 부른다 */
    timers = timers || { set: function (f, t) { return setTimeout(f, t); }, clear: function (id) { clearTimeout(id); } };
    var t = 0, dirty = false;
    return {
      touch: function () { dirty = true; if (t) timers.clear(t); t = timers.set(function () { t = 0; if (dirty) { dirty = false; fn(); } }, ms); },
      flush: function () { if (t) { timers.clear(t); t = 0; } if (dirty) { dirty = false; fn(); } },
      pending: function () { return dirty; }
    };
  }

  root.BoxSync = { decide: decide, canAutoUpload: canAutoUpload, nextRev: nextRev, makeScheduler: makeScheduler, sameData: sameData };
})(typeof window !== 'undefined' ? window : globalThis);
