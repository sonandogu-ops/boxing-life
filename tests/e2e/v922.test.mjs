// v9.22 — 스킬 트리(SP) · 경기 손맛(DODGE·크리티컬·가드 브레이크·피니시) · BGM 신스 회귀 테스트
//  (1) 기본값: 원투 콤보는 시작부터 습득·장착, 슬롯 4칸, 옛 세이브엔 칸을 만들어 준다
//  (2) 훈련 성공 +1 · 대성공 +2 SP (실제 doAction 경로)
//  (3) 습득/장착: SP 차감, 슬롯 4칸 제한
//  (4) 입구: 로비 '스킬' 버튼 · 선수 탭 카드 · 스킬 시트 5노드
//  (5) 경기 HUD: 가드/상대 가드/스턴/상대 스태미나 + 모바일 회피 버튼
//  (6) DODGE: 상대 예비동작에 회피 → 1.2초 카운터 창 + 배너 + FLOW
//  (7) 위빙 카운터: DODGE 창 크리티컬(추가 피해) + 스턴 게이지
//  (8) 가드 브레이커: 가드 중 강타로 내구도 0 → GUARD BREAK
//  (9) 피니시 드라이브: FLOW 100 → FINISH 버튼 → 3연타
//  (10) BGM: 웹오디오 신스가 기존 묵음 설정을 따르고 로비/경기 모드를 바꾼다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch, press } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  return G;
}
test.after(async () => { if (G) await G.close(); });

/* ------------------------------------------------------------------ (1) 기본값 */
test('v9.22-1 원투 콤보는 시작부터 습득·장착 · 슬롯 4칸 · 옛 세이브 호환', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const st = V922.api.state();
    const old = { name: '옛세이브' };
    ensureState(old);            /* v922 칸이 없는 옛 세이브를 넣어 본다 */
    return { st, max: st.max, old: old.v922, slotsN: st.slots.length };
  });
  assert.equal(r.st.learned.includes('combo1'), true, '원투 콤보 기본 습득');
  assert.equal(r.st.slots.includes('combo1'), true, '원투 콤보 기본 장착');
  assert.equal(r.max, 4);
  assert.ok(r.old && r.old.learned && r.old.learned.combo1, '옛 세이브에 v922 칸 생성: ' + JSON.stringify(r.old));
  assert.ok(r.slotsN <= 4);
});

/* ------------------------------------------------------------------ (2) SP 지급 */
test('v9.22-2 훈련 성공 +1 · 대성공 +2 SP, 쉬는 날은 0', async () => {
  const { page: p } = await game();
  const before = await p.evaluate(() => S.v922.sp);
  await p.evaluate(() => { S.ap = 3; S.flags.mgOff = true; save(); });   /* 미니훈련 대신 바로 doAction 경로 */
  await press(p, 'UI.pickTraining()');
  await p.waitForTimeout(400);
  const clicked = await press(p, "UI.v7Run('mitt')");
  await p.waitForTimeout(800);
  assert.equal(clicked, true, '미트 훈련 버튼');
  const r = await p.evaluate(() => ({ sp: S.v922.sp, gain: (window.V922.lastGain || {}), toast: (document.getElementById('toastbox') || {}).textContent || '' }));
  assert.ok(r.sp > before, '훈련으로 SP 획득 (' + before + ' → ' + r.sp + ')');
  assert.match(r.toast, /스킬 포인트/, '토스트 안내: ' + r.toast);
  /* 쉬는 날은 SP 가 없다 */
  const rest = await p.evaluate(() => {
    try { UI.v7CloseAct(); } catch (e) { }
    const sp0 = S.v922.sp;
    try { showActionResult({ tid: 'rest', grade: 'big', gains: {}, odds: { succ: 1, big: 0.1 }, lines: [], fatigue: 0, weight: 0, money: 0, ap: 3 }); } catch (e) { }
    const sp1 = S.v922.sp;
    try { UI.v7CloseAct(); } catch (e) { }
    try { v7CloseAllScenes(); } catch (e) { }   /* 훈련 씬을 닫아 다음 테스트가 로비에서 시작하게 */
    S.flags.mgOff = false;
    return { sp0, sp1 };
  });
  assert.equal(rest.sp1, rest.sp0, '휴식은 SP 를 주지 않는다');
});

