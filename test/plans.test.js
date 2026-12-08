import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlan, summarizePlans, toggleCompletion } from '../src/plans.js';

const input = { title: ' 자료구조 복습 ', subject: ' 자료구조 ', dueDate: '2026-12-14' };
const plan = createPlan(input, 'plan-1');

test('트림한 입력으로 미완료 계획을 만든다', () => {
  assert.deepEqual(plan, {
    id: 'plan-1', title: '자료구조 복습', subject: '자료구조', dueDate: '2026-12-14', status: 'todo',
  });
});

test('공백 제목과 과목, 존재하지 않는 날짜를 거절한다', () => {
  assert.throws(() => createPlan({ ...input, title: ' ' }), /제목/);
  assert.throws(() => createPlan({ ...input, subject: ' ' }), /과목/);
  assert.throws(() => createPlan({ ...input, dueDate: '2026-02-30' }), /마감일/);
});

test('완료 전환과 해제 시 원본 계획을 변경하지 않는다', () => {
  const done = toggleCompletion(plan);
  assert.equal(plan.status, 'todo');
  assert.equal(done.status, 'done');
  assert.deepEqual(toggleCompletion(done), plan);
});

test('계획이 없으면 0%, 3개 중 1개 완료하면 33%다', () => {
  assert.deepEqual(summarizePlans([]), { total: 0, completed: 0, percent: 0 });
  assert.deepEqual(summarizePlans([plan, plan, toggleCompletion(plan)]), {
    total: 3, completed: 1, percent: 33,
  });
});
