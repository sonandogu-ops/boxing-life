// v9.10 — 자립(용돈 0원) · 나라별 알바 · 어둠의 유혹/배드 엔딩 · 커스텀 겹침 회귀 테스트
//  ① 나라별 알바 데이터(120개국 → 권역, 권역마다 5개 이상)
//  ② 용돈 0원 자립 루트(1~2분위 · 집안 형편)와 기존 분위 유지
//  ③ 알바 탭 · 첫 알바로 버는 돈 · 연표 기록
//  ④ 해외 출생(미국·일본·멕시코)이면 그 나라 알바가 뜬다 / 옛 세이브(birth 없음)는 한국
//  ⑤ 유혹 수락 → 지연 적발 → 배드 엔딩(영구 제명) · 거절 → 신뢰/동기
//  ⑥ 부상 방치·방황 배드 엔딩
//  ⑦ 커스텀 외형: SD 레이어 겹침 0(한 층씩만) · 증명사진(작은 아바타) 머리색 연동
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, completeCreate, finishGym, press, visible } from './flow.mjs';

/* 테스트마다 새 브라우저 세션 — 앞 테스트의 세이브가 섞이지 않게 */
async function withGame(fn, opts = {}) {
  const g = await openGame({ deviceScaleFactor: 2, ...opts });
  try {
    await g.page.waitForTimeout(420);
    return await fn(g.page, g);
  } finally { await g.close(); }
}
async function newLife(p, birth = { country: 'KOR', city: '목포', dec: 6 }) {
  await p.click('text=시작하기');
  await p.waitForTimeout(500);
  /* v9.48 — 문항 4개 뒤 첫 출발(결과) 단계에서 출생값을 정한다 */
  await completeCreate(p, { birth });
  await p.waitForTimeout(300);
}

test('나라별 알바 데이터: 120개국이 모두 권역을 갖고, 권역마다 5개 이상 · 한국은 7개', async () => {
  await withGame(async (p) => {
    const d = await p.evaluate(() => {
      const routes = Object.keys(V910.routes);
      const missing = [];
      const per = {};
      V99B.countries.forEach(c => {
        const g = V910.groupOf(c.cc);
        if (!per[g]) per[g] = 0;
        per[g]++;
        if (!V910.routes[g]) missing.push(c.cc);
      });
      const small = routes.filter(r => V910.routes[r].jobs.length < 5);
      const dup = {};
      routes.forEach(r => V910.routes[r].jobs.forEach(j => { dup[j.id] = (dup[j.id] || 0) + 1; }));
      return {
        routes, missing, small, per,
        kor: V910.routes.KOR.jobs.map(j => j.n),
        dupIds: Object.keys(dup).filter(k => dup[k] > 1),
        pays: routes.map(r => V910.routes[r].jobs.map(j => j.pay)),
        ages: routes.map(r => V910.routes[r].jobs.map(j => j.minAge)),
        notes: routes.map(r => V910.routes[r].note)
      };
    });
    assert.equal(d.routes.length, 16, '권역 수');
    assert.deepEqual(d.missing, [], '권역이 없는 나라');
    assert.deepEqual(d.small, [], '알바가 5개 미만인 권역');
    assert.equal(d.kor.length, 7, '한국 알바 7개');
    assert.ok(d.kor.indexOf('편의점 계산대') >= 0 && d.kor.indexOf('전단지 돌리기') >= 0, '한국 대표 알바');
    assert.deepEqual(d.dupIds, [], '알바 id 중복 없음');
    d.pays.forEach(arr => arr.forEach(v => assert.ok(v > 0, '일당은 양수')));
    d.ages.forEach(arr => arr.forEach(v => assert.ok(v >= 13 && v <= 18, '최소 나이 13~18')));
    d.notes.forEach(n => assert.ok(n && n.length > 8, '권역마다 한 줄 설명'));
    assert.ok(d.per.KOR > 0 && d.per.JPN > 0 && d.per.USA > 0 && d.per.MEX > 0 && d.per.IND > 0 && d.per.SEA > 0 && d.per.BRA > 0);
  });
});

