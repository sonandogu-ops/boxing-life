// v9.45 — [다음 진행] 제거 · 자연스러운 월 흐름 · 한 달 AP 5칸(활동 보상 0.70배)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, press } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');

async function boot(t, opt = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opt });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(1500);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(350);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };

test('v9.45-1 블록: V944 바로 뒤 한 번 · embed 멱등 · 외부 주소/저장소/캔버스/data URI 없음 · AP_MAX 5 · AP_BAL 0.70', () => {
  assert.match(HTML, /<!-- V944E -->\s*<!-- V945S -->/); assert.match(HTML, /<!-- V945E -->\s*(?:<!-- V947S -->[\s\S]*<!-- V947E -->\s*)?(?:<!-- V946S -->[\s\S]*<!-- V946E -->\s*)?(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  for (const m of ['V945S', 'V945E']) assert.equal(HTML.split(`<!-- ${m} -->`).length, 2, m);
  execFileSync('python3', ['tools/v945-embed.py', '--check']);
  const b = HTML.slice(HTML.indexOf('<!-- V945S -->'), HTML.indexOf('<!-- V945E -->') + 15), n = Buffer.byteLength(b);
  assert.ok(n <= 8 * 1024, '용량 ' + n);
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image/);
  assert.match(HTML, /var AP_MAX = 5, AP_BAL = 0\.70;/);
  const code = HTML.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const t of ['한 달은 AP 3칸', 'AP 3칸', '세 칸을 다 쓰면', '[다음 진행]', 'AP 9칸', 'id="btnNext"']) assert.equal(code.includes(t), false, '남은 옛 문구: ' + t);
});

test('v9.45-2 로비: [다음 진행] 없음 · [훈련 · 일상] 풀폭 단일 버튼 · 상단 AP 점 5칸 · 잘림 없음', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const b = document.getElementById('btnTrain'), row = b.parentNode.getBoundingClientRect(), br = b.getBoundingClientRect();
    const dots = [...document.querySelectorAll('.v7-apd i')], chip = document.querySelector('.v7-k.ap'), apd = document.querySelector('.v7-apd').getBoundingClientRect();
    return {
      next: !!document.getElementById('btnNext'), btns: [...document.querySelectorAll('.v7-dock .v7-btns button')].map(x => x.id),
      bw: Math.round(br.width), rw: Math.round(row.width), bh: Math.round(br.height),
      dots: dots.length, on: dots.filter(d => d.classList.contains('on')).length, dotW: dots[0].getBoundingClientRect().width,
      fit: apd.right <= chip.getBoundingClientRect().right - 3, hud: document.querySelector('.v7-hud').scrollWidth - document.querySelector('.v7-hud').clientWidth,
      page: document.documentElement.scrollWidth - window.innerWidth,
      pips: document.querySelectorAll('#btnTrain .pip').length, sub: document.querySelector('#btnTrain .bt span').innerText.replace(/\s+/g, ' '),
      nextText: document.querySelector('.v7-lobby').innerText.indexOf('다음 진행'), ap: apLeft(), apMax: apMax(),
    };
  });
  assert.equal(r.next, false, '[다음 진행] 버튼 없음');
  assert.deepEqual(r.btns, ['btnTrain'], '액션 버튼은 [훈련 · 일상] 하나');
  assert.ok(Math.abs(r.bw - r.rw) <= 1, '풀폭: ' + r.bw + ' / ' + r.rw);
  assert.equal(r.bh, 64); assert.equal(r.ap, 5); assert.equal(r.apMax, 5);
  assert.deepEqual([r.dots, r.on, r.dotW, r.pips], [5, 5, 5.5, 5]);
  assert.equal(r.fit, true, 'AP 5점이 칩 안에 들어온다');
  assert.equal(r.hud, 0); assert.equal(r.page, 0);
  assert.match(r.sub, /AP\s*남음/); assert.equal(r.nextText, -1);
  clean(g);
});

