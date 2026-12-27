/* v9.47a — CH.1~2 확장(44스테이지) · V947 데이터 분리 · 출신/재력 분기 1차
   · index.html 의 V947 블록(V946 블록 바로 앞)에 들어간다 — V947DATA 를 먼저 깔고, V946 엔진이 이 데이터를 읽는다
   · V947DATA — 장 5 · 스테이지 44(10·10·6·12·6) · 에피소드 48 그대로 · REMAP(1 → 2)
   · 신규 컷 1편(1-3 거울 앞 섀도복싱) + 신규 사건 9편을 V938.CUTS · V5_STORIES 에 잇는다 (이미지 0KB · 기존 에셋 재사용)
   · 출신(국내 지방 · 서울·수도권 · 해외)과 재력(흙수저 · 평범 · 금수저 · 집 분위)에 따라
     1-2 도입 · 1-4 첫 글러브 · 1-9 회비 봉투 · 2-1~2-3 부모님 대사가 달라진다 */
(function () {
  'use strict';
  var W = window;
  if (W.__v947) return;
  W.__v947 = true;
  var V = W.V947 = W.V947 || { ver: '9.47a' };

  /* ------------------------------------------------------------------ 도우미 */
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function won(n) { return '₩' + String(Math.round(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function mot(n) { try { S.motiv = cl(motivOf() + n, 0, 100); } catch (e) { } }
  function fat(n) { try { S.fatigue = cl(num(S.fatigue) + n, 0, 100); } catch (e) { } }
  function stat(k, n) { try { addStat(k, n); } catch (e) { } }
  function trust(n) { try { addTrust(n); } catch (e) { } }
  function origin() { try { return (S.v937 && S.v937.origin) || 'normal'; } catch (e) { return 'normal'; } }
  function home() { try { return S.home || '보통'; } catch (e) { return '보통'; } }
  function birth() { try { return S.birth || null; } catch (e) { return null; } }
  function regionKind() {
    var b = birth(); if (!b) return 'local';
    if (b.cc && b.cc !== 'KOR') return 'overseas';
    try { var r = V938.regionOf(b); if (r === 'seoul' || r === 'capital') return 'seoul'; } catch (e) { }
    return 'local';
  }
  function feeOf() { try { return num((GYMS[S.gym] || GYMS.daeseong).fee); } catch (e) { return 0; } }
  function gymName() { try { return (GYMS[S.gym] || GYMS.daeseong).name || '체육관'; } catch (e) { return '체육관'; } }

  /* 기존 지역 문장 인용(REGION_THEME · FOREIGN 은 닫힌 영역이라 글자만 그대로 옮겨 둔다) */
  var CITY_LINE = {
    '목포': '바닷바람이 링까지 불어오는 항구 동네', '무안': '들녘과 바다 사이, 조용한 학교 동네',
    '여수': '밤이 되면 바다가 켜지는 동네', '순천': '갈대가 바람에 눕는 남쪽 동네', '나주': '강과 들이 넓게 트인 동네',
    '광주': '무등산 자락, 밤늦게까지 불이 켜진 동네', '서울': '강 위로 다리가 걸린, 가장 큰 링이 있는 도시',
    '인천': '바다와 항구, 그리고 오래된 골목', '수원': '성곽을 따라 걷는 동네', '성남': '물길을 따라 빌딩이 솟은 동네',
    '세종': '새로 지은 거리와 넓은 호수', '춘천': '강과 호수가 마을을 감싼 동네', '강릉': '파도 소리가 골목까지 오는 동네',
    '청주': '강을 끼고 도심이 이어진 동네', '대전': '기차가 모이는, 느긋한 도시', '전주': '한옥 지붕 아래 링이 있는 동네',
    '대구': '여름이 유난히 뜨거운 분지 동네', '포항': '새벽 바다에서 달리는 동네', '울산': '강과 바다가 만나는 동네',
    '부산': '파도와 불빛, 가장 시끄러운 링', '제주': '바람이 오래 머무는 섬 동네'
  };
  var FOREIGN_LINE = {
    '일본': '벚꽃과 강, 그리고 가장 오래된 복싱 성지', '미국': '강 건너 마천루 아래, 세계 최대 흥행 링',
    '영국': '안개와 붉은 버스, 복싱이 태어난 나라', '멕시코': '해발 2,240m, 링 위의 열기가 가장 뜨거운 곳'
  };

  /* ------------------------------------------------------------------ 1. 데이터 — 장 5 · 스테이지 44 · 에피소드 48 */
  var CH = [
    { n: 1, t: '체육관 입문', short: '입문', sub: '체육관 문을 밀고 들어가 글러브를 빌린 날', title: '체육관 문을 연 아이' },
    { n: 2, t: '허락과 각오', short: '허락', sub: '운동이 대회가 되려면 도장이 필요하다', title: '식탁 위의 도장' },
    { n: 3, t: '신인전과 라이벌', short: '신인전', sub: '처음으로 공식 링에 오르는 계절', title: '신인전의 링' },
    { n: 4, t: '지역에서 전국으로', short: '전국', sub: '이름이 도는 선수가 된다', title: '전국의 얼굴' },
    { n: 5, t: '성인 · 링 밖의 삶', short: '성인', sub: '월급과 월세, 그리고 같은 링', title: '링 위의 계절' }
  ];

  var ST = [
    /* 1장 · 체육관 입문 (10 = 기존 4 + 신규 6) */
    { id: '1-1', ch: 1, kind: 'cut', src: 'interview', r: { money: 10000, fans: 3 } },
    { id: '1-2', ch: 1, kind: 'event', src: 'rope', r: { money: 5000 } },
    { id: '1-3', ch: 1, kind: 'cut', src: 'shadow', r: { money: 5000, shards: 3 } },
    { id: '1-4', ch: 1, kind: 'cut', src: 'glove', r: { money: 10000, shards: 5 } },
    { id: '1-5', ch: 1, kind: 'event', src: 'bruise', r: { money: 5000 } },
    { id: '1-6', ch: 1, kind: 'event', src: 'firstSpar', r: { money: 15000, fans: 5 } },
    { id: '1-7', ch: 1, kind: 'event', src: 'c-mitt', r: { money: 10000, fans: 4 } },
    { id: '1-8', ch: 1, kind: 'event', src: 'round3', r: { money: 10000, fans: 2 } },
    { id: '1-9', ch: 1, kind: 'event', src: 'dues', r: { money: 5000, shards: 3 } },
    { id: '1-10', ch: 1, kind: 'boss', title: '관장님 시험 · 스파링 3라운드', boss: { type: 'spar', n: 1 }, sub: '보스 시험 · 자유 육성 스파링 1회', extra: '스파링을 한 번 버티면 CH.1 통과 · 칭호 「체육관 문을 연 아이」', r: { money: 20000, sp: 1, fans: 8 } },
    /* 2장 · 허락과 각오 (10 = 기존 5 + 신규 5) */
    { id: '2-1', ch: 2, kind: 'cut', src: 'permit', r: { money: 10000, shards: 3 } },
    { id: '2-2', ch: 2, kind: 'event', src: 'mom-worry', r: { money: 5000, fans: 2 } },
    { id: '2-3', ch: 2, kind: 'event', src: 'dad-silence', r: { money: 5000 } },
    { id: '2-4', ch: 2, kind: 'event', src: 'triple-life', r: { money: 5000 } },
    { id: '2-5', ch: 2, kind: 'event', src: 'consent', r: { money: 5000 } },
    { id: '2-6', ch: 2, kind: 'cut', src: 'stamp', r: { money: 15000, fans: 4, shards: 5 } },
    { id: '2-7', ch: 2, kind: 'event', src: 'weigh-first', r: { money: 5000, shards: 3 } },
    { id: '2-8', ch: 2, kind: 'event', src: 'exam', r: { money: 15000 } },
    { id: '2-9', ch: 2, kind: 'event', src: 'growth', r: { money: 10000, fans: 3 } },
    { id: '2-10', ch: 2, kind: 'event', src: 'first-entry', r: { money: 10000, fans: 3 } },
    /* 3장 · 신인전과 라이벌 (6 — v9.47a 에서는 기존 유지) */
    { id: '3-1', ch: 3, kind: 'cut', src: 'firstbout', r: { money: 10000, fans: 5 } },
    { id: '3-2', ch: 3, kind: 'boss', title: '시·도 학생 신인 복싱대회', boss: { type: 'comp', level: 1, round: 1 }, rec: 18, sub: '보스 시합 · 1판 · 지역 신인 벨트', extra: '우승 상금 ₩10,000 · 지역 신인 벨트 · 타이틀 +1 · 카드 ‘지역 대회 우승’', r: { money: 20000, sp: 1, fans: 10, shards: 5 } },
    { id: '3-3', ch: 3, kind: 'event', src: 'v919-first', r: { money: 10000, fans: 3 } },
    { id: '3-4', ch: 3, kind: 'cut', src: 'rival', r: { money: 10000, shards: 3 } },
    { id: '3-5', ch: 3, kind: 'boss', title: '서도현 1차전', boss: { type: 'rival', rival: 'seo', n: 1 }, rec: 'x', sub: '보스 시합 · 라이벌 1차전', extra: '라이벌 상금(그 무대 상금 ×1.5) · 라이벌 전적 1승', r: { money: 15000, fans: 6 } },
    { id: '3-6', ch: 3, kind: 'event', src: 'seo-after', r: { money: 10000, fans: 4 } },
    /* 4장 · 지역에서 전국으로 (12) */
    { id: '4-1', ch: 4, kind: 'cut', src: 'city', need: '3-2', r: { money: 20000, shards: 5 } },
    { id: '4-2', ch: 4, kind: 'cut', src: 'nation', r: { money: 20000, fans: 6 } },
    { id: '4-3', ch: 4, kind: 'boss', title: '소년체전 지역 선발전 준결승', boss: { type: 'comp', level: 2, round: 1 }, rec: 32, sub: '보스 시합 · 1판(준결승)', extra: '준결승 승리 상금 ₩20,000', r: { money: 15000, fans: 8 } },
    { id: '4-4', ch: 4, kind: 'boss', title: '소년체전 지역 선발전 결승', boss: { type: 'comp', level: 2, round: 2 }, rec: 32, sub: '보스 시합 · 결승', extra: '결승 승리 상금 ₩20,000 · 카드 ‘전국 제패’', r: { money: 25000, sp: 1, shards: 3 } },
    { id: '4-5', ch: 4, kind: 'boss', title: '서도현 2차전', boss: { type: 'rival', rival: 'seo', n: 2 }, rec: 'x', sub: '보스 시합 · 라이벌 2차전', extra: '라이벌 상금 ×1.5 · 2승을 거두면 유태건이 나선다', r: { money: 20000, fans: 8 } },
    { id: '4-6', ch: 4, kind: 'event', src: 'yu-meet', r: { money: 10000, shards: 3 } },
    { id: '4-7', ch: 4, kind: 'boss', title: '유태건 1차전', boss: { type: 'rival', rival: 'yu', n: 3 }, rec: 'x', sub: '보스 시합 · 라이벌 1차전', extra: '라이벌 상금 ×1.5', r: { money: 30000, fans: 10 } },
    { id: '4-8', ch: 4, kind: 'boss', title: '유태건 2차전', boss: { type: 'rival', rival: 'yu', n: 4 }, rec: 'x', sub: '보스 시합 · 라이벌 2차전', extra: '라이벌 상금 ×1.5', r: { money: 40000, fans: 12, shards: 5 } },
    { id: '4-9', ch: 4, kind: 'boss', title: '전국체전 지역 선발전 준결승', boss: { type: 'comp', level: 3, round: 1 }, rec: 46, sub: '보스 시합 · 1판(준결승)', extra: '준결승 승리 상금 ₩40,000', r: { money: 20000, fans: 10 } },
    { id: '4-10', ch: 4, kind: 'boss', title: '전국체전 지역 선발전 결승', boss: { type: 'comp', level: 3, round: 2 }, rec: 46, sub: '보스 시합 · 결승 · 프로 계약', extra: '결승 승리 상금 ₩40,000 · 프로 계약 · 카드 ‘전국 제패’', r: { money: 35000, sp: 1, shards: 5 } },
    { id: '4-11', ch: 4, kind: 'event', src: 'pro-eve', r: { money: 20000, fans: 5 } },
    { id: '4-12', ch: 4, kind: 'boss', title: '프로 데뷔전', boss: { type: 'comp', level: 4, round: 1 }, rec: 58, sub: '보스 시합 · 1판 · 프로 데뷔', extra: '데뷔전 승리 상금 ₩95,000 · 프로 데뷔', r: { money: 50000, sp: 2, fans: 15, shards: 5 } },
    /* 5장 · 성인 · 링 밖의 삶 (6) */
    { id: '5-1', ch: 5, kind: 'event', src: 'title-eve', need: '4-12', adult: 1, r: { money: 30000, shards: 5 } },
    { id: '5-2', ch: 5, kind: 'boss', title: '한국 챔피언십 타이틀전', boss: { type: 'comp', level: 5, round: 1 }, rec: 70, sub: '보스 시합 · 1판 · 한국 챔피언 벨트', extra: '타이틀전 승리 상금 ₩160,000 · 한국 챔피언 벨트 · 카드 ‘챔피언’', r: { money: 60000, sp: 1, fans: 25, shards: 5 } },
    { id: '5-3', ch: 5, kind: 'boss', title: '동양 챔피언십 타이틀전', boss: { type: 'comp', level: 6, round: 1 }, rec: 80, sub: '보스 시합 · 1판 · 동양 챔피언 벨트', extra: '타이틀전 승리 상금 ₩260,000 · 동양 챔피언 벨트', r: { money: 100000, sp: 2, fans: 40, shards: 10 } },
    { id: '5-4', ch: 5, kind: 'event', src: 'world-eve', r: { money: 50000, fans: 10 } },
    { id: '5-5', ch: 5, kind: 'boss', title: '세계 챔피언십 타이틀전', boss: { type: 'comp', level: 7, round: 1 }, rec: 88, sub: '보스 시합 · 1판 · 세계 챔피언 벨트', extra: '타이틀전 승리 상금 ₩400,000 · 세계 챔피언 벨트', r: { money: 200000, sp: 2, fans: 60, shards: 10 } },
    { id: '5-6', ch: 5, kind: 'end', title: '링 위의 계절', r: {} }
  ];

  var EP_CH = {
    1: ['m-taunt', 'm-rain', 'm-meal', 'm-gamble', 'm-bridge', 'oldMan', 'v919-bora-1', 'v919-seoa-1', 'v919-follow-co', 'v919-follow-rv', 'v919-follow-mt', 'v919-follow-lv'],
    2: ['dinner', 'teacher', 'lateFee', 'partTime', 'scholarship', 'call', 'hJudge', 'm-hustle', 'm-coach', 'm-suit', 'v97-allin', 'v97-night'],
    3: ['v919-rv-1', 'v919-rv-2', 'v919-bora-2', 'v919-seoa-2', 'heal-roof', 'heal-cat', 'heal-dinner', 'slump-night'],
    4: ['v919-rt-allin-1', 'v919-rt-allin-2', 'v919-rt-study-1', 'v919-rt-study-2', 'v919-rt-survive-1', 'v919-rt-survive-2', 'v919-rt-show-1', 'v919-rt-show-2', 'f-glove', 'v97-mic'],
    5: ['v919-rt-quiet-1', 'v919-rt-quiet-2', 'fatherGlove', 'injury-rehab', 'v97-exam', 'v97-solo']
  };

  /* 버전 사다리 — v9.46b(v = 1) 번호 → v9.47a(v = 2) 번호. CH.3~5 는 v9.47b 에서 이관 */
  var REMAP = {
    1: { '1-2': '1-4', '1-3': '1-6', '1-4': '1-7', '2-2': '2-5', '2-3': '2-6', '2-4': '2-8', '2-5': '2-9' }
  };

  W.V947DATA = { v: 2, chapters: CH, stages: ST, episodes: EP_CH, remap: REMAP };

  /* ------------------------------------------------------------------ 2. 신규 컷 1-3 — 거울 앞 섀도복싱 (v9.46b 턴바이턴 · 2택) */
  var SHADOW = {
    ch: 0, title: '거울 앞 섀도복싱', cast: 'c',
    act: [
      ['', '줄넘기를 마치고 링 옆 거울 앞에 섰다.'],
      ['', '거울 속 아이는 어깨에 힘이 잔뜩 들어가 있었다.'],
      ['c', '거울 보고 뭐 하려고.'],
      ['me', '…자세요.'],
      ['c', '거울은 거짓말을 안 한다.'],
      ['c', '발이 늦으면 다 보이고, 가드가 내려가면 그것도 다 보인다.'],
      ['c', '자, 거울 속에서 뭘 먼저 고칠 건데?'],
      'pick'
    ],
    opts: [
      { t: '박자부터 맞추기', s: '“발 먼저 옮겨 볼게요.”', tag: 'city', eff: function () { addStat('spd', .8); },
        re: [['me', '발 먼저 옮겨 볼게요.'], ['c', '하나, 둘. 발이 먼저다.'], ['', '거울 속 발은 생각보다 늦게 움직였다.'], ['c', '순서는 맞다. 달리다 넘어지지는 마라.']] },
      { t: '가드부터 잡기', s: '“손이 자꾸 내려가요.”', tag: 'fire', eff: function () { addStat('def', .8); addTrust(1); },
        re: [['me', '가드가 자꾸 내려가요.'], ['c', '지쳐야 내려간다. 아직 안 지쳤으면 그건 버릇이다.'], ['', '거울 속 주먹을 턱 높이에 붙였다.'], ['c', '거울 앞에서 백 번. 몸이 외우면 링에서도 손이 올라온다.']] }
    ],
    out: [['', '거울 앞에서 오 분. 땀은 안 났는데 등이 뜨거웠다.']]
  };
  if (W.V938 && V938.CUTS) {
    V938.CUTS.shadow = SHADOW;
    SHADOW.lines = function () {
      return SHADOW.act.filter(function (x) { return x !== 'pick'; }).map(function (x) { return [x[0], typeof x[1] === 'function' ? x[1]() : x[1]]; });
    };
  }

  /* ------------------------------------------------------------------ 3. 신규 사건 9편 — CH.1 4 · CH.2 5 (출신·재력 분기 포함) */
  var EVENTS_947 = [
    /* 1-2 줄넘기 100개, 지친 다리 — 출생지 4분기(국내 지방 · 서울·수도권 · 해외 도시 · 멕시코시티 고지대) */
    {
      id: 'rope', who: '동네 골목', title: '줄넘기 100개, 지친 다리', img: 'assets/p2/bg-street.webp',
      cond: function () { return false; },
      text: function () {
        var b = birth() || {}, reg = regionKind(), city = b.city || '', c = b.c || '';
        var p1;
        if (reg === 'overseas') {
          var fl = FOREIGN_LINE[c];
          p1 = '태어난 곳은 ' + (city || c) + '. ' + (fl || (c + '의 다른 하늘 아래 도시')) + '. 지금은 바닷가 동네의 좁은 골목 끝 체육관으로 다닌다.';
        } else if (reg === 'seoul') {
          p1 = '체육관까지 지하철로 세 정거장. ' + (CITY_LINE[city] || '유리와 불빛이 많은 동네') + '. 유리창이 큰 체육관 앞을 지날 때마다 걸음이 빨라졌다.';
        } else {
          p1 = '체육관까지 자전거로 이십 분. ' + (CITY_LINE[city] || '바람이 링까지 불어오는 동네') + '. 골목 끝에서 간판이 보이면 다리가 먼저 무거워졌다.';
        }
        var p2 = b.cc === 'MEX'
          ? '줄넘기를 백 개 채우고 오라는 말에 속으로 웃었다. 고지대에서 뛰던 폐가 바닷바람을 만난 지 얼마 안 돼, 이십 개를 넘기자 종아리가 먼저 굳었다.'
          : '줄넘기를 백 개 채우고 오라는 말에 속으로 웃었다. 이십 개를 넘기자 종아리가 먼저 굳었다.';
        var p3 = '관장님이 스톱워치를 흔들었다. "백 개. 어디 한번 채워 봐라."';
        return p1 + '\n\n' + p2 + '\n\n' + p3;
      },
      choices: [
        { label: '100개를 채운다', note: '다리가 후들거려도 끝까지', eff: function () {
            stat('sta', 1.2); fat(6);
            return { text: '아흔 번째쯤 줄이 발목에 걸렸다. 한 번 더 뛰어 백을 넘겼다.\n다리가 후들거렸는데, 이유 없이 기분은 좋았다.' };
          } },
        { label: '50개에서 멈춘다', note: '내일 몫을 남긴다', eff: function () {
            stat('sta', .5); fat(2);
            return { text: '쉰 번째에서 줄을 접었다. 아쉬웠지만 다리는 아직 멀쩡했다.\n내일 백 개를 채우면 된다.' };
          } }
      ]
    },
    /* 1-5 첫 멍과 파스 */
    {
      id: 'bruise', who: '내 방', title: '첫 멍과 파스', img: 'assets/p2/bg-bedroom.webp',
      cond: function () { return false; },
      text: function () {
        return '거울 앞에서 팔을 들었다. 팔뚝 안쪽에 보라색 멍이 손가락 마디만 한 크기로 번져 있었다.\n\n' +
          '파스를 붙이자 방 전체에 박하 냄새가 났다. 내일 아침이면 부모님이 알겠지.\n\n' +
          '맞은 자리가 아픈 것보다, 멍드는 게 익숙해지고 있다는 게 조금 무서웠다.';
      },
      choices: [
        { label: '파스 붙이고 푹 잔다', note: '내일을 생각한다', eff: function () {
            fat(-5); stat('def', .3);
            return { text: '파스 냄새를 맡으며 눈을 감았다.\n아팠지만, 아픈 곳을 정확히 알 수 있다는 게 이상하게 든든했다.' };
          } },
        { label: '부모님께 먼저 말씀드린다', note: '숨기지 않는다', eff: function () {
            mot(3); fat(-2);
            return { text: '"스파링하다 맞았어요."\n엄마는 한숨을 쉬고, 말없이 새 파스를 떼어 붙여 주셨다.' };
          } },
        { label: '파스 없이 소매로 가린다', note: '들키지 않게', eff: function () {
            fat(3); stat('sta', .2);
            return { text: '긴 소매를 끌어내렸다. 아픈 척하지 않으려니, 오히려 밤새 뒤척였다.' };
          } }
      ]
    },
    /* 1-8 3분 라운드 버티기 */
    {
      id: 'round3', who: '체육관', title: '3분 라운드 버티기', img: 'assets/bg-gym.jpg',
      cond: function () { return false; },
      text: function () {
        return '스톱워치가 울렸다. "삼 분. 아무것도 안 해도 된다. 가드 들고 버텨라."\n\n' +
          '일 분이 지나자 어깨가 굳었고, 이 분쯤에 숨이 목에서 갈걸렸다. 삼 분은 생각보다 길었다.\n\n' +
          '가드를 들 힘도, 숨도, 그만두고 싶은 마음도 같이 밀려왔다. 그래도 종은 아직 울리지 않았다.';
      },
      choices: [
        { label: '끝까지 가드 내리지 않는다', note: '버티는 것도 실력이다', eff: function () {
            stat('def', .8); mot(3); fat(6);
            return { text: '종이 울릴 때까지 손이 턱에서 떨어지지 않았다.\n관장님이 스톱워치를 끄며 말했다. "삼 분을 버텼네."' };
          } },
        { label: '손을 한 번 내리고 숨을 고른다', note: '쉬어 가며 버틴다', eff: function () {
            stat('sta', .6); fat(3); trust(1);
            return { text: '가드를 슬쩍 내리고 두 번 크게 숨을 쉬었다.\n그리고 다시 올렸다. 관장님은 아무 말도 하지 않았다.' };
          } },
        { label: '속으로 박자를 센다', note: '머리로 버틴다', eff: function () {
            stat('tec', .6); fat(4);
            return { text: '하나, 둘, 셋… 속으로 박자를 세니 시간이 조금 빨리 갔다.\n종이 울렸을 때, 손은 아직 주먹을 쥐고 있었다.' };
          } }
      ]
    },
    /* 2-4 학교·학원·운동 삼중생활 */
    {
      id: 'triple-life', who: '학교', title: '학교·학원·운동 삼중생활', img: 'assets/p2/bg-street.webp',
      cond: function () { return false; },
      text: function () {
        return '아침 일곱 시 등교, 오후 네 시 학원, 저녁 여섯 시 체육관. 시간표가 세 개로 쪼개졌다.\n\n' +
          '수업 시간에 고개가 까딱거렸다. 선생님이 이름을 세 번 불렀고, 옆자리가 팔꿈치로 찔러 깨웠다.\n\n' +
          '학원 숙제는 밤 열한 시에야 펼쳤다. 배낭에는 교과서와 붕대가 같이 들어 있었다.';
      },
      choices: [
        { label: '체육관을 주 세 번으로 줄인다', note: '대신 간 날은 빡세게', eff: function () {
            stat('pow', .5); fat(-3);
            return { text: '관장님께 주 세 번만 나오겠다고 말씀드렸다.\n"그래. 대신 오는 날에는 엉뚱한 걸 하지 마라."' };
          } },
        { label: '학원 숙제를 새벽에 끝낸다', note: '잠을 줄인다', eff: function () {
            fat(6); stat('tec', .5);
            return { text: '새벽 두 시까지 수학 문제를 풀었다.\n다음 날 링 위에서 발이 조금 무거웠다.' };
          } },
        { label: '시간표를 관장님께 보여 드린다', note: '도움을 청한다', eff: function () {
            trust(2); mot(2);
            return { text: '관장님이 시간표를 한참 보더니 연필로 몇 군데를 그으셨다.\n"여기, 이틀은 운동 끝나고 공부해라. 안 그러면 둘 다 망친다."' };
          } }
      ]
    },
    /* 2-7 첫 체중 체크 — 게임의 실제 체중·체급(weightName · weightLimit · weightGap)을 그대로 읽는다 */
    {
      id: 'weigh-first', who: '체육관', title: '첫 체중 체크', img: 'assets/gym-interior.jpg',
      cond: function () { return false; },
      text: function () {
        var kg = 0, lim = 0, nm = '', gap = 0;
        try { kg = bodyWeight(); lim = weightLimit(); nm = weightName(); gap = weightGap(); } catch (e) { }
        var p1 = '벽에 붙은 체급표를 처음부터 읽었다. 플라이급 52kg, 밴텀급 56kg, 라이트급 61kg. 저울 앞에 줄이 서 있었다.';
        var tail = gap > 0 ? gap + 'kg 초과였다.' : (gap > -1 ? '기준까지 ' + Math.abs(gap) + 'kg. 간당간당했다.' : '기준보다 ' + Math.abs(gap) + 'kg 여유가 있었다.');
        var p2 = kg ? ('저울에 올랐다. ' + kg + 'kg. ' + nm + ' 기준 ' + lim + 'kg, ' + tail + ' 0.5kg 차이로 체급이 갈린다.')
          : '저울에 올랐다. 숫자가 한참 흔들리다 멈췄다. 0.5kg 차이로 체급이 갈린다.';
        var p3 = '관장님이 말했다. "' + (nm || '라이트급') + '로 갈 거면 밥 한 공기부터 줄여야 한다."';
        return p1 + '\n\n' + p2 + '\n\n' + p3;
      },
      choices: [
        { label: '한 체급 아래로 내려가 본다', note: '첫 감량의 예고', eff: function () {
            stat('spd', .6); fat(4);
            return { text: '밥을 반 공기로 줄였다. 사흘 만에 저울의 숫자가 조금 움직였다.\n가벼워진 대신, 계단이 조금 더 힘들었다.' };
          } },
        { label: '지금 체급에서 싸운다', note: '힘으로 누르는 쪽', eff: function () {
            stat('pow', .6);
            return { text: '관장님은 고개를 끄덕였다. "체중을 맞추는 것도 훈련이지만, 힘으로 누르는 것도 방법이지."' };
          } },
        { label: '매일 아침 체중을 적는다', note: '기록부터 시작', eff: function () {
            stat('tec', .4); mot(2);
            return { text: '공책 맨 뒤에 날짜와 체중을 적기 시작했다.\n숫자는 그날그날 달랐지만, 적는 것만으로도 마음이 정리됐다.' };
          } }
      ]
    },
    /* 2-10 첫 시합 등록 */
    {
      id: 'first-entry', who: '대회장', title: '첫 시합 등록', img: 'assets/arena-local.webp',
      cond: function () { return false; },
      text: function () {
        return '관장님이 접수증을 내밀었다. "시·도 학생 신인전. 네 이름 올려 뒀다."\n\n' +
          '대진표가 나왔다. 내 이름 옆에 처음 보는 이름. 전적은 1승 1패였다.\n\n' +
          '승패는 그날의 링이 정한다. 오늘 밤만이라도 잘 자야 했다.';
      },
      choices: [
        { label: '상대의 경기 영상을 찾아본다', note: '눈으로 먼저 싸운다', eff: function () {
            stat('tec', .6); fat(2);
            return { text: '영상을 세 번 돌려 봤다. 상대는 잽을 낼 때 어깨가 먼저 움직였다.\n수첩에 한 줄 적었다.' };
          } },
        { label: '대진표를 벽에 붙여 둔다', note: '매일 보게', eff: function () {
            mot(3);
            return { text: '대진표를 책상 위 벽에 붙였다.\n아침마다 내 이름과 낯선 이름이 나란히 보였다.' };
          } },
        { label: '일찍 눕는다', note: '잠이 최고의 훈련', eff: function () {
            fat(-6);
            return { text: '불을 껐다. 천장이 한참 흔들리다 잠이 왔다.\n내일이 오기 전에, 누워서 가드 자세를 한 번 더 그려 봤다.' };
          } }
      ]
    },
    /* 2-3 아빠의 침묵 — 집 분위 3분기 + 해외 출생 분기 */
    {
      id: 'dad-silence', who: '아빠', title: '아빠의 침묵', img: 'assets/p2/bg-dining.webp',
      cond: function () { return false; },
      text: function () {
        var o = origin(), h = home(), ov = regionKind() === 'overseas';
        var p1 = '아빠가 말없이 계단에 나가 앉았다. 등만 보여서, 반대인지 허락인지 알 수 없었다.';
        var p2;
        if (ov) p2 = '아빠는 이 거리에서 말이 늘 짧은 사람이다. 회사에서도, 병원에서도. 지금은 휴대폰 번역기에 "보호자 동의서"를 검색해 두고 계셨다.';
        else if (h === '빠듯' || o === 'dirt') p2 = '아빠가 계단에 걸터앉아 휴대폰 계산기를 두드렸다. 글러브값, 버스비, 파스값. 다 합쳐도 한 달 치가 만만치 않았다.';
        else if (h === '넉넉' || o === 'gold') p2 = '아빠가 계단에 앉아 물으셨다. "학원을 더 보내 줄까. 그게 더 낫지 않겠어."';
        else p2 = '아빠는 계단에 앉아 무릎을 몇 번 두드리다 말았다. 무슨 말을 고르는 것 같았다.';
        var p3 = '한참 뒤 아빠가 일어서며 한마디만 했다. "…도장은 찍는다."';
        return p1 + '\n\n' + p2 + '\n\n' + p3;
      },
      choices: [
        { label: '“고맙습니다”라고 짧게 말한다', note: '아빠 등에 대고', eff: function () {
            mot(3);
            return { text: '"…고맙습니다."\n아빠는 대답 대신 손을 한 번 흔들었다. 그게 다였다.' };
          } },
        { label: '계단에 나가 옆에 앉는다', note: '말없이 같이 앉는다', eff: function () {
            mot(4); fat(-2);
            return { text: '옆에 나가 앉았다. 아무 말도 하지 않았다.\n한참 만에 아빠가 내 어깨를 한 번 툭 쳤다.' };
          } },
        { label: '방으로 들어가 문을 닫는다', note: '마음이 복잡했다', eff: function () {
            stat('tec', .4);
            return { text: '방 문을 닫고 붕대를 한 번 더 감았다.\n아빠의 침묵이 반대든 허락이든, 나는 링에 서기로 했다.' };
          } }
      ]
    },
    /* 2-2 엄마의 걱정 — 집 분위 3분기 + 흙수저/금수저 */
    {
      id: 'mom-worry', who: '엄마', title: '엄마의 걱정', img: 'assets/p2/bg-dining.webp',
      cond: function () { return false; },
      text: function () {
        var o = origin(), h = home();
        var poor = h === '빠듯' || o === 'dirt', rich = h === '넉넉' || o === 'gold';
        var p1 = poor ? '좁은 거실. 엄마가 내 팔뚝의 파스 냄새를 맡고, 국자를 든 채 멈춰 섰다.'
          : rich ? '넓은 거실 소파에 앉아 계시던 엄마가 내 팔뚝의 멍을 보고 한참 말이 없었다.'
          : '거실 형광등 아래, 엄마가 내 팔뚝의 멍을 손끝으로 짚었다.';
        var p2 = poor ? '"그냥 운동이면 안 되니. 파스 값도 만만찮은데."'
          : rich ? '"그냥 운동이면 안 되니? 굳이 맞으러 다녀야 해?"'
          : '"그냥 운동이면 안 되니? 맞을 때마다 엄마가 못 견디겠다."';
        var p3 = poor ? '엄마가 아껴 두었던 파스 한 통을 내 책상에 놓고 나갔다. 다치지 않겠다는 약속이 그 어느 때보다 무거웠다.'
          : rich ? '엄마는 좋은 파스를 사다 주겠다고 했지만, 나는 이미 아껴 쓰던 파스를 붙이고 있었다. 다치지 않겠다는 약속이 무거웠다.'
          : '"다치지 않게 조심할게요." 입이 먼저 나갔다. 지킬 수 있을지 자신은 없었다.';
        return p1 + '\n\n' + p2 + '\n\n' + p3;
      },
      choices: [
        { label: '“다치지 않게 조심할게요”', note: '엄마를 안심시킨다', eff: function () {
            mot(2); fat(-3);
            return { text: '엄마가 파스 붙이는 법을 다시 가르쳐 주셨다.\n"접힌 부분부터 떼고, 천천히."' };
          } },
        { label: '“그냥 운동이 아니야”', note: '솔직하게 말한다', eff: function () {
            mot(4); stat('def', .4);
            return { text: '엄마는 한참 나를 보더니 말했다. "…그럼 다치지 마."\n그게 엄마의 허락이었다.' };
          } },
        { label: '말없이 손을 잡아 드린다', note: '말 대신 손으로', eff: function () {
            mot(3); fat(-2);
            return { text: '엄마 손을 잡았다. 손바닥이 거칠었다.\n엄마는 아무 말 없이 내 손등을 두어 번 쓸어 주었다.' };
          } }
      ]
    }
  ];

  /* 1-9 첫 달 회비 봉투 — 재력(흙수저 · 평범 · 금수저)에 따라 선택지 세트가 통째로 달라진다 */
  function duesChoices() {
    var o = origin();
    if (o === 'dirt') return [
      { label: '알바 자리를 알아본다', hint: '자립 · 내 손으로 버는 회비', note: '훈련 화면 맨 아래 알바 탭', eff: function () {
          mot(3); stat('sta', .5); fat(4);
          return { text: '훈련 화면 맨 아래 알바 탭을 열었다. 전단지, 계산대, 배달…. 열세 살에 할 수 있는 일부터 열려 있었다.\n첫 회비는 내 손으로 벌기로 했다.' };
        } },
      { label: '관장님께 한 달만 미뤄 달라고 한다', note: '사정을 솔직하게 말한다', eff: function () {
          trust(2);
          return { text: '"한 달만 미뤄 주세요."\n관장님은 봉투를 서랍에 넣었다. "다음 달에 두 장으로 내라."' };
        } },
      { label: '점심을 줄여 회비를 만든다', note: '배고픈 건 참을 수 있다', eff: function () {
          fat(5); stat('sta', .3);
          return { text: '매점도 안 가고, 급식도 반만 먹었다.\n회비는 모이겠지만, 오후 수업이 길어졌다.' };
        } }
    ];
    if (o === 'gold') return [
      { label: '부모님 카드로 낸다', note: '엄마가 내민 카드', eff: function () {
          mot(2);
          return { text: '엄마가 내민 카드를 계산대에 올렸다. "다음 달도 긁으면 된다."\n봉투가 가벼워진 게 이상하게 느껴졌다.' };
        } },
      { label: '내 용돈으로 낸다', note: '한 번쯤은 내 돈으로', eff: function () {
          mot(3); fat(1);
          return { text: '용돈에서 회비만큼 꺼냈다. 남은 돈으로 새 마우스피스를 샀다.\n내 돈으로 낸 회비가 조금 뿌듯했다.' };
        } },
      { label: '새 글러브까지 바꾼다', note: '회비는 카드, 글러브는 내 돈', eff: function () {
          mot(4); stat('def', .3);
          return { text: '새 글러브를 샀다. 냄새부터 달랐다.\n관장님이 한참 들여다보더니 웃었다. "좋은 걸로 샀네. 아껴 써라."' };
        } }
    ];
    return [
      { label: '용돈을 모아 낸다', note: '매점을 참으면 되는 일', eff: function () {
          mot(2); fat(2);
          return { text: '통장에서 봉투로 돈을 옮겼다.\n이번 달은 매점 앞을 그냥 지나쳤다. 큰일은 아니었다.' };
        } },
      { label: '주말 전단지 알바를 해 본다', note: '훈련 화면 맨 아래 알바 탭', eff: function () {
          mot(3); fat(4); stat('sta', .4);
          return { text: '훈련 화면 맨 아래 알바 탭에서 전단지 일을 골랐다.\n한 시간이면 끝났다. 내 손으로 번 돈이라, 봉투에 넣는 감각이 달랐다.' };
        } },
      { label: '부모님께 회비를 말씀드린다', note: '솔직하게', eff: function () {
          mot(1);
          return { text: '"체육관 회비 때문에…."\n엄마는 가계부를 한참 보더니 지갑을 열었다.' };
        } }
    ];
  }
  var DUES = {
    id: 'dues', who: '체육관', title: '첫 달 회비 봉투', img: 'assets/gym-interior.jpg',
    cond: function () { return false; },
    text: function () {
      var o = origin(), fee = feeOf(), gn = gymName();
      var p1 = fee
        ? '첫 달이 지났다. 게시판 옆 봉투에 "' + gn + ' 회비 ' + won(fee) + '"라고 적혀 있었다.'
        : '첫 달이 지났다. 여기는 회비가 없었다. 대신 낡은 글러브를 오래 빌려 써야 했다.';
      var p2 = o === 'dirt'
        ? '집에 말할 생각부터 접었다. 봉투 안쪽이 유난히 하얗게 보였다.'
        : o === 'gold' ? '엄마가 신용카드를 내밀었다. "회비는 카드로 내." 봉투에 적힌 숫자가 크게 느껴지지 않았다.'
        : '용돈을 아껴 둔 게 있어서, 봉투를 열 수는 있었다. 대신 한 달 내내 매점 앞을 지나야 했다.';
      var p3 = '관장님이 봉투를 보더니 말했다. "급하면 다음 달에 내도 된다."';
      return p1 + '\n\n' + p2 + '\n\n' + p3;
    }
  };
  Object.defineProperty(DUES, 'choices', { enumerable: true, configurable: true, get: function () { return duesChoices(); } });
  EVENTS_947.push(DUES);

  if (W.V5_STORIES) { for (var i = 0; i < EVENTS_947.length; i++) V5_STORIES.push(EVENTS_947[i]); }
  V.events = EVENTS_947;

  /* ------------------------------------------------------------------ 4. 기존 컷 분기 — 1-4 첫 글러브(금수저 선택지·형편별 글) · 2-1 식탁 위의 동의서(형편별 대사) */
  function patchCuts() {
    if (!W.V938 || !V938.CUTS) return;
    var C = V938.CUTS;
    if (C.permit && !C.permit.__v947) {
      C.permit.__v947 = 1;
      C.permit.act[0][1] = function () {
        var o = origin();
        if (o === 'dirt') return '저녁 식탁. 반찬은 두 가지뿐이었지만, 가방 안의 접힌 종이가 자꾸 신경 쓰였다.';
        if (o === 'gold') return '저녁 식탁. 배달 음식 냄새가 거실에 퍼졌다. 그런데 가방 안의 접힌 종이가 더 신경 쓰였다.';
        return '저녁 식탁. 가방 안의 접힌 종이가 자꾸 신경 쓰였다.';
      };
      C.permit.act[4][1] = function () {
        var o = origin();
        if (o === 'dirt') return '돈이 어디 있냐. 병원비는 누가 내고, 학교는 어쩌려고.';
        if (o === 'gold') return '다치면 병원은 좋은 데로 가면 된다. 학교는 어쩌려고.';
        return '다치면 병원비는 누가 내고, 학교는 어쩌려고.';
      };
      C.permit.opts[0].re[1][1] = function () {
        var o = origin();
        if (o === 'dirt') return '…도장은 찍는다. 대신 병원비는 네가 알아서 해라.';
        if (o === 'gold') return '…도장은 찍는다. 다치면 좋은 병원으로 가면 된다.';
        return '…도장은 찍는다.';
      };
      C.permit.opts[1].re[3][1] = function () {
        var o = origin();
        if (o === 'dirt') return '엄마가 도장을 찍고, 지갑에서 구겨진 만 원 한 장을 쥐여 주셨다.';
        if (o === 'gold') return '아빠가 도장을 찍고, 만 원을 식탁 위에 올려놓았다.';
        return '엄마가 도장을 찍고, 지갑에서 만 원을 쥐여 주셨다.';
      };
    }
    if (C.glove && !C.glove.__v947) {
      C.glove.__v947 = 1;
      C.glove.act[1][1] = function () {
        var o = origin();
        if (o === 'dirt') return '테이프를 두 번 감은 빨간 글러브였다. 안쪽 천이 다 닳아 있었다. 새 건 바라지도 않았다.';
        if (o === 'gold') return '테이프를 두 번 감은 빨간 글러브였다. 안쪽에 오래된 땀 냄새가 났다. 집에 새 글러브가 있어도, 이게 먼저 눈에 들어왔다.';
        return '테이프를 두 번 감은 빨간 글러브였다. 안쪽에 오래된 땀 냄새가 났다.';
      };
      var base = C.glove.opts.slice();
      var goldOpt = {
        t: '새 글러브를 산다', s: '“새 거 하나 사 입고 싶어요.”',
        eff: function () { S.money = Math.max(0, num(S.money) - 40000); addStat('pow', .6); addStat('def', .4); mot(4); },
        re: [
          ['me', '새 거 하나 사 입고 싶어요.'],
          ['c', '집에 글러브가 있다고 했나.'],
          ['c', '주머니 사정은 보이네. 값은 네 돈으로 내라. 장비는 아끼는 놈이 오래 한다.'],
          ['', '사만 원짜리 새 글러브를 샀다. 가죽 냄새가 났다. 빌린 글러브는 가방 안에 고이 접어 두었다.']
        ]
      };
      C.glove.__v947base = base;
      C.glove.__v947gold = base.concat([goldOpt]);
    }
  }
  patchCuts();

  function wrapOpenCut() {
    if (!W.V938 || typeof V938.openCut !== 'function' || V938.openCut.__v947) return;
    var _oc = V938.openCut;
    var oc = function (id) {
      try {
        var g = V938.CUTS && V938.CUTS.glove;
        if (id === 'glove' && g && g.__v947gold) g.opts = origin() === 'gold' ? g.__v947gold : g.__v947base;
      } catch (e) { }
      return _oc.apply(this, arguments);
    };
    oc.__v947 = true;
    V938.openCut = oc;
  }
  wrapOpenCut();
})();
