// v9.16 P2 그림체 힐링 — 국가/재력별 가족·친구·휴식 장면 + 표정 4종 + 로비 외형 커스텀 버튼
//   ① 1~2분위 / 8~10분위 가족 저녁 장면이 배경·가족 SD까지 바뀐다
//   ② 동아시아 / 서구권 친구 만남 장면이 동네길 배경으로 바뀐다
//   ③ 휴식은 침대·이불 장면이고 글러브를 끼지 않는다
//   ④ 표정 4종(기본/미소/당황/진지)이 다르게 그려지고 대화 흉상에 연결된다
//   ⑤ 로비에서 외형 커스텀 화면으로 바로 들어가는 버튼이 보이고 동작한다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, press } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page, { birth: { country: 'KOR', city: '목포', dec: 6 } });
  await G.page.evaluate(() => { S.flags.fast = true; });
  return G;
}
test.after(async () => { if (G) await G.close(); });

/** 배경·가족 조건을 바꾸고 실제 액션을 눌러 장면을 띄운 뒤, 화면에 그려진 값을 읽는다 */
async function play(p, tid, patch) {
  if (patch) await p.evaluate((patch) => { S.birth = Object.assign({}, S.birth, patch); }, patch);
  await p.evaluate((tid) => {
    closeSheet();
    if (window.v7CloseAllScenes) v7CloseAllScenes();
    var sc = document.querySelectorAll('.v916-sc');
    for (var i = 0; i < sc.length; i++) if (sc[i].parentNode) sc[i].parentNode.removeChild(sc[i]);
    S.ap = 3; S.injury = 0;
    UI.doAction(tid);
  }, tid);
  await p.waitForTimeout(200);
  return p.evaluate(() => {
    var sc = document.querySelector('.v916-sc');
    if (!sc) return null;
    var rig = sc.querySelector('.p2-rig');
    var bust = sc.querySelector('.p2-bust');
    return {
      kind: sc.getAttribute('data-p2-scene'),
      tier: sc.getAttribute('data-p2-tier'),
      region: sc.getAttribute('data-p2-region'),
      bg: sc.getAttribute('data-p2-bg'),
      figs: sc.querySelectorAll('.v916-fig').length,
      gloves: sc.querySelectorAll('.v916-fig .lay.l2').length,
      expr: rig ? rig.getAttribute('data-p2-expr') : null,
      bustExpr: bust ? bust.getAttribute('data-p2-expr') : null,
      sleeps: sc.querySelectorAll('.v916-sleep .p2-rig').length,
      duvet: sc.querySelectorAll('.v916-duvet').length,
      caption: (sc.querySelector('.v916-cap-t') || {}).textContent || '',
      hasResult: !!sc.querySelector('.v7-res.on')
    };
  });
}

test('P2-1 가족 저녁: 1~2분위는 소박한 식탁, 8~10분위는 넉넉한 식탁 + 엄마·아빠 SD', async () => {
  const { page: p } = await game();

  const low = await play(p, 'family', { dec: 1 });
  assert.ok(low, '장면이 떠야 함');
  assert.equal(low.kind, 'family');
  assert.equal(low.tier, '0', '1분위 = 주거 0단계');
  assert.match(low.bg, /bg-dining-poor\.webp$/, '1~2분위는 소박한 식탁 배경');
  assert.equal(low.figs, 3, '주인공 + 엄마 + 아빠');
  assert.equal(low.gloves, 0, '글러브를 벗은 홈웨어 차림');
  assert.equal(low.expr, 'smile', '가족 저녁은 미소 표정');

  const high = await play(p, 'family', { dec: 10 });
  assert.equal(high.tier, '5', '10분위 = 주거 5단계');
  assert.match(high.bg, /bg-dining-rich\.webp$/, '8~10분위는 넉넉한 식탁 배경');
  assert.equal(high.figs, 3);

  const mid = await play(p, 'family', { dec: 5 });
  assert.match(mid.bg, /bg-dining\.webp$/, '3~7분위는 보통 집 식탁 배경');
  assert.deepEqual(G.errors, []);
});