test('v9.45-3 AP 5→4→3→2→1→0 · 다섯 번째 결과 카드를 닫으면 별도 버튼 없이 저절로 월말 결산 → 다음 달 AP 5칸', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { S.flags.mgOff = true; S.flags.fast = false; S.fatigue = 10; save(); renderHome(); });
  await p.evaluate(() => UI.pickTraining()); await p.waitForTimeout(500);
  const seen = [];
  for (let i = 0; i < 5; i++) {
    const clicked = await p.evaluate(() => { const cs = [...document.querySelectorAll('.v8-card:not(.off)')]; const c = cs.find(x => /(^|\s)1 AP/.test(x.innerText) && !/2 AP/.test(x.innerText)) || cs[0]; if (!c) return false; c.click(); return true; });
    assert.equal(clicked, true, '훈련 카드 ' + (i + 1));
    await p.waitForSelector('.v7-act.settled');
    const s = await p.evaluate(() => ({ ap: apLeft(), cta: document.querySelector('.v7-cta').innerText.replace(/\s+/g, ' ') }));
    seen.push(s.ap); assert.match(s.cta, new RegExp('AP ' + s.ap + ' / 5'));
    await p.evaluate(() => document.querySelector('.v7-cta').click());
    await p.waitForTimeout(i === 4 ? 1000 : 550);
    if (i < 4) assert.equal(await p.evaluate(() => [S.months, !!OV.innerHTML].join('/')), '0/false', '아직 이번 달');
  }
  assert.deepEqual(seen, [4, 3, 2, 1, 0]);
  const end = await p.evaluate(() => ({ m: S.months, ap: apLeft(), report: (document.querySelector('.overlay .sheet') || {}).innerText.replace(/\s+/g, ' ') }));
  assert.equal(end.m, 1, '한 달 넘어감'); assert.equal(end.ap, 5, '다음 달 AP 5칸'); assert.match(end.report, /한 달이 지났다/);
  await p.evaluate(() => UI.v93AfterMonth()); await p.waitForTimeout(600);
  for (let i = 0; i < 6; i++) { const ok = await p.evaluate(() => { const b = document.querySelector('.overlay .sheet .cta') || document.querySelector('.overlay .sheet .choice'); if (b) { b.click(); return true; } return false; }); if (!ok) break; await p.waitForTimeout(450); }
  const lob = await p.evaluate(() => ({ ap: apLeft(), sub: document.querySelector('#btnTrain .bt span').innerText.replace(/\s+/g, ' '), oc: document.getElementById('btnTrain').getAttribute('onclick') }));
  assert.equal(lob.ap, 5); assert.match(lob.sub, /AP\s*남음/); assert.equal(lob.oc, 'UI.pickTraining()');
  clean(g);
});

test('v9.45-4 알바도 5번째 활동이면 결과 시트를 닫자 저절로 월말 · 일당·피로 0.70배(22,000→15,400 · 8→6)', async t => {
  const g = await boot(t), p = g.page;
  const j = await p.evaluate(() => ({ pay: V910.job('kr_flyer').pay, fat: V910.job('kr_flyer').fat, conv: V910.job('kr_conv').pay }));
  assert.deepEqual(j, { pay: 15400, fat: 6, conv: 29400 });
  await p.evaluate(() => { S.ap = 1; S.fatigue = 10; S.injury = 0; S.money = 50000; save(); renderHome(); });
  await p.evaluate(() => { UI.pickTraining(); UI.v8TrainTab('job'); UI.v910Job('kr_flyer'); });
  await p.waitForTimeout(300);
  await p.evaluate(() => V914.skipJob()); await p.waitForTimeout(450);
  const sheet = await p.evaluate(() => ({ ap: apLeft(), cta: document.querySelector('.overlay .sheet .cta').innerText.replace(/\s+/g, ' '), money: S.money }));
  assert.equal(sheet.ap, 0); assert.match(sheet.cta, /AP 0 \/ 5/); assert.equal(sheet.money, 65400, '+15,400');
  await p.evaluate(() => document.querySelector('.overlay .sheet .cta').click()); await p.waitForTimeout(900);
  const end = await p.evaluate(() => ({ m: S.months, ap: apLeft(), report: (document.querySelector('.overlay .sheet') || {}).innerText.replace(/\s+/g, ' ') }));
  assert.equal(end.m, 1); assert.equal(end.ap, 5); assert.match(end.report, /한 달이 지났다/);
  assert.equal(await p.evaluate(() => !!document.querySelector('.overlay .v914mg')), false, '알바 판이 남지 않는다');
  clean(g);
});

