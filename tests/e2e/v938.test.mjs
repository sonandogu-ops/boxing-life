// v9.38 — 첫인상: 출생 화면 · 내 선수 만들기 · 3스텝 안내 · CH.1~4 컷신 · 용어 풀이 · 히든 특성
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, createCharacter, birthStep, completeCreate, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn) {
  const g = await openGame(phone);
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
/** v9.9 부터 새 화면이 뜬 직후 0.6초는 손가락 입력을 받지 않는다 */
const unlock = p => p.waitForTimeout(750);
/** 만들기 카드까지 — v9.48: '시작하기' → 곧바로 내 선수 만들기(1/9) 카드 (출생 화면은 문항 뒤 8/9) */
async function toCard(p) { await p.click('text=시작하기'); await p.waitForTimeout(400); await p.waitForSelector('[data-v938-ob]'); await unlock(p); }
/** 문항 4개까지 답해 첫 출발(결과) 화면으로 */
async function toBirth(p) {
  await p.click('text=시작하기'); await p.waitForTimeout(400);
  for (const oc of ['UI.saveName()', 'UI.createLookDone()', "UI.pickTrait('complete')", 'UI.traitDone()', 'UI.pickAnswer(0)', 'UI.pickAnswer(0)', 'UI.pickAnswer(0)', 'UI.pickAnswer(0)']) {
    await p.waitForTimeout(300); assert.ok(await press(p, oc), '생성 단계 버튼: ' + oc);
  }
  await p.waitForTimeout(350);
}
const fits = (p, sel) => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });

test('블록: V937 바로 뒤 · 원본 파일과 같다 · 외부주소/저장소/캔버스 없음', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V937E -->\s*<!-- V938S -->/);
  assert.equal(s.split('<!-- V938S -->').length, 2);
  const b = s.slice(s.indexOf('<!-- V938S -->'), s.indexOf('<!-- V938E -->'));
  assert.ok(b.includes(readFileSync('tools/v938.css', 'utf8')) && b.includes(readFileSync('tools/v938.js', 'utf8')), '임베드가 최신');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
});

test('① 첫 출발(8/9) 결과 화면: 우드 톤 · 문항 답으로 정해진 집안 · 상세는 접힌다 (v9.48 순서)', async () => {
  await withGame(async p => {
    await toBirth(p);
    await p.evaluate(() => UI.birthDirect('KOR', '목포', 1)); await p.waitForTimeout(150);
    const a = await p.evaluate(() => ({ head: document.querySelector('.bp-kick b').textContent, sub: document.querySelector('.bp-kick span').textContent, txt: document.querySelector('.bp-wrap').innerText, card: document.querySelector('.bp-card').innerText,
      bg: getComputedStyle(document.querySelector('.bp-wrap')).backgroundImage, open: document.querySelector('[data-v938-more]').open, org: document.querySelectorAll('[data-v937-origin]').length, all: document.querySelector('.bp-wrap').textContent,
      dots: document.querySelectorAll('.bp-wrap .v948-prog i').length, on: document.querySelectorAll('.bp-wrap .v948-prog i.on').length, orgDetails: document.querySelector('.v948-org').open, res: document.querySelector('[data-v948-res]').innerText }));
    assert.equal(a.head, '첫 출발'); assert.match(a.sub, /8 \/ 9/);
    assert.deepEqual([a.dots, a.on], [9, 8], '진행 바 9칸 중 8칸');
    assert.equal(a.orgDetails, false, '집안 직접 고르기는 접힘');
    assert.match(a.res, /직접 고른 집안[\s\S]*흙수저/, '문항 답(금수저)과 다른 분위를 지정하면 직접 고른 집안');
    assert.doesNotMatch(a.txt, /BIRTH LOTTERY|120개국|초기 자금|월 용돈|UN World/);
    assert.match(a.card, /반지하 월세/); assert.equal(a.org, 3); assert.equal(a.open, false);
    assert.match(a.bg, /rgb\(74, 45, 24\)/, '우드 #4a2d18');
    assert.match(a.all, /초기 자금/, '값은 DOM 에 남는다');
    assert.ok(await fits(p, '[onclick="UI.birthStart()"]'), '시작 버튼이 첫 화면 안');
    await unlock(p); await p.click('[data-v938-more] summary');
    assert.match(await p.innerText('.bp-wrap'), /출생 시각[\s\S]*초기 자금[\s\S]*월 용돈[\s\S]*120개국 중[\s\S]*UN World/);
    await p.click('.v948-org summary'); await p.waitForTimeout(150);
    await p.click('[data-v937-origin="gold"]'); await p.waitForTimeout(150);
    assert.match(await p.innerText('.bp-card'), /오피스텔 전세/);
    assert.match(await p.innerText('[data-v948-res]'), /네 답으로 정한 집안[\s\S]*금수저/);
    assert.equal(await p.$eval('[data-v938-more]', e => e.open), true, '다시 그려도 펼친 채');
  });
});

