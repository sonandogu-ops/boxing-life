// v9.17 P2 초상화 대화창 — 가족·친구 장면을 전신 3인 SD 대신
//   배경 일러스트 + 비주얼 노벨 대화창(흉상)으로 바꾼 것을 검사한다.
//  ① 가족 저녁 / 친구 만남에 전신 SD 인물이 서지 않는다 (겹침·복싱 가드 자세 원천 제거)
//  ② 1~2분위 / 8~10분위 식탁 배경과 화자(엄마·아빠)가 재력에 맞게 바뀐다
//  ③ 동아시아 / 서구권 / 글로벌 친구 초상화가 권역에 맞게 뜬다
//  ④ '나' 차례에는 플레이어 커스텀 외형(피부·헤어) 흉상이 뜬다
//  ⑤ 대화를 끝까지 넘기면 결과 카드가 뜨고 대화창은 사라진다
//  ⑥ 휴식·식사 장면과 표정 4종·외형 버튼은 그대로다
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
async function play(p, tid, patch, opts = {}) {
  if (patch) await p.evaluate((patch) => { S.birth = Object.assign({}, S.birth, patch); }, patch);
  await p.evaluate(({ tid, fast }) => {
    closeSheet();
    if (window.v7CloseAllScenes) v7CloseAllScenes();
    var sc = document.querySelectorAll('.v916-sc');
    for (var i = 0; i < sc.length; i++) if (sc[i].parentNode) sc[i].parentNode.removeChild(sc[i]);
    S.ap = 3; S.injury = 0;
    S.flags.fast = !!fast;
    UI.doAction(tid);
  }, { tid, fast: opts.fast !== false });
  await p.waitForTimeout(200);
  return read(p);
}

async function read(p) {
  return p.evaluate(() => {
    var sc = document.querySelector('.v916-sc');
    if (!sc) return null;
    var rig = sc.querySelector('.p2-rig');
    var dlg = sc.querySelector('.v917-dlg');
    var pf = dlg ? dlg.querySelector('.v917-pf') : null;
    var me = dlg ? dlg.querySelector('.v917-pf-me .p2-rig') : null;
    return {
      kind: sc.getAttribute('data-p2-scene'),
      tier: sc.getAttribute('data-p2-tier'),
      region: sc.getAttribute('data-p2-region'),
      bg: sc.getAttribute('data-p2-bg'),
      figs: sc.querySelectorAll('.v916-fig').length,
      gloves: sc.querySelectorAll('.v916-fig .lay.l2').length,
      expr: rig ? rig.getAttribute('data-p2-expr') : null,
      sleeps: sc.querySelectorAll('.v916-sleep .p2-rig').length,
      duvet: sc.querySelectorAll('.v916-duvet').length,
      caption: (sc.querySelector('.v916-cap-t') || {}).textContent || '',
      hasResult: !!sc.querySelector('.v7-res.on'),
      dlg: dlg ? {
        open: !dlg.classList.contains('off'),
        lines: Number(sc.getAttribute('data-p2-lines') || 0),
        line: Number(sc.getAttribute('data-p2-line') || 0),
        name: (dlg.querySelector('.v917-name b') || {}).textContent || '',
        text: (dlg.querySelector('.v917-text') || {}).textContent || '',
        src: pf ? pf.getAttribute('data-p2-src') : null,
        who: pf ? pf.getAttribute('data-who') : null,
        img: pf && pf.querySelector('img') ? pf.querySelector('img').getAttribute('src') : null,
        meTone: me ? me.getAttribute('data-p2-tone') : null,
        meHair: me ? me.getAttribute('data-p2-hair') : null,
        meGloves: dlg ? dlg.querySelectorAll('.lay.l2').length : -1,
        isMe: !!dlg.querySelector('.v917-pf-me')
      } : null
    };
  });
}

/** 화면을 눌러 다음 대사로 (레이어 전체가 탭 영역) */
async function tap(p, n = 1) {
  for (let i = 0; i < n; i++) {
    await p.locator('.v917-box').click({ position: { x: 210, y: 34 } });
    await p.waitForTimeout(150);
  }
  return read(p);
}

