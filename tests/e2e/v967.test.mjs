// v9.67 — 설계 개선 5번: 「도감 빈 칸 힌트 (Compendium Hints)」
//   잠긴(빈) 도감 칸을 봤을 때 "어떻게 하면 열리는지" 한눈에 1줄 힌트 + 진행률 바.
//   · 엔딩 도감 6종(스토리 보드) — 잠긴 칸은 짧은 방향 힌트 1줄 · 달성 N / 6 바
//   · 귀인 · 노하우 4인 — 잠긴 칸에 등장 조건 1줄 · 전수 N / 4 바
//   · 인연 도감 65명(v933) — 잠긴 ??? 타일 아래 인연 룰렛 등급·확률 1줄 · 수집 N / 65 바
//   해금된 칸은 원래 내용 유지 · 기존 해금 조건/저장 무변경 · 새 저장 키 0 · 새 이미지 0 · 외부 주소 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

async function boot(t) {
  const g = await openGame({ ...phone });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(600);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(200);
  return g;
}
const clean = g => {
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
};

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.67-0 정적: V967 은 V966 바로 뒤 ·</body> 앞 한 번 · embed 일치 · v966/v965/v957 embed 통과 · v957 블록 안 키움 · 새 저장키/이미지/외부주소 0', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V966E -->\s*<!-- V967S -->[\s\S]*<!-- V967E -->\s*(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  assert.equal(s.split('<!-- V967S -->').length, 2); assert.equal(s.split('<!-- V967E -->').length, 2);
  execFileSync('python3', ['tools/v967-embed.py', '--check']);
  execFileSync('python3', ['tools/v966-embed.py', '--check']);
  execFileSync('python3', ['tools/v965-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v942-embed.py', '--check']);
  const b = s.slice(s.indexOf('<!-- V967S -->'), s.indexOf('<!-- V967E -->') + 15);
  assert.ok(Buffer.byteLength(b) <= 16 * 1024, 'V967 블록 용량 ' + Buffer.byteLength(b));
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(|\bS\.v967/);
  /* v957 · v966 블록은 한 바이트도 키우지 않는다 — 별도 소형 레이어 */
  const b957 = s.slice(s.indexOf('<!-- V957S -->'), s.indexOf('<!-- V957E -->') + 15);
  assert.equal(Buffer.byteLength(b957), 97792, 'V957 블록 97,792B 그대로');
  const b966 = s.slice(s.indexOf('<!-- V966S -->'), s.indexOf('<!-- V966E -->') + 15);
  assert.equal(Buffer.byteLength(b966), 13302, 'V966 블록 그대로(13,302B)');
  const j = readFileSync('tools/v967.js', 'utf8'), c = readFileSync('tools/v967.css', 'utf8');
  assert.ok(j.includes('V967') && j.includes('END_HINTS') && j.includes('MENTOR_HINTS') && j.includes('data-v967-prog'));
  assert.ok(c.includes('.v967-prog') && c.includes('.v967-hint'));
  assert.ok(!s.slice(0, s.indexOf('<!-- V967S -->')).includes('v967'), '메인 스크립트·앞선 레이어에는 v967 이 없다');
  assert.equal((s.match(/S\.v967\b/g) || []).length, 0, '새 저장 키 없음');
  assert.equal((s.match(/v967-embed\.py/g) || []).length, 1);
});