test('용돈 0원 자립: 1~2분위와 집안이 빠듯하면 0원, 5분위 이상은 기존 그대로', async () => {
  await withGame(async (p) => {
    const r = await p.evaluate(() => {
      const mk = (dec, home) => {
        const st = { allowance: 38000, home: home || '보통', money: 50000, house: 0 };
        V99B.applyTo(st, V99B.direct('KOR', '목포', dec));
        return { allow: st.allowance, self: (st.flags && st.flags.v910Self) || false, why: st.v910 && st.v910.why, money: st.money };
      };
      return {
        d1: mk(1), d2: mk(2), d5: mk(5), d6: mk(6), d10: mk(10),
        tight: mk(8, '빠듯'), tightLow: mk(2, '빠듯'),
        richSurvey: (() => { const st = { allowance: 58000, home: '빠듯', money: 50000, house: 0 }; V99B.applyTo(st, V99B.direct('KOR', '목포', 9)); return st.allowance; })()
      };
    });
    assert.deepEqual(r.d1, { allow: 0, self: '저소득', why: '가구 소득 1~2분위', money: 8000 });
    assert.equal(r.d2.allow, 0, '2분위도 0원');
    assert.equal(r.d2.self, '저소득');
    assert.deepEqual(r.d5, { allow: 38000, self: false, why: '', money: 50000 }, '5분위는 그대로');
    assert.equal(r.d6.allow, 38000, '기존 기본값 유지');
    assert.equal(r.d10.allow, 180000, '상위 분위는 그대로');
    assert.equal(r.tight.allow, 0, '집안이 빠듯하면 분위와 무관하게 0원');
    assert.equal(r.tight.self, '가정');
    assert.equal(r.richSurvey, 0, '설문으로 용돈이 올라가도 자립이면 0원');
  });
});

test('출생 카드에 "0원 · 자립"이 뜨고, 시작하면 용돈 0원으로 살아간다', async () => {
  await withGame(async (p) => {
    await p.click('text=시작하기');
    await p.waitForTimeout(500);
    /* v9.48 — 문항 4개 뒤 첫 출발(결과) 화면에서 분위를 1로 정한다 */
    for (const oc of ["UI.saveName()", "UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()",
      "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)"]) {
      await p.waitForTimeout(250); assert.ok(await press(p, oc), '생성 단계 버튼: ' + oc);
    }
    await p.waitForTimeout(350);
    await p.evaluate(() => UI.birthDirect('KOR', '목포', 1));
    await p.waitForTimeout(300);
    await p.click('[data-v938-more] summary');   // v9.38 — 상세 수치는 '자세히 보기' 안에 있다
    const card = await p.evaluate(() => (document.querySelector('.bp-wrap') || {}).innerText || '');
    assert.match(card, /월 용돈/);
    assert.match(card, /0원 · 자립/);
    await press(p, 'UI.birthStart()');
    await p.waitForTimeout(250);
    await finishGym(p);
    await p.waitForTimeout(300);
    const st = await p.evaluate(() => ({ allow: S.allowance, self: S.flags.v910Self, age: S.age, route: V910.routeKey() }));
    assert.equal(st.allow, 0, '월 용돈 0원');
    assert.ok(st.self, '자립 플래그');
    assert.equal(st.age, 13);
    assert.equal(st.route, 'KOR');
  });
});

