// Firestore 보안 규칙 테스트 — demo- 프로젝트 + 로컬 에뮬레이터 (계정·결제 없음)
// 실행: npm run test:rules
import { test, before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch, Timestamp } from 'firebase/firestore';

let env;
const CODE = 'BOX96-1A2B-eyJhcHAiOiJyaW5nLWJveGluZy1saWZlIn0=';

before(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':');
  env = await initializeTestEnvironment({
    projectId: 'demo-boxing-life',
    firestore: { rules: fs.readFileSync('firebase/firestore.rules', 'utf8'), host, port: Number(port) }
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const db = (uid, claims) => (uid ? env.authenticatedContext(uid, claims) : env.unauthenticatedContext()).firestore();
const seed = (fn) => env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore()));
const save = (rev, extra = {}) => ({ code: CODE, format: 96, rev, updatedAt: serverTimestamp(), device: 'test', age: 13, months: 0, run: 1, bytes: CODE.length, ...extra });

test('세이브: 본인만 읽고 쓴다', async () => {
  await assertSucceeds(setDoc(doc(db('alice'), 'users/alice/saves/current'), save(1)));
  await assertSucceeds(getDoc(doc(db('alice'), 'users/alice/saves/current')));
  await assertFails(getDoc(doc(db('bob'), 'users/alice/saves/current')));
  await assertFails(setDoc(doc(db('bob'), 'users/alice/saves/current'), save(1)));
  await assertFails(getDoc(doc(db(null), 'users/alice/saves/current')));
});

test('세이브: BOX96- 형식이 아니면 거부', async () => {
  await assertFails(setDoc(doc(db('alice'), 'users/alice/saves/current'), save(1, { code: 'hello' })));
  await assertFails(setDoc(doc(db('alice'), 'users/alice/saves/current'), save(1, { format: 97 })));
  await assertFails(setDoc(doc(db('alice'), 'users/alice/saves/current'), save(1, { extra: true })));
});

test('세이브: rev 는 1씩만 올라간다 (오래된 기기가 최신 세이브를 덮지 못함)', async () => {
  const a = db('alice');
  await assertSucceeds(setDoc(doc(a, 'users/alice/saves/current'), save(1)));
  await assertSucceeds(setDoc(doc(a, 'users/alice/saves/current'), save(2)));
  await assertFails(setDoc(doc(a, 'users/alice/saves/current'), save(2)));   // 같은 rev 재전송
  await assertFails(setDoc(doc(a, 'users/alice/saves/current'), save(5)));   // 건너뛰기
  await assertFails(deleteDoc(doc(a, 'users/alice/saves/current')));         // current 삭제 금지
  await assertSucceeds(setDoc(doc(a, 'users/alice/saves/h1'), save(2)));     // 히스토리
  await assertSucceeds(deleteDoc(doc(a, 'users/alice/saves/h1')));
});

test('랭킹: 누구나 읽지만 클라이언트는 쓸 수 없다', async () => {
  await seed(f => setDoc(doc(f, 'seasons/s1/entries/alice'), { nick: 'al', ovr: 50 }));
  await assertSucceeds(getDoc(doc(db(null), 'seasons/s1/entries/alice')));
  await assertFails(setDoc(doc(db('alice'), 'seasons/s1/entries/alice'), { nick: 'al', ovr: 99 }));
  await assertFails(updateDoc(doc(db('alice'), 'seasons/s1/entries/alice'), { ovr: 99 }));
});

test('프로필: banned 는 본인이 못 바꾼다', async () => {
  const a = db('alice');
  await assertSucceeds(setDoc(doc(a, 'users/alice'), { nick: '도윤', createdAt: serverTimestamp(), platform: 'android', banned: false }));
  await assertFails(setDoc(doc(db('bob'), 'users/alice'), { nick: '해커', createdAt: serverTimestamp(), platform: 'web', banned: false }));
  await assertFails(updateDoc(doc(a, 'users/alice'), { banned: true }));
  await assertSucceeds(updateDoc(doc(a, 'users/alice'), { nick: '도윤2' }));
  await assertSucceeds(updateDoc(doc(db('admin', { admin: true }), 'users/alice'), { banned: true }));
});