test('P2-1 가족 저녁: 전신 SD가 서지 않고, 재력에 맞는 식탁 + 엄마·아빠 흉상 대화창이 뜬다', async () => {
  const { page: p } = await game();

  const low = await play(p, 'family', { dec: 1 }, { fast: false });
  assert.ok(low, '장면이 떠야 함');
  assert.equal(low.kind, 'family');
  assert.equal(low.tier, '0', '1분위 = 주거 0단계');
  assert.match(low.bg, /bg-dining-poor\.webp$/, '1~2분위는 소박한 식탁 배경');
  assert.equal(low.figs, 0, '전신 SD 3인 라인업이 없어야 함');
  assert.equal(low.gloves, 0, '글러브 없음');
  assert.ok(low.dlg && low.dlg.open, '대화창이 떠야 함');
  assert.equal(low.dlg.lines, 6, '대화 6줄');
  assert.equal(low.dlg.name, '엄마', '1~2분위 가족 대화는 엄마가 먼저');
  assert.match(low.dlg.src, /assets\/p2\/npc-mom\.webp$/, '엄마 전용 흉상');
  assert.ok(low.dlg.text.length > 5, '대사가 채워진다');
  assert.equal(low.dlg.meGloves, 0, '흉상에도 글러브가 없다');

  const mid = await play(p, 'family', { dec: 5 }, { fast: false });
  assert.match(mid.bg, /bg-dining\.webp$/, '3~7분위는 보통 집 식탁 배경');
  assert.equal(mid.figs, 0);
  assert.equal(mid.dlg.name, '아빠');

  const high = await play(p, 'family', { dec: 10 }, { fast: false });
  assert.equal(high.tier, '5', '10분위 = 주거 5단계');
  assert.match(high.bg, /bg-dining-rich\.webp$/, '8~10분위는 넉넉한 식탁 배경');
  assert.match(high.dlg.src, /npc-dad\.webp$/, '아빠 전용 흉상');
  assert.equal(high.figs, 0);
  assert.deepEqual(G.errors, []);
});

test('P2-2 친구 만남: 출생 권역에 따라 동네길 배경과 친구 흉상이 갈린다', async () => {
  const { page: p } = await game();
  const east = await play(p, 'friend', { cc: 'KOR', c: '대한민국', city: '목포', dec: 4 }, { fast: false });
  assert.equal(east.region, 'east');
  assert.match(east.bg, /bg-street\.webp$/, '동아시아는 노을 동네길');
  assert.equal(east.figs, 0, '전신 SD 3인 라인업이 없어야 함');
  assert.match(east.dlg.src, /npc-friend-east\.webp$/, '동아시아 친구 흉상');
  assert.equal(east.dlg.name, '친구');

  const west = await play(p, 'friend', { cc: 'USA', c: '미국', city: '뉴욕', dec: 8 }, { fast: false });
  assert.equal(west.region, 'west');
  assert.match(west.bg, /bg-street-west\.webp$/, '서구권은 서구 동네길');
  assert.match(west.dlg.src, /npc-friend-west\.webp$/, '서구권 친구 흉상');
  assert.equal(west.figs, 0);

  const afr = await play(p, 'friend', { cc: 'NGA', c: '나이지리아', city: '라고스', dec: 2 }, { fast: false });
  assert.equal(afr.region, 'africa');
  assert.match(afr.bg, /bg-street-warm\.webp$/, '아프리카·중남미·남아시아는 따뜻한 남쪽 동네길');
  assert.match(afr.dlg.src, /npc-friend-warm\.webp$/, '글로벌 친구 흉상');
  // 초상화 파일이 실제로 있는지 (404 → bad 에 쌓인다)
  assert.deepEqual(G.bad.filter((u) => /npc-/.test(u)), [], '초상화 404 없음');
  assert.deepEqual(G.errors, []);
});

test('P2-3 나 차례: 플레이어 커스텀 외형(피부·헤어)이 흉상에 그대로 나온다', async () => {
  const { page: p } = await game();
  const before = await p.evaluate(() => { var old = Object.assign({}, S.look); S.look = Object.assign({}, S.look, { skin: 2, hair: 3 }); return old; });
  const first = await play(p, 'family', { cc: 'KOR', c: '대한민국', city: '목포', dec: 5 }, { fast: false });
  assert.equal(first.dlg.name, '아빠', '보통 재력 가족 대화는 아빠가 먼저');
  assert.match(first.dlg.src, /npc-dad\.webp$/);

  // 아빠(1) → 나(2) …
  const me = await tap(p, 1);
  assert.equal(me.dlg.line, 1, '두 번째 줄');
  assert.equal(me.dlg.name, '나', '두 번째 줄은 나');
  assert.ok(me.dlg.isMe, '나 차례에는 커스텀 흉상');
  assert.equal(me.dlg.src, 'me');
  /* v9.56 — 대화창 「나」 흉상은 v925 고정틀 머리 대신 현재 착용 중인 v9.33 프로필 아바타를 크롭해 보여 준다 */
  assert.equal(me.dlg.meGloves, 0, '흉상은 글러브를 끼지 않는다');
  const head = await p.evaluate(() => {
    var b = document.querySelector('.v917-pf-me .p2-bust');
    var av = b && b.querySelector('img.v956-av');
    return b ? { v956: b.classList.contains('v956-bust'), src: av && av.getAttribute('src'), old: !!b.querySelector('.v925-head, .p2-rig'), expr: b.getAttribute('data-p2-expr') } : null;
  });
  assert.ok(head && head.v956, 'v9.56 v933 아바타 흉상(.p2-bust.v956-bust)이 그려진다');
  assert.match(head.src, /assets\/v933\/avatars\/base-01-boyish\.webp$/, '현재 착용 v9.33 아바타 크롭');
  assert.equal(head.old, false, '옛 v925 고정틀 머리 없음');
  assert.equal(head.expr, 'smile', '가족 장면 표정(미소)이 흉상에도 적용된다');
  await p.evaluate((old) => { S.look = old; }, before);
  assert.deepEqual(G.errors, []);
});

