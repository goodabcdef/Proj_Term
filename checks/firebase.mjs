import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer, getDocsFromServer, getFirestore, setDoc, updateDoc } from 'firebase/firestore';

const projectId = 'demo-study-plan';
const clients = [];
let owner;
let other;
let guest;
let ownerId;

async function client(name, signedIn = true) {
  const app = initializeApp({ apiKey: 'local-emulator', projectId }, name);
  clients.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  if (signedIn) await createUserWithEmailAndPassword(auth, `${name}-${randomUUID()}@example.test`, 'test-password');
  return { db, uid: auth.currentUser?.uid };
}

before(async () => {
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const dbHost = process.env.FIRESTORE_EMULATOR_HOST;
  assert.match(authHost ?? '', /^(localhost|127\.0\.0\.1):9099$/);
  assert.match(dbHost ?? '', /^(localhost|127\.0\.0\.1):8080$/);
  [owner, other, guest] = await Promise.all([client('owner'), client('other'), client('guest', false)]);
  ownerId = owner.uid;
});
after(async () => Promise.all(clients.map((app) => deleteApp(app))));

const plan = { title: '자료구조 복습', subject: '컴퓨터과학', dueDate: '2026-12-15', status: 'todo' };
const path = (client, id) => doc(client.db, 'users', ownerId, 'plans', id);
const denied = { code: 'permission-denied' };

test('소유자는 자신의 계획을 만들고 읽고 수정하고 삭제할 수 있다', async () => {
  const row = path(owner, 'crud');
  await setDoc(row, plan);
  const all = await getDocsFromServer(collection(owner.db, 'users', ownerId, 'plans'));
  assert.ok(all.docs.some(({ id }) => id === row.id));
  assert.deepEqual((await getDocFromServer(row)).data(), plan);
  await updateDoc(row, { title: '오답 정리' });
  assert.equal((await getDocFromServer(row)).data().title, '오답 정리');
  await deleteDoc(row);
  assert.equal((await getDocFromServer(row)).exists(), false);
});

test('다른 계정과 비로그인 사용자의 읽기와 쓰기를 거절한다', async () => {
  const row = path(owner, 'private');
  await setDoc(row, plan);
  for (const client of [other, guest]) {
    const foreign = path(client, 'private');
    await assert.rejects(getDocFromServer(foreign), denied);
    await assert.rejects(getDocsFromServer(collection(client.db, 'users', ownerId, 'plans')), denied);
    await assert.rejects(setDoc(path(client, 'created-by-other'), plan), denied);
    await assert.rejects(updateDoc(foreign, { title: '수정 시도' }), denied);
    await assert.rejects(deleteDoc(foreign), denied);
  }
  assert.deepEqual((await getDocFromServer(row)).data(), plan);
});

test('완료한 계획은 완료를 해제한 뒤 수정할 수 있고 잘못된 문서는 거절한다', async () => {
  const row = path(owner, 'state');
  await assert.rejects(setDoc(row, { ...plan, status: 'done' }), denied);
  await assert.rejects(setDoc(row, { ...plan, extra: true }), denied);
  await setDoc(row, plan);
  await assert.rejects(updateDoc(row, { status: 'done', title: '동시 변경' }), denied);
  await updateDoc(row, { status: 'done' });
  await assert.rejects(updateDoc(row, { title: '완료 후 변경' }), denied);
  await assert.rejects(updateDoc(row, { status: 'todo', title: '동시 변경' }), denied);
  await updateDoc(row, { status: 'todo' });
  await updateDoc(row, { title: '해제 후 변경' });
  assert.equal((await getDocFromServer(row)).data().title, '해제 후 변경');
});
