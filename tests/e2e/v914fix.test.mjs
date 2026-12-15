// v9.14fix — AUTO 스파링에서 두 캐릭터가 한 덩어리로 겹쳐 보이던 문제(간격 15) 회귀 테스트
// 그림 몸통 폭이 화면의 약 24%라, 간격이 20 아래로 내려가면 두 캐릭터가 붙어 한 명처럼 보인다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

async function openSpar() {
  const g = await openGame();
  const p = g.page;
  await p.waitForTimeout(500);
  await createCharacter(p);
  await p.evaluate(() => { closeSheet(); renderHome(); });
  await p.waitForTimeout(250);
  await p.evaluate(() => V914.startTutorial(true));
  await p.waitForFunction(() => !!(window.V96 && V96.R && V96.live), null, { timeout: 15000 });
  return g;
}

test('AUTO 스파링: 두 캐릭터가 겹치지 않는 간격(≥18)을 지키고, 서로 펀치를 주고받는다', async () => {
  const g = await openSpar();
  try {
    const p = g.page;
    const samples = [];
    for (let i = 0; i < 90; i++) {
      await p.waitForTimeout(100);
      const r = await p.evaluate(() => {
        const R = window.V96 && V96.R;
        if (!R) return null;
        const st = document.getElementById('stage');
        const me = document.getElementById('fme'), op = document.getElementById('fopp');
        if (!st || !me || !op) return null;
        const sr = st.getBoundingClientRect(), mr = me.getBoundingClientRect(), or = op.getBoundingClientRect();
        return { D: R.op.x - R.me.x, ovl: (mr.right - or.left) / sr.width * 100 };
      });
      if (r) samples.push(r);
    }
    const stats = await p.evaluate(() => ({ thrown: M.stats.thrown, oppThrown: M.stats.oppThrown }));
    assert.ok(samples.length >= 60, '샘플 수: ' + samples.length);

    const minD = Math.min(...samples.map(s => s.D));
    const avgD = samples.reduce((a, s) => a + s.D, 0) / samples.length;
    const maxOvl = Math.max(...samples.map(s => s.ovl));
    assert.ok(minD >= 18, '최소 간격 ' + minD.toFixed(1) + ' — 15까지 붙던 예전 AUTO로 돌아가면 실패');
    assert.ok(avgD >= 21, '평균 간격 ' + avgD.toFixed(1) + ' — 잽 사거리 바깥에서 견제해야 한다');
    assert.ok(maxOvl <= 10, '그림 겹침 최대 ' + maxOvl.toFixed(1) + '% (무대 폭 대비)');
    assert.ok(stats.thrown >= 3, 'AUTO가 펀치를 던진다: ' + stats.thrown);
    assert.ok(stats.oppThrown >= 1, '상대도 반격한다: ' + stats.oppThrown);
  } finally { await g.close(); }
});

test('겹침 방지 클램프: 붙여 놓아도 어퍼 사거리(13) 안까지만 — 최소 간격 12', async () => {
  const g = await openSpar();
  try {
    const p = g.page;
    /* AUTO를 끄고 두 캐릭터를 완전히 붙여 놓는다 → 다음 프레임의 클램프가 12까지만 벌린다
       (상대가 곧바로 물러나므로 같은 프레임 안에서 읽는다) */
    const r = await p.evaluate(() => new Promise((done) => {
      S.flags.auto = false;
      V96.inp.axis = 0;
      const R = V96.R;
      R.op.x = 54; R.me.x = 48;
      R.me.cd = 0; R.me.punch = null; R.me.stunT = 0;
      R.op.windup = null; R.op.guardT = 0; R.op.cd = R.w + 5;
      const before = R.op.x - R.me.x;
      requestAnimationFrame(() => done({ before, D: R.op.x - R.me.x, meX: R.me.x, opX: R.op.x }));
    }));
    assert.ok(r.D >= 12, '최소 간격 12 아래로는 붙지 않는다: ' + r.D.toFixed(1) + ' (before ' + r.before.toFixed(1) + ')');
    assert.ok(r.D <= 13.5, '어퍼(13)가 닿는 한계까지만 — 더 벌리면 상단 펀치가 죽는다: ' + r.D.toFixed(1));
  } finally { await g.close(); }
});
