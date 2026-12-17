// v9.23 검증 스크린샷 — 커스텀·캐릭터 겹침 4종 수정 (모바일 390×844)
//   ① 대화창·휴식 입/눈 패치   ② 시합·로비 .v99-emo 좌표
//   ③ 외형 커스텀 증명사진(V92 파츠)   ④ face5 다크 선글라스 SVG
// 사용: node tools/shots-v923.mjs [출력폴더]
import fs from 'node:fs';
import path from 'node:path';
import { openGame, press, goToLiveMatch } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || '/workspace/downloads/boxing-v923-fix';
fs.mkdirSync(out, { recursive: true });

async function create(p) {
  await p.waitForTimeout(500);
  await p.click('text=시작하기'); await p.waitForTimeout(350);
  await p.evaluate(() => UI.birthDirect('KOR', '목포', 6)); await p.waitForTimeout(150);
  await press(p, 'UI.birthStart()'); await p.waitForTimeout(300);
  await press(p, 'UI.saveName()'); await p.waitForTimeout(300);
  await p.evaluate(() => UI.createLookDone()); await p.waitForTimeout(250);
  await press(p, "UI.pickTrait('complete')"); await p.waitForTimeout(250);
  await press(p, 'UI.traitDone()'); await p.waitForTimeout(250);
  for (let i = 0; i < 4; i++) { await press(p, 'UI.pickAnswer(0)'); await p.waitForTimeout(250); }
  await press(p, "UI.pickGym('daeseong')"); await p.waitForTimeout(250);
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(260); if (await press(p, 'UI.cineEnd()')) break; await press(p, 'UI.cineNext()'); }
  await p.waitForTimeout(500);
}

const hideLobbyUi = (p) => p.evaluate(() => {
  document.querySelectorAll('.v7-coach, .v7-mb, .v7-bubble, .v916-lookbtn, .v7-nx, .v7-gauges, .v8-moodtag, .v8-sweat, .v8-contact')
    .forEach(e => e.style.display = 'none');
});

const log = { errors: [], bad: [] };

