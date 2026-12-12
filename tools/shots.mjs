// 비교용 스크린샷 — 적용 전/후를 같은 순서·같은 타이밍으로 찍는다
// 사용: node tools/shots.mjs docs/shots/after
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter, goToLiveMatch, landPunch } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || 'docs/shots/after';
fs.mkdirSync(out, { recursive: true });

async function phone() {
  const g = await openGame({ deviceScaleFactor: 2 });
  const p = g.page;
  const shot = (n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 80 });
  await p.waitForTimeout(600);
  await shot('m01-title');
  await createCharacter(p, { onStep: async (s) => { if (s === 'create') await shot('m02-create'); } });
  await shot('m03-lobby');
  await goToLiveMatch(p);
  await p.waitForTimeout(900);
  await shot('m04-match');
  await landPunch(p, 'j', { setup: 'counter' });
  await p.waitForTimeout(150);
  await shot('m05-hit-counter');
  await p.waitForTimeout(700);
  await landPunch(p, 'h', { setup: 'guardbreak' });
  await p.waitForTimeout(220);
  await shot('m06-guard-break');
  await p.waitForTimeout(700);
  await landPunch(p, 'u', { setup: 'ko' });
  await p.waitForTimeout(700);
  await shot('m07-ko');
  const res = { errors: g.errors, bad: g.bad };
  await g.close();
  return res;
}

async function pc() {
  const g = await openGame({ viewport: { width: 1280, height: 800 } });
  const p = g.page;
  const shot = (n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 80 });
  await p.waitForTimeout(600);
  await createCharacter(p);
  await shot('p01-lobby');
  await goToLiveMatch(p);
  await p.waitForTimeout(900);
  await landPunch(p, 'j', { setup: 'counter' });
  await p.waitForTimeout(150);
  await shot('p02-hit-counter');
  await p.waitForTimeout(700);
  await landPunch(p, 'u', { setup: 'ko' });
  await p.waitForTimeout(700);
  await shot('p03-ko');
  const res = { errors: g.errors, bad: g.bad };
  await g.close();
  return res;
}

const a = await phone();
const b = await pc();
console.log(JSON.stringify({ out, phone: a, pc: b }, null, 1));
if (a.errors.length || a.bad.length || b.errors.length || b.bad.length) process.exitCode = 1;