test('② 내 선수 만들기: 빈칸은 막고 8자까지 · 프로필/방식이 실제로 반영된다', async () => {
  await withGame(async p => {
    await toCard(p);
    assert.ok(await fits(p, '.v938-ob'), '한 화면에 다 들어온다');
    assert.doesNotMatch(await p.innerText('#app'), /히든|송곳|네온/, '히든 특성을 미리 알리지 않는다');
    const w = await p.evaluate(() => ({ h: [...document.querySelectorAll('.v938-ob h4')].map(e => e.textContent), al: document.querySelector('.v938-avs').getAttribute('aria-label'), alt: document.querySelector('#v938face').alt, all: document.querySelector('.v938-ob').innerText }));
    assert.deepEqual(w.h, ['프로필', '싸우는 방식']); assert.equal(w.al, '프로필'); assert.equal(w.alt, '고른 프로필'); assert.doesNotMatch(w.all, /얼굴/);
    await p.fill('#nameInput', '   '); await p.click('.v938-go');
    assert.equal(await p.evaluate(() => G2.create.step), 0); assert.match(await p.innerText('#v938err'), /이름을/);
    await p.click('[data-v938-dice]'); assert.match(await p.inputValue('#nameInput'), /^[가-힣]{2,8}$/);
    await p.fill('#nameInput', '가나다라마바사아자차'); assert.equal((await p.inputValue('#nameInput')).length, 8);
    assert.equal(await p.evaluate(() => V938.cleanName('<b>"가"</b>나다라마바사아자')), 'b가/b나다라마');
    assert.equal(await p.locator('[data-v938-av]').count(), 6);
    await p.fill('#nameInput', '번개'); await p.click('[data-v938-av="base-06-tanned"]'); await p.click('[data-v938-style="out"]');
    assert.match(await p.getAttribute('#v938face', 'src'), /base-06-tanned/); assert.match(await p.innerText('#v938mono'), /안 맞고/);
    await completeCreate(p);
    const r = await p.evaluate(() => ({ n: S.name, av: S.v933.avatarId, st: S.v938.style, hud: document.querySelector('.v933-hud .av img').getAttribute('src'), call: V938.call(), t: V933.talkLog()[0].t }));
    assert.equal(r.n, '번개'); assert.equal(r.av, 'base-06-tanned'); assert.equal(r.st, 'out'); assert.match(r.hud, /base-06-tanned/);
    assert.equal(r.call, '번개야'); assert.match(r.t, /번개야.*거리 싸움/);
  });
});

test('② 커스텀: 만들기 화면에서 외형 편집기를 열고, 닫으면 이름·프로필·방식·출생지가 그대로다', async () => {
  await withGame(async p => {
    await toCard(p);
    await p.fill('#nameInput', '번개'); await p.click('[data-v938-av="base-06-tanned"]'); await p.click('[data-v938-style="out"]');
    const state = () => p.evaluate(() => ({ n: document.querySelector('#nameInput').value, av: document.querySelector('[data-v938-av].on').dataset.v938Av, st: document.querySelector('[data-v938-style].on').dataset.v938Style, face: document.querySelector('#v938face').src, birth: JSON.stringify(G2.create.birth), step: G2.create.step }));
    const was = await state(), look = () => p.evaluate(() => ({ ...G2.create.look, h: G2.create.body.height })), l0 = await look();
    const b = await p.$eval('[data-v938-custom]', e => { const r = e.getBoundingClientRect(); return [e.innerText.trim(), r.height, r.right <= innerWidth]; }); assert.deepEqual(b, ['커스텀', 44, true]);
    const turn = async () => { await p.click('[data-v938-custom]'); await p.waitForSelector('.v938-look .polaroid'); await unlock(p); for (const k of ['hair', 'skin', 'height']) await p.click(`.v938-look [onclick="UI.lookPart('${k}',1)"]`); };
    await turn();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.v938-look button')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })), '가로로 넘치지 않는다');
    await p.click('[data-v938-look="cancel"]'); assert.equal(await p.$('.v938-look'), null); assert.deepEqual(await look(), l0, '되돌리기'); assert.deepEqual(await state(), was); await unlock(p);
    await turn(); const l1 = await look(); assert.notEqual(l1.hair, l0.hair); assert.notEqual(l1.skin, l0.skin); assert.equal(l1.h, l0.h + 2);
    await p.click('[data-v938-look="ok"]'); assert.equal(await p.$('.v938-look'), null); assert.deepEqual(await look(), l1); assert.deepEqual(await state(), was);
    await unlock(p); await completeCreate(p);
    assert.deepEqual(await p.evaluate(() => [S.name, S.v938.style, S.v933.avatarId, S.look.hair, S.look.skin, S.body.height]), ['번개', 'out', 'base-06-tanned', l1.hair, l1.skin, l1.h]);
  });
});

