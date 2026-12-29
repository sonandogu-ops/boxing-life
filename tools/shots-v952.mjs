// v9.52 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v952.mjs [출력폴더=/workspace/downloads/boxing-v952-shots]
//   01 시합 타격 임팩트 주스 — 카운터 순간(버스트·플래시·비네트·카메라 펀치·땀방울)
//   02 알바 미니게임 콤보/판정 바운스 — 주문·서빙 (ORDER OK! + COMBO ×2 팝)
//   03 성인 로비 알바 인연 조우 발동 화면
//   04 4-7 / 4-8 유태건 스테이지 해금(클리어) + CH.4 칭호 화면
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v952-shots';
mkdirSync(OUT, { recursive: true });
const V = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function snap(p, name, ms = 300) {
  await p.waitForTimeout(ms);
  await p.evaluate(() => { const t = document.getElementById('toastbox'); if (t) t.classList.remove('on'); });
  await p.waitForTimeout(160);
  await p.evaluate(() => Promise.all([...document.images].map((i) => (i.decode ? i.decode().catch(() => 0) : 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
}

const g = await openGame(V);
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
try {
  await createCharacter(p, { birth: { dec: 6 } });
  await wait(250);
  /* 캡처용: 임팩트 입자 제거 타이머만 잠시 보류(프레임을 오래 붙잡고 찍기 위해서 — 게임 코드 아님) */
  await ev(() => { const _st = window.setTimeout; window.__holdFx = false; window.setTimeout = function (fn, ms) { if (window.__holdFx && typeof fn === 'function' && (ms || 0) <= 900) return _st(function () { }, 0); return _st.apply(window, arguments); }; });

  /* ------------------------------------------------------------------ 01 시합 임팩트 */
  await ev(() => { S.money = 180000; S.v940.guides = {}; S.v940.lv = S.v940.paid = 5; try { closeSheet(); } catch (e) { } G2.view = 'game'; renderHome(); });
  await ev(() => { beginMatch(makeOpponent(1), 1); M.opp.name = '연습 상대'; G2.view = 'match'; renderMatchStart(); });
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await wait(150); }
  await ev(() => { OV.innerHTML = ''; });
  for (let i = 0; i < 12 && (await p.$('.v940-g')); i++) { await p.click('[data-v940-close="start"]'); await wait(300); }
  await p.waitForFunction(() => V96.live, null, { timeout: 15000 });
  await wait(300);
  /* 카운터 어퍼가 꽂히는 순간 — 판정 직후 CSS 애니메이션을 그 프레임에 잠가 캡처한다 */
  await ev(() => {
    const R = V96.R; R.me.x = 40; R.op.x = 54; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0;
    R.op.cd = R.op.dangerAt = 1e9; R.op.windup = null; M.stamina = 100; M.oppHp = 72; M.myHp = 88; M.combo = 0;
    R.me.counterUntil = R.w + 5;
    window.__holdFx = true;
    V96.api.punch('upper');
  });
  await p.waitForFunction(() => { const x = V96.R.me.punch; return x && x.done; }, null, { polling: 'raf' });
  await wait(70);
  await ev(() => { try { document.getAnimations().forEach(a => { const t = a.effect && a.effect.target; if (t && t.closest && t.closest('.v952-fx')) { try { a.pause(); } catch (e) { } } }); } catch (e) { } });
  await p.screenshot({ path: `${OUT}/01-fight-impact-juice-390x844.png`, type: 'png' });
  console.log('01-fight-impact-juice-390x844.png', JSON.stringify(await ev(() => V952.last)));
  await ev(() => { window.__holdFx = false; try { document.getAnimations().forEach(a => { try { a.play(); } catch (e) { } }); } catch (e) { } });
  await ev(() => { try { V96.api.halt(); } catch (e) { } try { closeSheet(); } catch (e) { } OV.innerHTML = ''; const L = document.querySelector('.v952-fx'); if (L) L.remove(); G2.view = 'game'; renderHome(); });

  /* ------------------------------------------------------------------ 02 알바 콤보/판정 */
  await ev(() => { S.age = 16; S.stage = 'student'; S.ap = 5; S.money = 128400; S.fatigue = 14; S.v910.jobs = 0; S.v950.hint.serve = 1; S.stats = { pow: 38, spd: 34, sta: 36, tec: 30, def: 32 }; save(); renderHome(); V950.setRoll(0.99); UI.v910Job('kr_conv'); });
  await wait(500);
  await ev(() => { V950.pick(V950.job.order); V950.pick(V950.job.order); });
  await wait(60);
  await ev(() => { try { document.getAnimations().forEach(a => { const t = a.effect && a.effect.target; if (t && t.closest && t.closest('.v950-pop, .v950-combo')) { try { a.currentTime = 150; a.pause(); } catch (e) { } } }); } catch (e) { } });
  await p.screenshot({ path: `${OUT}/02-job-combo-pop-390x844.png`, type: 'png' });
  console.log('02-job-combo-pop-390x844.png', JSON.stringify(await ev(() => ({ pop: (document.getElementById('v950pop') || {}).className, text: (document.getElementById('v950pop') || {}).textContent, combo: (document.getElementById('v950combo') || {}).textContent, comboCls: (document.getElementById('v950combo') || {}).className }))));
  await ev(() => { try { document.getAnimations().forEach(a => { try { a.play(); } catch (e) { } }); } catch (e) { } if (V950.job && !V950.job.done) V950.skipJob(); });
  await wait(200); await ev(() => { try { closeSheet(); } catch (e) { } });

  /* ------------------------------------------------------------------ 03 성인 알바 인연 조우 */
  await ev(() => {
    S.age = 19; S.stage = 'adult'; S.ap = 5; S.money = 64200; S.fatigue = 12;
    S.monthly = S.monthly || {}; S.monthly.worked = -1; S.monthly.fought = -1; S.monthly.dated = -1;
    S.v950.encPity = 0; S.v950.encTotal = 0; S.v950.encNext = 0; S.love = null; S.married = false;
    try { closeSheet(); } catch (e) { }
    save(); G2.view = 'game'; renderHome();
    V950.setRoll(0.0);
    UI.v93Work();          /* 성인 로비 '알바' 버튼 → V950 openJob mode:'adult' */
    V950.skipJob();        /* 결과 → v9.52 가 성인 모드에서도 인연 조우를 추첨·오픈 */
  });
  await wait(500);
  console.log('03', JSON.stringify(await ev(() => ({ mode: V950.last && V950.last.mode, enc: !!(V950.enc && V950.enc.partner && V950.enc.partner.name), step: V950.enc && V950.enc.step }))));
  await snap(p, '03-adult-job-encounter-390x844', 300);

  /* ------------------------------------------------------------------ 04 4-7 / 4-8 유태건 */
  await ev(() => {
    try { closeSheet(); } catch (e) { }
    /* 서도현 2승 → 유태건 1·2차전 2승까지 마친 상태 = 유태건 라이벌 전적 4승(4-7 n=3 · 4-8 n=4) */
    S.rival = { i: 1, stage: 2, meets: 4, wins: 4, losses: 0, lastSeason: 9, last: 'win' };
    S.age = 18; S.seasonNo = 10; S.stage = 'student';
    S.stats = { pow: 64, spd: 60, sta: 62, tec: 58, def: 56 }; S.wins = 38; S.losses = 2;
    S.flags.cityChamp = true; S.flags.firstMatchDone = true; S.pro = true; S.proDebutDone = true;
    V946.ensure(S);
    ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10', '2-1', '2-3', '2-4', '2-6', '2-7', '2-8', '2-9', '2-10',
      '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-9', '4-10', '4-11', '4-12'].forEach(id => { S.v946.clear[id] = 1; });
    V946.sync(false);
    save();
    V946.tab(3);           /* CH.4 */
    V946.open();
  });
  await p.waitForSelector('.v946', { timeout: 6000 });
  await wait(600);
  await ev(() => { const b = document.querySelector('.v946-boss[data-v946-st="4-7"]'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'center' }); });
  await wait(300);
  console.log('04', JSON.stringify(await ev(() => ({ s47: V946.state(V946.stages.find(s => s.id === '4-7')), s48: V946.state(V946.stages.find(s => s.id === '4-8')), titles: S.v946.titles }))));
  await snap(p, '04-ch4-yutaegeon-unlocked-390x844', 300);

  console.log('errors', g.errors.slice(0, 6), g.bad.slice(0, 6));
} finally {
  await g.close();
}
