/* v9.49 — v9.32 전용 네이티브 헤어·눈매 파츠를 3피부톤(lt·md·dk) × 5헤어 × 2눈매 = 30조합으로 확장해
   전신 미리보기 · 증명사진 · 로비/선수 전신 · 작은 아바타를 한 벌(v9.32 화풍)로 통일한다.

   · 새 그림은 assets/v932-parts/head-{tone}-h{hair}-e{eyes}.webp (241×224) 30장 +
     악세서리 의상 오버레이 acc-t5-{tone}(왕관) · acc-s4-{tone}(선글라스) 6장.
   · 좌표는 v9.32 스프라이트(241×600)와 1:1 — 위 224줄(0~223행)은 v9.32 원본과 같은 캔버스 위치다.
     (base·t1~t4·s1~s3 8벌은 0~214줄이 서로 같고, 215~223줄은 원본 스프라이트와 픽셀 그대로라 턱선 아래 목·후드까지 덮는다)
   · 원본 머리는 스프라이트 위에 직사각형 clip-path(위 36% 가림 · 216행부터 표시)로 가려 새 머리 모양이 작아도 옛 머리가
     삐져나오지 않는다(clip-path 폴리곤 없음). 시합 포즈(jab·cross·weave·guard)는 머리 위치가 달라
     덮지 않는다 — 자세가 idle 일 때만 헤드를 겹친다.
   · 증명사진(portraitHTML · lookPortraitHTML)과 좌상단 작은 아바타(miniAvatarHTML)도 같은 v9.32 스프라이트
     +같은 헤드 조합을 머리·어깨 컷으로 보여 준다.
   · 표시 전용 — 새 저장 키 없음. */