test('P2-4 대화를 끝까지 넘기면 결과 카드가 뜨고 대화창은 닫힌다', async () => {
  const { page: p } = await game();
  const first = await play(p, 'friend', { cc: 'KOR', c: '대한민국', city: '목포', dec: 4 }, { fast: false });
  assert.ok(first.dlg.open, '처음엔 대화창');
  assert.equal(first.hasResult, false, '아직 결과 카드 없음');
  const last = await tap(p, 5);
  assert.equal(last.dlg.line, 5, '마지막 줄까지 진행');
  assert.equal(last.hasResult, false, '마지막 줄에서도 아직 결과 아님');
  const done = await tap(p, 1);
  assert.equal(done.hasResult, true, '한 번 더 누르면 결과 카드');
  assert.equal(done.dlg.open, false, '결과가 뜨면 대화창은 닫힌다');
  assert.equal(done.figs, 0);
  assert.deepEqual(G.errors, []);
});

test('P2-5 건너뛰기 버튼은 대화를 접고 바로 결과를 띄운다', async () => {
  const { page: p } = await game();
  await play(p, 'family', { cc: 'KOR', c: '대한민국', city: '목포', dec: 10 }, { fast: false });
  const ok = await p.evaluate(() => {
    var b = document.querySelector('[data-p2-skip]');
    if (!b) return false;
    b.click();
    return true;
  });
  assert.ok(ok, '건너뛰기 버튼이 있다');
  await p.waitForTimeout(150);
  const r = await read(p);
  assert.equal(r.hasResult, true);
  assert.equal(r.dlg.open, false);
  assert.deepEqual(G.errors, []);
});

test('P2-6 휴식: 침대·이불 장면에서 글러브를 벗고 쉰다 (v9.16 그대로)', async () => {
  const { page: p } = await game();
  const r = await play(p, 'rest', { dec: 6 });
  assert.equal(r.kind, 'rest');
  assert.match(r.bg, /bg-bedroom\.webp$/, '밤 침실 배경');
  assert.equal(r.sleeps, 1, '이불 속 주인공 SD');
  assert.equal(r.duvet, 1, '이불');
  assert.equal(r.gloves, 0, '글러브 미착용');
  assert.equal(r.dlg, null, '휴식은 대화창 없이 v9.16 그대로');
  const bare = await p.evaluate(() => {
    var sc = document.querySelector('.v916-sleep');
    var rig = sc && sc.querySelector('.p2-rig');
    return { gloves: sc ? sc.querySelectorAll('.lay.l2').length : -1, expr: rig ? rig.getAttribute('data-p2-expr') : '', hasGhost: !!(sc && sc.querySelector('.v925-head')) };
  });
  assert.equal(bare.gloves, 0);
  assert.equal(bare.expr, 'sleep');
  assert.ok(bare.hasGhost, '머리/얼굴 파츠가 그려진다');
  assert.deepEqual(G.errors, []);
});