test('v9.45-5 옛 세이브 3→5칸 마이그레이션: 이번 달에 쓴 칸은 유지 · 두 번 불러도 더 안 늘어남 · 새 인생 보호', async t => {
  const g = await boot(t), p = g.page;
  const out = {};
  for (const [apOld, want] of [[2, 4], [3, 5], [0, 2], [1, 3]]) {
    await p.evaluate(apOld => { delete S.v945; S.ap = apOld; save(); }, apOld);
    await p.reload({ waitUntil: 'networkidle' });
    assert.equal(await press(p, 'UI.continueGame()'), true);
    await p.waitForTimeout(500);
    out['ap' + apOld] = await p.evaluate(() => [apLeft(), S.v945 && S.v945.ap5]);
    assert.deepEqual(out['ap' + apOld], [want, 1], '옛 ap=' + apOld);
    await p.evaluate(() => closeSheet());
  }
  await p.evaluate(() => { S.ap = 3; save(); });
  await p.reload({ waitUntil: 'networkidle' }); await press(p, 'UI.continueGame()'); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => apLeft()), 3, '두 번 불러도 그대로');
  const fresh = await p.evaluate(() => { S.v945 = { ap5: 2 }; S.ap = 4; save(); return 0; });
  await p.reload({ waitUntil: 'networkidle' }); await press(p, 'UI.continueGame()'); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => apLeft()), 4, '새 인생(ap5:2) 표시가 있으면 마이그레이션하지 않는다');
  clean(g);
});

test('v9.45-6 안내 문구: 하는 법·AP 안내·용어 풀이·첫 달 안내 모두 5칸 기준이고 [다음 진행]을 안내하지 않는다', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => UI.help()); await p.waitForTimeout(250);
  const help = await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText.replace(/\s+/g, ' '));
  assert.match(help, /한 달 = AP 5칸/); assert.match(help, /다섯 칸을 다 쓰면 달이 저절로 끝나고/); assert.equal(help.indexOf('다음 진행'), -1);
  await p.evaluate(() => closeSheet());
  await p.evaluate(() => UI.openAPInfo()); await p.waitForTimeout(250);
  const ap = await p.evaluate(() => (document.querySelector('.overlay .sheet') || {}).innerText.replace(/\s+/g, ' '));
  assert.match(ap, /남은 행동 5 \/ 5/); assert.match(ap, /다섯 칸을 다 쓰면 달이 끝나고, 석 달\(15칸\)마다/); assert.equal(ap.indexOf('다음 진행'), -1);
  await p.evaluate(() => closeSheet());
  await p.click('[data-v938-tip="ap"]'); assert.match(await p.innerText('.v938-pop'), /AP — 한 달에 5칸/);
  assert.match(await p.evaluate(() => String(V938.STEPS ? '' : (document.body.innerText.includes('[다음 진행]') ? '' : 'ok'))), /ok/);
  const tut = HTML.slice(HTML.indexOf('<!-- V938S -->'), HTML.indexOf('<!-- V938E -->'));
  assert.match(tut, /다섯 칸을 다 쓰면 한 달이 저절로 마무리돼요/); assert.match(tut, /hit: '#v932task', also: '#btnTrain'/); assert.equal(tut.indexOf('btnNext'), -1);
  clean(g);
});