test('한국: 알바 탭에서 13세부터 일할 수 있고, 첫 알바로 돈이 들어오며 연표에 남는다', async () => {
  await withGame(async (p) => {
    await newLife(p);
    await p.evaluate(() => UI.pickTraining());
    await p.waitForTimeout(400);
    await p.evaluate(() => UI.v8TrainTab('job'));
    await p.waitForTimeout(400);
    const tab = await p.evaluate(() => {
      const on = document.querySelector('button.v8-tab.on');
      const cards = [...document.querySelectorAll('.v8-card')].map(b => b.innerText.replace(/\n/g, ' '));
      return { on: on && on.textContent.trim(), n: cards.length, cards: cards.slice(0, 3), hero: (document.querySelector('.v8-trh') || {}).innerText || '' };
    });
    assert.match(tab.on || '', /알바/);
    assert.equal(tab.n, 7, '한국 알바 7개');
    assert.match(tab.hero, /대한민국/);
    assert.match(tab.cards.join(' '), /전단지/);
    const before = await p.evaluate(() => ({ money: S.money, ap: S.ap }));
    await p.evaluate(() => UI.v910Job('kr_flyer'));
    /* v9.50 — 알바를 고르면 그 알바 성격의 미니게임(주문·서빙 / 타이밍 작업 / 분류·스피드) 판이 먼저 열린다.
       여기서는 '간편히 하기'로 넘긴다(일당·피로 그대로, 팁 없음) */
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => !!document.getElementById('v950sheet')), true, '알바 미니게임 판이 먼저 뜬다');
    await p.evaluate(() => { const b = document.querySelector('.v950-quit'); if (b) b.click(); });
    await p.waitForTimeout(350);
    const after = await p.evaluate(() => ({
      money: S.money, ap: S.ap, jobs: S.v910.jobs, earned: S.v910.earned,
      sheet: (document.querySelector('.overlay .sheet') || {}).innerText || '',
      tl: (S.v97.tl || []).filter(e => e.k === 'job').map(e => e.t)
    }));
    assert.equal(after.money, before.money + 15400, '일당 +15,400원 (v9.45: 22,000 × 0.70)');
    assert.equal(after.ap, before.ap - 1, '1 AP 사용');
    assert.equal(after.jobs, 1);
    assert.match(after.sheet, /\+15,400원/);
    assert.ok(after.tl.some(t => t.indexOf('첫 알바') === 0), '연표에 첫 알바: ' + after.tl.join(','));
    // AP가 2칸 미만이면 2 AP짜리 일은 막힌다 (1 AP짜리는 된다)
    const blocked = await p.evaluate(() => { S.ap = 1; save(); const m = S.money; UI.v910Job('kr_conv'); return { money: S.money, same: S.money === m, ap: S.ap }; });
    assert.equal(blocked.same, true, 'AP 2칸이 없으면 2 AP 알바는 막힌다');
    assert.equal(blocked.ap, 1, 'AP는 그대로');
  });
});

test('해외 출생: 미국·일본·멕시코는 그 나라 알바 목록이 뜬다', async () => {
  for (const c of [{ country: 'USA', city: '뉴욕', route: 'USA', want: '잔디 깎기', label: '미국' },
  { country: 'JPN', city: '도쿄', route: 'JPN', want: '콘비니 계산대', label: '일본' },
  { country: 'MEX', city: '멕시코시티', route: 'MEX', want: '타코리아 보조', label: '멕시코' }]) {
    await withGame(async (p, g2) => {
      await newLife(p, c);
      await p.evaluate(() => UI.pickTraining());
      await p.waitForTimeout(350);
      await p.evaluate(() => UI.v8TrainTab('job'));
      await p.waitForTimeout(350);
      const r = await p.evaluate(() => ({
        route: V910.routeKey(), country: V910.countryName(),
        names: V910.allJobs().map(j => j.n), hero: (document.querySelector('.v8-trh') || {}).innerText || ''
      }));
      assert.equal(r.route, c.route);
      assert.ok(r.names.indexOf(c.want) >= 0, c.country + ' 알바에 ' + c.want + ' (got ' + r.names.join(',') + ')');
      assert.match(r.hero, new RegExp(c.label));
      assert.deepEqual(g2.errors, []);
    });
  }
});