test('P2-2 친구 만남: 출생국 권역에 따라 동네길 배경이 갈린다', async () => {
  const { page: p } = await game();
  const east = await play(p, 'friend', { cc: 'KOR', c: '대한민국', city: '목포', dec: 4 });
  assert.equal(east.region, 'east');
  assert.match(east.bg, /bg-street\.webp$/, '동아시아는 노을 동네길');
  assert.equal(east.figs, 3, '주인공 + 친구 2명');
  assert.equal(east.gloves, 0);

  const west = await play(p, 'friend', { cc: 'USA', c: '미국', city: '뉴욕', dec: 8 });
  assert.equal(west.region, 'west');
  assert.match(west.bg, /bg-street-west\.webp$/, '서구권은 서구 동네길');
  assert.notEqual(west.expr, undefined);

  const afr = await play(p, 'friend', { cc: 'NGA', c: '나이지리아', city: '라고스', dec: 2 });
  assert.equal(afr.region, 'africa');
  assert.match(afr.bg, /bg-street\.webp$/);
  assert.deepEqual(G.errors, []);
});

test('P2-3 휴식: 침대·이불 장면에서 글러브를 벗고 쉰다', async () => {
  const { page: p } = await game();
  const r = await play(p, 'rest', { dec: 6 });
  assert.equal(r.kind, 'rest');
  assert.match(r.bg, /bg-bedroom\.webp$/, '밤 침실 배경');
  assert.equal(r.sleeps, 1, '이불 속 주인공 SD');
  assert.equal(r.duvet, 1, '이불');
  assert.equal(r.gloves, 0, '글러브 미착용');
  const bare = await p.evaluate(() => {
    var sc = document.querySelector('.v916-sleep');
    var rig = sc && sc.querySelector('.p2-rig');
    return { gloves: sc ? sc.querySelectorAll('.lay.l2').length : -1, expr: rig ? rig.getAttribute('data-p2-expr') : '', hasGhost: !!(sc && sc.querySelector('.headg')) };
  });
  assert.equal(bare.gloves, 0);
  assert.equal(bare.expr, 'sleep');
  assert.ok(bare.hasGhost, '머리/얼굴 파츠가 그려진다');
  assert.deepEqual(G.errors, []);
});

test('P2-4 표정 4종이 서로 다르게 그려지고 대화 흉상에 연결된다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    var out = { names: P2.EXPR_NAME, svg: {}, len: {} };
    ['default', 'smile', 'awkward', 'serious'].forEach(function (e) {
      out.svg[e] = P2.exprSVG(e, 1);
      out.len[e] = out.svg[e].length;
    });
    return out;
  });
  assert.equal(r.svg.default, '', '기본 표정은 덧그리지 않는다');
  assert.equal(r.names.smile, '미소');
  assert.equal(r.names.awkward, '당황');
  assert.equal(r.names.serious, '진지');
  ['smile', 'awkward', 'serious'].forEach((e) => {
    assert.ok(r.len[e] > 80, e + ' 표정이 그려진다');
    assert.match(r.svg[e], /<svg viewBox="0 0 300 520"/);
  });
  assert.notEqual(r.svg.smile, r.svg.awkward);
  assert.notEqual(r.svg.awkward, r.svg.serious);
  assert.notEqual(r.svg.smile, r.svg.serious);
  // 입 모양이 서로 다르다 (미소=크게 벌린 입, 당황=물결, 진지=다문 한 줄)
  assert.match(r.svg.smile, /Q152 199/);
  assert.match(r.svg.awkward, /q4 -5 8 0/);
  assert.match(r.svg.serious, /Q152 178/);

  // 흉상 연동: 표정을 바꾸면 흉상 rig의 data-p2-expr도 따라 바뀐다
  const bust = await p.evaluate(() => {
    var box = document.createElement('div');
    box.innerHTML = P2.bust({ expr: 'serious' });
    document.body.appendChild(box);
    var el = box.querySelector('.p2-bust');
    var rig = box.querySelector('.p2-rig');
    var one = el.getAttribute('data-p2-expr');
    var two = rig.getAttribute('data-p2-expr');
    box.remove();
    return { one: one, two: two };
  });
  assert.equal(bust.one, 'serious');
  assert.equal(bust.two, 'serious');
  assert.equal(await p.evaluate(() => P2.setExpr('awkward')), 'awkward');
  assert.equal(await p.evaluate(() => P2.expr), 'awkward');
  assert.deepEqual(G.errors, []);
});