(function () {
  'use strict';
  if (window.__v949) return;
  window.__v949 = true;
  var W = window;
  var V = W.V949 = W.V949 || { ver: '9.49.0' };
  var TONES = ['lt', 'md', 'dk'];
  var DIR = 'assets/v932-parts/';

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function warn(w, e) { if (window.console) console.warn('[v949] ' + w, e); }
  function defLook() {
    try { if (typeof W.defaultLook === 'function') return W.defaultLook(); } catch (e) { }
    return { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 };
  }
  function lookNow(o) { return (o && o.look) || (W.S && W.S.look) || defLook(); }
  function toneOf(look) {
    var sk = look && typeof look.skin === 'number' ? look.skin : 1;
    return TONES[clamp(sk | 0, 0, 2)];
  }
  function hairOf(look) {
    return clamp(look && typeof look.hair === 'number' ? (look.hair | 0) : 0, 0, 4);
  }
  function eyesOf(look) {
    /* look.eyes: 0 = 동그란 눈, 1 = 매서운 눈 (기본 1) */
    var e = (look && typeof look.eyes === 'number') ? (look.eyes | 0) : 1;
    return e === 0 ? 0 : 1;
  }
  function url(p) {
    try { if (typeof W.mbImg === 'function') return W.mbImg(p); } catch (e) { }
    return p;
  }
  /* miniapp-sync: headFile */
  function headFile(tone, hair, eyes) { return DIR + 'head-' + tone + '-h' + hair + '-e' + eyes + '.webp'; }
  function accFile(outfit, tone) { return (outfit === 't5' || outfit === 's4') ? DIR + 'acc-' + outfit + '-' + tone + '.webp' : ''; }
  V.toneOf = toneOf; V.hairOf = hairOf; V.eyesOf = eyesOf;
  V.headFile = headFile; V.accFile = accFile;

  /* 헤드·악세서리 오버레이 — v932-fig 가 그려지는 상자와 같은 자리(높이 100% · 241/600 비율 · 가운데)에
     위 0~223행을 차지하는 241×224 판을 겹친다. .art-anim(inset:0) 기준 절대 배치 */
  function overlayHTML(look, outfit, tone) {
    var lk = look || {};
    var t = tone || toneOf(lk), h = hairOf(lk), e = eyesOf(lk);
    var s = '<span class="v949-ov" data-v949-ov="1" aria-hidden="true">' +
      '<img class="v949-head" data-v949-head="1" data-v949-tone="' + t + '" data-v949-hair="' + h + '" data-v949-eyes="' + e +
      '" src="' + url(headFile(t, h, e)) + '" alt="" draggable="false" decoding="async">';
    var acc = accFile(outfit, t);
    if (acc) s += '<img class="v949-acc" data-v949-acc="' + outfit + '" data-v949-tone="' + t + '" src="' + url(acc) + '" alt="" draggable="false" decoding="async">';
    return s + '</span>';
  }

  /* V932U.sprite() 가 만든 HTML 문자열에 헤드 오버레이를 끼운다 (앞서 처리됐으면 그대로) */
  function decorate(html, look) {
    if (!html || typeof html !== 'string') return html;
    if (html.indexOf('data-v949-head') >= 0) return html;
    if (html.indexOf('v932-rig') < 0) return html;
    var m = /data-v932-outfit="([^"]*)" data-v932-pose="([^"]*)" data-v932-tone="([^"]*)"/.exec(html);
    if (!m) return html;
    var at = html.indexOf('<img class="v932-fig"');
    if (at < 0) return html;
    var gt = html.indexOf('>', at);
    if (gt < 0) return html;
    var ov = overlayHTML(look, m[1], m[3]);
    html = html.slice(0, gt + 1) + ov + html.slice(gt + 1);
    html = html.replace('class="rig art w2 v932-rig', 'class="rig art w2 v932-rig v949-on');
    return html;
  }
  V.decorate = decorate;

  /* ---------------------------------------------------------------- ① artOf — 로비·선수·타이틀·행동 장면 전신 */
  if (typeof W.artOf === 'function' && !W.artOf.__v949) {
    var _art = W.artOf;
    var art949 = function (o) {
      var h = _art.apply(this, arguments);
      try { return decorate(h, lookNow(o)); } catch (e) { warn('artOf', e); return h; }
    };
    art949.__v949 = true;
    W.artOf = art949;
  }
  if (W.V932U && typeof W.V932U.sprite === 'function' && !W.V932U.sprite.__v949) {
    var _sp = W.V932U.sprite;
    var sp949 = function (o) {
      var h = _sp.apply(this, arguments);
      try { return decorate(h, lookNow(o)); } catch (e) { warn('sprite', e); return h; }
    };
    sp949.__v949 = true;
    W.V932U.sprite = sp949;
  }

  /* ---------------------------------------------------------------- ② 전신 미리보기(.v932-lookcard) — 외형 화면 */
  if (typeof W.lookEditorHTML === 'function' && !W.lookEditorHTML.__v949) {
    var _le = W.lookEditorHTML;
    var le949 = function () {
      var h = _le.apply(this, arguments);
      try {
        h = h.split('v9.32 일러스트 · 피부톤 반영').join('v9.32 일러스트 · 헤어·눈매·피부톤 반영');
        var t = (typeof lookTarget === 'function' ? lookTarget() : null) || {};
        var lk = t.look || (W.S && W.S.look) || defLook();
        var k = h.indexOf('class="v932-lookcard"');
        if (k >= 0) h = h.slice(0, k) + decorate(h.slice(k), lk);
      } catch (e) { warn('lookEditor', e); }
      return h;
    };
    le949.__v949 = true;
    W.lookEditorHTML = le949;
    if (W.UI && UI.lookEditorHTML) UI.lookEditorHTML = le949;
  }

  /* ---------------------------------------------------------------- ③ 증명사진 — 같은 v9.32 스프라이트를 머리·어깨 컷으로 */
  function photoGear(look) {
    var g = null;
    try { g = (typeof currentGear === 'function') ? currentGear() : null; } catch (e) { g = null; }
    g = g || {};
    var h = clamp((look && look.hair | 0), 0, 4);
    return { robe: g.robe || 'robe0', glove: g.glove || 'glove0', shoe: g.shoe || 'shoe0',
      hair: 'hair' + h, face: g.face || 'face0', style: g.style || 'style0' };
  }
  function lookPortrait949(look) {
    try {
      look = look || (W.S && S.look) || defLook();
      if (!look.hair && look.skin == null) look = defLook();
      var rig = '';
      if (W.V932U && typeof W.V932U.sprite === 'function') {
        rig = V932U.sprite({ look: look, gear: photoGear(look), shadow: false, cls: 'v949-ph-rig' });
        rig = decorate(rig, look);
      }
      if (!rig) return '<span class="v99-ph v923-ph v949-ph"></span>';
      return '<span class="v99-ph v923-ph v949-ph" data-v923-ph="1" data-v949-photo="1" data-v949-tone="' + toneOf(look) +
        '" data-v949-hair="' + hairOf(look) + '" data-v949-eyes="' + eyesOf(look) + '"><span class="v923-ph-in v949-ph-in">' + rig + '</span></span>';
    } catch (e) {
      warn('portrait', e);
      return '<span class="v99-ph v923-ph v949-ph"></span>';
    }
  }
  W.lookPortraitHTML = lookPortrait949;
  W.portraitHTML = function (look) { return lookPortrait949(look); };
  try { if (W.UI) UI.lookPortraitHTML = lookPortrait949; } catch (e) { }

  /* ---------------------------------------------------------------- ④ 좌상단 작은 원형 아바타 — 같은 헤드 컷 */
  W.miniAvatarHTML = function (look) {
    try {
      look = look || (W.S && S.look) || defLook();
      var t = toneOf(look), h = hairOf(look), e = eyesOf(look);
      return '<span class="v910-mr v949-mr" data-v949-av="1" data-v949-tone="' + t + '" data-v949-hair="' + h + '" data-v949-eyes="' + e + '">' +
        '<img class="v949-av" src="' + url(headFile(t, h, e)) + '" alt="" draggable="false" decoding="async"></span>';
    } catch (e2) { warn('miniAvatar', e2); return ''; }
  };

  /* 테스트·검증용 상태 */
  V.state = function () {
    var rig = $('#lookPh .v949-ph .v932-rig') || $('.v932-lookcard .v932-rig');
    if (!rig) return null;
    var hd = rig.querySelector('.v949-head');
    return {
      tone: rig.getAttribute('data-v932-tone'), outfit: rig.getAttribute('data-v932-outfit'), pose: rig.getAttribute('data-v932-pose'),
      on: rig.classList.contains('v949-on'), src: hd ? hd.getAttribute('src') : '',
      hair: hd ? hd.getAttribute('data-v949-hair') : '', eyes: hd ? hd.getAttribute('data-v949-eyes') : ''
    };
  };
})();