test('옛 BOX96 세이브(birth 없음)는 한국 알바로 안전하게 동작한다', async () => {
  await withGame(async (p, g2) => {
    await newLife(p);
    const r0 = await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
      window.__allow0 = s.allowance;
      delete s.birth;
      if (s.flags) { delete s.flags.v910Self; delete s.flags.v910SelfTold; }
      if (s.v910) s.v910.self = false;
      localStorage.setItem('boxing-life.save.v1', JSON.stringify(s));
      return s.name;
    });
    await p.reload({ waitUntil: 'networkidle' });
    assert.ok(await press(p, 'UI.continueGame()'));
    await p.waitForTimeout(800);
    for (let i = 0; i < 6; i++) {
      const v = await visible(p);
      if (v.includes('UI.cineEnd()')) { await press(p, 'UI.cineEnd()'); break; }
      if (v.includes('UI.cineNext()')) await press(p, 'UI.cineNext()'); else break;
      await p.waitForTimeout(220);
    }
    const r = await p.evaluate(() => ({ route: V910.routeKey(), country: V910.countryName(), n: V910.allJobs().length, allow: S.allowance, name: S.name }));
    assert.equal(r.name, r0);
    assert.equal(r.route, 'KOR', '출생 기록이 없으면 한국');
    assert.equal(r.country, '대한민국');
    assert.equal(r.n, 7);
    assert.ok(r.allow >= 38000, '옛 세이브의 용돈은 건드리지 않는다 (' + r.allow + ')');
    assert.equal(r.name, r0);
    assert.deepEqual(g2.errors, []);
  });
});

test('유혹(금지 약물) 수락 → 스탯·돈은 오르지만 몇 달 뒤 적발되어 배드 엔딩 · 전당 기록 · 재도전 버튼', async () => {
  await withGame(async (p, g2) => {
    await newLife(p);
    const before = await p.evaluate(() => ({ pow: S.stats.pow, money: S.money }));
    await p.evaluate(() => V910.force('dope'));
    await p.waitForTimeout(300);
    const sheet = await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText || '');
    assert.match(sheet, /금지|브로커/);
    assert.match(sheet, /손을 뻗는다/);
    await p.evaluate(() => UI.v910TemptPick('dope', 1));
    await p.waitForTimeout(250);
    const after = await p.evaluate(() => ({ pow: S.stats.pow, money: S.money, dope: S.v910.dope, tl: (S.v97.tl || []).map(e => e.t) }));
    assert.ok(after.pow > before.pow, '파워 상승');
    assert.equal(after.money, before.money + 30000, '돈 +30,000');
    assert.ok(after.dope && after.dope.caught > after.dope.at, '적발 시점이 잡힌다');
    assert.ok(after.tl.some(t => t.indexOf('금지 약물') >= 0), '연표에 시행착오 기록');
    await p.evaluate(() => UI.v910AfterTempt());
    await p.waitForTimeout(250);
    await p.evaluate(() => { S.months = S.v910.dope.caught; S.ap = 0; S.flags.confirmEnd = true; save(); endMonth(); });
    await p.waitForTimeout(1800);
    const bad = await p.evaluate(() => ({
      ended: S.ended, ending: S.ending, hall: (readHall() || []).length,
      text: document.body.innerText,
      restart: !!document.querySelector('[onclick="UI.v910Restart()"]'),
      hall2: !!document.querySelector('[onclick="UI.v910Hall()"]')
    }));
    assert.equal(bad.ended, true, '이 생은 끝난다');
    assert.equal(bad.ending, 'bad_doping');
    assert.ok(bad.hall >= 1, '전당에 기록이 남는다');
    assert.match(bad.text, /영구 제명/);
    assert.match(bad.text, /처음부터 다시 도전하기/);
    assert.ok(bad.restart, '재도전 버튼');
    assert.ok(bad.hall2, '전당 버튼');
    await p.evaluate(() => UI.v910Restart());
    await p.waitForTimeout(600);
    // 계승(2회차) 시트가 먼저 뜬다 — 지난 기록을 하나 이어받고 새 인생으로
    const inherit = await p.evaluate(() => ({
      text: (document.querySelector('.overlay .sheet') || {}).innerText || '',
      pick: !!document.querySelector('[onclick="UI.v94Inherit(\'\')"]')
    }));
    assert.ok(inherit.pick, '계승 시트 또는 새 인생 시작: ' + inherit.text.slice(0, 60));
    await p.evaluate(() => UI.v94Inherit(''));
    await p.waitForTimeout(600);
    const restarted = await p.evaluate(() => ({ view: G2.view, hasBirth: !!document.querySelector('.bp-wrap') }));
    assert.ok(restarted.hasBirth || restarted.view === 'birth' || restarted.view === 'create', '새 인생 시작 화면 ' + JSON.stringify(restarted));
    assert.deepEqual(g2.errors, []);
  });
});

