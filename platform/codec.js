/* ============================================================================
   platform/codec.js — 게임의 BOX96- 세이브 코드와 "같은" 인코더/디코더
   · index.html v9.6 블록(17811~17862행)의 exportCode/readCode 는 클로저 안이라
     밖에서 부를 수 없다. 그래서 같은 규칙을 여기 다시 적고, 테스트로 결과가 같은지 확인한다.
   · 부작용 없음: 전역 이름 하나(BoxCodec)만 만든다. DOM·저장소·네트워크를 건드리지 않는다.
   · 포맷을 바꾸지 말 것 — 이미 유저들이 가진 코드가 무효가 된다.
   ========================================================================== */
(function (root) {
  'use strict';
  var CODE_KEYS = ['boxing-life.save.v1', 'boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.hall.v1',
    'boxing-life.guide.v1', 'boxing-life.titles.v1', 'boxing-life.legacy.v1', 'boxing-life.inherit.v1'];
  /* 기기 설정이라 옮기지 않는 키 (게임 CODE_KEYS 와 같은 기준) */
  var DEVICE_KEYS = ['boxing-life.sound.v1', 'boxing-life.bgm.v1'];

  function b64enc(str) {
    var bytes = new TextEncoder().encode(str), out = '', CH = 0x7000;
    for (var i = 0; i < bytes.length; i += CH) out += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(out);
  }
  function b64dec(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function sum16(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 65521; return h; }
  function hex4(n) { var t = n.toString(16).toUpperCase(); while (t.length < 4) t = '0' + t; return t; }

  /** 저장소(getItem 을 가진 객체)에서 8개 키를 모아 BOX96- 코드로 */
  function encode(storage, at) {
    var d = {}, n = 0;
    CODE_KEYS.forEach(function (k) { var v = storage.getItem(k); if (v != null && v !== '') { d[k] = v; n++; } });
    var payload = { app: 'ring-boxing-life', v: 96, at: at == null ? Date.now() : at, d: d };
    var body = b64enc(JSON.stringify(payload));
    return { code: 'BOX96-' + hex4(sum16(body)) + '-' + body, keys: n };
  }
  /** 게임의 readCode 와 같은 판정. 단, 접두사 없는 코드는 strict 모드에서 거부한다. */
  function decode(raw, opts) {
    var t = String(raw || '').replace(/\s+/g, '');
    if (!t) return { err: 'empty' };
    var m = /^BOX96-([0-9A-F]{4})-(.+)$/i.exec(t);
    if (!m && opts && opts.strict) return { err: 'no-prefix' };   /* 게임은 받아 주지만(체크섬 우회) 클라우드는 거부 */
    var sum = m ? m[1].toUpperCase() : '', body = m ? m[2] : t;
    if (m && hex4(sum16(body)) !== sum) return { err: 'checksum' };
    var p;
    try { p = JSON.parse(b64dec(body)); } catch (e) { return { err: 'parse' }; }
    if (!p || p.app !== 'ring-boxing-life' || !p.d) return { err: 'app' };
    var n = 0; for (var k in p.d) if (Object.prototype.hasOwnProperty.call(p.d, k)) n++;
    if (!n) return { err: 'empty-save' };
    return { data: p.d, keys: n, at: p.at, v: p.v };
  }
  /** 세이브 코드에서 요약(충돌 화면용) — 파싱 실패해도 던지지 않는다 */
  function summary(data) {
    var s = null;
    try { s = JSON.parse(data['boxing-life.save.v1'] || 'null'); } catch (e) { }
    if (!s) return { hasLife: false };
    return { hasLife: true, name: s.name || '', age: s.age || 0, months: s.months || 0, run: s.run || 1,
      wins: s.wins || 0, losses: s.losses || 0 };
  }

  root.BoxCodec = { CODE_KEYS: CODE_KEYS, DEVICE_KEYS: DEVICE_KEYS, encode: encode, decode: decode, summary: summary,
    _sum16: sum16, _hex4: hex4 };
})(typeof window !== 'undefined' ? window : globalThis);
