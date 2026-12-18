// v9.25 — 고정틀 투명 레이어(clean rig) 전수 스크린샷
// 사용: node tools/shots-v925.mjs <출력폴더>
// 모바일 390×844 · PC 1280×800 에서 커스텀 조합(피부 3 × 헤어 5 × 눈 2 × 아이템 5) · 로비 · 선수 카드 ·
// 대화창(미소/진지/활짝) · 침대 휴식(감은 눈) · 시합 화면을 실제 게임 화면으로 촬영한다.
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter, press, goToLiveMatch, landPunch } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v925-clean-rig';
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: 'mobile', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: 'pc', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }
];

const log = {};
for (const vp of VIEWPORTS) {
  const g = await openGame({ root: '.', viewport: vp.viewport, deviceScaleFactor: vp.deviceScaleFactor, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
  const p = g.page;
  const L = log[vp.name] = { errors: g.errors, bad: g.bad };
  try {
    await p.waitForTimeout(400);
    await createCharacter(p);
    await p.waitForTimeout(500);

    /* 1) 로비 (기본 외형) */
    await p.screenshot({ path: path.join(OUT, `${vp.name}-01-lobby.png`) });

    /* 2) 외형 커스텀 화면 — 피부 3톤 × 헤어 5종을 넘겨 가며 3장 */
    await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); S.look = { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 }; S.gear.hair = 'hair0'; save(); renderHome(); });
    await p.waitForTimeout(250);
    await p.evaluate(() => UI.openLook());
    await p.waitForTimeout(450);
    /* UI.lookPart 로 실제 화살표를 넘겨 라벨과 미리보기가 함께 바뀐 화면을 찍는다 */
    const step = async (arr) => { for (const [k, d] of arr) { await p.evaluate(({ k, d }) => UI.lookPart(k, d), { k, d }); await p.waitForTimeout(180); } };
    await step([['skin', -1], ['eyes', -1], ['hair', 1]]);          // skin0 · hair1 · round
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-02-look-skin0-hair1-round.png`) });
    await step([['skin', 1], ['eyes', 1], ['hair', 1]]);            // skin1 · hair2 · sharp
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-03-look-skin1-hair2-sharp.png`) });
    await step([['skin', 1], ['hair', 1], ['hair', 1]]);            // skin2 · hair4 · sharp
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-04-look-skin2-hair4-sharp.png`) });
    await p.evaluate(() => UI.cancelLook());
    await p.waitForTimeout(300);

    /* 3) 커스텀 조합 그리드 — 피부 3 × 헤어 5 (매서운 눈·기본 눈썹·미소), 눈 2 × 아이템 5 */
    const grid = async (kind, cols) => {
      await p.evaluate(({ kind, cols }) => {
        let host = document.getElementById('v925grid');
        if (host) host.remove();
        host = document.createElement('div');
        host.id = 'v925grid';
        host.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#141a22;display:grid;gap:4px;padding:6px;box-sizing:border-box;align-content:start;' +
          'grid-template-columns:repeat(' + cols + ',minmax(0,1fr));';
        const tile = (html, label) => '<div style="position:relative;aspect-ratio:300/520;background:radial-gradient(70% 60% at 50% 35%,#2c3b4d,#131a24 80%);border-radius:8px;overflow:hidden">' +
          html + '<span style="position:absolute;left:4px;bottom:3px;font:700 9px system-ui,sans-serif;color:#ffe3ad;text-shadow:0 1px 3px #000">' + label + '</span></div>';
        let out = '';
        if (kind === 'skin_hair') {
          for (let skin = 0; skin < 3; skin++) for (let hair = 0; hair < 5; hair++) {
            out += tile(P2.rig({ look: { face: 1, eyes: 1, nose: 1, hair, skin }, face: 'face0', gloves: false, shoes: false, expr: 'smile', shadow: false }),
              '피부' + skin + ' · 헤어' + hair);
          }
        } else {
          const eyes = [0, 1];
          for (let item = 0; item <= 5; item++) for (const e of eyes) {
            out += tile(P2.rig({ look: { face: 1, eyes: e, nose: 1, hair: item % 5, skin: (item % 3) }, face: 'face' + item, gloves: false, shoes: false, expr: 'smile', shadow: false }),
              '아이템' + item + ' · 눈' + (e === 0 ? '동그란' : '매서운'));
          }
        }
        host.innerHTML = out;
        document.body.appendChild(host);
      }, { kind, cols });
      await p.waitForTimeout(500);
      await p.screenshot({ path: path.join(OUT, `${vp.name}-05-combos-${kind}.png`) });
      await p.evaluate(() => { const h = document.getElementById('v925grid'); if (h) h.remove(); });
    };
    await grid('skin_hair', vp.name === 'pc' ? 5 : 3);
    await grid('eyes_items', vp.name === 'pc' ? 4 : 2);

    /* 4) 선수 카드 (선수 탭 · 증명사진은 v925 고정틀 파츠) */
    await p.evaluate(() => { S.look = { face: 1, eyes: 1, nose: 1, hair: 2, skin: 1 }; S.gear.hair = 'hair2'; S.gear.face = 'face1'; save(); });
    await p.waitForTimeout(200);
    await p.evaluate(() => UI.go('player'));
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-06-player-card.png`) });
    const card = await p.evaluate(() => {
      const ph = document.querySelector('.v9p-photo .v925-head') || document.querySelector('.v9p-photo');
      return { photoHead: !!document.querySelector('.v9p-photo .v925-head'), photo: !!ph };
    });
    L.playerCard = card;
    await p.evaluate(() => UI.go('home'));
    await p.waitForTimeout(350);

    /* 5) 대화창 흉상 — 미소 / 진지 / 활짝 (대화 캡션 모양 그대로) */
    await p.evaluate(() => {
      let host = document.getElementById('v925dlg');
      if (host) host.remove();
      host = document.createElement('div');
      host.id = 'v925dlg';
      host.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:999999;background:#0b1118;padding:10px;display:flex;flex-direction:column;gap:8px';
      const rows = [['smile', '미소'], ['serious', '진지'], ['laugh', '활짝']].map(([ex, nm]) =>
        '<div class="v916-cap" style="margin:0;display:flex;align-items:center;gap:9px;padding:8px 11px 8px 8px;border-radius:16px;background:linear-gradient(120deg,rgba(16,22,30,.96),rgba(24,32,44,.92));border:1px solid rgba(240,214,160,.24)">' +
        P2.bust({ expr: ex, look: { face: 1, eyes: 1, nose: 1, hair: 2, skin: 1 } }) +
        '<div class="v916-cap-t"><b>내 표정 · ' + nm + '</b><span>고정틀 투명 레이어로 얼굴(눈·눈썹·입)만 바뀐다.</span></div></div>').join('');
      host.innerHTML = rows;
      document.body.appendChild(host);
    });
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-07-dialogue-busts.png`), clip: { x: 0, y: 0, width: vp.viewport.width, height: 210 } });
    const bustInfo = await p.evaluate(() => {
      const busts = [...document.querySelectorAll('#v925dlg .p2-bust')];
      return busts.map(b => {
        const h = b.querySelector('.v925-head');
        const rig = b.querySelector('.p2-rig');
        return { expr: h && h.getAttribute('data-expr'), brow: h && h.getAttribute('data-brow'), bones: rig ? rig.getAttribute('data-p2-expr') : '' };
      });
    });
    L.busts = bustInfo;
    await p.evaluate(() => { const h = document.getElementById('v925dlg'); if (h) h.remove(); });

    /* 실제 가족 대화 장면 (나 흉상이 나오는 줄까지 넘긴다) */
    await p.evaluate(() => {
      closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes();
      document.querySelectorAll('.v916-sc').forEach(e => e.remove());
      S.ap = 3; S.injury = 0; S.flags.fast = false;
      UI.doAction('family');
    });
    await p.waitForTimeout(500);
    for (let i = 0; i < 4; i++) {
      const isMe = await p.evaluate(() => !!document.querySelector('.v917-pf-me'));
      if (isMe) break;
      await p.locator('.v917-box').click({ position: { x: 200, y: 30 } }).catch(() => {});
      await p.waitForTimeout(250);
    }
    await p.screenshot({ path: path.join(OUT, `${vp.name}-08-dialogue-scene.png`) });
    await p.evaluate(() => { const sc = document.querySelectorAll('.v916-sc'); sc.forEach(e => e.remove()); v7CloseAct && v7CloseAct(); });
    await p.waitForTimeout(250);

    /* 6) 침대 휴식 — 감은 눈(eyes-sleep) */
    await p.evaluate(() => {
      closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes();
      document.querySelectorAll('.v916-sc').forEach(e => e.remove());
      S.ap = 3; S.injury = 0; S.flags.fast = false;
      UI.doAction('rest');
    });
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-09-bed-rest.png`) });
    L.rest = await p.evaluate(() => {
      const h = document.querySelector('.v916-sleep .v925-head');
      return h ? { eyes: h.getAttribute('data-eyes'), expr: h.getAttribute('data-expr') } : null;
    });
    await p.evaluate(() => { document.querySelectorAll('.v916-sc').forEach(e => e.remove()); v7CloseAct && v7CloseAct(); S.flags.fast = true; renderHome(); });
    await p.waitForTimeout(350);

    /* 7) 시합 화면 */
    await goToLiveMatch(p);
    await p.waitForTimeout(600);
    await landPunch(p, 'j');
    await p.waitForTimeout(160);
    await p.screenshot({ path: path.join(OUT, `${vp.name}-10-match.png`) });
    L.match = await p.evaluate(() => {
      const me = document.querySelector('#fme .rig.art');
      const h = me && me.querySelector('.v925-head');
      return { head: !!h, emo: !!(me && me.querySelector('.v99-emo')), expr: h ? h.getAttribute('data-expr') : '', brow: h ? h.getAttribute('data-brow') : '' };
    });
  } catch (e) {
    L.fail = String(e);
  } finally {
    await g.close();
  }
}
console.log(JSON.stringify(log, null, 1));
