import fs from 'node:fs';
import path from 'node:path';
import { openGame, completeCreate, birthStep, press } from '../tests/e2e/flow.mjs';
const out='/workspace/downloads/boxing-v910-jobs';
const g = await openGame({ deviceScaleFactor:3 }); const p = g.page;
await p.waitForTimeout(450); await p.click('text=시작하기'); await p.waitForTimeout(500);
await birthStep(p,{country:'KOR',city:'목포',dec:6}); await completeCreate(p); await p.waitForTimeout(800);
const av=async n=>{const el=await p.$('.v7-av'); if(el) await el.screenshot({path:path.join(out,n+'.png')});};
await av('18-avatar-default');
for (const hair of [4,2,1,3]) {
  await p.evaluate((h)=>{ S.look.hair=h; ensureGear(); S.gear.hair='hair'+h; S.gearOwned['hair'+h]=1; save(); renderHome(); }, hair);
  await p.waitForTimeout(400);
  await av('18-avatar-h'+hair);
}
console.log(JSON.stringify(await p.evaluate(()=>({mini:!!document.querySelector('.v910-mr-in .rig'), err:null})),null,1));
console.log('errors', JSON.stringify(g.errors.slice(0,4)));
await g.close();