/* ------------------------------------------------------------------ (3) 습득·장착 */
test('v9.22-3 습득은 SP 를 깎고, 장착은 4칸까지만', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    S.v922.sp = 30; S.v922.learned = { combo1: 1 }; S.v922.slots = ['combo1'];
    const a = V922.api.learn('weave');           /* 4 */
    const b = V922.api.learn('body');            /* 5 */
    const c = V922.api.learn('gb');              /* 6 */
    const d = V922.api.learn('fin');             /* 8 */
    const spAfter = S.v922.sp;
    /* 슬롯 4칸을 채운 상태에서 하나 더 장착 시도 */
    S.v922.slots = ['combo1', 'weave', 'body', 'gb'];
    const over = V922.api.equip('fin');
    const off = V922.api.equip('body');          /* 같은 스킬을 다시 누르면 해제 */
    const on = V922.api.equip('fin');            /* 빈 칸에 장착 */
    return { a, b, c, d, spAfter, over, off, on, state: V922.api.state() };
  });
  assert.equal(r.a.ok && r.b.ok && r.c.ok && r.d.ok, true, '전부 습득: ' + JSON.stringify(r));
  assert.equal(r.spAfter, 30 - 4 - 5 - 6 - 8, 'SP 차감: ' + r.spAfter);
  assert.equal(r.over.ok, false, '슬롯이 가득이면 장착 거부');
  assert.equal(r.off.ok, true, '다시 누르면 해제');
  assert.equal(r.on.ok, true, '빈 칸에 장착');
  assert.equal(r.state.slots.length, 4);
});

/* ------------------------------------------------------------------ (4) 입구 */
test('v9.22-4 로비 스킬 버튼 · 선수 탭 스킬 카드 · 스킬 시트 5노드', async () => {
  const { page: p } = await game();
  const lobby = await p.evaluate(() => {
    S.v922.sp = 6; S.v922.slots = ['combo1', 'weave', 'gb', 'fin'];
    renderHome();
    const b = [...document.querySelectorAll('.v7-smalls button')].find(e => e.getAttribute('onclick') === 'UI.v922Skills()');
    return { has: !!b, text: b ? b.textContent.trim() : '', dot: !!(b && b.querySelector('.v922-spdot')) };
  });
  assert.equal(lobby.has, true, '로비 스킬 버튼');
  assert.match(lobby.text, /스킬/);
  assert.equal(lobby.dot, true, 'SP 배지');

  await p.evaluate(() => UI.v922Skills());
  await p.waitForTimeout(300);
  const sheet = await p.evaluate(() => ({
    open: !!document.querySelector('.v922sh'),
    nodes: document.querySelectorAll('.v922-node').length,
    names: [...document.querySelectorAll('.v922-node .nm')].map(e => e.textContent.replace(/\s+/g, ' ')),
    slots: document.querySelectorAll('.v922-slots .v922-pip').length
  }));
  assert.equal(sheet.open, true);
  assert.equal(sheet.nodes, 5, '스킬 5개');
  assert.equal(sheet.slots, 4, '슬롯 4칸');
  ['원투 콤보', '위빙 카운터', '바디 블로우', '가드 브레이커', '피니시 드라이브'].forEach(n => {
    assert.ok(sheet.names.join('|').includes(n), '노드 이름: ' + n);
  });

  const player = await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    try { UI.go('home'); } catch (e) { }
    UI.go('player');
    const c = document.querySelector('.v922-card');
    return { has: !!c, txt: c ? c.textContent.replace(/\s+/g, ' ') : '' };
  });
  await p.waitForTimeout(300);
  const player2 = await p.evaluate(() => {
    const c = document.querySelector('.v922-card');
    return { has: !!c, btn: !!(c && c.querySelector('[onclick="UI.v922Skills()"]')) };
  });
  assert.equal(player2.has || player.has, true, '선수 탭 스킬 카드');
  assert.equal(player2.btn, true, '카드에서 시트 열기');
  await p.evaluate(() => UI.go('home'));
  await p.waitForTimeout(250);
});