/* ---------------------------------------------------------------------- 1. 엔딩 도감 6종 — 잠긴 칸 힌트 + 진행률 */
test('v9.67-1 엔딩 도감: 잠긴 6칸 모두 짧은 힌트 1줄 · 달성 0 / 6 진행률 · 실제 조건과 문구 일치 · 기존 cond·해금 조건 무변경', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const dex = V947B.dexHTML();
    const box = document.createElement('div'); box.innerHTML = dex;
    const det = box.querySelector('[data-v947-dex="1"]');
    const rows = [...det.querySelectorAll('.v947-ende[data-v947-end]')];
    const H = V967.END_HINTS;
    const stNote = id => (V946.stages.find(s => s.id === id) || {}).boss || {};
    const E = V947B.E;
    return {
      order: rows.map(x => x.getAttribute('data-v947-end')),
      on: rows.filter(x => x.classList.contains('on')).length,
      locked: rows.filter(x => !x.classList.contains('on')).map(x => {
        const h = x.querySelector('.v967-hint');
        return { k: x.getAttribute('data-v947-end'), title: x.querySelector('b').innerText.replace('미달성', '').trim(), badge: x.querySelector('b i').innerText,
          hint: h && h.innerText, cond: h && h.getAttribute('data-v967-cond'), dh: x.getAttribute('data-v967-hint'),
          hintLines: h ? h.getClientRects().length : 0, spanCount: x.querySelectorAll('span').length };
      }),
      H: Object.assign({}, H), M: Object.assign({}, V967.MENTOR_HINTS),
      conds: { unbeaten: E.unbeaten.cond, season: E.season.cond, coach: E.coach.cond, comeback: E.comeback.cond, family: E.family.cond, quiet: E.quiet.cond },
      notes: { '7-5': stNote('7-5').note, '7-6': stNote('7-6').note, '7C-3': stNote('7C-3').note, '7I-3': stNote('7I-3').note, '7C-2': stNote('7C-2').note },
      keys: { '7-5': stNote('7-5').key, '7-6': stNote('7-6').key, '7C-3': stNote('7C-3').key, '7I-3': stNote('7I-3').key },
      prog: (() => { const q = det.querySelector('[data-v967-prog="ending"]'); return q && { t: q.innerText, got: q.getAttribute('data-v967-got'), total: q.getAttribute('data-v967-total'), now: q.getAttribute('aria-valuenow'), max: q.getAttribute('aria-valuemax'), w: q.querySelector('u').style.width, aria: q.getAttribute('aria-label') }; })(),
      summary: det.querySelector('summary').innerText.replace(/\s+/g, ' '),
      progBeforeRows: det.querySelector('.list').firstElementChild === det.querySelector('[data-v967-prog="ending"]'),
      v967: Object.keys(V967.wrapped),
    };
  });
  assert.deepEqual(r.order, ['coach', 'comeback', 'unbeaten', 'season', 'family', 'quiet'], '엔딩 순서 그대로');
  assert.equal(r.on, 0, '새 인생은 0 / 6'); assert.equal(r.locked.length, 6);
  for (const x of r.locked) {
    assert.equal(x.badge, '미달성', x.k + ' 미달성 배지'); assert.ok(x.title.length > 1);
    assert.ok(x.hint && x.hint.startsWith('힌트 · '), x.k + ' 힌트 1줄: ' + x.hint);
    assert.equal(x.hint, '힌트 · ' + r.H[x.k], x.k + ' 힌트 문구');
    assert.equal(x.dh, x.k); assert.equal(x.spanCount, 1, x.k + ' 힌트 span 하나');
    assert.equal(x.cond, r.conds[x.k], x.k + ' 원래 cond 는 data-v967-cond 에 그대로');
    assert.ok(!x.hint.includes('7-6') && !x.hint.includes('7C-3') && !x.hint.includes('7I-3'), x.k + ' 내부 스테이지 코드 노출 없음');
    assert.ok(x.hint.length <= 30, x.k + ' 짧은 1줄 (' + x.hint.length + '자)');
  }
  /* 기존 해금 조건은 글자 하나도 바꾸지 않는다 */
  assert.equal(r.conds.unbeaten, '정통 챔피언 루트 · 7-6 1차 방어전 클리어');
  assert.equal(r.conds.season, '정통 챔피언 루트 · 7-5 통합 타이틀 클리어 (방어전 전 은퇴) / 스물일곱');
  assert.equal(r.conds.coach, '코치 루트 · 7C-3 전국 신인전 세컨드 클리어 / 스물일곱');
  assert.equal(r.conds.comeback, '재기 루트 · 7I-2 「다시 링으로」 → 7I-3 언더독 증명전 클리어');
  assert.equal(r.conds.family, '결혼한 채 루트 엔딩(1~4)에 닿지 못한 채 스물일곱');
  assert.equal(r.conds.quiet, '스물일곱에 위 어느 엔딩에도 닿지 못함 (정상급 선수 / 링 옆의 사람)');
  assert.deepEqual(r.keys, { '7-5': 'unify', '7-6': 'defw', '7C-3': 'pupil', '7I-3': 'prove' }, '스테이지 조건 키 그대로');
  /* 힌트 문구는 실제 조건 숫자와 맞는다 */
  assert.match(r.notes['7-6'], /세계 벨트 방어 4회/); assert.match(r.H.unbeaten, /방어 4회/);
  assert.match(r.notes['7-5'], /세계 벨트 방어 3회/); assert.match(r.H.season, /방어 3회/);
  assert.match(r.notes['7C-3'], /제자 지도\(미트·스파링\) 6회/); assert.match(r.H.coach, /제자 지도 6회/);
  assert.match(r.notes['7I-3'], /복귀 후 2승/); assert.match(r.H.comeback, /복귀 2승/);
  assert.match(r.conds.family, /결혼/); assert.match(r.H.family, /결혼/);
  assert.match(r.conds.quiet, /어느 엔딩에도 닿지 못함/); assert.match(r.H.quiet, /루트 엔딩 없이/);
  /* 진행률 바 · 카운터 */
  assert.ok(r.prog, '진행률 바 있음'); assert.ok(r.progBeforeRows, '바가 목록 맨 위');
  assert.equal(r.prog.t, '달성 0 / 6'); assert.equal(r.prog.got, '0'); assert.equal(r.prog.total, '6');
  assert.equal(r.prog.now, '0'); assert.equal(r.prog.max, '6'); assert.equal(r.prog.w, '0%');
  assert.match(r.prog.aria, /0 \/ 6/);
  assert.match(r.summary, /엔딩 6종.*0 \/ 6/, '기존 요약 카운터 그대로');
  assert.deepEqual(r.v967, ['dexHTML', 'board', 'bond'], '세 렌더러 모두 감쌌다');
  clean(g);
});

