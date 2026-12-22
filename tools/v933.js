/* ============================================================================
   v9.33 — 프로필(아바타·프레임) · 인연 룰렛/도감 65명 · 참고 5종 게임플레이
   ① 프로필 2탭 + HUD 원형 프로필 실시간 반영
   ② 인연 룰렛(S2·A5·B10·C14·D18·E23·F28 / 50뽑 천장) · 도감
   ③ 관장 면담(복싱 스타일 · 오늘 하루) ④ 능력치 막대·패시브 ⑤ 리듬 훈련
   ⑥ 승급 심사 타임어택 ⑦ 지도 지역 요약 패널 ⑧ 코치·트레이너 자동 성장
   원칙: 메인 <script>·BOX96·localStorage 키는 그대로. 새 값은 S.v933 하나에만 모은다.
   데이터: V933DATA 는 tools/v933-embed.py 가 assets/v933/manifest.json 에서 그대로 뽑아 넣는다.
   (file://·Capacitor·미니앱에서 fetch 가 막혀도 되도록 상수로 두고, 일치 여부는 테스트가 지킨다)
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v933) return;
  window.__v933 = true;

  var D = window.V933DATA;
  var V = window.V933 = { ver: '9.33.0', DATA: D, rng: Math.random };
  var BASE = D.basePath;

  /* ---------------------------------------------------------------- 공통 */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function wonT(n) { return Math.round(num(n)).toLocaleString('en-US'); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function say(m, k) { try { toast(m, k); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { } }
  function warn(tag, e) { if (window.console) console.warn('[v933 ' + tag + ']', e); }
  function hasOv() { return !!(OV && String(OV.innerHTML).trim()); }
  function sheet(html, cls) {
    OV.innerHTML = '<div class="overlay dark5 v933-ov"><div class="sheet v933-sheet ' + (cls || '') + '">' + html + '</div></div>';
    OV.scrollTop = 0;
  }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function statNm(k) { return STAT_NAMES[k] || k; }
  function hp() { return hpOf(); }
  function addHp(n) { S.fatigue = cl(num(S.fatigue) - n, 0, 100); }
  function addMotiv(n) { S.motiv = cl(motivOf() + n, 0, 100); }
  function img(file, alt, cls) { return '<img src="' + BASE + file + '" alt="' + esc(alt || '') + '"' + (cls ? ' class="' + cls + '"' : '') + ' draggable="false" decoding="async">'; }
  function topKind() { var t = window.V7 && V7.stack && V7.stack[V7.stack.length - 1]; return t ? t.kind : ''; }
  function openScene(kind) { try { closeSheet(); } catch (e) { } v7Open(kind); }
  function refresh() { if (V7.stack.length) v7Refresh(); else renderHome(); }

  var LOCK = '<svg class="v933-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="#fff2cf" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="#f2c879" stroke="#5a3a1c" stroke-width="1.4"/><path d="M12 14.2v2.6" stroke="#5a3a1c" stroke-width="2.2" stroke-linecap="round"/></svg>';

  /* ======================================================================
     0. 세이브 S.v933 — 없으면 만들고, 있으면 빠진 칸만 채운다(멱등 · 초기화 없음)
     ====================================================================== */
  var AVATARS = D.avatars.base.concat(D.avatars.locked), FRAMES = D.frames;
  var LOVERS = D.lovers.items, TIERS = D.lovers.tiers;
  var BY = {};
  AVATARS.concat(FRAMES, LOVERS).forEach(function (x) { BY[x.id] = x; });
  var TIER = {}; TIERS.forEach(function (t) { TIER[t.tier] = t; });
  /* 기존 고정 인연: 옛 세이브의 id ↔ 도감 id */
  var FIXED = { bora: 'd-01', seoa: 'b-02' };

  /* 대회 레벨별 [승, 패] 기본 상금 — 현재 prizeFor 의 기본값과 같다(보너스 제외). 옛 전적 추정에만 쓴다 */
  var PRIZE = [[25000, 8000], [45000, 14000], [90000, 25000], [220000, 60000], [380000, 110000], [600000, 170000], [900000, 250000]];
  function obj(o, k) { if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {}; return o[k]; }
  function boot(st) {
    if (!st || typeof st !== 'object') return st;
    var d = obj(st, 'v933');
    if (!BY[d.avatarId] || AVATARS.indexOf(BY[d.avatarId]) < 0) d.avatarId = AVATARS[0].id;
    if (!BY[d.frameId] || FRAMES.indexOf(BY[d.frameId]) < 0) d.frameId = FRAMES[0].id;
    ['unlock', 'owned', 'staff', 'chest', 'rhythm', 'trial'].forEach(function (k) { obj(d, k); });
    ['pulls', 'pity', 'shards', 'purse', 'staffAt'].forEach(function (k) { if (typeof d[k] !== 'number' || !isFinite(d[k])) d[k] = 0; });
    d.pity = cl(Math.floor(d.pity), 0, D.lovers.gacha.hardPityPulls - 1);
    ['freeAt', 'dayAt', 'visitAt'].forEach(function (k) { if (typeof d[k] !== 'number' || !isFinite(d[k])) d[k] = -99; });
    if (typeof d.style !== 'string') d.style = '';
    if (typeof d.partner !== 'string') d.partner = '';
    /* 통산 상금: v9.32까지는 누적 상금을 저장하지 않았다 → 옛 전적으로 한 번만 추정한다 */
    if (!d.purseInit) {
      d.purseInit = 1;
      (st.fights || []).forEach(function (f) { if (f) d.purse += PRIZE[cl(num(f.level) || 1, 1, 7) - 1][f.result === '승' ? 0 : 1]; });
    }
    syncOldLove(st, d);
    return st;
  }
  /* 기존 인연(S.love · v9.7 만난 사람 · v9.19 곁의 사람들) → 도감 보유. 원본 값은 읽기만 한다 */
  function syncOldLove(st, d) {
    function own(id) { if (id && !d.owned[id]) d.owned[id] = { n: 1, aff: 0, at: num(st.months), old: 1 }; }
    var ids = [];
    if (st.love && st.love.id) ids.push(st.love.id);
    if (st.v97 && Array.isArray(st.v97.met)) ids = ids.concat(st.v97.met);
    var bond = (st.v919 && st.v919.bond) || {};
    Object.keys(FIXED).forEach(function (k) { if (bond[k] && bond[k].met) ids.push(k); });
    ids.forEach(function (id) {
      if (FIXED[id]) { own(FIXED[id]); return; }
      var pool = (window.V97 && V97.pool) || [];
      for (var i = 0; i < pool.length; i++) if (pool[i].id === id) {
        /* 옛 50인 중 도감과 이름이 같은 사람은 같은 사람으로 본다 */
        LOVERS.forEach(function (l) { if (l.name === pool[i].name) own(l.id); });
      }
    });
    if ((st.love || st.married) && d.partner) d.partner = '';
  }
  function ck() { if (!window.S) return null; if (!S.v933) boot(S); return S.v933; }
  V.boot = boot; V.data = ck;

  var _ensure = window.ensureState;
  window.ensureState = function (st) {
    var r = _ensure.apply(this, arguments);
    try { boot(st || r); } catch (e) { warn('boot', e); }
    return r;
  };

  /* 도감·해금·꾸미기는 인생이 바뀌어도 이어진다 (관계·호감도는 새로 시작) */
  var carry = null;
  function carryOf(st) {
    var d = st && st.v933; if (!d) return null;
    var c = JSON.parse(JSON.stringify({ avatarId: d.avatarId, frameId: d.frameId, unlock: d.unlock, owned: d.owned, pulls: d.pulls, pity: d.pity, shards: d.shards }));
    Object.keys(c.owned).forEach(function (k) { c.owned[k].aff = 0; });
    return c;
  }
  var _newLife = UI.newLife;
  UI.newLife = function () {
    try { carry = carryOf(window.S || loadSave()) || carry; } catch (e) { }
    /* 새 선수를 만드는 도중 새로고침해도 도감이 사라지지 않게 이 탭에만 잠깐 맡겨 둔다 */
    try { if (carry) sessionStorage.setItem('v933.carry', JSON.stringify(carry)); } catch (e) { }
    return _newLife.apply(this, arguments);
  };
  var _pickGym = UI.pickGym;
  UI.pickGym = function () {
    var c = null;
    try { c = carryOf(window.S) || carry || carryOf(loadSave()) || JSON.parse(sessionStorage.getItem('v933.carry') || 'null'); } catch (e) { }
    var r = _pickGym.apply(this, arguments);
    try {
      if (window.S) {
        boot(S);
        if (c) { for (var k in c) S.v933[k] = c[k]; boot(S); }
        carry = null; saveNow(); syncHud();
        try { sessionStorage.removeItem('v933.carry'); } catch (e) { }
      }
    } catch (e) { warn('carry', e); }
    return r;
  };

  /* ======================================================================
     1. 해금 조건 — manifest 의 조건 문구를 실제 세이브 기록에 연결
     ====================================================================== */
  function bestStreak() {
    var n = 0, m = 0;
    (S.fights || []).forEach(function (f) { if (f && f.result === '승') { n++; if (n > m) m = n; } else n = 0; });
    return m;
  }
  function titleBelts() { return (S.korTitle ? 1 : 0) + (S.orientTitle ? 1 : 0) + (S.worldTitle ? 1 : 0); }
  function inHall() {
    if (S.life && S.life.retired) return 1;
    try { return readHall().some(function (r) { return r && (r.kind === 'retired' || r.kind === 'champion'); }) ? 1 : 0; } catch (e) { return 0; }
  }
  /* 동세대 OVR 순위를 1,000명 규모로 환산 (게임에는 수백 위까지 있는 랭킹표가 없다) */
  function rank1000() {
    try {
      var rows = V97.peerSet(), me = rows.filter(function (r) { return r.me; })[0];
      if (!me) return 999;
      var pos = 1 + rows.filter(function (r) { return !r.me && r.ovr > me.ovr; }).length;
      return rows.length < 2 ? 999 : 1 + Math.round((pos - 1) / (rows.length - 1) * 999);
    } catch (e) { return 999; }
  }
  function maxAff() {
    var d = ck(), m = S.love ? num(S.love.aff) : 0;
    Object.keys(d.owned).forEach(function (k) { if (romanceOk(BY[k])) m = Math.max(m, num(d.owned[k].aff)); });
    return m;
  }
  function wins() { return num(S.wins); }
  var COND = {
    /* 시·도 신인 복싱대회 = 지역 신인 대회 우승(S.flags.cityChamp) */
    'lock-01-rookie-king': { need: 1, cur: function () { return S.flags && S.flags.cityChamp ? 1 : 0; } },
    'lock-02-flame-ace': { need: 5, cur: bestStreak, unit: '연승' },
    /* 챔피언 벨트 = 한국·동양·세계 타이틀. 지역 신인 벨트는 '신인왕'과 겹쳐 제외 */
    'lock-03-cold-champion': { need: 1, cur: titleBelts },
    'lock-04-lightning-footwork': { need: 20, cur: wins, unit: '승' },
    /* 누적 상금은 v9.33부터 기록(S.v933.purse). 그 전 경기는 전적으로 추정 */
    'lock-05-gold-tiger': { need: 1000000, cur: function () { return ck().purse; }, won: 1 },
    /* 명예의 전당 = 은퇴한 선수 기록(boxing-life.hall.v1). 은퇴하면 그 인생이 끝나므로 다음 선수부터 착용 */
    'lock-06-legend-king': { need: 1, cur: inHall },
    'f02-bronze': { need: 1, cur: wins, unit: '승' },
    'f03-silver': { need: 10, cur: wins, unit: '승' },
    'f04-goldring': { need: 30, cur: wins, unit: '승' },
    'f05-flame': { need: 10, cur: bestStreak, unit: '연승' },
    'f06-emerald': { need: 20, cur: function () { return num(S.koWins); }, unit: 'KO' },
    /* 랭킹 TOP 100 = 동세대 OVR 순위를 1,000명 기준으로 환산해 100위 안 */
    'f07-sapphire': { need: 100, cur: rank1000, rank: 1 },
    'f08-royal': { need: 2, cur: titleBelts },
    /* 연인 호감도 = 기존 연인(S.love.aff) 또는 도감에서 곁에 둔 사람의 호감도 */
    'f09-cherry': { need: 100, cur: maxAff },
    'f10-legend': { need: 1, cur: inHall }
  };
  V.progress = function (id) {
    var c = COND[id], it = BY[id];
    if (!c) return { ok: true, cur: 1, need: 1, pct: 100, txt: '', cond: '' };
    var cur = num(c.cur()), kept = !!ck().unlock[id];
    var ok = kept || (c.rank ? cur <= c.need : cur >= c.need);
    var pct = ok ? 100 : c.rank ? cl(Math.round((1000 - cur) / (1000 - c.need) * 100), 0, 99) : cl(Math.floor(cur / c.need * 100), 0, 99);
    var txt = c.rank ? '현재 ' + cur + '위 / ' + c.need + '위'
      : c.won ? '₩' + wonT(Math.min(cur, c.need)) + ' / ₩' + wonT(c.need)
        : Math.min(Math.floor(cur), c.need) + ' / ' + c.need + (c.unit || '');
    if (kept && !c.rank) txt = c.won ? '₩' + wonT(c.need) + ' / ₩' + wonT(c.need) : c.need + ' / ' + c.need + (c.unit || '');
    return { ok: ok, cur: cur, need: c.need, pct: pct, txt: txt, cond: it.unlockCondition };
  };
  /* 한 번 연 것은 연승이 끊기거나 순위가 내려가도 계속 쓸 수 있다 */
  V.syncUnlock = function () {
    var d = ck(), got = []; if (!d) return got;
    Object.keys(COND).forEach(function (id) {
      if (!d.unlock[id] && V.progress(id).ok) { d.unlock[id] = 1; got.push(BY[id].name); }
    });
    if (got.length) saveNow();
    return got;
  };
  V.equip = function (id) {
    var d = ck(), it = BY[id]; if (!d || !it) return false;
    var isF = FRAMES.indexOf(it) >= 0;
    if (!isF && AVATARS.indexOf(it) < 0) return false;
    V.syncUnlock();
    if (!V.progress(id).ok) return false;
    if (isF) d.frameId = id; else d.avatarId = id;
    saveNow(); syncHud();
    return true;
  };

  /* ---------------------------------------------------------------- 프로필 화면 */
  V.ptab = 'avatar'; V.sel = '';
  function pic(av, fr, cls) {
    return '<span class="v933-pic ' + (cls || '') + '"><span class="av">' + img(av.file, av.name) + '</span>' + img(fr.file, '', 'fr') + '</span>';
  }
  function profileHTML() {
    var d = ck(); V.syncUnlock();
    var isF = V.ptab === 'frame', list = isF ? FRAMES : AVATARS;
    var worn = isF ? d.frameId : d.avatarId;
    var sel = list.indexOf(BY[V.sel]) >= 0 ? V.sel : worn, it = BY[sel], pr = V.progress(sel);
    var av = isF ? BY[d.avatarId] : it, fr = isF ? it : BY[d.frameId];
    var tiles = function (arr) {
      return '<div class="v933-grid">' + arr.map(function (x) {
        var ok = V.progress(x.id).ok;
        return '<button type="button" class="v933-tile' + (isF ? ' isf' : '') + (ok ? '' : ' locked') + (x.id === sel ? ' sel' : '') + (x.id === worn ? ' worn' : '') +
          '" data-v933-item="' + x.id + '" aria-pressed="' + (x.id === worn) + '" onclick="V933.pick(\'' + x.id + '\')">' +
          '<span class="box">' + (isF ? pic(BY[d.avatarId], x) : '<span class="v933-pic plain"><span class="av">' + img(x.file, x.name) + '</span></span>') +
          (ok ? '' : LOCK) + (x.id === worn ? '<i class="on">착용 중</i>' : '') + '</span>' +
          '<span class="nm">' + esc(x.name) + '</span></button>';
      }).join('') + '</div>';
    };
    function sec(t, s) { return '<div class="v933-sec"><b>' + t + '</b><span>' + s + '</span></div>'; }
    var free = list.filter(function (x) { return !COND[x.id]; }), lock = list.filter(function (x) { return COND[x.id]; });
    var opened = lock.filter(function (x) { return V.progress(x.id).ok; }).length;
    return '<div class="v933 v933-prof">' +
      '<div class="v933-preview" data-v933-preview="' + av.id + '|' + fr.id + '">' + pic(av, fr, 'big' + (pr.ok ? '' : isF ? ' dimav' : ' dim')) + (pr.ok ? '' : '<span class="plock">' + LOCK + '</span>') +
        '<div class="tx"><small>' + (isF ? '아바타 프레임' : '아바타' + (it.rank ? ' · ' + esc(it.rank) : '')) + '</small><b>' + esc(it.name) + '</b><p>' + esc(it.description) + '</p>' +
        '<span class="st' + (pr.ok ? '' : ' no') + '">' + (sel === worn ? '착용 중' : pr.ok ? '착용 가능' : '잠김') + '</span></div></div>' +
      '<div class="v933-tabs" role="tablist">' +
        '<button type="button" role="tab" data-v933-tab="avatar" aria-selected="' + !isF + '" class="' + (isF ? '' : 'on') + '" onclick="V933.setTab(\'avatar\')">아바타</button>' +
        '<button type="button" role="tab" data-v933-tab="frame" aria-selected="' + isF + '" class="' + (isF ? 'on' : '') + '" onclick="V933.setTab(\'frame\')">아바타 프레임</button></div>' +
      sec(isF ? '기본 프레임' : '기본 아바타', '바로 착용할 수 있어요') + tiles(free) +
      sec(isF ? '해금 프레임' : '해금 아바타', opened + ' / ' + lock.length) + tiles(lock) +
      (pr.ok ? '' : '<div class="v933-cond" data-v933-cond="' + sel + '" role="status">' + LOCK + '<div class="ct"><b>' + esc(it.name) + '</b><span>' + esc(pr.cond) + '</span>' +
        '<i class="bar"><em style="width:' + pr.pct + '%"></em></i></div><strong>' + pr.txt + '</strong></div>') +
      '</div>';
  }
  V.setTab = function (t) { V.ptab = t === 'frame' ? 'frame' : 'avatar'; V.sel = ''; sfx('tap'); v7Refresh(); };
  V.pick = function (id) {
    V.sel = id;
    var ok = V.equip(id);
    sfx(ok ? 'card' : 'tap');
    v7Refresh();
    return ok;
  };
  V.openProfile = function (tab) { V.ptab = tab === 'frame' ? 'frame' : 'avatar'; V.sel = ''; openScene('v933prof'); };

  /* 상단 HUD 원형 프로필 — 기존 미니 아바타 DOM 은 두고 그 위에 얹는다 */
  function syncHud() {
    var d = ck(), host = $('.v7-lobby .v7-av'); if (!d || !host) return;
    var el = $('.v933-hud', host);
    if (!el) {
      host.classList.add('v933-avh');
      host.insertAdjacentHTML('beforeend', '<span class="v933-hud"><span class="av"><img alt="내 프로필" draggable="false"></span><img class="fr" alt="" draggable="false"></span>');
      el = $('.v933-hud', host);
      host.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); V.openProfile(); });
    }
    var a = $('.av img', el), f = $('.fr', el), as = BASE + BY[d.avatarId].file, fs = BASE + BY[d.frameId].file;
    if (a.getAttribute('src') !== as) a.setAttribute('src', as);
    if (f.getAttribute('src') !== fs) f.setAttribute('src', fs);
  }
  V.syncHud = syncHud;

  /* ======================================================================
     2. 인연 룰렛 · 도감
     ====================================================================== */
  var PITY = D.lovers.gacha.hardPityPulls;
  var COST1 = 15000, COST10 = 135000, SHARD1 = 30;
  var DUP = { S: 50, A: 30, B: 20, C: 12, D: 8, E: 5, F: 3 };   /* 중복 → 인연 조각 */
  V.gacha = { cost1: COST1, cost10: COST10, shard: SHARD1, dup: DUP, pity: PITY };

  /* 학생 시기 서사 규칙(CLAUDE.md 3-5): 미성년 인물·학생 주인공은 '친구' 인연으로만 다룬다.
     고정 인연 둘은 기존 '곁의 사람들' 화면이 관계를 맡는다. */
  function romanceOk(l) { return !!l && !l.fixed && num(l.age) >= 19; }
  V.romanceOk = romanceOk;
  function kindOf(l) { return l.fixed ? '기존 인연' : romanceOk(l) ? '인연' : '친구'; }

  V.drawTier = function (r) {
    var acc = 0;
    for (var i = 0; i < TIERS.length; i++) { acc += D.lovers.probabilityTable[TIERS[i].tier]; if (r < acc - 1e-12) return TIERS[i].tier; }
    return TIERS[TIERS.length - 1].tier;
  };
  /* 천장: 마지막 S 이후 50회째는 S 확정. S 가 나오면(자연·천장 모두) 카운트는 0으로 */
  function pullOne() {
    var d = ck();
    d.pulls++; d.pity++;
    var sure = d.pity >= PITY;
    var t = sure ? D.lovers.gacha.hardPityTier : V.drawTier(V.rng());
    if (t === D.lovers.gacha.hardPityTier) d.pity = 0;
    var pool = LOVERS.filter(function (l) { return l.tier === t; });
    var l = pool[Math.min(pool.length - 1, Math.floor(V.rng() * pool.length))];
    var o = d.owned[l.id], res = { id: l.id, tier: t, isNew: !o, sure: sure, shards: 0 };
    if (o) { o.n = num(o.n) + 1; o.aff = cl(num(o.aff) + 10, 0, 100); res.shards = DUP[t]; d.shards += DUP[t]; }
    else d.owned[l.id] = { n: 1, aff: 10, at: num(S.months) };
    return res;
  }
  V.freeReady = function () { return !!window.S && ck().freeAt !== num(S.months); };
  /* mode: 'free'(매달 1회) · 'shard' · 'one' · 'ten' */
  V.pull = function (mode) {
    var d = ck(); if (!d || S.ended) return null;
    var n = mode === 'ten' ? 10 : 1;
    if (mode === 'free') { if (!V.freeReady()) return null; d.freeAt = num(S.months); }
    else if (mode === 'shard') { if (d.shards < SHARD1) { say('인연 조각이 모자라요 · ' + d.shards + ' / ' + SHARD1, '룰렛'); return null; } d.shards -= SHARD1; }
    else {
      var c = n === 10 ? COST10 : COST1;
      if (num(S.money) < c) { say('돈이 모자라요 · ₩' + wonT(c), '룰렛'); return null; }
      S.money -= c;
    }
    var out = [];
    for (var i = 0; i < n; i++) out.push(pullOne());
    saveNow();      /* 연출을 닫아도 결과가 사라지지 않게 먼저 저장한다 */
    V.last = out;
    return out;
  };

  /* 룰렛 판 — 조각 넓이가 실제 확률과 같다 */
  function wheelSVG() {
    var a = 0, h = '';
    TIERS.forEach(function (t) {
      var b = a + t.probability * 360;
      var p = function (deg, r) { var x = (deg - 90) * Math.PI / 180; return (100 + Math.cos(x) * r).toFixed(2) + ' ' + (100 + Math.sin(x) * r).toFixed(2); };
      h += '<path d="M100 100L' + p(a, 92) + 'A92 92 0 0 1 ' + p(b, 92) + 'Z" fill="' + t.accent + '" stroke="#5a3a1c" stroke-width="1.4"/>';
      var m = p((a + b) / 2, t.tier === 'S' ? 80 : 68).split(' ');
      h += '<text x="' + m[0] + '" y="' + m[1] + '" text-anchor="middle" dominant-baseline="central" font-size="' + (t.tier === 'S' ? 11 : t.tier === 'A' ? 15 : 20) + '" fill="#3f2a14">' + t.tier + '</text>';
      a = b;
    });
    return '<svg viewBox="0 0 200 200" class="v933-wheel" id="v933wheel" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#7a5230"/><circle cx="100" cy="100" r="94" fill="#fff4dc"/>' + h + '<circle cx="100" cy="100" r="17" fill="#fff4dc" stroke="#7a5230" stroke-width="4"/><path d="M100 107c-9-6-9-14-4-14 3 0 4 3 4 3s1-3 4-3c5 0 5 8-4 14z" fill="#e8784a"/></svg>';
  }
  function tierAngle(t) { var a = 0; for (var i = 0; i < TIERS.length; i++) { var w = TIERS[i].probability * 360; if (TIERS[i].tier === t) return a + w / 2; a += w; } return 0; }
  function stars(n) { var h = ''; for (var i = 0; i < 5; i++) h += '<i class="' + (i < n ? 'on' : '') + '">★</i>'; return '<span class="v933-stars" aria-label="별 ' + n + '개">' + h + '</span>'; }
  function badge(t) { return '<span class="v933-tier" data-tier="' + t + '">' + t + '</span>'; }

  V.btab = 'wheel'; V.filter = 'all';
  function counts(t) {
    var d = ck(), arr = LOVERS.filter(function (l) { return !t || l.tier === t; });
    return { own: arr.filter(function (l) { return d.owned[l.id]; }).length, all: arr.length };
  }
  V.counts = counts;
  function bondHTML() {
    var d = ck(), dex = V.btab === 'dex', c = counts();
    var h = '<div class="v933 v933-bond"><div class="v933-tabs" role="tablist">' +
      '<button type="button" role="tab" data-v933-btab="wheel" aria-selected="' + !dex + '" class="' + (dex ? '' : 'on') + '" onclick="V933.setBond(\'wheel\')">인연 룰렛</button>' +
      '<button type="button" role="tab" data-v933-btab="dex" aria-selected="' + dex + '" class="' + (dex ? 'on' : '') + '" onclick="V933.setBond(\'dex\')">도감 ' + c.own + ' / ' + c.all + '</button></div>';
    if (dex) return h + dexHTML() + '</div>';
    var left = PITY - d.pity, free = V.freeReady();
    h += '<div class="v933-stagew"><div class="v933-wheelbox"><i class="needle"></i>' + wheelSVG() + '</div>' +
      '<div class="v933-pity"><span>' + (left === 1 ? '<b>이번 뽑기에서 S급 확정</b>' : 'S급 확정까지 <b>' + left + '회</b>') + '</span><i class="bar"><em style="width:' + (d.pity / PITY * 100) + '%"></em></i><small data-v933-pity="' + d.pity + '">' + d.pity + ' / ' + PITY + '</small></div></div>' +
      '<div class="v933-pulls">' +
      (free ? '<button type="button" class="v933-btn hot wide" data-v933-pull="free" onclick="V933.spin(\'free\')">이번 달 무료 뽑기 1회</button>' : '') +
      '<button type="button" class="v933-btn' + (free ? '' : ' hot') + '" data-v933-pull="one" onclick="V933.spin(\'one\')"' + (S.money < COST1 ? ' disabled' : '') + '>1회 뽑기<small>₩' + wonT(COST1) + '</small></button>' +
      '<button type="button" class="v933-btn" data-v933-pull="ten" onclick="V933.spin(\'ten\')"' + (S.money < COST10 ? ' disabled' : '') + '>10회 뽑기<small>₩' + wonT(COST10) + '</small></button>' +
      '<button type="button" class="v933-btn" data-v933-pull="shard" onclick="V933.spin(\'shard\')"' + (d.shards < SHARD1 ? ' disabled' : '') + '>조각 뽑기<small>' + d.shards + ' / ' + SHARD1 + '개</small></button></div>' +
      '<div class="v933-card"><div class="v933-sec"><b>등급 확률</b><span>같은 등급 안에서는 모두 같은 확률</span></div><div class="v933-odds">' +
      TIERS.map(function (t) { return '<div data-v933-odds="' + t.tier + '">' + badge(t.tier) + '<b>' + t.percent + '%</b><small>1명당 ' + r2(t.percent / t.count) + '%</small></div>'; }).join('') + '</div>' +
      '<p class="v933-note">가진 돈 ₩' + wonT(S.money) + ' · 게임 머니로만 뽑아요. 이미 만난 사람이 나오면 호감도 +10과 인연 조각을 받아요(S ' + DUP.S + '개 ~ F ' + DUP.F + '개). S급이 나오면 확정 카운트는 처음부터 다시 세요.' +
      (num(S.age) < 19 ? ' 학생 때는 모두 친구로 이어지고, 연인은 열아홉 살부터예요.' : '') + '</p></div></div>';
    return h;
  }
  function dexHTML() {
    var d = ck(), f = V.filter;
    var h = '<div class="v933-filter" role="group" aria-label="등급 필터">' + ['all'].concat(TIERS.map(function (t) { return t.tier; })).map(function (t) {
      var c = counts(t === 'all' ? '' : t);
      return '<button type="button" data-v933-filter="' + t + '" class="' + (f === t ? 'on' : '') + '" onclick="V933.setFilter(\'' + t + '\')"><b>' + (t === 'all' ? '전체' : t) + '</b><small>' + c.own + '/' + c.all + '</small></button>';
    }).join('') + '</div>';
    TIERS.forEach(function (t) {
      if (f !== 'all' && f !== t.tier) return;
      var c = counts(t.tier);
      h += '<div class="v933-sec">' + badge(t.tier) + '<b>' + t.label + '</b><span data-v933-count="' + t.tier + '">' + t.tier + ' ' + c.own + '/' + c.all + '</span></div><div class="v933-dex">' +
        LOVERS.filter(function (l) { return l.tier === t.tier; }).map(function (l) {
          var o = d.owned[l.id];
          return o
            ? '<button type="button" class="v933-dx own" data-tier="' + l.tier + '" data-v933-dex="' + l.id + '" onclick="V933.showLover(\'' + l.id + '\')"><span class="ph">' + img(l.file, l.name).replace('<img', '<img loading="lazy"') + (d.partner === l.id ? '<i class="with">함께</i>' : '') + '</span><b>' + esc(l.name) + '</b></button>'
            : '<div class="v933-dx" data-tier="' + l.tier + '" data-v933-dex="' + l.id + '" aria-label="아직 만나지 못한 인연"><span class="ph">' + img(l.file, '').replace('<img', '<img loading="lazy"') + LOCK + '</span><b>???</b></div>';
        }).join('') + '</div>';
    });
    return h;
  }
  V.setBond = function (t) { V.btab = t === 'dex' ? 'dex' : 'wheel'; sfx('tap'); v7Refresh(); };
  V.setFilter = function (t) { V.filter = TIER[t] ? t : 'all'; sfx('tap'); v7Refresh(); };
  V.openBond = function (t) { V.btab = t === 'dex' ? 'dex' : 'wheel'; openScene('v933bond'); };

  function bio(l) {
    return '<div class="bio"><div class="hd">' + badge(l.tier) + '<b>' + esc(l.name) + '</b>' + stars(l.stars) + '</div>' +
      '<div class="job">' + (l.age ? esc(l.ageLabel) + ' · ' : '') + esc(l.job) + '</div><p>' + esc(l.tagline) + '</p>' +
      '<div class="tags">' + l.tags.split(' · ').map(function (t) { return '<i>' + esc(t) + '</i>'; }).join('') + '</div></div>';
  }
  function resultHTML(list) {
    var again = '<div class="v933-row"><button type="button" class="v933-btn" onclick="V933.closeResult(\'dex\')">도감 보기</button><button type="button" class="v933-btn hot" data-v933-close="1" onclick="V933.closeResult()">확인</button></div>';
    if (list.length === 1) {
      var r = list[0], l = BY[r.id];
      return '<div class="v933-result" data-tier="' + r.tier + '" data-v933-result="' + r.id + '"><div class="ray"></div>' +
        '<div class="ph">' + img(l.file, l.name) + '<span class="flag ' + (r.isNew ? 'new' : 'dup') + '">' + (r.isNew ? 'NEW' : '다시 만남') + '</span></div>' + bio(l) +
        '<div class="gain">' + (r.sure ? '50회 확정 S급! · ' : '') + (r.isNew ? '도감에 새로 등록했어요 · ' + kindOf(l) : '호감도 +10 · 인연 조각 +' + r.shards) + '</div></div>' + again;
    }
    var shards = list.reduce(function (n, r) { return n + r.shards; }, 0), nw = list.filter(function (r) { return r.isNew; }).length;
    return '<h3>열 번의 만남</h3><div class="v933-ten">' + list.map(function (r) {
      var l = BY[r.id];
      return '<div class="v933-dx own" data-tier="' + r.tier + '" data-v933-result="' + r.id + '"><span class="ph">' + img(l.file, l.name) + badge(r.tier) + (r.isNew ? '<i class="with">NEW</i>' : '') + '</span><b>' + esc(l.name) + '</b></div>';
    }).join('') + '</div><p class="v933-note">새 인연 ' + nw + '명' + (shards ? ' · 다시 만난 사람 덕분에 인연 조각 +' + shards : '') + '</p>' + again;
  }
  V.spin = function (mode) {
    if (V.spinning) return null;
    var list = V.pull(mode); if (!list) return null;
    var best = list.slice().sort(function (a, b) { return D.lovers.probabilityTable[a.tier] - D.lovers.probabilityTable[b.tier]; })[0].tier;
    var w = $('#v933wheel'), done = false;
    function end() {
      if (done) return; done = true; V.spinning = false;
      clearTimeout(V.spinT);
      if (topKind() !== 'v933bond') return;      /* 연출 중 화면을 떠났으면 결과는 도감에서 */
      sheet(resultHTML(list), 'v933-res' + (best === 'S' ? ' isS' : ''));
      sfx(best === 'S' ? 'win' : best === 'A' || best === 'B' ? 'level' : 'card');
    }
    V.spinning = true; V.spinEnd = end;
    if (!w || calm()) { end(); return list; }
    $$('.v933-pulls button').forEach(function (b) { b.disabled = true; });
    w.parentNode.classList.add('spin');
    w.parentNode.onclick = end;               /* 판을 누르면 바로 결과 */
    w.style.transform = 'rotate(' + (360 * 5 - tierAngle(best)) + 'deg)';
    sfx('whoosh');
    V.spinT = setTimeout(end, 2700);
    return list;
  };
  V.closeResult = function (to) { closeSheet(); if (to) V.btab = to; refresh(); };

  V.affOf = function (id) {
    var o = ck().owned[id]; if (!o) return 0;
    for (var k in FIXED) if (FIXED[k] === id) {
      var b = S.v919 && S.v919.bond && S.v919.bond[k];
      return Math.round(Math.max(b ? num(b.aff) : 0, S.love && S.love.id === k ? num(S.love.aff) : 0));
    }
    return Math.round(num(o.aff));
  };
  V.showLover = function (id) {
    var d = ck(), l = BY[id], o = d.owned[id]; if (!l || !o) return false;
    var aff = V.affOf(id), rom = romanceOk(l), busy = !!(S.love || S.married), withMe = d.partner === id;
    var why = !rom ? '' : num(S.age) < 19 ? '열아홉 살부터 연인이 될 수 있어요' : busy ? '이미 곁에 사람이 있어요' : '';
    sheet('<div class="v933-result still" data-tier="' + l.tier + '"><div class="ph">' + img(l.file, l.name) + '<span class="flag new">' + (withMe ? '함께하는 중' : kindOf(l)) + '</span></div>' + bio(l) +
      '<div class="aff"><span>' + (rom ? '호감도' : '친밀도') + '</span><i class="bar"><em style="width:' + aff + '%"></em></i><b>' + aff + ' / 100</b></div></div>' +
      (l.fixed ? '<button type="button" class="v933-btn hot wide" onclick="UI.v919Bond()">곁의 사람들에서 이야기하기</button>'
        : '<div class="v933-row"><button type="button" class="v933-btn hot" data-v933-visit="1" onclick="V933.visit(\'' + id + '\')"' + (d.visitAt === num(S.months) ? ' disabled' : '') + '>안부 전하기<small>' + (d.visitAt === num(S.months) ? '다음 달에 다시' : '한 달에 한 번 · +12') + '</small></button>' +
          (rom ? '<button type="button" class="v933-btn" data-v933-partner="1" onclick="V933.setPartner(\'' + id + '\')"' + (why ? ' disabled' : '') + '>' + (withMe ? '친구로 지내기' : '곁에 두기') + '<small>' + (why || (withMe ? '관계를 정리해요' : '매달 동기 +3 · 호감도 +5')) + '</small></button>' : '') + '</div>') +
      '<button type="button" class="v933-btn wide" onclick="UI.closeSheet()">닫기</button>', 'v933-res');
    sfx('card');
    return true;
  };
  V.visit = function (id) {
    var d = ck(), o = d.owned[id]; if (!o || BY[id].fixed || d.visitAt === num(S.months)) return false;
    d.visitAt = num(S.months); o.aff = cl(num(o.aff) + 12, 0, 100); addMotiv(2);
    saveNow(); say(BY[id].name + ' · ' + (romanceOk(BY[id]) ? '호감도' : '친밀도') + ' +12 · 동기 +2', '안부');
    V.showLover(id);
    return true;
  };
  V.setPartner = function (id) {
    var d = ck();
    if (d.partner === id) d.partner = '';
    else {
      if (!d.owned[id] || !romanceOk(BY[id]) || num(S.age) < 19 || S.love || S.married) return false;
      d.partner = id;
    }
    saveNow(); refresh(); V.showLover(id);
    return true;
  };

  /* ======================================================================
     3-1. 관장 면담 — 복싱 스타일 · 오늘 하루
     ====================================================================== */
  /* 훈련 기록으로 자동 결정되는 기존 '빌드'(S.styleId)와 별개로, 면담에서 직접 고르는 방향이다 */
  var STY = {
    inf: { nm: '인파이터', em: '🔥', fx: { pow: 4, sta: 2, spd: -2 }, main: 'pow', d: '파고들어 몰아친다', re: '좋다. 물러서지 마라. 대신 숨이 먼저다, 체력부터 만들자.' },
    out: { nm: '아웃복서', em: '👟', fx: { spd: 4, def: 2, pow: -2 }, main: 'spd', d: '거리로 싸운다', re: '발이 살아야 산다. 내일부터 줄넘기 두 배다.' },
    cnt: { nm: '카운터', em: '🎯', fx: { tec: 4, def: 2, sta: -2 }, main: 'tec', d: '받아치고 돌려세운다', re: '기다릴 줄 알아야 한다. 상대 손보다 어깨를 봐라.' },
    sw: { nm: '스위치', em: '🔄', fx: { pow: 1, spd: 1, sta: 1, tec: 1, def: 1 }, main: 'def', d: '양쪽 자세를 다 쓴다', re: '욕심이 많구나. 남들보다 두 배로 해야 반이라도 간다.' }
  };
  V.STY = STY;
  function fxChips(fx) {
    var order = ['hp', 'motiv', 'trust'].concat(STAT_KEYS.slice().sort(function (a, b) { return num(fx[b]) - num(fx[a]); })), nm = { hp: 'HP', motiv: '동기', trust: '신뢰' };
    return order.filter(function (k) { return fx[k]; }).map(function (k) {
      return '<i class="' + (fx[k] > 0 ? 'up' : 'dn') + '" data-fx="' + k + ':' + fx[k] + '">' + (nm[k] || statNm(k)) + ' ' + (fx[k] > 0 ? '▲' : '▼') + Math.abs(fx[k]) + '</i>';
    }).join('');
  }
  function dayCards() {
    var st = STY[ck().style], t = { hp: -12, motiv: -2 };
    t[st ? st.main : 'pow'] = 0.8;
    return [
      { k: 'train', em: '🥊', nm: '훈련', d: '체육관에 남아 한 세트 더', fx: t, re: '마지막 한 세트가 네 거다. 들어가서 씻고 자라.' },
      { k: 'rest', em: '🛌', nm: '휴식', d: '일찍 들어가 푹 잔다', fx: { hp: 20, motiv: 4, spd: -0.2 }, re: '쉬는 것도 훈련이다. 휴대폰은 끄고 자라.' },
      { k: 'people', em: '🤝', nm: '사람', d: '고마운 사람을 만난다', fx: { hp: -4, motiv: 10, trust: 3 }, re: '링은 혼자 올라가도, 거기까지는 혼자 못 간다.' }
    ];
  }
  V.dayCards = dayCards;
  V.chat = [];
  function talkHTML() {
    var d = ck(), used = d.dayAt === num(S.months);
    var who = gymTitle(), face = gymCoachImg();
    function bub(m) { return m.me ? '<div class="v933-bub me">' + esc(m.t) + '</div>' : '<div class="v933-bub"><img src="' + face + '" alt=""><div><small>' + esc(who) + '</small><p>' + esc(m.t) + '</p></div></div>'; }
    var log = [{ t: S.injury > 0 ? '다친 데는 좀 어떠냐. 무리하지 말고 앉아라.' : hp() < 35 ? '얼굴이 반쪽이다. 오늘은 좀 쉬는 게 어떠냐.' : '왔냐. 앉아라. 요즘 어떻게 싸우고 싶은지 들어 보자.' }].concat(V.chat.slice(-4));
    return '<div class="v933 v933-talk"><div class="v933-chat" data-v933-chat="1">' + log.map(bub).join('') + '</div>' +
      '<div class="v933-sec"><b>복싱 스타일</b><span>' + (d.style ? '언제든 바꿀 수 있어요' : '하나를 골라 주세요') + '</span></div><div class="v933-stys">' +
      Object.keys(STY).map(function (k) {
        var s = STY[k];
        return '<button type="button" class="v933-sty' + (d.style === k ? ' on' : '') + '" data-v933-style="' + k + '" aria-pressed="' + (d.style === k) + '" onclick="V933.setStyle(\'' + k + '\')"><b>' + s.em + ' ' + s.nm + '</b><small>' + s.d + '</small><span class="fx">' + (k === 'sw' ? '<i class="up">모든 능력치 ▲1</i>' : fxChips(s.fx)) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="v933-sec"><b>오늘 하루</b><span>' + (used ? '이번 달은 골랐어요' : '한 달에 한 번 · AP를 쓰지 않아요') + '</span></div><div class="v933-days">' +
      dayCards().map(function (c) {
        return '<button type="button" class="v933-day' + (used && d.dayK === c.k ? ' on' : '') + '" data-v933-day="' + c.k + '" onclick="V933.pickDay(\'' + c.k + '\')"' + (used || (c.k === 'train' && (S.injury > 0 || hp() < 15)) ? ' disabled' : '') + '><span class="em">' + c.em + '</span><b>' + c.nm + '</b><small>' + c.d + '</small><span class="fx">' + fxChips(c.fx) + '</span></button>';
      }).join('') + '</div></div>';
  }
  function chatEnd() { var b = $('.v7-scene:not(.out) .v7-scene-body'); if (b) b.scrollTop = 0; }
  V.setStyle = function (k) {
    var d = ck(); if (!STY[k] || d.style === k) return false;
    d.style = k; saveNow();
    V.chat.push({ me: 1, t: STY[k].nm + '로 가 보고 싶어요.' }, { t: STY[k].re });
    sfx('card'); if (topKind() === 'v933talk') { v7Refresh(); chatEnd(); }
    return true;
  };
  V.pickDay = function (k) {
    var d = ck(), c = dayCards().filter(function (x) { return x.k === k; })[0];
    if (!c || d.dayAt === num(S.months) || S.ended) return false;
    if (k === 'train' && (S.injury > 0 || hp() < 15)) return false;
    d.dayAt = num(S.months); d.dayK = k;
    for (var f in c.fx) {
      if (f === 'hp') addHp(c.fx[f]); else if (f === 'motiv') addMotiv(c.fx[f]);
      else if (f === 'trust') addTrust(c.fx[f]); else addStat(f, c.fx[f]);
    }
    if (k === 'people' && d.partner && d.owned[d.partner]) d.owned[d.partner].aff = cl(num(d.owned[d.partner].aff) + 6, 0, 100);
    saveNow();
    V.chat.push({ me: 1, t: { train: '한 세트만 더 하고 갈게요.', rest: '오늘은 일찍 들어가 볼게요.', people: '오늘은 사람 좀 만나고 올게요.' }[k] }, { t: c.re });
    sfx('level'); if (topKind() === 'v933talk') { v7Refresh(); chatEnd(); }
    return true;
  };
  var _eff = window.effStats;
  window.effStats = function () {
    var out = _eff.apply(this, arguments);
    try {
      var s = window.S && S.v933 && STY[S.v933.style];
      if (s) for (var k in s.fx) out[k] = cl(num(out[k]) + s.fx[k], 0, 100);
    } catch (e) { }
    return out;
  };

  /* ======================================================================
     3-2. 능력치 막대 + 패시브
     ====================================================================== */
  V.passives = function () {
    var d = ck(), out = [], s = STY[d.style];
    function add(em, nm, on, desc, how) { out.push({ em: em, nm: nm, on: !!on, d: on ? desc : how }); }
    add(s ? s.em : '🥋', s ? s.nm : '복싱 스타일', s, s ? STAT_KEYS.filter(function (k) { return s.fx[k]; }).map(function (k) { return statNm(k) + ' ' + (s.fx[k] > 0 ? '+' : '') + s.fx[k]; }).join(' · ') : '', '관장 면담에서 선택');
    var syn = v94Syn();
    add('⚙️', syn.b ? syn.b.name + ' 빌드 Lv.' + syn.tier : '빌드', syn.b, syn.b ? v94FxText(syn.b, syn.tier) : '', '능력치 조합을 맞추면 열려요');
    Object.keys(TECHNIQUES).forEach(function (k) { var t = TECHNIQUES[k]; add('🥊', t.name, (S.techs || []).indexOf(k) >= 0, t.desc, '훈련으로 능력치가 오르면 익혀요'); });
    v9TraitList().forEach(function (t) { add('✨', t.name, 1, t.good || t.desc || '타고난 특성'); });
    var res = V931U.resInfo();
    add('🏠', '거처 · ' + res.cur.name, res.idx > 0, '휴식 +' + Math.round((res.cur.rest - 1) * 100) + '% · 부재중 수입 증가', '반지하로 이사하면 열려요');
    add('🏋️', '체육관 시설 Lv.' + num(S.gymInvest), num(S.gymInvest) > 0, '훈련 효율 +' + num(S.gymInvest) * 4 + '%', '시설에 투자하면 열려요');
    var hired = Object.keys(d.staff).length;
    add('📋', '코치진 ' + hired + '명', hired, '시간이 지나면 저절로 성장', '코치를 영입하면 열려요');
    add('💞', '곁의 사람', S.love || d.partner, S.love ? '연인 버프로 능력치·휴식 회복 증가' : '매달 동기 +3', '곁에 사람이 생기면 열려요');
    /* 켜진 것 먼저, 설명이 긴 카드는 한 줄을 통째로 쓰므로 맨 앞에 */
    return out.sort(function (a, b) { return (b.on - a.on) || ((b.d.length > 44) - (a.d.length > 44)); });
  };
  function abilHTML() {
    var st = effStats(), ps = V.passives(), on = ps.filter(function (p) { return p.on; }).length;
    return '<div class="v933 v933-abil" data-v933-abil="1"><div class="v933-card"><div class="v933-sec"><b>능력치</b><span>종합 <strong>' + ovrOf() + '</strong></span></div>' +
      STAT_KEYS.map(function (k) {
        var b = num(S.stats[k]), t = num(st[k]), g = v9Grade(Math.round(t)), df = r1(t - b);
        return '<div class="v933-bar" data-v933-bar="' + k + '"><span class="k">' + statNm(k) + '</span><span class="tr"><i class="b" style="width:' + cl(Math.min(b, t), 0, 100) + '%"></i>' +
          (df ? '<i class="' + (df > 0 ? 'p' : 'm') + '" style="left:' + Math.min(b, t) + '%;width:' + Math.abs(df) + '%"></i>' : '') + '</span><b>' + r1(t) + '</b><em class="' + (df < 0 ? 'dn' : df > 0 ? 'up' : '') + '">' + (df ? (df > 0 ? '+' : '') + df : '–') + '</em><span class="g" data-g="' + g.g + '">' + g.g + '</span></div>';
      }).join('') + '<p class="v933-note">진한 막대는 기본 능력치, 밝은 끝부분은 장비·스타일·인연 보정이에요.</p></div>' +
      '<div class="v933-card"><div class="v933-sec"><b>패시브</b><span data-v933-passives="' + on + '/' + ps.length + '">활성 ' + on + ' / ' + ps.length + '</span></div><div class="v933-pass">' +
      ps.map(function (p) { return '<div class="v933-ps' + (p.on ? ' on' : '') + (p.d.length > 44 ? ' wide' : '') + '"><span class="em">' + (p.on ? p.em : LOCK) + '</span><div><b>' + esc(p.nm) + '</b><small>' + esc(p.d) + '</small></div></div>'; }).join('') + '</div></div></div>';
  }
  /* 선수 화면 안의 네 번째 탭으로 연다 */
  V.abilOn = false;
  V.setAbil = function () { V.abilOn = true; sfx('tap'); v7Refresh(); };
  V.openAbil = function () { V.abilOn = true; openScene('player'); };
  var _setPTab = V930U.setPTab;
  V930U.setPTab = function () { V.abilOn = false; return _setPTab.apply(this, arguments); };

  /* ======================================================================
     3-3. 리듬 훈련 (샌드백 2박자 / 줄넘기 1박자) — 터치 · 마우스 · 키보드
     ====================================================================== */
  var RH = {
    bag: { nm: '샌드백', em: '🥊', lanes: 2, main: 'pow', sub: 'tec', btn: ['왼손', '오른손'], key: ['F', 'J'] },
    rope: { nm: '줄넘기', em: '🪢', lanes: 1, main: 'spd', sub: 'sta', btn: ['뛰기'], key: ['Space'] }
  };
  var RN = 24, TRAVEL = 1300, PERFECT = 75, GOOD = 150, RHP = 8;
  V.RH = { n: RN, perfect: PERFECT, good: GOOD };
  function rhPaid() { return apLeft() >= 1 && !(S.injury > 0) && hp() >= 15; }
  V.rhGain = function (p, g, best) {
    var acc = (p + g * 0.6) / RN;
    return { acc: acc, main: r2(0.4 + 1.4 * acc * acc + (best >= RN ? 0.4 : best >= RN / 2 ? 0.2 : 0)) };
  };
  V.openRhythm = function () {
    if (!window.S || S.ended) return;
    stopGames();
    var b = ck().rhythm;
    sheet('<h3>리듬 훈련</h3><p class="v933-note">내려오는 박자가 금색 선에 닿을 때 눌러요. 정확할수록 능력치가 더 올라요.</p><div class="v933-days two">' +
      Object.keys(RH).map(function (k) {
        var m = RH[k];
        return '<button type="button" class="v933-day" data-v933-rh="' + k + '" onclick="V933.startRhythm(\'' + k + '\')"><span class="em">' + m.em + '</span><b>' + m.nm + '</b><small>' + statNm(m.main) + ' · ' + statNm(m.sub) + '</small><span class="fx"><i>최고 콤보 ' + num(b[k]) + '</i></span></button>';
      }).join('') + '</div><p class="v933-note" data-v933-rhcost="1">' + (rhPaid() ? 'AP 1 · HP ' + RHP + '을 써요. 끝까지 해야 소모돼요.' : '지금은 연습만 할 수 있어요 (AP·HP가 모자라거나 부상 중). 능력치는 오르지 않아요.') + '</p>' +
      '<button type="button" class="v933-btn wide" onclick="UI.closeSheet()">다음에 하기</button>', 'v933-rhs');
  };
  var rh = null, tr = null;
  function stopGames() { if (rh) { rh.done = true; cancelAnimationFrame(rh.raf); rh = null; } if (tr) { tr.done = true; cancelAnimationFrame(tr.raf); tr = null; } }
  V.stopGames = stopGames;
  function now() { return performance.now(); }
  V.startRhythm = function (k) {
    var m = RH[k]; if (!m) return false;
    stopGames();
    var at = 1700, notes = [], prev = 0;
    for (var i = 0; i < RN; i++) {
      var ln = m.lanes === 1 ? 0 : (i % 4 === 3 ? prev : (prev ? 0 : 1));   /* 원투원·원 — 네 번째는 같은 손 */
      prev = ln; notes.push({ at: at, ln: ln, g: '' });
      at += 600 - Math.min(150, i * 7);                                      /* 100 → 133 BPM 로 서서히 빨라진다 */
    }
    sheet('<div class="v933-rh" data-mode="' + k + '"><div class="top"><b>' + m.em + ' ' + m.nm + ' 리듬</b><button type="button" class="q" onclick="V933.quitGame()">그만하기</button></div>' +
      '<div class="lane" id="v933lane" data-lanes="' + m.lanes + '">' + (m.lanes === 2 ? '<i class="mid"></i>' : '') + '<i class="line"></i>' +
      notes.map(function (n) { return '<span class="nt l' + n.ln + '">' + (m.lanes === 2 ? (n.ln ? '오' : '왼') : '발') + '</span>'; }).join('') +
      '<div class="pop" id="v933pop"></div><div class="cb" id="v933cb"></div></div>' +
      '<div class="prog"><em id="v933rp"></em></div>' +
      '<div class="pads">' + m.btn.map(function (b, i) { return '<button type="button" class="pad p' + i + '" data-v933-pad="' + i + '">' + b + '<small>' + m.key[i] + '</small></button>'; }).join('') + '</div></div>', 'v933-game');
    rh = { k: k, m: m, notes: notes, els: $$('#v933lane .nt'), t0: now(), i: 0, combo: 0, best: 0, done: false, raf: 0, paid: rhPaid(), hidden: 0 };
    $$('.v933-rh .pad').forEach(function (p, i) { p.addEventListener('pointerdown', function (e) { e.preventDefault(); V.rhTap(i); }); });
    $('#v933lane').addEventListener('pointerdown', function (e) {
      e.preventDefault(); var r = this.getBoundingClientRect();
      V.rhTap(m.lanes === 2 && e.clientX > r.left + r.width / 2 ? 1 : 0);
    });
    rh.raf = requestAnimationFrame(rhLoop);
    return true;
  };
  function rhJudge(n, g) {
    n.g = g;
    if (g === 'miss') rh.combo = 0; else { rh.combo++; if (rh.combo > rh.best) rh.best = rh.combo; }
    var el = rh.els[rh.notes.indexOf(n)]; if (el) el.classList.add('gone', g);
    var pop = $('#v933pop'); if (pop) { pop.className = 'pop'; void pop.offsetWidth; pop.className = 'pop on ' + g; pop.textContent = { perfect: 'PERFECT', good: 'GOOD', miss: 'MISS' }[g]; }
    var cb = $('#v933cb'); if (cb) cb.textContent = rh.combo > 1 ? rh.combo + ' COMBO' : '';
    var hit = rh.notes.filter(function (x) { return x.g; }).length, bar = $('#v933rp'); if (bar) bar.style.width = hit / RN * 100 + '%';
    sfx(g === 'perfect' ? 'heavy' : g === 'good' ? 'punch' : 'whoosh');
    if (hit >= RN) setTimeout(rhEnd, 350);
  }
  V.rhTap = function (ln) {
    if (!rh || rh.done) return;
    var el = now() - rh.t0, best = null;
    rh.notes.forEach(function (n) { if (!n.g && Math.abs(n.at - el) <= 240 && (!best || Math.abs(n.at - el) < Math.abs(best.at - el))) best = n; });
    var pad = $('.v933-rh .pad.p' + ln); if (pad) { pad.classList.add('hit'); setTimeout(function () { pad.classList.remove('hit'); }, 90); }
    if (!best) return;                                /* 박자가 없을 때 누른 것은 벌하지 않는다 */
    var df = Math.abs(best.at - el);
    rhJudge(best, best.ln !== ln ? 'miss' : df <= PERFECT ? 'perfect' : df <= GOOD ? 'good' : 'miss');
  };
  function rhLoop() {
    if (!rh || rh.done) return;
    var lane = $('#v933lane'); if (!lane) { stopGames(); return; }
    var el = now() - rh.t0, H = lane.clientHeight - 58;
    rh.notes.forEach(function (n, i) {
      var e = rh.els[i], dt = n.at - el; if (n.g) return;
      if (dt < -GOOD) { rhJudge(n, 'miss'); return; }
      e.style.opacity = dt > TRAVEL ? 0 : 1;
      e.style.transform = 'translate(-50%,' + ((1 - dt / TRAVEL) * H).toFixed(1) + 'px)';
    });
    if (rh) rh.raf = requestAnimationFrame(rhLoop);
  }
  function rhEnd() {
    if (!rh || rh.done) return;
    var g = rh, p = 0, o = 0; g.done = true; cancelAnimationFrame(g.raf);
    g.notes.forEach(function (n) { if (n.g === 'perfect') p++; else if (n.g === 'good') o++; });
    rh = null;
    V.finishRhythm(g.k, p, o, g.best, g.paid && rhPaid());
  }
  V.finishRhythm = function (k, p, g, best, paid) {
    var m = RH[k], d = ck(), gn = V.rhGain(p, g, best), got = [];
    var newBest = best > num(d.rhythm[k]);
    if (newBest) d.rhythm[k] = best;
    d.rhythm.plays = num(d.rhythm.plays) + 1;
    if (paid) {
      S.ap = Math.max(0, apLeft() - 1); addHp(-RHP);
      [[m.main, 1], [m.sub, 0.5]].forEach(function (x) {
        var b = num(S.stats[x[0]]);
        addStat(x[0], gn.main * x[1] * cl(1.1 - b / 100, 0.15, 1));
        got.push(statNm(x[0]) + ' +' + r2(S.stats[x[0]] - b));
      });
    }
    saveNow();
    V.lastRhythm = { k: k, perfect: p, good: g, miss: RN - p - g, best: best, acc: gn.acc, paid: !!paid, got: got };
    var rank = gn.acc >= 0.95 ? 'S' : gn.acc >= 0.8 ? 'A' : gn.acc >= 0.6 ? 'B' : gn.acc >= 0.35 ? 'C' : 'D';
    sheet('<div class="v933-fin"><span class="rk" data-v933-rhrank="' + rank + '">' + rank + '</span><h3>정확도 ' + Math.round(gn.acc * 100) + '%</h3>' +
      '<div class="v933-kv"><div><small>PERFECT</small><b>' + p + '</b></div><div><small>GOOD</small><b>' + g + '</b></div><div><small>MISS</small><b>' + (RN - p - g) + '</b></div><div><small>최고 콤보</small><b>' + best + '</b></div></div>' +
      '<p class="gain">' + (paid ? got.join(' · ') + ' · HP -' + RHP : '연습이라 능력치는 그대로예요') + (newBest ? ' · 콤보 신기록' : '') + '</p></div>' +
      '<div class="v933-row"><button type="button" class="v933-btn" onclick="V933.openRhythm()">한 번 더</button><button type="button" class="v933-btn hot" onclick="V933.closeResult()">확인</button></div>', 'v933-res');
    sfx(gn.acc >= 0.8 ? 'level' : 'card');
    return V.lastRhythm;
  };
  V.quitGame = function () { stopGames(); closeSheet(); refresh(); };
  V.games = function () { return { rh: rh, tr: tr }; };

  /* ======================================================================
     3-4. 승급 심사 타임어택
     ====================================================================== */
  var TRIAL = [{ n: 30, s: 8 }, { n: 38, s: 8 }, { n: 46, s: 9 }, { n: 55, s: 10 }];
  V.TRIAL = TRIAL;
  var _promote = UI.promote;
  UI.promote = function () {
    if (!window.S || !tierNext() || !tierReady()) return _promote.apply(this, arguments);
    V.openTrial();
  };
  V.openTrial = function () {
    if (!window.S || S.ended) return;
    stopGames();
    var n = tierNext();
    if (!n) { say('이미 최고 티어예요', '승급 심사'); return; }
    var t = TRIAL[n.idx], ready = tierReady(), low = hp() < 25;
    sheet('<h3>' + n.def.ko + ' 승급 심사</h3><div class="v933-kv"><div><small>목표</small><b>' + t.n + '타</b></div><div><small>제한 시간</small><b>' + t.s + '초</b></div><div><small>성공 보상</small><b>₩' + wonT(n.reward.money) + '</b></div><div><small>능력치</small><b>전부 +' + n.reward.stat + '</b></div></div>' +
      '<div class="v933-reqs">' + n.req.map(function (r) { var c = tierVal(r.k); return '<span class="' + (c >= r.t ? 'ok' : '') + '">' + (c >= r.t ? '✓ ' : '') + esc(r.label) + ' ' + Math.min(c, r.t) + ' / ' + r.t + '</span>'; }).join('') + '</div>' +
      '<p class="v933-note">' + (!ready ? '아직 조건이 모자라 모의 심사만 볼 수 있어요. 승급과 HP 소모는 없어요.' : low ? 'HP가 25는 있어야 심사를 볼 수 있어요. 조금 쉬고 오세요.' : '실패하면 HP -25, 동기 -5. 몇 번이고 다시 도전할 수 있어요.') + '</p>' +
      '<div class="v933-row"><button type="button" class="v933-btn" onclick="UI.closeSheet()">다음에</button><button type="button" class="v933-btn hot" data-v933-trial="1" onclick="V933.startTrial()"' + (ready && low ? ' disabled' : '') + '>' + (ready ? '심사 시작' : '모의 심사') + '</button></div>', 'v933-res');
  };
  V.startTrial = function () {
    var n = tierNext(); if (!n) return false;
    var ready = tierReady(); if (ready && hp() < 25) return false;
    stopGames();
    var t = TRIAL[n.idx];
    sheet('<div class="v933-tr"><div class="top"><b>' + n.def.ko + ' 승급 심사</b><span id="v933tt">' + t.s + '.0초</span></div><div class="prog time"><em id="v933tb" style="width:100%"></em></div>' +
      '<button type="button" class="bag" id="v933bag" aria-label="샌드백 연타"><span class="rope"></span><span class="body">🥊</span><span class="cnt"><b id="v933tn">0</b> / ' + t.n + '</span></button>' +
      '<div class="prog"><em id="v933tp"></em></div><p class="v933-note" id="v933th">준비…</p></div>', 'v933-game');
    tr = { need: t.n, ms: t.s * 1000, n: 0, t0: now() + 1200, ready: ready, idx: n.idx, done: false, raf: 0 };
    $('#v933bag').addEventListener('pointerdown', function (e) { e.preventDefault(); V.trTap(); });
    tr.raf = requestAnimationFrame(trLoop);
    return true;
  };
  V.trTap = function () {
    if (!tr || tr.done || now() < tr.t0) return;
    tr.n++;
    var b = $('#v933bag .body'), c = $('#v933tn'), p = $('#v933tp');
    if (c) c.textContent = tr.n;
    if (p) p.style.width = Math.min(100, tr.n / tr.need * 100) + '%';
    if (b) b.style.transform = 'rotate(' + (tr.n % 2 ? 7 : -7) + 'deg)';
    if (tr.n % 3 === 0) sfx('punch');
    if (tr.n >= tr.need) trEnd(true);
  };
  function trLoop() {
    if (!tr || tr.done) return;
    var tt = $('#v933tt'); if (!tt) { stopGames(); return; }
    var el = now() - tr.t0, left = Math.max(0, tr.ms - Math.max(0, el)), h = $('#v933th');
    tt.textContent = (left / 1000).toFixed(1) + '초';
    $('#v933tb').style.width = left / tr.ms * 100 + '%';
    if (h) h.textContent = el < 0 ? '준비…' : '샌드백을 연타해요! (Space · J 도 돼요)';
    if (left <= 0) { trEnd(false); return; }
    tr.raf = requestAnimationFrame(trLoop);
  }
  function trEnd(ok) {
    var t = tr; if (!t || t.done) return;
    t.done = true; cancelAnimationFrame(t.raf); tr = null;
    V.finishTrial(ok, t.n, t.need, t.ready);
  }
  V.finishTrial = function (ok, n, need, ready) {
    var d = ck();
    d.trial.tries = num(d.trial.tries) + 1; if (ok) d.trial.wins = num(d.trial.wins) + 1;
    V.lastTrial = { ok: ok, n: n, need: need, ready: ready };
    if (ok && ready) { closeSheet(); return _promote.call(UI); }      /* 승급·보상·세리머니는 기존 함수 그대로 */
    if (!ok && ready) { addHp(-25); addMotiv(-5); }
    saveNow();
    var av = BY[d.avatarId], line = ['영혼이 먼저 퇴근했다', '팔이 파업을 선언했다', '샌드백이 이겼다'][num(d.trial.tries) % 3];
    sheet(ok
      ? '<div class="v933-fin"><span class="rk">합격</span><h3>모의 심사 통과</h3><p class="gain">' + n + '타 · 조건만 채우면 바로 승급할 수 있어요</p></div><button type="button" class="v933-btn hot wide" onclick="V933.closeResult()">확인</button>'
      : '<div class="v933-fin fail" data-v933-fail="1"><div class="ko"><span class="soul">👻</span><span class="who">' + img(av.file, av.name) + '<i class="s1">💦</i><i class="s2">💦</i><i class="dz">💫</i></span></div><h3>' + line + '</h3>' +
        '<div class="hpx"><span>HP</span><i class="bar"><em style="width:' + hp() + '%"></em></i><b>' + hp() + '</b></div>' +
        '<p class="gain">' + n + ' / ' + need + '타 · ' + (ready ? 'HP -25 · 동기 -5' : '모의 심사라 HP는 그대로예요') + '</p></div>' +
        '<div class="v933-row"><button type="button" class="v933-btn" onclick="V933.closeResult()">쉬러 가기</button><button type="button" class="v933-btn hot" onclick="V933.startTrial()"' + (ready && hp() < 25 ? ' disabled' : '') + '>다시 도전</button></div>', 'v933-res');
    sfx(ok ? 'level' : 'lose');
  };

  document.addEventListener('keydown', function (e) {
    if ((!rh && !tr) || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.code, ln = (k === 'KeyF' || k === 'ArrowLeft') ? 0 : (k === 'KeyJ' || k === 'ArrowRight') ? 1 : k === 'Space' ? 2 : -1;
    if (ln < 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (rh) { if (rh.m.lanes === 1) V.rhTap(0); else if (ln < 2) V.rhTap(ln); }
    else V.trTap();
  }, true);
  /* 앱을 잠깐 내렸다 와도 그동안의 시간은 세지 않는다 */
  var hidAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hidAt = now(); return; }
    var gap = hidAt ? now() - hidAt : 0; hidAt = 0;
    if (rh) rh.t0 += gap; if (tr) tr.t0 += gap;
    try { V.settle(); } catch (e) { }
  });

  /* ======================================================================
     3-5. 지도 — 지역 요약 패널
     ====================================================================== */
  var CHEST = { money: 100000, sp: 2 };
  V.regionInfo = function () {
    var data = V930U.regionsData(), city = data.peers[V930U.region] ? V930U.region : data.myCity;
    var s = V930U.regionState(city, data), pv = V930U.previewOpp(s.peer), gap = pv.ovr - ovrOf();
    var lv = gap <= -8 ? 1 : gap <= 0 ? 2 : gap <= 6 ? 3 : gap <= 14 ? 4 : 5;
    return { city: city, s: s, pv: pv, lv: lv, diff: ['', '쉬움', '할 만함', '팽팽함', '어려움', '매우 어려움'][lv], comp: compName(pv.level), claimed: !!ck().chest[city],
      win: prizeFor(pv.level, true), lose: prizeFor(pv.level, false) };
  };
  function regionHTML() {
    var r = V.regionInfo(), pips = '', w = r.s.wins;
    for (var i = 1; i <= 5; i++) pips += '<i class="' + (i <= r.lv ? 'on' : '') + '"></i>';
    function row(ok, t, v) { return '<li class="' + (ok ? 'ok' : '') + '"><span>' + (ok ? '✓' : '·') + ' ' + t + '</span><b>' + v + '</b></li>'; }
    var full = w >= 5;
    return '<div class="v933 v933-region" data-v933-region="' + esc(r.city) + '"><div class="hd"><b>' + esc(r.city) + '</b><span class="df" data-lv="' + r.lv + '">난이도 <em>' + pips + '</em> ' + r.diff + '</span></div>' +
      '<div class="v933-kv"><div><small>승리 상금</small><b>₩' + wonT(r.win) + '</b></div><div><small>패배 시</small><b>₩' + wonT(r.lose) + '</b></div><div><small>상대 OVR</small><b>' + r.pv.ovr + '</b></div><div><small>예상 승률</small><b>' + r.pv.wr + '%</b></div></div>' +
      '<ul><li class="cap">해금 조건</li>' +
      row(apLeft() >= 1 && !(S.injury > 0), '시합 입장', S.injury > 0 ? '부상 ' + S.injury + '개월' : 'AP ' + apLeft() + ' / 1 필요') +
      row(w >= 3, '지역 별 3개', Math.min(w, 3) + ' / 3승') +
      row(full, '보상 상자 · ₩' + wonT(CHEST.money) + ' + SP ' + CHEST.sp, r.claimed ? '받음' : Math.min(w, 5) + ' / 5승') + '</ul>' +
      (full && !r.claimed ? '<button type="button" class="v933-btn hot wide" data-v933-chest="1" onclick="V933.claimChest()">보상 상자 열기</button>' : '') + '</div>';
  }
  V.claimChest = function () {
    var r = V.regionInfo(), d = ck();
    if (r.s.wins < 5 || r.claimed) return false;
    d.chest[r.city] = 1; S.money += CHEST.money;
    try { V922.api.grant(CHEST.sp, '지역 상자'); } catch (e) { S.v922.sp = num(S.v922.sp) + CHEST.sp; }
    saveNow(); sfx('coin'); say(r.city + ' 보상 상자 · ₩' + wonT(CHEST.money) + ' · SP +' + CHEST.sp, '지역 보상');
    refresh();
    return true;
  };
  var _mapHtml = V7SCENES.map.html;
  V7SCENES.map.html = function () {
    var h = _mapHtml.apply(this, arguments);
    try { h = h.replace('data-v930-mapdetail="1">', function (m) { return m + regionHTML(); }); } catch (e) { warn('map', e); }
    return h;
  };

  /* ======================================================================
     3-6. 코치·트레이너 영입 — 시간이 지나면 자동 성장
     ====================================================================== */
  /* rate: 1시간·레벨 1 기준 상승량. res = 거처 단계(0~4), gym = 체육관 시설 레벨(0~3) */
  var STAFF = [
    { id: 'mitt', em: '🥊', nm: '미트 코치', d: '주먹을 받아 주며 힘을 싣는 법을 알려 줘요', rate: { pow: 0.05 }, res: 0, gym: 0, cost: 60000 },
    { id: 'road', em: '🏃', nm: '로드워크 트레이너', d: '새벽마다 같이 뛰어 줘요', rate: { spd: 0.03, sta: 0.03 }, res: 1, gym: 0, cost: 150000 },
    { id: 'guard', em: '🛡️', nm: '수비 코치', d: '맞지 않는 법부터 다시 가르쳐요', rate: { def: 0.05 }, res: 1, gym: 1, cost: 250000 },
    { id: 'film', em: '🎬', nm: '전력 분석관', d: '상대 영상을 보며 기술을 다듬어요', rate: { tec: 0.05 }, res: 2, gym: 1, cost: 400000 },
    { id: 'physio', em: '🧊', nm: '회복 트레이너', d: '쉬는 동안 뭉친 근육을 풀어 줘요', rate: { hp: 3 }, res: 2, gym: 2, cost: 600000 }
  ];
  var CAP_H = 8, MONTH_H = 2;
  V.STAFF = STAFF;
  function resI() { return V931U.resInfo().idx; }
  V.staffCap = function () { return Math.min(5, 1 + num(S.gymInvest) + (resI() >= 3 ? 1 : 0)); };      /* 최대 레벨 */
  V.staffMul = function () { return 1 + 0.05 * num(S.gymInvest) + 0.05 * resI(); };                    /* 시설·거처 보너스 */
  V.staffCost = function (s) { var c = ck().staff[s.id]; return Math.round(s.cost * (c ? 0.8 * (c.lv + 1) : 1)); };
  function staffOpen(s) { return resI() >= s.res && num(S.gymInvest) >= s.gym; }
  V.hire = function (id) {
    var s = STAFF.filter(function (x) { return x.id === id; })[0], d = ck(); if (!s || S.ended) return false;
    var c = d.staff[id], cost = V.staffCost(s);
    if (!staffOpen(s) || (c && c.lv >= V.staffCap()) || num(S.money) < cost) return false;
    V.settle();                                                    /* 레벨이 바뀌기 전까지는 옛 속도로 정산 */
    if (!Object.keys(d.staff).length) d.staffAt = Date.now();
    S.money -= cost; if (c) c.lv++; else d.staff[id] = { lv: 1 };
    saveNow(); sfx('level'); say(s.nm + (c ? ' Lv.' + c.lv : ' 영입 완료'), '코치진');
    if (topKind() === 'v933staff') v7Refresh();
    return true;
  };
  function grow(h) {
    var d = ck(), mul = V.staffMul(), got = {};
    STAFF.forEach(function (s) {
      var c = d.staff[s.id]; if (!c) return;
      for (var k in s.rate) {
        var v = s.rate[k] * c.lv * h * mul, b;
        if (k === 'hp') { b = num(S.fatigue); S.fatigue = cl(b - v, 0, 100); got.hp = num(got.hp) + b - S.fatigue; }
        else { b = num(S.stats[k]); addStat(k, v * cl(1 - b / 100, 0.05, 1)); got[k] = num(got[k]) + S.stats[k] - b; }
      }
    });
    return got;
  }
  function gotTxt(g) { return Object.keys(g).filter(function (k) { return g[k] >= 0.005; }).map(function (k) { return (k === 'hp' ? 'HP' : statNm(k)) + ' +' + (k === 'hp' ? r1(g[k]) : r2(g[k])); }).join(' · '); }
  /* 경과 시간 정산(온라인·오프라인 공통). 코치가 없으면 세이브를 건드리지 않는다 */
  V.settle = function (at) {
    if (!window.S || S.ended || (window.G2 && G2.view === 'match')) return null;
    var d = ck(), t = at || Date.now();
    if (!Object.keys(d.staff).length) return null;
    var el = t - d.staffAt;
    if (!d.staffAt || el < 0) { d.staffAt = t; return null; }      /* 기기 시계를 되돌린 경우 */
    if (el < 60000) return null;
    var h = Math.min(CAP_H, el / 3600000), got = grow(h);
    d.staffAt = t; d.staffLast = { h: r2(h), txt: gotTxt(got) };
    saveNow();
    if (h >= 0.5 && d.staffLast.txt) say('자리를 비운 사이 · ' + d.staffLast.txt, '코치진');
    return { h: h, got: got };
  };
  function staffHTML() {
    var d = ck(), cap = V.staffCap(), last = d.staffLast;
    return '<div class="v933 v933-staff"><div class="v933-card top"><b>코치진이 있으면 시간이 흐르는 동안 저절로 자라요</b><p>앱을 꺼 둔 시간도 최대 ' + CAP_H + '시간까지, 한 달이 지날 때마다 ' + MONTH_H + '시간치가 더 쌓여요.</p>' +
      '<div class="v933-kv"><div><small>거처</small><b>' + esc(V931U.resInfo().cur.name) + '</b></div><div><small>체육관 시설</small><b>Lv.' + num(S.gymInvest) + '</b></div><div><small>성장 속도</small><b>×' + r2(V.staffMul()) + '</b></div><div><small>최대 레벨</small><b>Lv.' + cap + '</b></div></div>' +
      '<div class="v933-row"><button type="button" class="v933-btn" onclick="UI.go(\'room\')">거처 올리기</button><button type="button" class="v933-btn" onclick="UI.openGymInvest()">시설 투자</button></div>' +
      (last && last.txt ? '<p class="gain" data-v933-staffgain="1">지난 정산 ' + (last.h >= 1 ? r1(last.h) + '시간' : Math.max(1, Math.round(last.h * 60)) + '분') + ' · ' + last.txt + '</p>' : '') + '</div>' +
      STAFF.map(function (s) {
        var c = d.staff[s.id], open = staffOpen(s), cost = V.staffCost(s), max = c && c.lv >= cap;
        var rate = Object.keys(s.rate).map(function (k) { return (k === 'hp' ? 'HP' : statNm(k)) + ' +' + r2(s.rate[k] * (c ? c.lv : 1) * V.staffMul()); }).join(' · ');
        var need = [resI() < s.res ? V931.RES[s.res].name + ' 이상' : '', num(S.gymInvest) < s.gym ? '시설 Lv.' + s.gym : ''].filter(Boolean).join(' · ');
        return '<div class="v933-st' + (open ? '' : ' lock') + (c ? ' on' : '') + '" data-v933-staff="' + s.id + '"><span class="em">' + (open ? s.em : LOCK) + '</span><div class="tx"><b>' + s.nm + (c ? ' <i>Lv.' + c.lv + '</i>' : '') + '</b><small>' + s.d + '</small><em>1시간에 ' + rate + '</em></div>' +
          '<button type="button" class="v933-btn' + (open && !max && S.money >= cost ? ' hot' : '') + '" onclick="V933.hire(\'' + s.id + '\')"' + (!open || max || S.money < cost ? ' disabled' : '') + '>' + (!open ? '잠김<small>' + need + '</small>' : max ? '최대<small>Lv.' + c.lv + '</small>' : (c ? '레벨 업' : '영입') + '<small>₩' + wonT(cost) + '</small>') + '</button></div>';
      }).join('') + '<p class="v933-note">가진 돈 ₩' + wonT(S.money) + ' · 능력치가 높을수록 자라는 속도는 느려져요.</p></div>';
  }
  V.openStaff = function () { try { V.settle(); } catch (e) { } openScene('v933staff'); };
  V.openTalk = function () { openScene('v933talk'); };

  /* ======================================================================
     4. 훅 — 상금 누적 · 월 마감 · 로비 · 메뉴 · 입구
     ====================================================================== */
  var _finish = window.finishMatch;
  window.finishMatch = function () {
    var st = window.S, b = st ? num(st.money) : 0;
    var r = _finish.apply(this, arguments);
    try { if (st && st === window.S && S.money > b) { ck().purse += S.money - b; saveNow(); } } catch (e) { warn('purse', e); }
    return r;
  };
  if (UI.finishMatch === _finish) UI.finishMatch = window.finishMatch;

  var _endMonth = window.endMonth;
  window.endMonth = function () {
    var m = window.S ? num(S.months) : 0;
    var r = _endMonth.apply(this, arguments);
    try {
      if (window.S && num(S.months) > m) {
        var d = ck(), ch = false;
        if (Object.keys(d.staff).length) { var g = grow(MONTH_H); d.staffLast = { h: MONTH_H, txt: gotTxt(g) }; ch = true; }
        if (S.love || S.married) { if (d.partner) { d.partner = ''; ch = true; } }
        else if (d.partner && d.owned[d.partner]) { d.owned[d.partner].aff = cl(num(d.owned[d.partner].aff) + 5, 0, 100); addMotiv(3); ch = true; }
        if (ch) saveNow();
      }
    } catch (e) { warn('month', e); }
    return r;
  };

  [['v933prof', '프로필', 'PROFILE · 아바타 · 프레임', profileHTML], ['v933bond', '인연', 'BONDS · 룰렛 · 도감', bondHTML],
   ['v933talk', '관장 면담', 'COACH · 스타일 · 오늘 하루', talkHTML], ['v933staff', '코치 영입', 'STAFF · 자동 성장', staffHTML]].forEach(function (s) {
    V7SCENES[s[0]] = { title: s[1], sub: s[2], html: s[3] };
  });

  function quick(items) {
    return '<div class="v933-quick" data-v933-quick="1">' + items.map(function (i) { return '<button type="button" data-v933-go="' + i[0] + '" onclick="V933.' + i[1] + '()"><span>' + i[2] + '</span>' + i[3] + '</button>'; }).join('') + '</div>';
  }
  var _player = V7SCENES.player.render;
  V7SCENES.player.render = function () {
    var r = _player.apply(this, arguments);
    try {
      var st = $('.v930-p-stage', APP);
      if (st) st.insertAdjacentHTML('afterend', quick([['prof', 'openProfile', '🖼️', '프로필'], ['bond', 'openBond', '💞', '인연 도감'], ['talk', 'openTalk', '💬', '관장 면담'], ['trial', 'openTrial', '🏅', '승급 심사']]));
      var tabs = $('.v930-ptabs', APP), pn = $('.v930-panel', APP);
      if (tabs && pn) {
        tabs.insertAdjacentHTML('beforeend', '<button type="button" class="v933-ptab' + (V.abilOn ? ' on' : '') + '" role="tab" aria-selected="' + V.abilOn + '" data-v933-ptab="abil" onclick="V933.setAbil()">능력치·패시브</button>');
        if (V.abilOn) {
          $$('.v930-ptab.on', tabs).forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-selected', 'false'); });
          pn.innerHTML = abilHTML();
        }
      }
    } catch (e) { warn('player', e); }
    return r;
  };
  var _train = window.v7TrainBody;
  window.v7TrainBody = function () {
    var h = _train.apply(this, arguments) || '';
    var row = quick([['talk', 'openTalk', '💬', '관장 면담'], ['rhythm', 'openRhythm', '🥁', '리듬 훈련'], ['staff', 'openStaff', '📋', '코치 영입'], ['trial', 'openTrial', '🏅', '승급 심사']]);
    var at = h.indexOf('<div class="v8-grid">');
    return at >= 0 ? h.slice(0, at) + row + h.slice(at) : row + h;
  };
  var _menu = UI.v7Menu;
  UI.v7Menu = function () {
    var r = _menu.apply(this, arguments);
    try {
      var box = V7.menuEl && $('.v7-menu', V7.menuEl);
      if (box && !$('[data-v933-menu]', box)) box.insertAdjacentHTML('afterbegin', [['openProfile', '🖼️', '프로필', '아바타 · 프레임'], ['openBond', '💞', '인연 룰렛 · 도감', counts().own + ' / 65'], ['openTalk', '💬', '관장 면담', '스타일 · 하루'], ['openStaff', '📋', '코치 영입', '자동 성장']].map(function (m) {
        return '<button data-v933-menu="' + m[0] + '" onclick="v7MenuClose();V933.' + m[0] + '()"><span class="v933-me">' + m[1] + '</span>' + m[2] + '<span class="mr">' + m[3] + '</span></button>';
      }).join(''));
    } catch (e) { warn('menu', e); }
    return r;
  };
  var _love = UI.v97Love;
  UI.v97Love = function () {
    var r = _love.apply(this, arguments);
    try { var s = $('.sheet', OV); if (s && !$('[data-v933-lovebtn]', s)) { var x = $('.btn-soft', s); (x || s.lastElementChild).insertAdjacentHTML('beforebegin', '<button type="button" class="btn btn-soft" data-v933-lovebtn="1" style="margin-top:8px" onclick="V933.openBond()">인연 룰렛 · 65인 도감</button>'); } } catch (e) { warn('love', e); }
    return r;
  };

  var _lobby = window.v7Lobby;
  window.v7Lobby = function () {
    var r = _lobby.apply(this, arguments);
    try {
      if (window.S) {
        syncOldLove(S, ck()); syncHud(); V.settle();
        var got = V.syncUnlock();
        if (got.length) setTimeout(function () { say('새 꾸미기 · ' + got.join(', ') + ' — 왼쪽 위 프로필에서 착용', 'UNLOCK'); }, 900);
      }
    } catch (e) { warn('lobby', e); }
    return r;
  };
  if (UI.v7Lobby) UI.v7Lobby = window.v7Lobby;
  setInterval(function () { try { if (!document.hidden) V.settle(); } catch (e) { } }, 60000);
})();