test('P2-7 표정은 고정틀 얼굴 레이어(눈·눈썹·입) 교체로 그려지고 대화 흉상에 연결된다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    var out = { names: P2.EXPR_NAME, rig: {}, glyph: {} };
    ['default', 'smile', 'awkward', 'serious', 'sleep', 'laugh'].forEach(function (e) {
      out.rig[e] = P2.rig({ expr: e });
      out.glyph[e] = P2.exprGlyph(e);
    });
    return out;
  });
  assert.equal(r.names.smile, '미소');
  assert.equal(r.names.awkward, '당황');
  assert.equal(r.names.serious, '진지');
  assert.equal(r.names.sleep, '잠');
  // 표정별 입·눈썹·눈 레이어가 data-* 로 골라지고 실제 파츠가 들어 있다
  assert.match(r.rig.smile, /data-expr="smile"/);
  assert.match(r.rig.smile, /data-brow="normal"/);
  assert.match(r.rig.serious, /data-expr="serious"/);
  assert.match(r.rig.serious, /data-brow="serious"/);
  assert.match(r.rig.awkward, /data-expr="awkward"/);
  assert.match(r.rig.sleep, /data-expr="sleep"/);
  assert.match(r.rig.sleep, /data-eyes="sleep"/);
  assert.match(r.rig.laugh, /data-expr="laugh"/);
  ['smile', 'laugh', 'serious', 'awkward', 'sleep'].forEach(function (e) {
    assert.ok(r.rig[e].indexOf('assets/v925/mouth-' + e + '.png') >= 0, e + ' 입 파츠');
  });
  // 예전 입 지우개 타원·입 덧그리기 SVG 는 없다
  assert.equal(await p.evaluate(() => typeof P2.exprSVG), 'undefined', '예전 P2.exprSVG 제거');
  assert.equal(r.glyph.default, '', '기본 표정은 기호를 덧그리지 않는다');
  assert.match(r.glyph.smile, /<svg viewBox="0 0 300 520"/);
  assert.match(r.glyph.awkward, /#9ad8f2/);

  const bust = await p.evaluate(() => {
    var box = document.createElement('div');
    box.innerHTML = P2.bust({ expr: 'serious' });
    document.body.appendChild(box);
    var el = box.querySelector('.p2-bust');
    var one = el.getAttribute('data-p2-expr');
    var av = !!el.querySelector('img.v956-av');
    var old = !!el.querySelector('.p2-rig');
    box.remove();
    return { one: one, av: av, old: old };
  });
  assert.equal(bust.one, 'serious');
  assert.equal(bust.av, true, 'v9.56 — P2.bust 는 v9.33 아바타 흉상');
  assert.equal(bust.old, false, 'v9.56 — 옛 p2-rig 없음');
  /* P2.rig(전신 SD 리그)·표정 글리프는 그대로 남는다 */
  assert.match(await p.evaluate(() => P2.rig({ expr: 'serious' })), /data-p2-expr="serious"/);
  assert.equal(await p.evaluate(() => P2.setExpr('awkward')), 'awkward');
  assert.equal(await p.evaluate(() => P2.expr), 'awkward');
  assert.deepEqual(G.errors, []);
});