test('유혹(불법 내기판) 거절 → 신뢰·동기 상승, 배드 엔딩 없음 · 수락하면 뒷골목 나락', async () => {
  await withGame(async (p, g2) => {
    await newLife(p);
    const before = await p.evaluate(() => ({ trust: S.trust, motiv: S.motiv }));
    await p.evaluate(() => V910.force('fix'));
    await p.waitForTimeout(300);
    assert.match(await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText || ''), /내기판|큰돈/);
    await p.evaluate(() => UI.v910TemptPick('fix', 0));
    await p.waitForTimeout(250);
    const after = await p.evaluate(() => ({ trust: S.trust, motiv: S.motiv, ended: S.ended, fix: S.v910.fix }));
    assert.ok(after.trust > before.trust, '신뢰 상승');
    assert.ok(after.motiv >= before.motiv, '동기 상승');
    assert.equal(after.ended, false, '거절하면 끝나지 않는다');
    assert.ok(!after.fix, '적발 타이머 없음');
    await p.evaluate(() => UI.v910AfterTempt());
    await p.waitForTimeout(250);
    await p.evaluate(() => { S.v910.fix = { at: 0, caught: 1 }; V910.force('fixing'); });
    await p.waitForTimeout(400);
    const bad = await p.evaluate(() => ({ ending: S.ending, text: document.body.innerText }));
    assert.equal(bad.ending, 'bad_fixing');
    assert.match(bad.text, /뒷골목 나락/);
    assert.deepEqual(g2.errors, []);
  });
});

test('무리한 감량·부상 방치와 방황도 배드 엔딩으로 끝난다', async () => {
  for (const k of ['injury', 'vagrant']) {
    await withGame(async (p, g2) => {
      await newLife(p);
      await p.evaluate((k) => V910.force(k), k);
      await p.waitForTimeout(400);
      const r = await p.evaluate(() => ({ ending: S.ending, text: document.body.innerText }));
      assert.equal(r.ending, k === 'injury' ? 'bad_injury' : 'bad_vagrant');
      assert.match(r.text, k === 'injury' ? /부상 은퇴/ : /길거리 방황/);
      assert.match(r.text, /처음부터 다시 도전하기/);
      assert.match(r.text, /시행착오 끝에 링에서 멀어졌다/);
      assert.deepEqual(g2.errors, []);
    });
  }
});