test('② 방식마다 시작 능력치가 다르고, 올라운더는 훈련 효율이 높다', async () => {
  await withGame(async p => {
    const got = {};
    for (const k of ['inf', 'out', 'all']) {
      await p.evaluate(() => { S = null; localStorage.clear(); }); await p.goto(p.url().split('#')[0], { waitUntil: 'networkidle' });
      await toCard(p); await p.click(`[data-v938-style="${k}"]`); await completeCreate(p);
      got[k] = await p.evaluate(() => { const st = { ...S.stats }, m = trainMulFor(S), was = S.v938.style; S.v938.style = 'inf'; const base = trainMulFor(S); S.v938.style = was; return { ...st, tm: m / base }; });
    }
    assert.ok(got.inf.pow - got.out.pow > 2.9 && got.inf.sta - got.out.sta > 1.9, JSON.stringify(got));
    assert.ok(got.out.spd - got.inf.spd > 2.9 && got.out.def - got.inf.def > 1.9);
    assert.ok(Math.abs(got.all.tec - got.inf.tec - 1) < .05); assert.ok(Math.abs(got.all.tm - 1.01) < 1e-6);
  });
});

test('③ 3스텝 안내: 비춘 단추는 그대로 눌리고, 건너뛰면 다시 안 뜬다', async () => {
  await withGame(async p => {
    await createCharacter(p, { keepIntro: true });
    await p.waitForSelector('[data-v938-tut="1"]'); await unlock(p);
    const at = sel => p.evaluate(s => { const h = document.querySelector('.v938-tut .hole').getBoundingClientRect(), t = document.querySelector(s).getBoundingClientRect(); return h.left <= t.left && h.right >= t.right && h.top <= t.top && h.bottom >= t.bottom; }, sel);
    assert.ok(await at('#btnTrain')); assert.match(await p.innerText('.v938-tut'), /건너뛰기/);
    await p.click('#btnTrain'); await p.waitForTimeout(500);                 // 실제 클릭이 통과한다
    assert.equal(await p.evaluate(() => V7.stack.length), 1, '훈련 화면이 열렸다'); assert.equal(await p.locator('.v938-tut').count(), 0);
    await p.evaluate(() => v7Back()); await p.waitForSelector('[data-v938-tut="2"]');
    assert.ok(await at('.v931-resbar')); await press(p, 'UI.v938TutNext()');
    await p.waitForSelector('[data-v938-tut="3"]'); assert.ok(await at('#v932task')); assert.ok(await at('#btnTrain'));
    assert.equal(await p.evaluate(() => S.v938.tutDone), false);
    await press(p, 'UI.v938TutNext()');
    assert.equal(await p.evaluate(() => S.v938.tutDone), true);
    await p.waitForSelector('[data-v938-cut="interview"]');
  });
  await withGame(async p => {
    await createCharacter(p, { keepIntro: true }); await p.waitForSelector('[data-v938-tut="1"]'); await unlock(p);
    await p.click('.v938-tut .skip'); await p.waitForTimeout(100);
    assert.equal(await p.evaluate(() => S.v938.tutDone), true); assert.equal(await p.locator('.v938-tut').count(), 0);
    await p.waitForSelector('[data-v938-cut="interview"]'); await p.evaluate(() => { UI.v938Cut(2); UI.v938CutEnd(); renderHome(); }); await p.waitForTimeout(600);
    assert.equal(await p.locator('.v938-tut').count(), 0);
  });
});

