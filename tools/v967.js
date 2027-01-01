/* v9.67 — 설계 개선 5번: 「도감 빈 칸 힌트 (Compendium Hints)」
   잠긴(빈) 도감 칸을 봤을 때 "어떻게 하면 열리는지" 한눈에 1줄 힌트 + 진행률 바.
   · 엔딩 도감 6종(스토리 보드) — 잠긴 칸은 어려운 조건문(7-6 등) 대신 짧은 방향 힌트 1줄 · 달성 N / 6 바
   · 귀인 · 노하우 4인 — 잠긴 칸에 등장 조건 1줄 · 전수 N / 4 바
   · 인연 도감 65명(v933) — 잠긴 ??? 타일 아래 인연 룰렛 등급·확률 1줄 · 수집 N / 65 바
   이미 달성한 칸은 원래 내용 그대로. 해금 조건 · 저장 · 이미지 · 외부 주소 0 — 읽기 전용 UI 힌트만 */
(function () {
  'use strict';
  var W = window;
  if (W.__v967) return;
  W.__v967 = true;
  var V = W.V967 = { ver: '9.67.0' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 잠긴 엔딩 6종 — 실제 조건(V947B.E 조건 · 7-5/7-6/7C-3/7I-3)에서 한눈에 보이는 방향만 남긴 1줄 */
  var END_HINTS = V.END_HINTS = {
    unbeaten: '세계 방어 4회↑ · 정통 루트 완주',
    season: '세계 방어 3회 · 통합 타이틀전 승리',
    coach: '코치 루트 · 제자 지도 6회↑',
    comeback: '재기 루트 · 복귀 2승 → 증명전 승리',
    family: '연인과 청혼·결혼 후 스물일곱 은퇴',
    quiet: '미혼 · 루트 엔딩 없이 스물일곱 은퇴'
  };
  /* 잠긴 귀인 4인 — 스토리 보드에서 열리는 칸(mentor-* cond 그대로) */
  var MENTOR_HINTS = V.MENTOR_HINTS = {
    foot: '6-0 클리어 뒤 에피소드',
    counter: '6-2·6C-3·6I-3 중 하나 클리어 뒤',
    rehab: '6I-3·7-3·6C-4 중 하나 클리어 뒤',
    pace: '7-1·7C-1·7I-1 중 하나 클리어 뒤'
  };

  /* 진행률 바 — 달성 N / 총 M */
  function prog(kind, label, got, total, aria) {
    var pct = total > 0 ? Math.max(0, Math.min(100, Math.round(got / total * 100))) : 0;
    return '<div class="v967-prog" data-v967-prog="' + kind + '" data-v967-got="' + got + '" data-v967-total="' + total +
      '" role="progressbar" aria-label="' + esc(aria) + ' ' + got + ' / ' + total + '" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + got + '">' +
      '<b>' + label + ' ' + got + ' / ' + total + '</b><i><u style="width:' + pct + '%"></u></i></div>';
  }

  function countPair(inner) {
    var head = inner.slice(0, inner.indexOf('<div class="list">'));
    var m = head.match(/<em>\s*(\d+)\s*\/\s*(\d+)\s*<\/em>/);
    return { got: m ? +m[1] : 0, total: m ? +m[2] : 0 };
  }

  /* ---------------------------------------------------------------- 엔딩 도감 · 귀인 도감 */
  function patchList(inner, kind) {
    var c = countPair(inner), body = inner.slice(inner.indexOf('<div class="list">'));
    if (kind === 'ending') {
      body = body.replace(/<div class="v947-ende" data-v947-end="([a-z]+)">([\s\S]*?)<span>([\s\S]*?)<\/span><\/div>/g, function (all, k, mid, cond) {
        var hint = END_HINTS[k]; if (!hint) return all;
        return '<div class="v947-ende" data-v947-end="' + k + '" data-v967-hint="' + k + '">' + mid +
          '<span class="v967-hint" data-v967-cond="' + esc(cond) + '">힌트 · ' + esc(hint) + '</span></div>';
      });
      body = body.replace('<div class="list">', '<div class="list">' + prog('ending', '달성', c.got, c.total, '엔딩 도감 달성'));
    } else {
      body = body.replace(/<div class="v947-ende" data-v947-mentor="([a-z]+)">([\s\S]*?)<span>([\s\S]*?)<\/span><\/div>/g, function (all, id, mid, txt) {
        var hint = MENTOR_HINTS[id]; if (!hint) return all;
        var keep = String(txt).split('·')[0].replace(/\s+$/, '');
        return '<div class="v947-ende" data-v947-mentor="' + id + '" data-v967-hint="' + id + '">' + mid +
          '<span class="v967-hint" data-v967-cond="' + esc(txt) + '">' + esc(keep) + ' · 힌트 ' + esc(hint) + '</span></div>';
      });
      body = body.replace('<div class="list">', '<div class="list">' + prog('mentor', '전수', c.got, c.total, '귀인 도감 전수'));
    }
    return inner.slice(0, inner.indexOf('<div class="list">')) + body;
  }
  function patchEndDex(html) {
    if (!html || typeof html !== 'string' || html.indexOf('data-v947-dex="1"') < 0) return html;
    if (html.indexOf('data-v967-prog="ending"') >= 0) return html;
    html = html.replace(/(<details class="v947-dex" data-v947-dex="1">)([\s\S]*?)(<\/details>)/, function (all, a, inner, c) {
      try { return a + patchList(inner, 'ending') + c; } catch (e) { return all; }
    });
    html = html.replace(/(<details class="v947-dex" data-v947-mentor-box="1">)([\s\S]*?)(<\/details>)/, function (all, a, inner, c) {
      try { return a + patchList(inner, 'mentor') + c; } catch (e) { return all; }
    });
    return html;
  }
  V.patchEndDex = patchEndDex;

  /* ---------------------------------------------------------------- 인연 도감 65명 (v933) */
  function bondItem(id) {
    try {
      var its = (W.V933DATA && W.V933DATA.lovers && W.V933DATA.lovers.items) || [];
      for (var i = 0; i < its.length; i++) if (its[i].id === id) return its[i];
    } catch (e) { }
    return null;
  }
  function pctOf(p) { return String(Math.round((+p || 0) * 1000) / 10); }
  function bondHint(id) {
    var l = bondItem(id); if (!l) return '';
    return '룰렛 ' + l.tier + '급 ' + pctOf(l.probability) + '%';
  }
  V.bondHint = bondHint;
  function patchBondDex(html) {
    if (!html || typeof html !== 'string' || html.indexOf('v933-dex') < 0) return html;
    if (html.indexOf('data-v967-prog="bond"') >= 0) return html;
    html = html.replace(/<div class="v933-dx" data-tier="([A-Z]+)" data-v933-dex="([^"]+)" aria-label="아직 만나지 못한 인연">([\s\S]*?)<b>\?\?\?<\/b><\/div>/g, function (all, tier, id, mid) {
      var l = bondItem(id); if (!l) return all;
      var p = pctOf(l.probability);
      return '<div class="v933-dx" data-tier="' + tier + '" data-v933-dex="' + id + '" aria-label="아직 만나지 못한 인연 — 인연 룰렛 ' + tier + '급 ' + p + '%">' +
        mid + '<b>???</b><i class="v967-hint" data-v967-hint="' + id + '">룰렛 ' + tier + '급 ' + p + '%</i></div>';
    });
    var own = 0, all = 0;
    try { var c = W.V933 && typeof V933.counts === 'function' ? V933.counts('') : null; if (c) { own = c.own; all = c.all; } } catch (e) { }
    if (!all) {
      own = (html.match(/class="v933-dx own"/g) || []).length;
      all = (html.match(/data-v933-dex="/g) || []).length;
    }
    html = html.replace(/(<div class="v933-filter"[\s\S]*?<\/div>)/, function (allm) {
      return allm + prog('bond', '수집', own, all, '인연 도감 수집');
    });
    return html;
  }
  V.patchBondDex = patchBondDex;

  /* ---------------------------------------------------------------- 렌더러 감싸기 (읽기 전용) */
  function wrap(obj, key, fn) {
    if (!obj || typeof obj[key] !== 'function' || obj[key].__v967) return false;
    var o = obj[key];
    var w = function () {
      var r = o.apply(this, arguments);
      try { return fn(r); } catch (e) { return r; }
    };
    w.__v967 = true;
    obj[key] = w;
    return true;
  }
  V.wrapped = {
    dexHTML: wrap(W.V947B, 'dexHTML', patchEndDex),
    board: wrap(W.V946, 'html', patchEndDex),
    bond: wrap(W.V7SCENES && W.V7SCENES.v933bond, 'html', patchBondDex)
  };

  /* 시험용 — 패치된 결과에서 힌트·진행률만 읽는다 */
  V.state = function () {
    var out = { end: {}, mentor: {}, bond: {}, prog: {} };
    var d = '';
    try { d = (W.V947B && V947B.dexHTML && V947B.dexHTML()) || ''; } catch (e) { }
    var re = /data-v947-end="([a-z]+)" data-v967-hint=/g, m;
    while ((m = re.exec(d))) out.end[m[1]] = true;
    re = /data-v947-mentor="([a-z]+)" data-v967-hint=/g;
    while ((m = re.exec(d))) out.mentor[m[1]] = true;
    re = /data-v967-prog="([^"]+)"[^>]*data-v967-got="(\d+)" data-v967-total="(\d+)"/g;
    while ((m = re.exec(d))) out.prog[m[1]] = { got: +m[2], total: +m[3] };
    return out;
  };
})();
