// v9.10 검증 캡처 — 용돈 0원 자립 · 나라별 알바 · 유혹/배드 엔딩 · 커스텀 적용(겹침)
// 사용: node tools/v910-shots.mjs [out=/workspace/downloads/boxing-v910-jobs]
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter, completeCreate, birthStep, press, visible } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || '/workspace/downloads/boxing-v910-jobs';
fs.mkdirSync(out, { recursive: true });

const shot = (p, name) => p.screenshot({ path: path.join(out, name + '.png') });
const report = [];

async function startGame(birth, opts = {}) {
  const g = await openGame({ deviceScaleFactor: 2, ...opts });
  const p = g.page;
  await p.waitForTimeout(450);
  await p.click('text=시작하기');
  await p.waitForTimeout(500);
  await p.evaluate((b) => { UI.birthDirect(b.country, b.city, b.dec); if (window.V99B && V99B.renderBirth) V99B.renderBirth(); }, birth);
  await p.waitForTimeout(300);
  const cur = await p.evaluate(() => (V99B.cur || {}));
  if (cur.cc !== birth.country || cur.dec !== birth.dec) throw new Error('birth direct 실패 ' + JSON.stringify(cur));
  await shot(p, '01-birth-' + birth.country + '-' + birth.dec + 'q');
  await press(p, 'UI.birthStart()');
  await p.waitForTimeout(300);
  await completeCreate(p);
  await p.waitForTimeout(350);
  return { g, p };
}

/* ── A. 용돈 0원 자립 + 한국 알바 ───────────────────────────────────── */
{
  const { g, p } = await startGame({ country: 'KOR', city: '목포', dec: 2 });
  await shot(p, '02-lobby-self');
  const info = await p.evaluate(() => ({
    allow: S.allowance, self: S.flags.v910Self, route: V910.routeKey(),
    birth: S.birth && S.birth.c
  }));
  report.push({ step: 'self', ...info });
  // 알바 탭
  await p.evaluate(() => UI.pickTraining());
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.v8TrainTab('job'));
  await p.waitForTimeout(400);
  await shot(p, '03-jobs-kor');
  // 첫 알바 (전단지, 1 AP)
  const before = await p.evaluate(() => ({ money: S.money, ap: S.ap }));
  await p.evaluate(() => UI.v910Job('kr_flyer'));
  await p.waitForTimeout(400);
  await shot(p, '04-job-result');
  const after = await p.evaluate(() => ({ money: S.money, ap: S.ap, jobs: S.v910 && S.v910.jobs, tl: (S.v97.tl || []).filter(e => e.k === 'job').map(e => e.t) }));
  report.push({ step: 'firstJob', before, after });
  await p.evaluate(() => UI.afterAction());
  await p.waitForTimeout(400);
  // 연표 (자립·첫 알바 기록)
  await p.evaluate(() => { try { v7CloseAllScenes && v7CloseAllScenes(); } catch (e) { } UI.go('rank'); });
  await p.waitForTimeout(350);
  await p.evaluate(() => UI.v7CareerTab('timeline'));
  await p.waitForTimeout(450);
  await shot(p, '05-timeline-self');
  await g.close();
}

/* ── B. 해외 출생 — 나라별 알바 목록 ────────────────────────────────── */
for (const b of [{ country: 'USA', city: '뉴욕', dec: 5 }, { country: 'JPN', city: '도쿄', dec: 5 }, { country: 'MEX', city: '멕시코시티', dec: 3 }, { country: 'IND', city: '델리', dec: 4 }]) {
  const { g, p } = await startGame(b);
  await p.evaluate(() => UI.pickTraining());
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.v8TrainTab('job'));
  await p.waitForTimeout(400);
  await shot(p, '06-jobs-' + b.country.toLowerCase());
  report.push({
    step: 'jobs-' + b.country,
    ...(await p.evaluate(() => ({ route: V910.routeKey(), country: V910.countryName(), names: V910.allJobs().map(j => j.n) })))
  });
  await g.close();
}

/* ── C. 유혹 → 배드 엔딩 ─────────────────────────────────────────────── */
{
  const { g, p } = await startGame({ country: 'KOR', city: '목포', dec: 6 });
  await p.evaluate(() => V910.force('dope'));
  await p.waitForTimeout(350);
  await shot(p, '07-tempt-dope');
  await p.evaluate(() => UI.v910TemptPick('dope', 1));
  await p.waitForTimeout(300);
  await shot(p, '08-tempt-dope-accept');
  const mid = await p.evaluate(() => ({ pow: S.stats.pow, money: S.money, dope: S.v910.dope }));
  await p.evaluate(() => UI.v910AfterTempt());
  await p.waitForTimeout(300);
  // 적발 시점으로 시간을 넘긴다
  await p.evaluate(() => { S.months = S.v910.dope.caught; S.ap = 0; S.flags.confirmEnd = true; save(); endMonth(); });
  await p.waitForTimeout(1400);
  await shot(p, '09-bad-doping');
  const bad = await p.evaluate(() => ({ ended: S.ended, ending: S.ending, hall: (readHall() || []).length, restart: !!document.querySelector('[onclick="UI.v910Restart()"]') }));
  report.push({ step: 'badDoping', mid, bad });
  await g.close();
}
{
  const { g, p } = await startGame({ country: 'KOR', city: '목포', dec: 6 });
  await p.evaluate(() => V910.force('fix'));
  await p.waitForTimeout(350);
  await shot(p, '10-tempt-fix');
  await p.evaluate(() => UI.v910TemptPick('fix', 0));
  await p.waitForTimeout(300);
  const refused = await p.evaluate(() => ({ trust: S.trust, motiv: S.motiv }));
  await p.evaluate(() => UI.v910AfterTempt());
  await p.waitForTimeout(300);
  await p.evaluate(() => V910.force('fixing'));
  await p.waitForTimeout(500);
  await shot(p, '11-bad-fixing');
  report.push({ step: 'badFixing', refused });
  await g.close();
}
{
  const { g, p } = await startGame({ country: 'KOR', city: '목포', dec: 6 });
  await p.evaluate(() => V910.force('injury'));
  await p.waitForTimeout(500);
  await shot(p, '12-bad-injury');
  await p.evaluate(() => V910.force('vagrant'));
  await p.waitForTimeout(400);
  await shot(p, '13-bad-vagrant');
  await g.close();
}