test('④ 컷신 아홉 장면(v9.47a 거울 앞 섀도복싱 2택 추가): 선택이 값을 바꾸고 보상은 한 번 · 다시 보기는 읽기만', async () => {
  await withGame(async p => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const base = JSON.stringify(S), out = {};
      for (const id in V938.CUTS) {
        const c = V938.CUTS[id]; out[id] = { ch: c.ch, n: c.opts.length, a: c.act.length, pick: c.act.includes('pick'), re: c.opts.map(o => o.re.length), out: (c.out || []).length, d: [] };
        for (let i = 0; i < c.opts.length; i++) {
          S = JSON.parse(base); S.v938.cut = {}; S.trust = 20; S.motiv = 40; S.fatigue = 30; closeSheet();
          const snap = () => JSON.stringify([S.money, S.trust, S.motiv, S.fatigue, S.stats, S.fans, S.permission, S.lied]);
          const b = snap(); V938.openCut(id, 'lobby'); const ok = UI.v938Cut(i), a = snap(), again = UI.v938Cut(i), reopen = V938.openCut(id, 'lobby');
          /* v9.46b — 반응 턴을 탭으로 넘겨 마지막 칩까지 */
          let g = 0; while (!document.querySelector('[data-v938-chips]') && g++ < 40) UI.v938CutNext();
          const chips = document.querySelectorAll('[data-v938-chips] i').length;
          UI.v938CutEnd(); V938.openCut(id, 'replay'); const btn = document.querySelectorAll('[data-v938-opt]').length, txt = OV.innerText; UI.v938Cut(0); const same = snap() === a;
          UI.v938CutEnd(); closeSheet();
          out[id].d.push({ ok, changed: a !== b, again, reopen, btn, same, chips, shown: txt.includes(c.opts[i].t), perm: S.permission });
        }
      }
      S = JSON.parse(base); return out;
    });
    assert.equal(Object.keys(r).length, 9, '기존 8편 + v9.47a 1-3 거울 앞 섀도복싱');
    assert.deepEqual([...new Set(Object.values(r).map(x => x.ch))].sort(), [0, 1, 2, 3], 'CH.1~4 모두');
    assert.equal(r.shadow.n, 2, '섀도복싱은 2택'); assert.equal(r.shadow.ch, 0);
    for (const [id, c] of Object.entries(r)) {
      assert.equal(c.n, id === 'shadow' ? 2 : 3); assert.equal(c.pick, true, id + ' pick'); assert.ok(c.a - 1 >= 5, id + ' 인트로 턴');
      assert.ok(c.re.every(x => x >= 3 && x <= 5), id + ' 반응 3~5턴 ' + c.re.join());
      for (const d of c.d) assert.ok(d.ok && d.changed && !d.again && !d.reopen && d.btn === 0 && d.same && d.shown && d.chips > 0, id + JSON.stringify(d));
    }
    assert.deepEqual(r.permit.d.map(d => !!d.perm), [true, true, false], '허락 컷: 몰래 준비하면 허락은 없다');
  });
});

test('④ 허락 컷은 저녁 식탁 사건을 대신하고, 이미 허락받았으면 나오지 않는다', async () => {
  await withGame(async p => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const setup = () => { S.months = 5; S.seasonNo = 2; S.ev = { firstSpar: true }; S.v938.cut = { interview: 3, glove: 3 }; S.permission = false; S.trainCount = { road: 12 }; S.flags.v93Last = 1; S.fights = []; };
      setup(); const a = v93PickMonthStory(true);
      G2.queue = [{ type: 'story', id: a }]; nextQueue(); const open = !!document.querySelector('[data-v938-cut="permit"]');
      UI.v938Cut(1); const st = { perm: S.permission, dinner: S.ev.dinner, card: !!cards()['parent-yes'], when: S.flags.permitWhen }; UI.v938CutEnd();
      S.months = 6; const next = v93PickMonthStory(true);
      setup(); S.permission = true; const b = v93PickMonthStory(true), mark = S.v938.cut.permit;
      return { a, open, st, next, b, mark, gone: V938.openCut('permit', 'lobby'), consent: EVENTS.find(e => e.id === 'consent').cond() };
    });
    assert.equal(r.a, 'v938:permit'); assert.ok(r.open && r.st.perm && r.st.dinner && r.st.card && r.st.when);
    assert.equal(r.next, 'v938:stamp', '다음 달엔 도장 찍힌 종이를 들고 간다');
    assert.notEqual(r.b, 'v938:permit'); assert.equal(r.mark, -1); assert.equal(r.gone, false); assert.equal(r.consent, false);
    await p.evaluate(() => { closeSheet(); S.v938.cut = { interview: 1 }; UI.v93Chapters(); }); await unlock(p);
    assert.equal(await p.locator('[data-v938-replay]').count(), 1);
    await p.click('[data-v938-replay="interview"]'); assert.match(await p.innerText('.v938-cut'), /내 대답[\s\S]*당당하게 말하기/);
  });
});