test('P2-8 식사 장면(전신 1인): 글러브를 뺀 손목 자리에 배경이 비치는 틈이 없다', async () => {
  const { page: p } = await game();
  /* 가족·친구는 대화창으로 바뀌었고, 전신 SD가 남은 장면은 식사(meal1)다.
     인물 뒤에 자홍색 판을 깔고, 손이 있던 자리(캔버스 63..238 x 200..297)만 잘라
     자홍색이 남아 있는지 센다. 파츠를 끄면 같은 자리가 자홍색이 되므로 검사 자체가 유효한지도 함께 본다. */
  const prep = async (tid, patch) => {
    await play(p, tid, patch);
    await p.evaluate(() => {
      var stage = document.querySelector('.v916-stage');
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
  for (const [tid, patch] of [['meal1', { dec: 1 }], ['meal2', { dec: 10 }]]) {
    await prep(tid, patch);
    const n = await p.evaluate(() => document.querySelectorAll('.v916-fig .lay.l0h.p2-bare').length);
    assert.equal(n, 1, tid + ': 맨손 파츠가 깔린다');

    await bare(true);
    const withFill = await magentaInHands();
    await bare(false);
    const noFill = await magentaInHands();
    assert.ok(noFill - withFill > 20,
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
  assert.ok(order && order.bare >= 0 && order.bare < order.base, '맨손 파츠가 base 보다 먼저(아래)에 온다');
  assert.deepEqual(G.errors, []);
});

test('P2-9 침대 휴식: 이불은 배경 이불 위에 얹히고 표정은 눈을 감는다', async () => {
  const { page: p } = await game();
  await play(p, 'rest', { dec: 6 });
  const r = await p.evaluate(() => {
    var sc = document.querySelector('.v916-sc');
    var dv = sc.querySelector('.v916-duvet svg');
    var rig = sc.querySelector('.v916-sleep .p2-rig');
    var head = rig && rig.querySelector('.v925-head');
    var vis = function (sel) { var e = rig && rig.querySelector(sel); return !!(e && getComputedStyle(e).display !== 'none'); };
    return {
      hasDuvetSvg: !!dv,
      duvetBox: dv ? (function () { var b = dv.getBoundingClientRect(); return { y: b.y, h: b.height, w: b.width }; })() : null,
      hasPillowCss: !!sc.querySelector('.v916-pillow'),
      bgSize: (sc.querySelector('.v916-bg') || {}).style.backgroundSize || '',
      eyes: head ? head.getAttribute('data-eyes') : '',
      expr: head ? head.getAttribute('data-expr') : '',
      sleepEyesOn: vis('.v925-e-sleep'), sharpEyesOn: vis('.v925-e-sharp'),
      sleepMouthOn: vis('.v925-m-sleep'),
      sleepEyesImg: (rig.querySelector('.v925-e-sleep').style.backgroundImage || ''),
      sleeps: sc.querySelectorAll('.v916-sleep .p2-rig').length
    };
  });
  assert.ok(r.hasDuvetSvg, '이불은 SVG 로 그린다');
  assert.equal(r.hasPillowCss, false, '배경에 그려진 베개를 쓰므로 CSS 베개는 없다');
  assert.match(r.bgSize, /auto 130%/, '침대가 화면에 들어오게 배경을 잡는다');
  assert.equal(r.sleeps, 1);
  assert.ok(r.duvetBox.y > 844 * 0.45 && r.duvetBox.y + r.duvetBox.h < 844, '이불이 아래쪽에 놓인다 ' + JSON.stringify(r.duvetBox));
  assert.equal(r.eyes, 'sleep', '침대 휴식은 감은 눈(eyes-sleep) 파츠로 바뀐다');
  assert.equal(r.expr, 'sleep');
  assert.equal(r.sleepEyesOn, true, 'eyes-sleep 레이어만 보인다');
  assert.equal(r.sharpEyesOn, false, '뜬 눈 레이어는 숨김 (눈 지우개 타원 없음)');
  assert.equal(r.sleepMouthOn, true, '잠 입 파츠');
  assert.match(r.sleepEyesImg, /assets\/v925\/eyes-sleep\.png/);
  assert.deepEqual(G.errors, []);
});

test('P2-10 로비에서 외형 커스텀 버튼이 보이고 눌러서 들어간다', async () => {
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
    /* v9.32 클린 로비 — 우측 원형 아이콘 '외형' (기존 .v916-lookbtn 은 로비에서 숨김) */
    var b = document.querySelector('.v7-lobby .v932-fb[data-v932-fb="look"]');
    if (!b) return null;
    var r = b.getBoundingClientRect();
    return { w: r.width, h: r.height, text: b.textContent, hasNew: !!b.querySelector('.v916-new'),
      legacy: !!document.querySelector('.v7-lobby .v916-lookbtn'),
      legacyDisp: document.querySelector('.v7-lobby .v916-lookbtn') ? getComputedStyle(document.querySelector('.v7-lobby .v916-lookbtn')).display : '' };
  });
  assert.ok(before, '로비에 외형 아이콘이 있어야 함');
  assert.ok(before.w >= 44 && before.h >= 44, '눈에 띄는 크기(원형 50px): ' + before.w + '×' + before.h);
  assert.match(before.text, /외형/);
  assert.ok(before.hasNew, '처음엔 NEW 배지');
  assert.equal(before.legacyDisp, 'none', '옛 외형 커스텀 버튼은 로비에서 감춤');

  assert.ok(await press(p, 'UI.openLook()'), '버튼 클릭');
  await p.waitForTimeout(350);
  const after = await p.evaluate(() => ({
    view: window.G2 ? G2.view : '',
    tab: window.UI ? UI.tab : '',
    seen: !!(S.flags.v916 && S.flags.v916.lookSeen),
    screen: !!document.querySelector('.v932-lookcard') && !document.querySelector('.v7-lobby')
  }));
  assert.ok(after.view === 'look' || after.tab === 'look' || after.screen, '외형 화면으로 들어간다 (' + JSON.stringify(after) + ')');
  assert.ok(after.seen, '한 번 열면 NEW 배지를 지운다');

  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); UI.tab = 'home'; renderHome(); });
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => !!document.querySelector('.v7-lobby .v932-fb[data-v932-fb="look"] .v916-new')), false, '다시 로비로 와도 NEW는 없다');
  assert.deepEqual(G.errors, []);
});