/* ---------------------------------------------------------------------- 2. 해금된 칸은 원래 내용 · 진행률 정확 */
test('v9.67-2 엔딩 도감 달성 칸: 원래 내용(cond) 유지 · 힌트 없음 · 달성 2 / 6 바 33% · 나머지 4칸은 힌트', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    S.v947 = S.v947 || {}; S.v947.endings = { family: 1, season: 1 };
    const dex = V947B.dexHTML();
    const box = document.createElement('div'); box.innerHTML = dex;
    const det = box.querySelector('[data-v947-dex="1"]');
    const rows = [...det.querySelectorAll('.v947-ende[data-v947-end]')];
    const q = det.querySelector('[data-v967-prog="ending"]');
    const on = rows.filter(x => x.classList.contains('on'));
    const off = rows.filter(x => !x.classList.contains('on'));
    return {
      on: on.map(x => ({ k: x.getAttribute('data-v947-end'), cls: x.className, txt: x.innerText.replace(/\s+/g, ' '), hint: !!x.querySelector('.v967-hint'), html: x.innerHTML })),
      off: off.map(x => x.getAttribute('data-v947-end')),
      offHints: off.every(x => !!x.querySelector('.v967-hint')),
      prog: { t: q.innerText, got: q.getAttribute('data-v967-got'), total: q.getAttribute('data-v967-total'), now: q.getAttribute('aria-valuenow'), w: q.querySelector('u').style.width },
      summary: det.querySelector('summary').innerText.replace(/\s+/g, ' '),
      conds: { family: V947B.E.family.cond, season: V947B.E.season.cond },
      again: V967.patchEndDex(dex) === dex, // 이미 패치된 html 은 두 번 패치하지 않는다
    };
  });
  assert.deepEqual(r.on.map(x => x.k).sort(), ['family', 'season']);
  for (const x of r.on) {
    assert.ok(/v947-ende on/.test(x.cls), x.k + ' on 클래스 그대로'); assert.equal(x.hint, false, x.k + ' 달성 칸엔 힌트 없음');
    assert.ok(x.txt.includes(r.conds[x.k]), x.k + ' 원래 cond 그대로: ' + x.txt);
  }
  assert.deepEqual(r.off.sort(), ['coach', 'comeback', 'quiet', 'unbeaten']);
  assert.equal(r.offHints, true, '잠긴 4칸엔 힌트');
  assert.equal(r.prog.t, '달성 2 / 6'); assert.equal(r.prog.got, '2'); assert.equal(r.prog.total, '6');
  assert.equal(r.prog.now, '2'); assert.equal(r.prog.w, '33%');
  assert.match(r.summary, /엔딩 6종.*2 \/ 6/);
  assert.equal(r.again, true, '멱등 — 두 번 패치해도 그대로');
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 귀인 · 노하우 4인 */
test('v9.67-3 귀인 도감: 잠긴 4인에 등장 조건 힌트 1줄 · 전수 0 / 4 바 · 전수한 귀인은 원래 내용 + 전수 1 / 4', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const read = () => {
      const box = document.createElement('div'); box.innerHTML = V947B.dexHTML();
      const det = box.querySelector('[data-v947-mentor-box="1"]');
      const rows = [...det.querySelectorAll('.v947-ende[data-v947-mentor]')];
      const q = det.querySelector('[data-v967-prog="mentor"]');
      return {
        rows: rows.map(x => ({ id: x.getAttribute('data-v947-mentor'), cls: x.className, badge: x.querySelector('b i').innerText, hint: (x.querySelector('.v967-hint') || {}).innerText || null,
          cond: (x.querySelector('.v967-hint') || { getAttribute: () => null }).getAttribute('data-v967-cond'), txt: x.innerText.replace(/\s+/g, ' ') })),
        prog: q && { t: q.innerText, got: q.getAttribute('data-v967-got'), total: q.getAttribute('data-v967-total'), now: q.getAttribute('aria-valuenow'), w: q.querySelector('u').style.width },
        summary: det.querySelector('summary').innerText.replace(/\s+/g, ' '),
        M: Object.assign({}, V967.MENTOR_HINTS)
      };
    };
    const before = read();
    S.v947 = S.v947 || {}; S.v947.know = { foot: 1 };
    const after = read();
    return { before, after, ep: ['mentor-foot', 'mentor-counter', 'mentor-rehab', 'mentor-pace'].map(id => !!V5_STORIES.find(e => e.id === id)) };
  });
  assert.deepEqual(r.before.rows.map(x => x.id), ['foot', 'counter', 'pace', 'rehab']);
  for (const x of r.before.rows) {
    assert.equal(x.badge, '미조우'); assert.ok(x.hint, x.id + ' 힌트');
    assert.ok(x.hint.includes('힌트 ' + r.before.M[x.id]), x.id + ' 힌트 문구: ' + x.hint);
    assert.ok(x.hint.includes('노하우 「'), x.id + ' 노하우 이름 유지');
    assert.ok(x.cond.includes('스토리 보드 에피소드에서 만난다'), x.id + ' 원래 문구 보존');
    assert.ok(x.hint.length <= 42, x.id + ' 1줄 (' + x.hint.length + '자)');
  }
  assert.equal(r.before.prog.t, '전수 0 / 4'); assert.equal(r.before.prog.got, '0'); assert.equal(r.before.prog.now, '0'); assert.equal(r.before.prog.w, '0%');
  assert.match(r.before.summary, /귀인 · 노하우.*0 \/ 4/);
  /* 스토리 에피소드 4인 그대로 존재 */
  assert.deepEqual(r.ep, [true, true, true, true]);
  /* 전수한 귀인: 원래 내용 유지 · 힌트 없음 */
  const foot = r.after.rows.find(x => x.id === 'foot');
  assert.ok(/v947-ende on/.test(foot.cls), 'on 클래스'); assert.equal(foot.badge, '전수'); assert.equal(foot.hint, null, '전수 칸엔 힌트 없음');
  assert.ok(foot.txt.includes('능력치 보너스를 받았다'), '원래 내용 유지: ' + foot.txt);
  assert.equal(r.after.rows.filter(x => x.hint).length, 3, '나머지 3칸은 힌트');
  assert.equal(r.after.prog.t, '전수 1 / 4'); assert.equal(r.after.prog.got, '1'); assert.equal(r.after.prog.now, '1'); assert.equal(r.after.prog.w, '25%');
  assert.match(r.after.summary, /귀인 · 노하우.*1 \/ 4/);
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 인연 도감 65명 */
test('v9.67-4 인연 도감: 잠긴 ??? 타일마다 「룰렛 등급 확률%」 1줄 힌트 · 수집 N / 65 바 · 얻은 타일은 원래 내용 유지 · 이름 누출 0', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    S.v933.owned = { 's-02': { n: 1, aff: 10, at: 0 }, 'd-01': { n: 1, aff: 10, at: 0 } };
    V933.openBond('dex'); V933.setFilter('all');
    const body = document.querySelector('.v933-bond');
    const tiles = [...body.querySelectorAll('[data-v933-dex]')];
    const own = tiles.filter(x => x.classList.contains('own'));
    const lock = tiles.filter(x => !x.classList.contains('own'));
    const L = V933.DATA.lovers.items;
    const pct = p0 => String(Math.round(p0 * 1000) / 10);
    return {
      n: tiles.length, ownN: own.length, lockN: lock.length,
      own: own.map(x => ({ id: x.dataset.v933Dex, txt: x.innerText.replace(/\s+/g, ' '), hint: !!x.querySelector('.v967-hint'), nm: x.querySelector('b').textContent })),
      lockOk: lock.every(x => {
        const l = L.find(i => i.id === x.dataset.v933Dex);
        const b = x.querySelector('b'), h = x.querySelector('.v967-hint');
        return b && b.textContent === '???' && h && h.innerText === '룰렛 ' + l.tier + '급 ' + pct(l.probability) + '%' && h.tagName === 'I' && x.querySelector('.v933-lock');
      }),
      sample: lock.slice(0, 3).map(x => x.querySelector('.v967-hint').innerText),
      clues: ['S급 0.4%', 'A급 0.5%', 'B급 1%', 'C급 1.4%', 'D급 1.8%', 'E급 2.3%', 'F급 2.8%'].every(t => body.innerText.includes(t)),
      aria: lock[0].getAttribute('aria-label'), dh: lock.every(x => x.querySelector('.v967-hint').getAttribute('data-v967-hint') === x.dataset.v933Dex),
      leak: L.filter(x => !S.v933.owned[x.id] && body.innerHTML.includes(x.name)).map(x => x.name),
      prog: (() => { const q = body.querySelector('[data-v967-prog="bond"]'); return q && { t: q.innerText, got: q.getAttribute('data-v967-got'), total: q.getAttribute('data-v967-total'), now: q.getAttribute('aria-valuenow'), max: q.getAttribute('aria-valuemax'), w: q.querySelector('u').style.width, aria: q.getAttribute('aria-label') }; })(),
      where: (() => { const q = body.querySelector('[data-v967-prog="bond"]'), f = body.querySelector('.v933-filter'); return q && f ? (f.nextElementSibling === q) : false; })(),
      counts: V933.counts('')
    };
  });
  assert.equal(r.n, 65); assert.equal(r.ownN, 2); assert.equal(r.lockN, 63); assert.deepEqual(r.counts, { own: 2, all: 65 });
  assert.deepEqual(r.own.map(x => x.id).sort(), ['d-01', 's-02']);
  assert.equal(r.own.some(x => x.hint), false, '얻은 타일엔 힌트 없음');
  assert.equal(r.own.find(x => x.id === 's-02').nm, '한설하', '얻은 타일은 원래 이름 그대로'); assert.ok(r.own.find(x => x.id === 's-02').txt.includes('한설하'), '얻은 타일 원래 이름 표시');
  assert.equal(r.lockOk, true, '잠긴 타일 63개: ??? 유지 · 자물쇠 유지 · 힌트 = 룰렛 등급 확률%');
  assert.deepEqual(r.sample, ['룰렛 S급 0.4%', '룰렛 S급 0.4%', '룰렛 S급 0.4%']);
  assert.equal(r.clues, true, '7등급 확률 문구 모두');
  assert.match(r.aria, /인연 룰렛 S급 0\.4%/);
  assert.equal(r.dh, true);
  assert.deepEqual(r.leak, [], '잠긴 인연 이름 누출 0');
  assert.ok(r.prog, '진행률 바 있음'); assert.ok(r.where, '필터 바로 아래');
  assert.equal(r.prog.t, '수집 2 / 65'); assert.equal(r.prog.got, '2'); assert.equal(r.prog.total, '65');
  assert.equal(r.prog.now, '2'); assert.equal(r.prog.max, '65'); assert.equal(r.prog.w, '3%');
  assert.match(r.prog.aria, /2 \/ 65/);
  clean(g);
});