test('SD 레이어: 복장 아트의 내장 글러브·신발은 지워졌고, 고른 파츠만 그려진다(겹침 0)', async () => {
  await withGame(async (p) => {
    await newLife(p);
    const r = await p.evaluate(async () => {
      document.querySelectorAll('#dbg910').forEach(n => n.remove());
      const host = document.createElement('div');
      host.id = 'dbg910';
      host.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:520px';
      S.gear = { robe: 'robe2', glove: 'glove5', shoe: 'shoe5', hair: 'hair0', face: 'face0', style: 'style0' };
      S.gearOwned = S.gearOwned || {};
      ['robe2', 'glove5', 'shoe5'].forEach(k => { S.gearOwned[k] = 1; });
      host.innerHTML = artOf2({});
      document.body.appendChild(host);
      const q = s => host.querySelector(s);
      const anim = q('.art-anim').getBoundingClientRect();
      const toCanvas = el => {
        const b = el.getBoundingClientRect();
        return { x: (b.x - anim.x) / anim.width * 300, y: (b.y - anim.y) / anim.height * 520,
                 w: b.width / anim.width * 300, h: b.height / anim.height * 520 };
      };
      const outKey = 'out-t3-md';
      const robeArt = outKey.slice(4, 6);

      /* 시트 셀 하나를 캔버스로 떠서 알파를 읽는다 */
      const readCell = async (c) => {
        const img = new Image();
        img.src = V92.url(c[0]);
        await img.decode();
        const cv = document.createElement('canvas');
        cv.width = c[3]; cv.height = c[4];
        const cx = cv.getContext('2d');
        cx.drawImage(img, c[1], c[2], c[3], c[4], 0, 0, c[3], c[4]);
        return { d: cx.getImageData(0, 0, c[3], c[4]).data, w: c[3], h: c[4], ox: c[5], oy: c[6] };
      };
      const outCell = await readCell(V92.cells[outKey]);
      const alphaAtOut = (x, y) => {
        const ix = Math.round(x - outCell.ox), iy = Math.round(y - outCell.oy);
        if (ix < 0 || iy < 0 || ix >= outCell.w || iy >= outCell.h) return -1;
        return outCell.d[(iy * outCell.w + ix) * 4 + 3];
      };
      /* 복장 아트에 예전 글러브 그림이 그대로 남아 있는지 — 파츠 셀(원본에서 잘라 낸 그림)과
         같은 색이면 "아직 지워지지 않았다"는 뜻이다. 같은 색 비율이 낮아야 한다. */
      const probe = async (kind, art) => {
        const c = V92.cells[kind + '-' + art];
        const cell = await readCell(c);
        const off = v92Off(kind, outKey);
        let total = 0, same = 0;
        for (let iy = 0; iy < cell.h; iy += 2) {
          for (let ix = 0; ix < cell.w; ix += 2) {
            const o = (iy * cell.w + ix) * 4;
            if (cell.d[o + 3] < 230) continue;
            const x = c[5] + off[0] + ix, y = c[6] + off[1] + iy;
            const ox = Math.round(x - outCell.ox), oy = Math.round(y - outCell.oy);
            if (ox < 0 || oy < 0 || ox >= outCell.w || oy >= outCell.h) continue;
            const p2 = (oy * outCell.w + ox) * 4;
            total++;
            const dd = Math.abs(outCell.d[p2] - cell.d[o]) + Math.abs(outCell.d[p2 + 1] - cell.d[o + 1]) + Math.abs(outCell.d[p2 + 2] - cell.d[o + 2]);
            if (dd < 18) same++;
          }
        }
        return { total, same };
      };
      const glvProbe = await probe('glv', robeArt);
      const shoeProbe = await probe('shoe', robeArt);

      return {
        l1: host.querySelectorAll('.l1').length,
        l2: host.querySelectorAll('.l2').length,
        l3: host.querySelectorAll('.l3').length,
        glvBg: q('.l2').style.backgroundImage,
        shoeBg: q('.l3').style.backgroundImage,
        glvRect: toCanvas(q('.l2')),
        shoeRect: toCanvas(q('.l3')),
        outClip: (q('.l1').style.clipPath || '') + '|' + (q('.l1').getAttribute('data-cut') || ''),
        glvProbe, shoeProbe, robeArt
      };
    });
    assert.equal(r.l1, 1, '복장 층 1개');
    assert.equal(r.l2, 1, '글러브 층 1개');
    assert.equal(r.l3, 1, '신발 층 1개');
    assert.match(r.glvBg, /parts/, '글러브 파츠 이미지');
    assert.match(r.shoeBg, /parts/, '신발 파츠 이미지');
    assert.equal(r.outClip, '|', '복장 아트를 자르지 않는다(clip-path·data-cut 없음)');
    assert.ok(r.glvProbe.total > 500, '글러브 표본');
    assert.ok(r.glvProbe.same / r.glvProbe.total < 0.10, '복장 아트에 내장 글러브 그림이 남아 있지 않다');
    assert.ok(r.shoeProbe.total > 300, '신발 표본');
    assert.ok(r.shoeProbe.same / r.shoeProbe.total < 0.10, '복장 아트에 내장 신발 그림이 남아 있지 않다');
    const gcx = r.glvRect.x + r.glvRect.w / 2, gcy = r.glvRect.y + r.glvRect.h / 2;
    assert.ok(Math.abs(gcx - 150) < 40, '글러브는 두 주먹 자리에 그려진다');
    assert.ok(Math.abs(gcy - 247) < 40, '글러브는 가슴 높이에 그려진다');
    assert.ok(Math.abs(r.shoeRect.y + r.shoeRect.h - 520) < 14, '신발은 발끝(캔버스 바닥)까지 내려온다');
  });
});