const g = await openGame({ root: '.', deviceScaleFactor: 2 });   // 390×844 모바일
const p = g.page;
try {
  await create(p);

  /* ── ③ 외형 커스텀 증명사진: 헤어 5종 + 눈매·피부톤 */
  await p.evaluate(() => { S.look = { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 }; S.gear.hair = 'hair0'; save(); renderHome(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => UI.openLook());
  await p.waitForTimeout(500);
  const lookPh = [];
  for (let i = 0; i < 5; i++) {
    const st = await p.evaluate(() => {
      const ph = document.querySelector('#lookPh');
      const rig = ph && ph.querySelector('.v923-ph .rig.art');
      const head = ph && ph.querySelector('.headg > .lay.l4');
      return {
        hair: G2.lookTmp.look.hair,
        parts: !!rig, head: head ? head.getAttribute('style').match(/parts\d|base-/g) : null,
        headStyle: head ? head.getAttribute('style').slice(0, 90) : '',
        html: ph ? ph.innerHTML.length + ':' + ph.innerHTML.slice(0, 0) + ph.innerHTML.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) : '',
      };
    });
    lookPh.push(st);
    await p.screenshot({ path: path.join(out, '04-look-hair-' + i + '.jpg'), type: 'jpeg', quality: 85 });
    if (i < 4) { await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(350); }
  }
  // 눈매(동그란 눈) · 피부톤(구릿빛) 미리보기 반영 확인
  await p.evaluate(() => { UI.lookPart('eyes', 1); UI.lookPart('skin', 1); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, '04b-look-hair4-eyes-dark-skin.jpg'), type: 'jpeg', quality: 85 });
  const lookPhAlt = await p.evaluate(() => !!document.querySelector('#lookPh .v923-ph .rig.art'));
  console.log('lookPh', JSON.stringify(lookPh));
  console.log('lookPhAlt', lookPhAlt);
  log.lookPh = lookPh;

  /* 저장 → 선수 탭(프로필) 미리보기 */
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(500);
  await p.evaluate(() => UI.go('player'));
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, '05-player-tab.jpg'), type: 'jpeg', quality: 85 });
  const playerPhoto = await p.evaluate(() => ({
    v9p: !!document.querySelector('.v9p-photo .v923-ph .rig.art'),
    pf: !!document.querySelector('.pf-photo .v923-ph .rig.art'),
    imgs: document.querySelectorAll('.v9p-photo img[src*="face-h"], .pf-photo img[src*="face-h"]').length,
  }));
  console.log('playerPhoto', playerPhoto);
  log.playerPhoto = playerPhoto;
  const v9p = await p.$('.v9p-photo'); if (v9p) await v9p.screenshot({ path: path.join(out, '05b-player-photo.png') });
  await p.evaluate(() => UI.go('home'));
  await p.waitForTimeout(450);

  /* ── ② 로비 표정 기호 (.v99-emo) — 기본 흑발 · 금발 */
  await p.evaluate(() => { S.look = { face: 1, eyes: 0, nose: 1, hair: 0, skin: 0 }; S.gear.hair = 'hair0'; save(); renderHome(); });
  await p.waitForTimeout(350);
  for (const m of ['normal', 'smile', 'serious', 'panic']) {
    await p.evaluate((m) => V99EMO.set(m), m);
    await p.waitForTimeout(220);
    await hideLobbyUi(p);
    const el = await p.$('.v7-hero');
    if (el) await el.screenshot({ path: path.join(out, '07-lobby-emo-' + m + '.png') });
  }
  await p.evaluate(() => { S.look = { face: 1, eyes: 0, nose: 1, hair: 4, skin: 2 }; S.gear.hair = 'hair4'; save(); renderHome(); V99EMO.set('serious'); });
  await p.waitForTimeout(300);
  await hideLobbyUi(p);
  let el = await p.$('.v7-hero');
  if (el) await el.screenshot({ path: path.join(out, '07b-lobby-gold-emo-serious.png') });
  await p.evaluate(() => V99EMO.set('smile'));
  await p.waitForTimeout(220);
  el = await p.$('.v7-hero');
  if (el) await el.screenshot({ path: path.join(out, '07c-lobby-gold-emo-smile.png') });

  /* ── ④ face5 다크 선글라스 — 금발·흑발·여러 헤어 위에서 */
  for (const h of [4, 0, 2]) {
    await p.evaluate((h) => { V99EMO.set('normal'); S.look = { face: 1, eyes: 0, nose: 1, hair: h, skin: (h === 4 ? 2 : 1) }; S.gear.hair = 'hair' + h; S.gear.face = 'face5'; save(); renderHome(); }, h);
    await p.waitForTimeout(260);
    await hideLobbyUi(p);
    el = await p.$('.v7-hero');
    if (el) await el.screenshot({ path: path.join(out, '06-lobby-face5-hair' + h + '.png') });
  }
  await p.screenshot({ path: path.join(out, '06-lobby-face5-full.jpg'), type: 'jpeg', quality: 85 });
  const sunInfo = await p.evaluate(() => {
    const rig = document.querySelector('.v7-hero .rig.art');
    return { rig: !!rig, svg: !!(rig && rig.querySelector('.lay.l7 svg')), oldCell: !!(rig && rig.querySelector('.lay.l7[style*="background-image"]')) };
  });
  console.log('sunInfo', sunInfo);
  log.sunInfo = sunInfo;

  /* ── ① 표정 패치: 흉상 5종(대화창 크기) × 표정 5종 + 실제 가족 대화창 */
  await p.evaluate(() => { S.gear.face = 'face0'; S.look = { face: 1, eyes: 0, nose: 1, hair: 0, skin: 0 }; S.gear.hair = 'hair0'; save(); renderHome(); });
  await p.waitForTimeout(250);
  await p.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'probeBusts';
    host.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#111;display:flex;gap:8px;padding:8px';
    ['default', 'smile', 'awkward', 'serious', 'sleep'].forEach((e) => {
      const d = document.createElement('div');
      d.style.cssText = 'width:96px;height:96px';
      d.innerHTML = '<span class="v917-pf">' + window.P2.bust({ expr: e }) + '</span>';
      host.appendChild(d);
    });
    document.body.appendChild(host);
  });
  await p.waitForTimeout(500);
  await p.locator('#probeBusts').screenshot({ path: path.join(out, '01-bust-expr-5.png') });
  await p.evaluate(() => document.getElementById('probeBusts').remove());

  await p.evaluate(() => { closeSheet(); document.querySelectorAll('.v916-sc').forEach(n => n.remove()); S.ap = 3; S.flags.fast = false; UI.doAction('family'); });
  await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(out, '01-dialog-family-start.jpg'), type: 'jpeg', quality: 85 });
  for (let i = 0; i < 12; i++) {
    const isMe = await p.evaluate(() => !!document.querySelector('.v917-pf-me'));
    if (isMe) break;
    await p.locator('.v917-box').click({ position: { x: 210, y: 34 } });
    await p.waitForTimeout(350);
  }
  await p.screenshot({ path: path.join(out, '01-dialog-family-smile.jpg'), type: 'jpeg', quality: 85 });
  const bust = await p.$('.v917-pf-me .p2-bust');
  if (bust) await bust.screenshot({ path: path.join(out, '01-dialog-family-smile-bust.png') });
  log.dialogExpr = await p.evaluate(() => ({ expr: window.P2 && P2.expr, me: !!document.querySelector('.v917-pf-me') }));

  /* 휴식 장면 (sleep) */
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); document.querySelectorAll('.v916-sc').forEach(n => n.remove()); S.ap = 3; S.flags.fast = false; UI.doAction('rest'); });
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(out, '02-rest-scene.jpg'), type: 'jpeg', quality: 85 });
  const sleep = await p.$('.v916-sleep');
  if (sleep) await sleep.screenshot({ path: path.join(out, '02-rest-sleep.png') });
  log.restExpr = await p.evaluate(() => {
    const r = document.querySelector('.v916-sleep .p2-rig');
    return r ? r.getAttribute('data-p2-expr') : null;
  });

  /* ── ② 시합: fme 에만 기호, 머리 좌표에 맞게 / 상대(fopp)에는 없음 */
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); document.querySelectorAll('.v916-sc').forEach(n => n.remove()); document.querySelector('.v7-res') && document.querySelector('.v7-res').remove(); S.flags.fast = true; S.look = { face: 1, eyes: 0, nose: 1, hair: 0, skin: 0 }; S.gear.hair = 'hair0'; save(); renderHome(); });
  await p.waitForTimeout(300);
  await goToLiveMatch(p);
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(out, '03-match-full.jpg'), type: 'jpeg', quality: 85 });
  const fme = await p.$('#fme');
  if (fme) await fme.screenshot({ path: path.join(out, '03-match-fme.png') });
  log.matchEmo = await p.evaluate(() => {
    const me = document.querySelector('#fme .rig.art');
    const op = document.querySelector('#fopp .rig.art');
    const emo = me && me.querySelector('.v99-emo');
    const anim = me && me.querySelector('.art-anim');
    const er = emo ? emo.getBoundingClientRect() : null;
    const ar = anim ? anim.getBoundingClientRect() : null;
    const ser = emo ? emo.querySelector('.e-serious path') : null;
    return {
      fmeEmo: !!emo, fmeCls: me ? me.className : '',
      emoInAnim: !!(me && me.querySelector('.art-anim > .v99-emo')),
      emoFillsRig: !!(er && ar && Math.abs(er.width - ar.width) < 1.5 && Math.abs(er.height - ar.height) < 1.5),
      seriousLines: ser ? ser.getAttribute('d') : '',
      foppEmo: !!(op && op.querySelector('.v99-emo')), foppHead: !!(op && op.querySelector('.headg')),
      svgPar: emo ? (emo.querySelector('svg') || {}).getAttribute('preserveAspectRatio') : ''
    };
  });
  console.log('matchEmo', log.matchEmo);
} catch (e) {
  console.error('FAIL', e);
  log.fail = String(e);
} finally {
  log.errors = g.errors.slice();
  log.bad = g.bad.slice();
  fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify(log, null, 1));
  console.log('errors', log.errors, 'bad', log.bad);
  await g.close();
}