/* ---------------------------------------------------------------------- 5. 실제 화면 — 스토리 보드 · 인연 도감 */
test('v9.67-5 실제 화면: 스토리 보드 엔딩 도감 · 귀인 도감과 인연 도감 도감 탭에서 힌트·진행률이 그려지고 원래 조작은 그대로', async t => {
  const g = await boot(t), p = g.page;
  /* 스토리 보드 */
  await p.evaluate(() => { V946.open(); });
  await p.waitForTimeout(300);
  const board = await p.evaluate(() => {
    const dets = [...document.querySelectorAll('details.v947-dex')]; dets.forEach(d => { d.open = true; });
    const e = document.querySelector('[data-v947-dex="1"]'), m = document.querySelector('[data-v947-mentor-box="1"]');
    const eh = [...e.querySelectorAll('.v967-hint')], mh = [...m.querySelectorAll('.v967-hint')];
    return {
      dets: dets.length, eh: eh.length, mh: mh.length,
      ehText: eh.map(x => x.innerText), mhText: mh.map(x => x.innerText),
      prog: [...document.querySelectorAll('.v947-dex .v967-prog')].map(x => ({ t: x.innerText, w: x.getBoundingClientRect().width, h: x.getBoundingClientRect().height, vis: getComputedStyle(x).display })),
      tab: document.querySelector('[data-v946="1"]') ? 'ok' : 'none',
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  assert.equal(board.dets, 2, '엔딩 · 귀인 도감 둘 다 그대로');
  assert.equal(board.eh, 6, '실제 보드에 엔딩 힌트 6줄'); assert.equal(board.mh, 4, '귀인 힌트 4줄');
  assert.ok(board.ehText.every(x => x.startsWith('힌트 · '))); assert.ok(board.ehText.some(x => x.includes('세계 방어 4회↑')));
  assert.ok(board.mhText.every(x => x.includes('힌트 ')));
  assert.deepEqual(board.prog.map(x => x.t), ['달성 0 / 6', '전수 0 / 4']);
  assert.ok(board.prog.every(x => x.w > 150 && x.h >= 18 && x.vis !== 'none'), '보드에서 바가 보인다');
  assert.equal(board.overflow, 0, '보드 가로 넘침 0');
  await p.evaluate(() => { try { UI.closeSheet(); } catch (e) { } closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await p.waitForTimeout(250);

  /* 인연 도감 */
  await p.evaluate(() => { V933.openBond('dex'); });
  await p.waitForTimeout(350);
  const bond = await p.evaluate(() => {
    const body = document.querySelector('.v933-bond');
    const hints = [...body.querySelectorAll('.v933-dx:not(.own) .v967-hint')];
    const prog = body.querySelector('[data-v967-prog="bond"]');
    return { hints: hints.length, visible: hints.filter(h => { const r = h.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(h).visibility !== 'hidden'; }).length,
      sample: hints[0] && hints[0].innerText, prog: prog && prog.innerText, progW: prog && prog.getBoundingClientRect().width,
      tabs: [...body.querySelectorAll('[data-v933-btab]')].map(b => b.innerText.replace(/\s+/g, ' ')),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, scene: body.scrollWidth - body.clientWidth };
  });
  assert.equal(bond.hints, 65, '잠긴 65 타일 전부 힌트'); assert.equal(bond.visible, 65);
  assert.equal(bond.sample, '룰렛 S급 0.4%'); assert.equal(bond.prog, '수집 0 / 65'); assert.ok(bond.progW > 150);
  assert.match(bond.tabs.join(' '), /도감 0 \/ 65/, '도감 탭 카운터 그대로');
  assert.equal(bond.overflow, 0, '인연 도감 가로 넘침 0'); assert.equal(bond.scene, 0, '장면 가로 넘침 0');

  /* 다른 탭(룰렛)은 그대로 — 힌트 없음 */
  await p.evaluate(() => { V933.setBond('wheel'); });
  await p.waitForTimeout(250);
  const wheel = await p.evaluate(() => ({ wheel: !!document.querySelector('#v933wheel'), hints: document.querySelectorAll('.v933-bond .v967-hint').length, prog: document.querySelectorAll('.v933-bond .v967-prog').length }));
  assert.equal(wheel.wheel, true, '룰렛 판 그대로'); assert.equal(wheel.hints, 0); assert.equal(wheel.prog, 0);
  /* 다시 도감 → 필터도 그대로 동작 */
  await p.click('[data-v933-btab="dex"]').catch(() => { });
  await p.evaluate(() => { V933.setBond('dex'); V933.setFilter('B'); });
  await p.waitForTimeout(250);
  const filt = await p.evaluate(() => ({ n: document.querySelectorAll('[data-v933-dex]').length, hints: document.querySelectorAll('.v933-dx:not(.own) .v967-hint').length, prog: (document.querySelector('[data-v967-prog="bond"]') || {}).innerText }));
  assert.equal(filt.n, 10, 'B 필터 10명'); assert.equal(filt.hints, 10); assert.equal(filt.prog, '수집 0 / 65', '필터를 바꿔도 전체 수집 카운터');
  clean(g);
});

/* ---------------------------------------------------------------------- 6. 레이아웃 390 / 320 / 430 */
test('v9.67-6 레이아웃: 390/320/430 에서 힌트 1줄 · 글자 잘림 0 · 넘침 0 · 겹침 0 (엔딩 · 귀인 · 인연)', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { V946.open(); });
  await p.waitForTimeout(300);
  const hit = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  for (const w of [390, 320, 430]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(220);
    const q = await p.evaluate(() => {
      const dets = [...document.querySelectorAll('details.v947-dex')]; dets.forEach(d => { d.open = true; });
      const hints = [...document.querySelectorAll('.v947-dex .v967-hint')].map(h => {
        const r = h.getBoundingClientRect(), row = h.parentElement.getBoundingClientRect(), sw = h.scrollWidth, cw = h.clientWidth;
        return { t: h.innerText, sw, cw, h: r.height, lines: h.getClientRects().length, l: r.left, r: r.right, t0: r.top, b: r.bottom, rowL: row.left, rowR: row.right, rowT: row.top, rowB: row.bottom };
      });
      const progs = [...document.querySelectorAll('.v947-dex .v967-prog')].map(x => {
        const r = x.getBoundingClientRect(), list = x.parentElement, firstRow = x.nextElementSibling.getBoundingClientRect();
        return { t: x.innerText, left: r.left, right: r.right, top: r.top, bottom: r.bottom, sw: x.scrollWidth, cw: x.clientWidth,
          firstRowTop: firstRow.top, firstRowRect: firstRow.toJSON(), listL: list.getBoundingClientRect().left, listR: list.getBoundingClientRect().right };
      });
      return { hints, progs, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    });
    assert.ok(q.sw <= q.cw, w + 'px 가로 넘침 0: ' + q.sw + '/' + q.cw);
    assert.equal(q.hints.length, 10, w + 'px 힌트 10줄');
    for (const h of q.hints) {
      assert.ok(h.sw <= h.cw + 1, w + 'px 글자 잘림 0: ' + h.t);
      assert.ok(h.lines === 1 && h.h <= 16, w + 'px 1줄 유지(' + h.lines + '줄 · ' + h.h + 'px): ' + h.t);
      assert.ok(h.l >= h.rowL - 0.5 && h.r <= h.rowR + 0.5 && h.b <= h.rowB + 0.5 && h.t0 >= h.rowT, w + 'px 힌트가 줄 안에: ' + h.t);
    }
    assert.equal(q.progs.length, 2);
    for (const x of q.progs) {
      assert.ok(x.sw <= x.cw + 1, w + 'px 진행률 잘림 0: ' + x.t);
      assert.ok(x.left >= x.listL && x.right <= x.listR, w + 'px 진행률 목록 안');
      assert.ok(hit(x, x.firstRowRect) === 0 && x.bottom <= x.firstRowTop + 0.5, w + 'px 진행률-첫 줄 겹침 0: ' + x.t + ' ' + x.bottom + ' vs ' + x.firstRowTop);
    }
  }
  /* 인연 도감 3폭 */
  await p.evaluate(() => { try { UI.closeSheet(); } catch (e) { } closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await p.waitForTimeout(200);
  await p.evaluate(() => { V933.openBond('dex'); });
  await p.waitForTimeout(350);
  for (const w of [390, 320, 430]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(250);
    const q = await p.evaluate(() => {
      const body = document.querySelector('.v933-bond');
      const hs = [...body.querySelectorAll('.v933-dx:not(.own) .v967-hint')].map(h => {
        const r = h.getBoundingClientRect(), tile = h.parentElement.getBoundingClientRect();
        return { t: h.innerText, sw: h.scrollWidth, cw: h.clientWidth, h: r.height, lines: h.getClientRects().length, l: r.left, r: r.right, tl: tile.left, tr: tile.right, tb: tile.bottom, b: r.bottom };
      });
      const prog = body.querySelector('[data-v967-prog="bond"]').getBoundingClientRect();
      const filter = body.querySelector('.v933-filter').getBoundingClientRect();
      const sec = body.querySelector('.v933-sec').getBoundingClientRect();
      return { hs, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sceneSw: body.scrollWidth, sceneCw: body.clientWidth,
        prog: { t0: prog.top, b: prog.bottom, l: prog.left, r: prog.right, w: prog.width }, filterB: filter.bottom, secT: sec.top, sceneL: body.getBoundingClientRect().left, sceneR: body.getBoundingClientRect().right };
    });
    assert.ok(q.sw <= q.cw, w + 'px 인연 가로 넘침 0'); assert.ok(q.sceneSw <= q.sceneCw, w + 'px 장면 넘침 0');
    assert.equal(q.hs.length, 65);
    for (const h of q.hs) {
      assert.ok(h.sw <= h.cw + 1, w + 'px 타일 힌트 잘림 0: ' + h.t + ' ' + h.sw + '/' + h.cw);
      assert.ok(h.lines === 1 && h.h <= 14, w + 'px 타일 힌트 1줄: ' + h.t + ' ' + h.lines + '줄 ' + h.h + 'px');
      assert.ok(h.l >= h.tl - 0.5 && h.r <= h.tr + 0.5, w + 'px 타일 안: ' + h.t);
    }
    assert.ok(q.prog.w <= (q.sceneR - q.sceneL) && q.prog.l >= q.sceneL - 0.5 && q.prog.r <= q.sceneR + 0.5, w + 'px 진행률 화면 안');
    assert.ok(q.prog.t0 >= q.filterB - 0.5, w + 'px 필터 아래'); assert.ok(q.prog.b <= q.secT + 0.5, w + 'px 첫 등급 위');
  }
  clean(g);
});