/* ── D. 커스텀 외형: 전/후 + 작은 아바타 + 겹침 확대 ────────────────── */
{
  const { g, p } = await startGame({ country: 'KOR', city: '목포', dec: 6 });
  await shot(p, '14-lobby-default');
  const avatarSel = await p.evaluate(() => {
    const el = document.querySelector('.pf-photo') || document.querySelector('.id-photo');
    return { has: !!el, html: el ? el.outerHTML.slice(0, 220) : '' };
  });
  // 외형 편집: 헤어(골드)·피부(구릿빛)·눈매 변경 후 저장
  await p.evaluate(() => UI.openLook());
  await p.waitForTimeout(400);
  await shot(p, '15-look-editor-before');
  await p.evaluate(() => {
    const t = G2.lookTmp;
    t.look.hair = 4;   // 골드 블론드
    t.look.skin = 2;   // 구릿빛
    t.look.eyes = 0;   // 동그란 눈(1에서 변경) — SD 눈 레이어 반영 확인
  });
  await p.evaluate(() => { try { UI.lookPart('hair', 0); } catch (e) { } });  // 화면 갱신
  await p.waitForTimeout(400);
  await shot(p, '16-look-editor-after');
  await p.evaluate(() => { S.look = { face: G2.lookTmp.look.face, eyes: 0, nose: G2.lookTmp.look.nose, hair: 4, skin: 2 }; S.gear.hair = 'hair4'; save(); });
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(600);
  await shot(p, '17-lobby-custom');
  const applied = await p.evaluate(() => ({
    look: S.look, gear: S.gear,
    rig: !!document.querySelector('.rig.art .l4'),
    hv: !!document.querySelector('.v910-hv'),
    portrait: (document.querySelector('.pf-photo img, .id-photo img') || {}).src || ''
  }));
  report.push({ step: 'custom', avatarSel, applied });
  // 작은 아바타 확대 컷
  const box = await p.$('.pf-photo, .id-photo');
  if (box) await box.screenshot({ path: path.join(out, '18-avatar-custom.png') });
  await g.close();
}

/* ── E. 레이어 겹침 — 장비 조합별 확대 컷 ───────────────────────────── */
{
  const { g, p } = await startGame({ country: 'KOR', city: '목포', dec: 6 });
  const combos = [
    { n: 'default', gear: { robe: 'robe0', glove: 'glove0', shoe: 'shoe0', hair: 'hair0' } },
    { n: 'uniform-white', gear: { robe: 'robe2', glove: 'glove5', shoe: 'shoe5', hair: 'hair2' } },
    { n: 'coat-black', gear: { robe: 'robe3', glove: 'glove8', shoe: 'shoe8', hair: 'hair4' } },
    { n: 'gold-champ', gear: { robe: 'robe4', glove: 'glove4', shoe: 'shoe4', hair: 'hair1' } }
  ];
  for (const c of combos) {
    await p.evaluate((c) => {
      S.gear = Object.assign({}, S.gear, c.gear);
      S.gearOwned = S.gearOwned || {};
      Object.keys(c.gear).forEach(k => { S.gearOwned[c.gear[k]] = 1; });
      if (c.gear.hair) S.look.hair = parseInt(c.gear.hair.replace('hair', ''), 10) || 0;
      save();
      document.querySelectorAll('#dbg910').forEach(n => n.remove());
      const host = document.createElement('div');
      host.id = 'dbg910';
      host.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;width:300px;height:520px;background:#20242a';
      host.style.transform = 'scale(1.35)';
      host.style.transformOrigin = 'top left';
      host.innerHTML = artOf2({});
      document.body.appendChild(host);
    }, c);
    const el = await p.$('#dbg910');
    await el.screenshot({ path: path.join(out, '20-rig-' + c.n + '.png') });
    const clip = await p.evaluate(() => {
      const a = document.querySelector('#dbg910 .art-anim').getBoundingClientRect();
      return { x: a.x, y: a.y, w: a.width, h: a.height };
    });
    await p.screenshot({ path: path.join(out, '21-rig-' + c.n + '-gloves.png'), clip: { x: clip.x + clip.w * 0.08, y: clip.y + clip.h * 0.30, width: clip.w * 0.84, height: clip.h * 0.28 } });
    await p.screenshot({ path: path.join(out, '22-rig-' + c.n + '-feet.png'), clip: { x: clip.x + clip.w * 0.05, y: clip.y + clip.h * 0.78, width: clip.w * 0.9, height: clip.h * 0.22 } });
  }
  await g.close();
}

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
console.log('shots →', out);