test('커스텀 저장: 고른 헤어·피부·눈매가 로비 SD와 좌상단 작은 아바타·증명사진에 함께 반영된다 (v9.49 v9.32 네이티브 헤드)', async () => {
  await withGame(async (p) => {
    await newLife(p);
    const before = await p.evaluate(() => ({
      mini: !!document.querySelector('.v7-av .v949-mr .v949-av'),
      photo: (document.querySelector('.pf-photo img, .id-photo img') || {}).src || ''
    }));
    assert.equal(before.mini, true, '작은 아바타는 v9.49 헤드 파츠(v949-av)로 그린다');
    await p.evaluate(() => { S.look = { face: 0, eyes: 0, nose: 1, hair: 4, skin: 2 }; ensureGear(); S.gear.hair = 'hair4'; S.gearOwned['hair4'] = 1; save(); renderHome(); });
    await p.waitForTimeout(450);
    const r = await p.evaluate(() => {
      const hero = document.querySelector('.v7-hero .v932-rig');
      const mini = document.querySelector('.v7-av .v949-mr .v949-av');
      const photo = document.querySelector('.pf-photo .v949-ph');
      const hd = hero && hero.querySelector('.v949-head');
      const ph = photo && photo.querySelector('.v949-head');
      return {
        heroHead: hd ? hd.getAttribute('src') : '',
        heroFig: hero ? hero.querySelector('.v932-fig').getAttribute('src') : '',
        hair: hd ? hd.getAttribute('data-v949-hair') : '', eyes: hd ? hd.getAttribute('data-v949-eyes') : '', tone: hd ? hd.getAttribute('data-v949-tone') : '',
        miniSrc: mini ? mini.getAttribute('src') : '',
        photoHead: ph ? ph.getAttribute('src') : '',
        photoTone: photo ? photo.getAttribute('data-v949-tone') : '',
        photoFig: photo ? photo.querySelector('.v932-fig').getAttribute('src') : ''
      };
    });
    assert.equal(r.heroHead, 'assets/v932-parts/head-dk-h4-e0.webp', '로비 전신 = 구릿빛(dk) × 골드블론드(hair4) × 동그란 눈(e0)');
    assert.match(r.heroFig, /assets\/v932\/idle-t1-dk\.webp/, '몸통 스프라이트도 dk');
    assert.deepEqual([r.hair, r.eyes, r.tone], ['4', '0', 'dk']);
    assert.equal(r.miniSrc, r.heroHead, '작은 아바타도 큰 캐릭터와 같은 헤드 파츠');
    if (r.photoHead) {
      assert.equal(r.photoHead, r.heroHead, '증명사진도 같은 헤드 파츠로 그린다');
      assert.equal(r.photoTone, 'dk'); assert.match(r.photoFig, /assets\/v932\/idle-t1-dk\.webp/);
    }
    // 머리색을 바꾸면 로비·작은 아바타·증명사진 헤드가 함께 바뀐다
    const r2 = await p.evaluate(() => {
      S.look.hair = 2; ensureGear(); S.gear.hair = 'hair2'; save(); renderHome();
      return {
        hero: document.querySelector('.v7-hero .v949-head').getAttribute('src'),
        mini: document.querySelector('.v7-av .v949-mr .v949-av').getAttribute('src')
      };
    });
    assert.equal(r2.hero, 'assets/v932-parts/head-dk-h2-e0.webp', '머리색을 바꾸면 헤드 파츠도 바뀐다');
    assert.equal(r2.mini, r2.hero, '작은 아바타도 함께 바뀐다');
  });
});

test('외형 편집의 헤어 화살표가 보유 목록에 갇히지 않고 5종을 넘긴다(저장하면 그 헤어가 장착된다)', async () => {
  await withGame(async (p) => {
    await newLife(p);
    const r = await p.evaluate(() => {
      UI.openLook();
      const seen = [];
      for (let i = 0; i < 5; i++) { UI.lookPart('hair', 1); seen.push(G2.lookTmp.look.hair); }
      UI.saveLook();
      return { seen, look: S.look, gear: S.gear.hair };
    });
    assert.deepEqual(r.seen, [1, 2, 3, 4, 0], '한 바퀴에 5종');
    assert.equal(r.gear, 'hair0');
    assert.equal(r.look.hair, 0);
  });
});