/* ------------------------------------------------------------------ (5) 경기 HUD */
test('v9.22-5 경기 HUD 게이지 + 모바일 회피 버튼이 조작판에 있다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { S.v922.slots = ['combo1', 'weave', 'gb', 'fin']; V922.refresh(); });
  await goToLiveMatch(p);
  await p.waitForTimeout(700);
  const r = await p.evaluate(() => {
    const pad = document.querySelector('#mact .v96-pad-r');
    const d = document.getElementById('v922dodge');
    return {
      live: V96.live,
      hud: !!document.getElementById('v922hud'),
      gp: !!document.getElementById('v922gp'),
      og: !!document.getElementById('v922og'),
      os: !!document.getElementById('v922os'),
      ot: !!document.getElementById('v922ot'),
      dodge: !!d, dodgeInPad: !!(d && pad && pad.contains(d)),
      dodgeLabel: d ? d.textContent.replace(/\s+/g, '') : '',
      chips: document.querySelectorAll('.v922-chips span').length
    };
  });
  assert.equal(r.live, true, '실시간 시합');
  assert.equal(r.hud, true, 'v922 HUD 줄');
  assert.ok(r.gp && r.og && r.os && r.ot, '가드/상대 가드/스턴/상대 스태미나 게이지');
  assert.equal(r.dodge, true, '회피 버튼');
  assert.equal(r.dodgeInPad, true, '조작판 안에 있어야 한다');
  assert.match(r.dodgeLabel, /회피/);
  assert.equal(r.chips, 4, '장착 스킬 칩 4개');
});

/* ------------------------------------------------------------------ (6) DODGE */
test('v9.22-6 상대 예비동작에 맞춰 회피하면 DODGE! · 1.2초 카운터 창', async () => {
  const { page: p } = await game();
  assert.equal(await p.evaluate(() => !!(window.V96 && V96.live)), true, '시합 중');
  const r = await p.evaluate(async () => {
    const R = V96.R;
    R.op.cd = R.w + 4; R.op.stunT = 0;
    R.op.windup = { cmd: 'hook', at: R.w + 0.18, fin: false, danger: false };
    const mom0 = M.momentum;
    V96.keys['s'] = true;
    await new Promise(r2 => setTimeout(r2, 110));
    V96.keys['s'] = false;
    const ban = document.querySelector('.v922-ban');
    return {
      windup: !!R.op.windup,
      counter: Math.round((R.me.counterUntil - R.w) * 100) / 100,
      dodge: Math.round((R.v922.dodgeUntil - R.w) * 100) / 100,
      banner: ban ? ban.textContent : '',
      mom0, mom1: M.momentum,
      dodges: V922.api.stats().dodges,
      hint: (document.getElementById('v96hint') || {}).textContent || ''
    };
  });
  assert.equal(r.windup, false, '예비동작이 취소된다(흘렸다)');
  assert.ok(r.counter > 0.8 && r.counter <= 1.3, '카운터 창 1.2초: ' + r.counter);
  assert.ok(r.dodge > 0.8, 'DODGE 창: ' + r.dodge);
  assert.match(r.banner, /DODGE/, '배너: ' + r.banner);
  assert.ok(r.mom1 > r.mom0, 'FLOW 증가 ' + r.mom0 + ' → ' + r.mom1);
  assert.ok(r.dodges >= 1);
  assert.match(r.hint, /COUNTER/, '힌트: ' + r.hint);
});

/* ------------------------------------------------------------------ (7) 위빙 카운터 */
test('v9.22-7 DODGE 창의 크리티컬 — 추가 피해 + 스턴 게이지', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    const R = V96.R;
    R.op.x = Math.min(84, Math.max(54, R.me.x + 12)); R.me.x = Math.max(14, Math.min(48, R.op.x - 12));
    R.me.cd = 0; R.me.punch = null; R.me.stunT = 0; R.op.stunT = 0; R.op.cd = R.w + 3;
    R.op.guardT = 0;                       /* 가드 중이면 크리티컬은 터지지 않는다 */
    R.me.counterUntil = R.w + 3; R.v922.dodgeUntil = R.w + 3;
    M.v922.opStun = 0;
    const hp0 = M.oppHp;
    V96.api.punch('hook');
    await new Promise(r2 => setTimeout(r2, 480));
    return { hp0, hp1: M.oppHp, bonus: V922.api.lastBonus(), stun: V922.api.mv().opStun, crits: V922.api.stats().crits };
  });
  assert.ok(r.hp1 < r.hp0, '피해가 들어갔다');
  assert.ok(r.bonus && /CRIT/.test(r.bonus.label), '크리티컬 보너스: ' + JSON.stringify(r.bonus));
  assert.ok(r.bonus.dmg >= 1.5, '추가 피해 ' + r.bonus.dmg);
  assert.ok(r.stun >= 40, '스턴 게이지 ' + r.stun);
  assert.ok(r.crits >= 1);
});

