/* ============================================================================
   v9.56 — 대화창 「나」 흉상 = v9.33 프로필 아바타 크롭 · 시합 4포즈 = v9.32 헤드 파츠 통일
   ① 시합(v940) 내 선수 4포즈(guard·jab·cross·weave): 포즈 스프라이트의 옛 머리를 마스크로 가리고
      (assets/v956/mask-{pose}-{base}.webp) 바로 아래층에 assets/v932-parts/head-{tone}-h{h}-e{e}.webp 를
      겹친다. 포즈·의상(base·t1·t2)별 좌표는 tools/v956-art.py 실측값 = tools/v956.css 규칙.
      → 구워진 h0/e1 머리·lt/dk 머리카락 점박이 노이즈가 가려지고, 헤어 5·눈매 2·피부톤 3 이 전부 반영된다.
   ② 대화창 「나」 흉상(P2.bust · .v917-pf-me · .v916-cap 52px · .v916-busts 44px): 옛 v925 고정틀 머리 대신
      현재 착용 중인 v9.33 프로필 아바타(v933 avatars)를 크롭해 보여 준다. 아바타를 바꾸면 열린 흉상도 즉시 바뀐다.
      표정 라벨(P.EXPR_NAME · "내 캐릭터 · 미소")과 표정 기호(✨·💦·💤)는 그대로 살린다.
   원칙: 새 저장 키 0 · 외부 주소 0 · 로비 좌상단 아바타/프로필 탭(v9.33) 변경 0. 표시 전용.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v956) return;
  window.__v956 = true;
  var W = window;
  var V = W.V956 = W.V956 || { ver: '9.56.0' };
  var POSES = ['guard', 'jab', 'cross', 'weave'];
  var BASES = ['base', 't1', 't2'];
  var MASK_DIR = 'assets/v956/';
  /* 시합 포즈 헤드 파츠(241×224) 배치 — tools/v956-art.py FIT 표(ECC 재정합, cv2 각도 규약) · tools/v956.css 는 rotate(−angle) (스프라이트 415×600 좌표) */
  V.FIT = {
'guard|base': [1, 0, 93.7, 1], 'guard|t1': [1, 0, 93.7, 0.1], 'guard|t2': [1, 0, 93.8, 0.9],
'jab|base': [1, -0.2, 94.4, 0.3], 'jab|t1': [0.997, -8.28, 129.3, -10.2], 'jab|t2': [0.986, -7.8, 134.3, -9.6],
'cross|base': [0.986, -10.6, 122.7, -15.3], 'cross|t1': [1.006, -5.96, 117.6, -7.5], 'cross|t2': [0.97, -9.59, 155.9, -8.7],
'weave|base': [1.004, 7.55, 28.2, 99.3], 'weave|t1': [1.006, 4.71, 41.8, 60.2], 'weave|t2': [0.974, -17.04, 207.1, 39.9]
  };
  function warn(tag, e) { if (window.console) console.warn('[v956 ' + tag + ']', e); }
  function mb(p) { try { if (typeof W.mbImg === 'function') return W.mbImg(p); } catch (e) { } return p; }
  V.maskUrl = function (pose, base) { return mb(MASK_DIR + 'mask-' + pose + '-' + base + '.webp'); };
  V.headUrl = function (tone, hair, eyes) {
    if (W.V949 && typeof V949.headFile === 'function') return mb(V949.headFile(tone, hair, eyes));
    return mb('assets/v932-parts/head-' + tone + '-h' + hair + '-e' + eyes + '.webp');
  };

  /* ======================================================================
     ① 시합 4포즈 — .v940-rig[data-who="me"] 안의 포즈 레이어마다 헤드 오버레이 + 스프라이트 마스크
     ====================================================================== */
  function safe(fn, d) { try { return fn(); } catch (e) { warn('call', e); return d; } }
  function lookNow() { return (W.S && S.look) || { skin: 1, hair: 0, eyes: 1 }; }
  function lookTone(look) {
    if (W.V949 && V949.toneOf) return safe(function () { return V949.toneOf(look); }, 'md');
    return ['lt', 'md', 'dk'][Math.max(0, Math.min(2, (look.skin | 0) || 0))];
  }
  function lookHair(look) {
    if (W.V949 && V949.hairOf) return safe(function () { return V949.hairOf(look); }, 0);
    return Math.max(0, Math.min(4, (look.hair | 0) || 0));
  }
  function lookEyes(look) {
    if (W.V949 && V949.eyesOf) return safe(function () { return V949.eyesOf(look); }, 1);
    return (typeof look.eyes === 'number' && look.eyes === 0) ? 0 : 1;
  }
  function baseOf(outfit) {
    var own = W.V932 && V932.POSE_OUTFITS && V932.POSE_OUTFITS[outfit];
    return (own && BASES.indexOf(outfit) >= 0) ? outfit : 't2';
  }
  V.baseOf = baseOf;

  function decorateRig(rig) {
    if (!rig || rig.getAttribute('data-who') !== 'me') return;
    var host = rig.parentNode;
    while (host && host !== document.body && !(host.getAttribute && host.getAttribute('data-v932-outfit'))) host = host.parentNode;
    var outfit = (host && host.getAttribute && host.getAttribute('data-v932-outfit')) || 't1';
    var base = baseOf(outfit);
    var look = lookNow();
    var tone = lookTone(look), hair = lookHair(look), eyes = lookEyes(look);
    var key = base + '|' + tone + '|' + hair + '|' + eyes;
    if (rig.getAttribute('data-v956-key') === key) return;
    rig.setAttribute('data-v956-key', key);
    rig.setAttribute('data-v956-base', base);
    rig.setAttribute('data-v956-tone', tone);
    rig.setAttribute('data-v956-hair', String(hair));
    rig.setAttribute('data-v956-eyes', String(eyes));
    var src = V.headUrl(tone, hair, eyes);
    var lays = rig.querySelectorAll('.lay[data-p]');
    for (var i = 0; i < lays.length; i++) {
      var lay = lays[i], pose = lay.getAttribute('data-p');
      if (POSES.indexOf(pose) < 0) continue;
      var bs = lay.querySelector('img.bs');
      if (!bs) continue;
      var mask = 'url("' + V.maskUrl(pose, base) + '")';
      if (bs.__v956Mask !== mask) {
        bs.__v956Mask = mask;
        bs.style.setProperty('-webkit-mask-image', mask);
        bs.style.setProperty('mask-image', mask);
        bs.style.setProperty('-webkit-mask-size', '100% 100%');
        bs.style.setProperty('mask-size', '100% 100%');
        bs.style.setProperty('-webkit-mask-repeat', 'no-repeat');
        bs.style.setProperty('mask-repeat', 'no-repeat');
        bs.style.setProperty('-webkit-mask-position', '0 0');
        bs.style.setProperty('mask-position', '0 0');
      }
      bs.setAttribute('data-v956-mask', pose + '-' + base);
      var hd = lay.querySelector('img.v956-head');
      if (!hd) {
        hd = document.createElement('img');
        hd.className = 'v956-head';
        hd.setAttribute('alt', '');
        hd.setAttribute('draggable', 'false');
        hd.setAttribute('decoding', 'async');
        lay.insertBefore(hd, bs);          /* 헤드(아래) → 스프라이트(위): 앞에 있는 글러브·맨손이 새 머리 위에 남는다 */
      }
      hd.setAttribute('data-v956-pose', pose);
      hd.setAttribute('data-v956-base', base);
      hd.setAttribute('data-v956-tone', tone);
      hd.setAttribute('data-v956-hair', String(hair));
      hd.setAttribute('data-v956-eyes', String(eyes));
      if (hd.getAttribute('src') !== src) hd.setAttribute('src', src);
    }
    V.lastFight = { base: base, tone: tone, hair: hair, eyes: eyes, key: key };
  }
  function decorateFight() {
    var rigs = document.querySelectorAll('.v940-rig[data-who="me"]');
    for (var i = 0; i < rigs.length; i++) safe(function () { decorateRig(rigs[i]); }, null);
  }
  V.decorateFight = decorateFight;

  /* ======================================================================
     ② 대화창 「나」 흉상 — v9.33 프로필 아바타 크롭
     ====================================================================== */
  var EX_EMO = { smile: '✨', laugh: '✨', awkward: '💦', sleep: '💤' };
  V.EX_EMO = EX_EMO;
  function avatarNow() {
    try {
      var D = W.V933 && V933.DATA;
      if (!D || !D.avatars) return null;
      var d = (V933.data && V933.data()) || null;
      var list = D.avatars.base.concat(D.avatars.locked || []);
      var by = {};
      for (var i = 0; i < list.length; i++) by[list[i].id] = list[i];
      var av = (d && by[d.avatarId]) || D.avatars.base[0];
      if (!av) return null;
      return { id: av.id, name: av.name || '', src: mb(D.basePath + av.file) };
    } catch (e) { warn('avatar', e); return null; }
  }
  V.avatar = avatarNow;
  function bustInner(expr) {
    var av = avatarNow();
    var emo = EX_EMO[expr] || '';
    return '<span class="p2-bust-in v956-bust-in">' +
      '<img class="v956-av" data-v956-av="' + (av ? av.id : '') + '" src="' + (av ? av.src : '') + '" alt="내 프로필" draggable="false" decoding="async">' +
      (emo ? '<i class="v956-ex" aria-hidden="true">' + emo + '</i>' : '') +
      '</span>';
  }
  function bustHTML(o) {
    o = o || {};
    var expr = o.expr || (W.P2 && P2.expr) || 'default';
    var av = avatarNow();
    return '<span class="p2-bust v956-bust" data-p2-expr="' + expr + '" data-v956-bust="1" data-v956-avatar="' +
      (av ? av.id : '') + '" data-v956-key="' + (av ? av.id : '') + '|' + expr + '">' + bustInner(expr) + '</span>';
  }
  V.bust = bustHTML;
  V.bustInner = bustInner;
  function bustKey(expr) { var av = avatarNow(); return (av ? av.id : '') + '|' + expr; }
  /* v916 캡션(.v916-cap)·스토리 카드(.v916-busts)는 v916 안의 지역 bustHTML 을 쓰므로 DOM 에서 갈아 끼운다 */
  function upgradeBusts() {
    var els = document.querySelectorAll('.p2-bust');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var expr = el.getAttribute('data-p2-expr') || (W.P2 && P2.expr) || 'default';
      var key = bustKey(expr);
      if (el.classList.contains('v956-bust') && el.getAttribute('data-v956-key') === key && el.querySelector('.v956-av')) continue;
      el.classList.add('v956-bust');
      el.setAttribute('data-v956-bust', '1');
      el.setAttribute('data-v956-key', key);
      el.setAttribute('data-v956-avatar', (avatarNow() || {}).id || '');
      el.innerHTML = bustInner(expr);
    }
  }
  V.upgradeBusts = upgradeBusts;
  function refreshBusts() {
    var els = document.querySelectorAll('.p2-bust');
    for (var i = 0; i < els.length; i++) { els[i].setAttribute('data-v956-key', ''); }
    upgradeBusts();
  }
  V.refreshBusts = refreshBusts;

  /* P2.bust 교체 — v917 대화창은 P.bust(...) 를 호출 시점에 찾으므로 바로 새 흉상이 나온다 */
  if (W.P2) W.P2.bust = bustHTML;

  /* v9.33 아바타 변경 → 열린 대화 흉상 즉시 반영 (equip · syncHud 뒤에 한 번 더) */
  if (W.V933) {
    ['equip', 'syncHud'].forEach(function (k) {
      if (typeof V933[k] !== 'function' || V933[k].__v956) return;
      var orig = V933[k];
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        try { refreshBusts(); } catch (e) { warn('refresh', e); }
        return r;
      };
      wrapped.__v956 = true;
      V933[k] = wrapped;
    });
  }

  /* DOM 이 바뀔 때(시합 리그 생성·장면 시트) 두 가지를 맞춘다. 속성 변경은 보지 않아 재진입이 끝난다 */
  var pending = false;
  function run() {
    pending = false;
    decorateFight();
    upgradeBusts();
  }
  function schedule() {
    if (pending) return;
    pending = true;
    if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(function () { try { run(); } catch (e) { warn('run', e); } });
    else setTimeout(function () { try { run(); } catch (e) { warn('run', e); } }, 30);
  }
  try {
    if (typeof MutationObserver === 'function') {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) { warn('observer', e); }
  schedule();
})();
