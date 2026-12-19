// v9.27 — 턱·목 겹침 / 눈매 매핑 수정 전수 스크린샷 (모바일 390×844)
// 사용: node tools/shots-v927.mjs [출력폴더] [수정 전 루트(기본 ../boxing-v927-before)]
//  - 수정 전(main 27941cf worktree)과 수정 후(현재 브랜치)를 같은 조건으로 찍어 나란히 비교한다.
//  - 증명사진(동그란 눈 1/2 · 매서운 눈 2/2) · 로비 · 선수 카드 · 대화창 흉상 · 침대 휴식 · 시합 · 의상 9종 목 격자
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter, goToLiveMatch, landPunch } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v927-rig-fix';
const BEFORE = process.argv[3] || '/workspace/work/boxing-v927-before';
fs.mkdirSync(OUT, { recursive: true });

const VP = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const log = {};

async function run(tag, root) {
  const g = await openGame({ root, ...VP });
  const p = g.page;
  const L = log[tag] = { errors: g.errors, bad: g.bad };
  const shot = async (name, clip) => { await p.screenshot({ path: path.join(OUT, `${tag}-${name}.png`), clip }); };
  const LOOK = { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 };
  try {
    await p.waitForTimeout(300);
    await createCharacter(p);
    await p.waitForTimeout(3200);

    /* 1) 증명사진 · 동그란 눈 1/2 */
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } try { v7CloseAllScenes(); } catch (e) { } });
    await p.evaluate((lk) => {
      S.look = Object.assign({}, lk); S.gear.hair = 'hair' + lk.hair; S.body = { height: 173, weight: 57, cls: 1 };
      save(); UI.openLook();
    }, LOOK);
    await p.waitForTimeout(700);
    await shot('01-look-round');
    await p.locator('#lookPh').screenshot({ path: path.join(OUT, `${tag}-01-look-round-photo.png`) });
    L.lookRound = await p.evaluate(() => {
      const h = document.querySelector('#lookPh .v925-head');
      const vis = sel => [...document.querySelectorAll('#lookPh ' + sel)].filter(e => getComputedStyle(e).display !== 'none').map(e => e.className.replace(/.*v925-/, ''));
      return { label: document.querySelectorAll('.look-row .lv')[1].textContent.trim(), eyes: h.getAttribute('data-eyes'), eyelook: h.getAttribute('data-eyelook'), brow: h.getAttribute('data-brow'), expr: h.getAttribute('data-expr'), eyesShown: vis('.v925-eyes'), browShown: vis('.v925-brow') };
    });

    /* 2) 증명사진 · 매서운 눈 2/2 (실제 화살표로 한 칸 넘김) */
    await p.evaluate(() => UI.lookPart('eyes', 1));
    await p.waitForTimeout(450);
    await shot('02-look-sharp');
    await p.locator('#lookPh').screenshot({ path: path.join(OUT, `${tag}-02-look-sharp-photo.png`) });
    L.lookSharp = await p.evaluate(() => {
      const h = document.querySelector('#lookPh .v925-head');
      const vis = sel => [...document.querySelectorAll('#lookPh ' + sel)].filter(e => getComputedStyle(e).display !== 'none').map(e => e.className.replace(/.*v925-/, ''));
      return { label: document.querySelectorAll('.look-row .lv')[1].textContent.trim(), eyes: h.getAttribute('data-eyes'), eyelook: h.getAttribute('data-eyelook'), brow: h.getAttribute('data-brow'), expr: h.getAttribute('data-expr'), eyesShown: vis('.v925-eyes'), browShown: vis('.v925-brow') };
    });

    /* 3) 증명사진 저장 → 로비 (동그란 눈) */
    await p.evaluate(() => UI.lookPart('eyes', -1));
    await p.waitForTimeout(250);
    await p.evaluate(() => UI.saveLook());
    await p.waitForTimeout(600);
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
    await p.evaluate(() => { S.ap = 3; S.injury = 0; S.permission = true; save(); renderHome(); });
    await p.waitForTimeout(600);
    await shot('03-lobby-round');
    L.lobby = await p.evaluate(() => {
      const h = document.querySelector('.v7-hero .v925-head');
      return h ? { eyes: h.getAttribute('data-eyes'), eyelook: h.getAttribute('data-eyelook'), brow: h.getAttribute('data-brow'), expr: h.getAttribute('data-expr') } : null;
    });

    /* 4) 선수 카드 */
    await p.evaluate(() => UI.go('player'));
    await p.waitForTimeout(700);
    await shot('04-player-card');
    await p.evaluate(() => UI.go('home'));
    await p.waitForTimeout(350);

    /* 5) 대화창 흉상 — 동그란 눈(미소·진지·활짝) + 매서운 눈(미소) */
    await p.evaluate(() => {
      let host = document.getElementById('v925dlg');
      if (host) host.remove();
      host = document.createElement('div');
      host.id = 'v925dlg';
      host.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:999999;background:#0b1118;padding:10px;display:flex;flex-direction:column;gap:8px';
      const L0 = { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 }, L1 = { face: 1, eyes: 1, nose: 1, hair: 2, skin: 0 };
      const rows = [['동그란 눈 · 미소', 'smile', L0], ['동그란 눈 · 진지', 'serious', L0], ['동그란 눈 · 활짝', 'laugh', L0], ['매서운 눈 · 미소', 'smile', L1]].map(([nm, ex, lk]) =>
        '<div class="v916-cap" style="margin:0;display:flex;align-items:center;gap:9px;padding:8px 11px 8px 8px;border-radius:16px;background:linear-gradient(120deg,rgba(16,22,30,.96),rgba(24,32,44,.92));border:1px solid rgba(240,214,160,.24)">' +
        P2.bust({ expr: ex, look: lk }) + '<div class="v916-cap-t"><b>' + nm + '</b><span>고정틀 투명 레이어</span></div></div>').join('');
      host.innerHTML = rows;
      document.body.appendChild(host);
    });
    await p.waitForTimeout(450);
    await shot('05-dialogue-busts', { x: 0, y: 0, width: 390, height: 230 });
    L.busts = await p.evaluate(() => [...document.querySelectorAll('#v925dlg .p2-bust')].map(b => {
      const h = b.querySelector('.v925-head');
      return { eyes: h.getAttribute('data-eyes'), brow: h.getAttribute('data-brow'), expr: h.getAttribute('data-expr') };
    }));
    await p.evaluate(() => { const h = document.getElementById('v925dlg'); if (h) h.remove(); });

    /* 6) 의상 9종 × 동그란 눈 — 목·턱 격자 (실제 P2.rig 합성) */
    await p.evaluate(() => {
      let host = document.getElementById('v927grid');
      if (host) host.remove();
      host = document.createElement('div');
      host.id = 'v927grid';
      host.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#141a22;display:grid;gap:4px;padding:6px;box-sizing:border-box;align-content:start;grid-template-columns:repeat(3,minmax(0,1fr))';
      const tile = (html, label) => '<div style="position:relative;aspect-ratio:300/520;background:radial-gradient(70% 60% at 50% 35%,#2c3b4d,#131a24 80%);border-radius:8px;overflow:hidden">' + html +
        '<span style="position:absolute;left:4px;bottom:3px;font:700 9px system-ui,sans-serif;color:#ffe3ad;text-shadow:0 1px 3px #000">' + label + '</span></div>';
      let out = '';
      for (let r = 0; r <= 8; r++) out += tile(P2.rig({ look: { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 }, robe: 'robe' + r, gloves: false, shoes: false, expr: 'smile', shadow: false }), '복장 ' + r);
      host.innerHTML = out;
      document.body.appendChild(host);
    });
    await p.waitForTimeout(600);
    await shot('06-outfits-neck-grid');
    await p.evaluate(() => { const h = document.getElementById('v927grid'); if (h) h.remove(); });

    /* 7) 침대 휴식 (감은 눈) */
    await p.evaluate(() => {
      closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes();
      document.querySelectorAll('.v916-sc').forEach(e => e.remove());
      S.ap = 3; S.injury = 0; S.flags.fast = false;
      UI.doAction('rest');
    });
    await p.waitForTimeout(600);
    await shot('07-rest-bed');
    L.rest = await p.evaluate(() => {
      const h = document.querySelector('.v916-sleep .v925-head');
      return h ? { eyes: h.getAttribute('data-eyes'), brow: h.getAttribute('data-brow'), expr: h.getAttribute('data-expr') } : null;
    });
    await p.evaluate(() => { document.querySelectorAll('.v916-sc').forEach(e => e.remove()); v7CloseAct && v7CloseAct(); S.flags.fast = true; renderHome(); });
    await p.waitForTimeout(350);

    /* 8) 시합 화면 */
    await goToLiveMatch(p);
    await p.waitForTimeout(600);
    await landPunch(p, 'j');
    await p.waitForTimeout(160);
    await shot('08-match');
    L.match = await p.evaluate(() => {
      const h = document.querySelector('#fme .rig.art .v925-head');
      return h ? { eyes: h.getAttribute('data-eyes'), eyelook: h.getAttribute('data-eyelook'), brow: h.getAttribute('data-brow'), expr: h.getAttribute('data-expr') } : null;
    });
  } catch (e) {
    L.fail = String(e);
  } finally {
    await g.close();
  }
}

if (fs.existsSync(path.join(BEFORE, 'index.html'))) await run('before', BEFORE);
else log.before = { skip: 'before root not found: ' + BEFORE };
await run('after', '.');
console.log(JSON.stringify(log, null, 1));