/* ------------------------------------------------------------------ (8) 가드 브레이커 */
test('v9.22-8 가드 중 강타로 가드 내구도 0 → GUARD BREAK', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    S.v922.slots = ['combo1', 'weave', 'body', 'gb'];
    V922.refresh();
    const R = V96.R;
    R.op.x = Math.min(84, Math.max(54, R.me.x + 11)); R.me.x = Math.max(14, Math.min(48, R.op.x - 11));
    R.me.cd = 0; R.me.punch = null; R.me.stunT = 0; R.op.stunT = 0;
    R.op.guardT = R.w + 5; R.op.cd = R.w + 3; R.v922.dodgeUntil = -9;
    M.v922.opGdu = 30; M.v922.opStam = 100;
    V96.api.punch('hook');
    await new Promise(r2 => setTimeout(r2, 480));
    const ban = document.querySelector('.v922-ban');
    return {
      gdu: M.v922.opGdu, stam: M.v922.opStam, guardT: R.op.guardT > R.w,
      stun: R.op.stunT - R.w, breaks: V922.api.stats().breaks,
      banner: ban ? ban.textContent : '', body: V922.api.stats().body
    };
  });
  assert.ok(r.gdu > 30, '내구도가 리셋되며 다시 찬다: ' + r.gdu);
  assert.equal(r.guardT, false, '가드가 벌어진다');
  assert.ok(r.stun > 0.4, '경직 ' + r.stun);
  assert.match(r.banner, /GUARD BREAK/, '배너: ' + r.banner);
  assert.ok(r.breaks >= 1);
  assert.ok(r.stam < 100, '바디 블로우로 상대 스태미나 감소 ' + r.stam);
});

/* ------------------------------------------------------------------ (9) 피니시 드라이브 */
test('v9.22-9 FLOW 100 → FINISH 버튼 → 3연타 필살', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    S.v922.slots = ['combo1', 'weave', 'gb', 'fin'];
    V922.refresh();
    M.momentum = 100; M.hyper = 0;
    const R = V96.R;
    R.op.stunT = R.w + 4; R.op.cd = R.w + 4; R.op.windup = null;
    await new Promise(r2 => setTimeout(r2, 220));
    const btn = document.getElementById('v96sp');
    const before = { ready: V922.api.finReady(), text: btn.textContent, cls: btn.className, hp: M.oppHp, fin: V922.api.stats().fin };
    const ok = UI.v96Special();
    const overlay = !!document.getElementById('v922finfx');
    await new Promise(r2 => setTimeout(r2, 4200));
    return {
      before, ok, overlay,
      hits: V922.fin.hits, fin: V922.api.stats().fin,
      hp1: Math.round(M.oppHp), flow: Math.round(M.momentum),
      running: V922.fin.running
    };
  });
  assert.equal(r.before.ready, true, 'FLOW 100 이면 발동 준비');
  assert.equal(r.before.text, 'FINISH', '버튼 문구: ' + r.before.text);
  assert.match(r.before.cls, /v922-fin/, '버튼 강조: ' + r.before.cls);
  assert.equal(r.overlay, true, '전용 연출');
  assert.ok(r.hits >= 3, '3연타: ' + r.hits);
  assert.ok(r.hp1 < r.before.hp, '피해 ' + r.before.hp + ' → ' + r.hp1);
  assert.equal(r.flow, 0, 'FLOW 소모');
  assert.equal(r.running, false, '연출 종료');
});

/* ------------------------------------------------------------------ (10) BGM */
test('v9.22-10 BGM 은 웹오디오 신스 · 묵음 설정을 그대로 존중', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    const st = BGM.status();
    BGM.lobby();
    const lobby = V922.api.audio();
    BGM.match();
    const match = V922.api.audio();
    const m0 = BGM.isMuted();
    const mm = BGM.toggle();                 /* 켜기/끄기 */
    const muted = V922.api.audio();
    BGM.toggle();                            /* 되돌리기 */
    return { synth: st.synth, lobby: lobby.mode, match: match.mode, m0, mm, mutedMuted: muted.muted, playing: muted.playing, key: localStorage.getItem('boxing-life.bgm.v1') };
  });
  assert.equal(r.synth, true, '신스 BGM 객체');
  assert.equal(r.lobby, 'lobby', '로비 모드');
  assert.equal(r.match, 'match', '경기 모드');
  assert.equal(r.mm, !r.m0, '토글이 뒤집힌다');
  assert.equal(r.mutedMuted, r.mm, '토글 결과가 신스에도 반영');
  if (r.mm) assert.equal(r.playing, false, '묵음이면 재생하지 않는다');
  assert.ok(r.key === null || r.key === '0' || r.key === '1', '기존 저장 키 사용: ' + r.key);
});

test('v9.22-11 콘솔 에러·404 없음', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
  assert.deepEqual(G.errors, []);
  assert.deepEqual(G.bad, []);
});