test('P2-6 글러브를 뺀 장면: 손목 자리에 배경이 비치는 틈이 없다 (맨손 파츠)', async () => {
  const { page: p } = await game();
  /* 인물 뒤에 자홍색 판을 깔고, 손이 있던 자리(캔버스 72..228 x 208..291)만 잘라
     자홍색이 남아 있는지 센다. 파츠를 끄면 같은 자리가 자홍색이 되므로 검사 자체가 유효한지도 함께 본다. */
  const prep = async (tid, patch) => {
    await play(p, tid, patch);
    await p.evaluate(() => {
      var stage = document.querySelector('.v916-stage') || document.querySelector('.v916-bedscene');
      if (stage && !stage.querySelector('.p2-hole-marker')) {
        var m = document.createElement('div');
        m.className = 'p2-hole-marker';
        m.style.cssText = 'position:absolute;inset:0;background:#ff00ff;z-index:0';
        stage.insertBefore(m, stage.firstChild);
      }
    });
    await p.waitForTimeout(200);
  };
  const bare = async (on) => {
    await p.evaluate((on) => {
      var st = document.getElementById('p2holehide');
      if (!st) {
        st = document.createElement('style');
        st.id = 'p2holehide';
        document.head.appendChild(st);
      }
      st.textContent = on ? '' : '.p2-bare{display:none !important}';
    }, on);
    await p.waitForTimeout(120);
  };
  /* 손이 있던 자리(캔버스 63..238 x 200..297)를 잘라 자홍색 픽셀 수를 센다 */
  const magentaInHands = async () => {
    const boxes = await p.evaluate(() => [...document.querySelectorAll('.v916-fig')].map(f => {
      var r = f.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    }));
    let total = 0;
    for (const b of boxes) {
      const clip = {
        x: Math.round(b.x + b.w * 0.21), y: Math.round(b.y + b.h * 0.385),
        width: Math.max(4, Math.round(b.w * 0.583)), height: Math.max(4, Math.round(b.h * 0.186))
      };
      const buf = await p.screenshot({ clip });
      const url = 'data:image/png;base64,' + buf.toString('base64');
      total += await p.evaluate(async (u) => {
        const img = new Image(); img.src = u; await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let k = 0; k < d.length; k += 4) {
          if (d[k] > 150 && d[k + 1] < 110 && d[k + 2] > 150) n++;
        }
        return n;
      }, url);
    }
    return total;
  };

  let order = null;
  for (const [tid, patch, figs] of [
    ['family', { dec: 1 }, 3],
    ['family', { dec: 10 }, 3],
    ['friend', { cc: 'USA', c: '미국', city: '뉴욕', dec: 8 }, 3],
    ['rest', { dec: 6 }, 0]
  ]) {
    await prep(tid, patch);
    const n = await p.evaluate(() => document.querySelectorAll('.v916-fig .lay.l0h.p2-bare').length);
    assert.equal(n, figs, tid + ': 맨손 파츠가 인물 수만큼 깔린다');

    await bare(true);
    const withFill = await magentaInHands();
    if (figs) {
      // 파츠를 끄면 같은 자리에 배경이 비친다 → 파츠가 실제로 그 틈을 덮고 있다는 증거
      await bare(false);
      const noFill = await magentaInHands();
      assert.ok(noFill - withFill > 60,
        tid + ' ' + JSON.stringify(patch) + ': 맨손 파츠가 틈을 덮지 못한다 (파츠 끔 ' + noFill + 'px / 켬 ' + withFill + 'px)');
      await bare(true);
      order = order || await p.evaluate(() => {
        var anim = document.querySelector('.v916-fig .art-anim');
        if (!anim) return null;
        var kids = [...anim.children];
        return {
          bare: kids.findIndex(e => e.classList.contains('p2-bare')),
          base: kids.findIndex(e => e.classList.contains('l0'))
        };
      });
    }
  }
  // 맨손 파츠는 맨몸(base) 레이어보다 아래에 깔려야 주먹 아트가 살아남는다
  assert.ok(order && order.bare >= 0 && order.bare < order.base, '맨손 파츠가 base 보다 먼저(아래)에 온다');
  assert.deepEqual(G.errors, []);
});