function postMsg(fs_, uid, text, mid = 'm' + Math.random().toString(36).slice(2)) {
  const b = writeBatch(fs_);
  b.set(doc(fs_, `rooms/r1/messages/${mid}`), { uid, nick: 'n', text, createdAt: serverTimestamp(), hidden: false, reportCount: 0 });
  b.set(doc(fs_, `users/${uid}`), { lastMsgAt: serverTimestamp() }, { merge: true });
  return b.commit();
}

test('톡방: 로그인·길이·속도 제한', async () => {
  await seed(f => setDoc(doc(f, 'users/alice'), { nick: '도윤', createdAt: Timestamp.now(), platform: 'web', banned: false }));
  await assertFails(postMsg(db(null), 'alice', 'hi'));
  await assertFails(postMsg(db('alice'), 'alice', ''));
  await assertFails(postMsg(db('alice'), 'alice', 'x'.repeat(201)));
  await assertFails(postMsg(db('alice'), 'bob', '남의 이름으로'));
  await assertSucceeds(postMsg(db('alice'), 'alice', '첫 메시지'));
  await assertFails(postMsg(db('alice'), 'alice', '바로 또'));             // 3초 안에 연속 금지
  // lastMsgAt 갱신 없이 메시지만 쓰면 거부
  await assertFails(setDoc(doc(db('alice'), 'rooms/r1/messages/zz'), { uid: 'alice', nick: 'n', text: 'x', createdAt: serverTimestamp(), hidden: false, reportCount: 0 }));
});

test('톡방: 밴 된 사용자는 못 쓴다, 숨김은 관리자만', async () => {
  await seed(async f => {
    await setDoc(doc(f, 'users/bad'), { nick: '밴', createdAt: Timestamp.now(), platform: 'web', banned: true });
    await setDoc(doc(f, 'rooms/r1/messages/m1'), { uid: 'carol', nick: 'c', text: 'hi', createdAt: Timestamp.now(), hidden: false, reportCount: 0 });
  });
  await assertFails(postMsg(db('bad'), 'bad', '안녕'));
  await assertFails(updateDoc(doc(db('alice'), 'rooms/r1/messages/m1'), { hidden: true }));
  await assertSucceeds(updateDoc(doc(db('mod', { admin: true }), 'rooms/r1/messages/m1'), { hidden: true }));
  await assertFails(deleteDoc(doc(db('alice'), 'rooms/r1/messages/m1')));   // 남의 메시지 삭제 금지
  await assertSucceeds(deleteDoc(doc(db('carol'), 'rooms/r1/messages/m1')));
});

test('신고: 만들 수만 있고 읽을 수 없다', async () => {
  const r = { roomId: 'r1', msgId: 'm1', reporter: 'alice', reason: 'abuse', createdAt: serverTimestamp(), status: 'open' };
  await assertSucceeds(setDoc(doc(db('alice'), 'reports/x1'), r));
  await assertFails(getDoc(doc(db('alice'), 'reports/x1')));
  await assertFails(setDoc(doc(db('alice'), 'reports/x2'), { ...r, reporter: 'bob' }));
  await assertFails(setDoc(doc(db('alice'), 'reports/x3'), { ...r, reason: '그냥' }));
  await assertFails(setDoc(doc(db(null), 'reports/x4'), r));
  await assertSucceeds(getDoc(doc(db('mod', { admin: true }), 'reports/x1')));
});

test('차단 목록: 본인 전용', async () => {
  await assertSucceeds(setDoc(doc(db('alice'), 'blocks/alice/list/bob'), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(db('alice'), 'blocks/alice/list/alice'), { at: serverTimestamp() }));
  await assertFails(getDoc(doc(db('bob'), 'blocks/alice/list/bob')));
});

test('닉네임: 중복 선점 방지', async () => {
  await assertSucceeds(setDoc(doc(db('alice'), 'nicknames/도윤'), { uid: 'alice' }));
  await assertFails(setDoc(doc(db('bob'), 'nicknames/도윤'), { uid: 'bob' }));
  await assertFails(setDoc(doc(db('bob'), 'nicknames/민수'), { uid: 'alice' }));
});