test('⑤ 용어 풀이: 물음표만 열고 닫고, 원래 단추는 그대로', async () => {
  await withGame(async p => {
    await createCharacter(p); await p.waitForTimeout(700);
    const keys = await p.$$eval('.v7-lobby [data-v938-tip]', es => es.map(e => e.dataset.v938Tip));
    for (const k of ['ap', 'ovr', 'job']) assert.ok(keys.includes(k), keys.join());
    assert.ok(keys.includes('permit') || keys.includes('weigh'));
    await p.click('[data-v938-tip="ap"]'); assert.match(await p.innerText('.v938-pop'), /AP — 한 달에 5칸/); assert.equal(await p.evaluate(() => OV.innerHTML), '', 'AP 안내 시트는 열리지 않는다');
    await p.click('[data-v938-tip="ap"]'); assert.equal(await p.locator('.v938-pop').count(), 0, '다시 누르면 닫힌다');
    await p.click('[data-v938-tip="ovr"]'); assert.match(await p.innerText('.v938-pop'), /OVR/); assert.equal(await p.evaluate(() => V7.stack.length), 0);
    await p.mouse.click(60, 480); assert.equal(await p.locator('.v938-pop').count(), 0, '바깥을 누르면 닫힌다');
    await p.click('.v7-k.ap', { position: { x: 10, y: 12 } }); assert.notEqual(await p.evaluate(() => OV.innerHTML), '', 'AP 칩 본체는 원래 시트를 연다');
    await p.evaluate(() => { closeSheet(); S.permission = true; renderHome(); }); await p.waitForTimeout(300);
    await p.click('[data-v938-tip="weigh"]'); assert.match(await p.innerText('.v938-pop'), /계체 OK/);
    await p.evaluate(() => { closeSheet(); UI.go('room'); }); await p.waitForTimeout(500);
    await p.locator('[data-v938-tip="living"]').click(); assert.match(await p.innerText('.v938-pop'), /살림 Lv/);
  });
});