test('P2-7 침대 휴식: 이불은 배경 이불 위에 얹히고 표정은 눈을 감는다', async () => {
  const { page: p } = await game();
  await play(p, 'rest', { dec: 6 });
  const r = await p.evaluate(() => {
    var sc = document.querySelector('.v916-sc');
    var dv = sc.querySelector('.v916-duvet svg');
    var svg = P2.exprSVG('sleep', 1);
    return {
      hasDuvetSvg: !!dv,
      duvetBox: dv ? (function () { var b = dv.getBoundingClientRect(); return { y: b.y, h: b.height, w: b.width }; })() : null,
      hasPillowCss: !!sc.querySelector('.v916-pillow'),
      bgSize: (sc.querySelector('.v916-bg') || {}).style.backgroundSize || '',
      sleepSvg: svg,
      sleeps: sc.querySelectorAll('.v916-sleep .p2-rig').length
    };
  });
  assert.ok(r.hasDuvetSvg, '이불은 SVG 로 그린다');
  assert.equal(r.hasPillowCss, false, '배경에 그려진 베개를 쓰므로 CSS 베개는 없다');
  assert.match(r.bgSize, /auto 130%/, '침대가 화면에 들어오게 배경을 잡는다');
  assert.equal(r.sleeps, 1);
  // 이불은 화면 아래쪽(35% 안팎)에 깔린다
  assert.ok(r.duvetBox.y > 844 * 0.45 && r.duvetBox.y + r.duvetBox.h < 844, '이불이 아래쪽에 놓인다 ' + JSON.stringify(r.duvetBox));
  // 눈을 감은 표정 — 눈꺼풀 곡선이 그려진다
  assert.match(r.sleepSvg, /Q107 168 123 154/, '왼쪽 눈꺼풀 곡선');
  assert.match(r.sleepSvg, /Q187 169 203 155/, '오른쪽 눈꺼풀 곡선');
  assert.deepEqual(G.errors, []);
});

test('P2-5 로비에서 외형 커스텀 버튼이 보이고 눌러서 들어간다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => {
    closeSheet();
    if (window.v7CloseAllScenes) v7CloseAllScenes();
    var sc = document.querySelectorAll('.v916-sc');
    for (var i = 0; i < sc.length; i++) if (sc[i].parentNode) sc[i].parentNode.removeChild(sc[i]);
    S.ap = 3;
    renderHome();
  });
  await p.waitForTimeout(250);
  const before = await p.evaluate(() => {
    var b = document.querySelector('.v7-lobby .v916-lookbtn');
    if (!b) return null;
    var r = b.getBoundingClientRect();
    return { w: r.width, h: r.height, text: b.textContent, hasNew: !!b.querySelector('.v916-new') };
  });
  assert.ok(before, '로비에 외형 커스텀 버튼이 있어야 함');
  assert.ok(before.w > 60 && before.h > 30, '눈에 띄는 크기');
  assert.match(before.text, /외형 커스텀/);
  assert.ok(before.hasNew, '처음엔 NEW 배지');

  assert.ok(await press(p, 'UI.openLook()'), '버튼 클릭');
  await p.waitForTimeout(350);
  const after = await p.evaluate(() => ({
    view: window.G2 ? G2.view : '',
    tab: window.UI ? UI.tab : '',
    seen: !!(S.flags.v916 && S.flags.v916.lookSeen),
    screen: !!document.querySelector('.v916-lookbtn') && !document.querySelector('.v7-lobby')
  }));
  assert.ok(after.view === 'look' || after.tab === 'look' || after.screen, '외형 화면으로 들어간다 (' + JSON.stringify(after) + ')');
  assert.ok(after.seen, '한 번 열면 NEW 배지를 지운다');

  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); UI.tab = 'home'; renderHome(); });
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v7-lobby .v916-lookbtn .v916-new')), false, '다시 로비로 와도 NEW는 없다');
  assert.deepEqual(G.errors, []);
});