test('⑦ 히든 특성: 출발 지역이 하나를 정하고, 한 번만 드러나고, 효과가 실제로 붙는다', async () => {
  await withGame(async p => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const base = JSON.stringify(S), out = {};
      out.map = [['KOR', '목포'], ['KOR', '부산'], ['KOR', '인천'], ['KOR', '서울'], ['JPN', '도쿄']].map(x => V938.regionOf({ cc: x[0], city: x[1] }));
      const eff = () => { const e = effStats(); S.promoter = { sponsor: 100000, purse: 100 }; const sp = V937.extraIncome().sponsor; S.promoter = null; return { tm: trainMulFor(S), spd: e.spd, sta: e.sta, def: e.def, fame: fameOf(S), sp }; };
      const month = () => { S.fans = 0; S.fatigue = 50; S.money = 100000; V937.month(); return { fans: S.fans, fat: S.fatigue }; };
      for (const from of ['local', 'metro', 'capital', 'seoul']) {
        S = JSON.parse(base); S.v938.from = from; S.v938.hidden = null;
        const lock = V933.passives()[0], b = eff(), mb = month(), ok = V938.unlock('cut'), again = V938.unlock('mitt'), a = eff(), ma = month(), pop = document.querySelector('.v938-hid').innerText;
        out[from] = { lock: lock.nm + lock.on, id: S.v938.hidden.id, ok, again, b, a, mb, ma, pop, nm: V933.passives()[0].nm };
      }
      /* 이사해도 자격은 그대로 */
      S = JSON.parse(base); S.v938.from = 'local'; S.v938.hidden = null; S.v937.home = { tier: 1, region: 'seoul', kind: '월세', own: 1, rent: 1, paid: 0, at: 0 }; S.house = 1; V938.unlock('x'); out.moved = S.v938.hidden.id;
      /* 서울 집에서는 네온의 박자가 절반만 겹친다 */
      S.v938.hidden = { id: 'neon' }; out.half = V938.fx();
      /* 첫 수도권 이사 지원금 한 번 */
      S = JSON.parse(base); S.v938.from = 'local'; S.v938.hidden = { id: 'awl', at: 0 }; S.money = 1e7;
      let m = S.money; V937.sign(1, 'capital'); out.sub1 = S.money - m; m = S.money; V937.sign(1, 'seoul'); out.sub2 = S.money - m;
      S = JSON.parse(base); closeSheet(); return out;
    });
    assert.deepEqual(r.map, ['local', 'metro', 'capital', 'seoul', 'local']);
    for (const k of ['local', 'metro']) assert.equal(r[k].id, 'awl'); for (const k of ['capital', 'seoul']) assert.equal(r[k].id, 'neon');
    for (const k of ['local', 'metro', 'capital', 'seoul']) { assert.equal(r[k].lock, '???false'); assert.ok(r[k].ok && !r[k].again); assert.match(r[k].pop, /히든 특성 발견!/); }
    const A = r.local, B = r.seoul;
    assert.ok(A.a.tm / A.b.tm >= 1.04 && A.a.tm / A.b.tm < 1.046 && A.a.sta - A.b.sta === 2 && A.a.fame - A.b.fame === 2 && A.a.sp - A.b.sp === 5000 && A.mb.fat - A.ma.fat === 2, JSON.stringify(A));
    assert.ok(B.a.tm / B.b.tm < 1.006 && B.a.spd - B.b.spd === 1 && B.a.def - B.b.def === 1 && B.a.fame - B.b.fame === 3 && B.a.sp - B.b.sp === 6000 && B.ma.fans - B.mb.fans === 3, JSON.stringify(B));
    assert.equal(r.moved, 'awl'); assert.equal(r.half.fans, 1); assert.equal(r.half.sponsor, 3); assert.equal(r.sub1, 150000); assert.equal(r.sub2, 0);
  });
});

test('⑦ 드러나는 길: 컷 선택 · 미트 목표 · 첫 스파링 · 석 달 훈련, 그리고 금색 배지', async () => {
  await withGame(async p => {
    await createCharacter(p, { birth: { city: '서울' } });
    assert.equal(await p.evaluate(() => S.v937.home.region), 'seoul', '새 인생의 부모님 집은 출발 지역에 있다');
    await p.evaluate(() => V933.openAbil()); await p.waitForTimeout(400);
    assert.equal(await p.locator('[data-v938-badge="locked"]').count(), 1);
    const r = await p.evaluate(async () => {
      v7CloseAllScenes(); const base = JSON.stringify(S), out = {};
      const run = (from, f) => { S = JSON.parse(base); S.v938.from = from; S.v938.cut = {}; S.v938.hidden = null; closeSheet(); f(); return S.v938.hidden && S.v938.hidden.why; };
      const cut = i => () => { V938.openCut('interview', 'lobby'); UI.v938Cut(i); };
      out.a0 = run('local', cut(0)); out.a1 = run('local', cut(1)); out.b0 = run('seoul', cut(0)); out.b1 = run('seoul', cut(1));
      const spar = i => () => { showEvent('firstSpar'); UI.chooseV5(i); }; out.s0 = run('local', spar(0)); out.s1 = run('local', spar(1)); out.s2 = run('seoul', spar(0));
      const mitt = sc => () => { const was = V934.last; V934.last = { score: sc, goal: 2650 }; try { V933.finishRhythm('bag', 5, 5, 5, false); } finally { V934.last = was; } }; out.m0 = run('capital', mitt(100)); out.m1 = run('capital', mitt(9999));
      /* 석 달 훈련 — endMonth 는 연타를 막으므로 사이를 띄운다 */
      const drill = async n => { S = JSON.parse(base); S.v938.from = 'metro'; S.v938.hidden = null; for (let i = 0; i < n; i++) { S.trainCount.road = (S.trainCount.road || 0) + 2; S.ap = 0; G2.queue = []; endMonth(); closeSheet(); await new Promise(r => setTimeout(r, 1200)); } return S.v938.hidden && S.v938.hidden.why; };
      out.t2 = await drill(2); out.t3 = await drill(3);
      S = JSON.parse(base); S.v938.hidden = null; V938.unlock('cut'); closeSheet(); renderHome(); V933.openAbil(); return out;
    });
    assert.deepEqual(r, { a0: 'cut', a1: null, b0: null, b1: 'cut', s0: 'spar', s1: null, s2: null, m0: null, m1: 'mitt', t2: null, t3: 'streak' });
    await p.waitForTimeout(300);
    assert.match(await p.innerText('[data-v938-badge="neon"]'), /네온의 박자[\s\S]*스폰서[\s\S]*출발해/);
  });
});

test('기존 세이브: 만들기 · 안내 · 첫 면담이 다시 뜨지 않고, 이름만 고친다. 특성도 조용히 시작한다', async () => {
  await withGame(async p => {
    await createCharacter(p);
    await p.evaluate(() => { delete S.v938; S.months = 9; S.permission = true; S.v937.home.region = 'local'; save(); });
    await p.reload({ waitUntil: 'networkidle' });
    await p.evaluate(() => { if (!document.querySelector('.v7-lobby')) { S = S || loadSave(); G2.view = 'game'; renderHome(); } }); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({ d: S.v938, tut: document.querySelectorAll('.v938-tut,.v938-cut,.v938-ob,.v938-hid').length, code: typeof exportCode === 'function' }));
    assert.equal(r.tut, 0); assert.equal(r.d.onboarded, undefined); assert.equal(r.d.tutDone, true); assert.equal(r.d.hidden, null); assert.equal(r.d.cut.permit, -1);
    const before = await p.evaluate(() => JSON.stringify([S.stats, S.v933.avatarId, S.v938]));
    await p.evaluate(() => UI.v7Menu()); await unlock(p); await p.click('[data-v938-menu]');
    assert.equal(await p.locator('.v938-sheet [data-v938-av], .v938-sheet [data-v938-style]').count(), 0, '이름만');
    await unlock(p); await p.fill('#nameInput', ''); await p.click('[data-v938-rename]'); assert.match(await p.innerText('#v938err'), /이름을/);
    await p.fill('#nameInput', '이서준'); await p.click('[data-v938-rename]'); await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => S.name), '이서준'); assert.match(await p.innerText('.v7-me'), /이서준/);
    assert.equal(await p.evaluate(() => JSON.stringify([S.stats, S.v933.avatarId, S.v938])), before);
    await p.evaluate(() => V933.openProfile()); assert.equal(await p.locator('[data-v938-name]').count(), 1);
  });
});

test('⑥ 대사: 부르는 이름 · 허락 전 대회 재촉 없음 · 첫 달 혼잣말 · 체육관 호칭', async () => {
  await withGame(async p => {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const o = { call: ['김도윤', '번개', '남궁진', 'Leo', '한별'].map(V938.call) };
      o.first = coachSay(coachMission()).text;
      S.mission.claimed = ['m1', 'm2']; o.noPermit = coachSay(coachMission()).text; S.permission = true; o.permit = coachSay(coachMission()).text;
      o.self = ['good', 'tired', 'low', 'hype'].flatMap(k => V8_LINES[k]); S.gym = 'school'; S.months = 9; o.later = ['good', 'hype'].flatMap(k => V8_LINES[k]);
      const lh = e => { const g = document.createRange(); g.selectNodeContents(e.lastChild); return new Set([...g.getClientRects()].map(c => Math.round(c.top))).size; };
      o.tall = []; for (const m of [0, 9]) for (const st of ['inf', 'out', 'all']) { S.months = m; S.v938.style = st; for (const k of ['good', 'tired', 'low', 'hype']) for (const t of V8_LINES[k]) { v8Bubble(t, 900); if (lh(document.querySelector('#v7bubble')) > 3) o.tall.push(t); } }
      v7Talk('내 손으로 번다.', 900); o.bub = document.querySelector('#v7bubble').textContent; o.face = /coach-school/.test(V933.talkHTML());
      return o;
    });
    assert.deepEqual(r.call, ['도윤아', '번개야', '진아', 'Leo', '한별아']);
    assert.match(r.first, /^도윤아, /); assert.doesNotMatch(r.noPermit, /첫 대회 출전|꺼내기 준비/); assert.match(r.noPermit, /도장/); assert.match(r.permit, /첫 대회 출전/);
    assert.doesNotMatch(r.self.join(), /익숙|관장님:/); assert.match(r.later.join(), /감독님/); assert.deepEqual(r.tall, [], '말풍선 세 줄 이내'); assert.match(r.bub, /내 손으로 번다/); assert.ok(r.face);
  });
});
