import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlan, editPlan, filterPlans, summarizePlans, toggleCompletion } from '../src/plans.js';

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

test('수정 시 기존 계획 ID와 상태를 유지하고 입력을 검증한다', () => {
  const edited = editPlan(plan, { ...input, title: ' 새 제목 ' });
  assert.equal(edited.title, '새 제목');
  assert.equal(edited.id, plan.id);
  assert.equal(edited.status, plan.status);
  assert.equal(plan.title, '자료구조 복습');
  assert.throws(() => editPlan(plan, { ...input, subject: ' ' }), /과목/);
});

test('완료한 계획은 완료를 해제한 뒤 수정할 수 있다', () => {
  const done = toggleCompletion(plan);
  assert.throws(() => editPlan(done, input), /해제/);
  assert.equal(editPlan(toggleCompletion(done), input).status, 'todo');
});

test('전체, 미완료, 완료 필터를 적용하며 달성률은 전체를 기준으로 계산한다', () => {
  const done = toggleCompletion(createPlan(input, 'plan-2'));
  const plans = [plan, done];
  assert.deepEqual(filterPlans(plans, 'all'), plans);
  assert.deepEqual(filterPlans(plans, 'todo'), [plan]);
  assert.deepEqual(filterPlans(plans, 'done'), [done]);
  assert.deepEqual(filterPlans([], 'done'), []);
  assert.equal(summarizePlans(plans).percent, 50);
});

test('별도 ID를 넘기지 않으면 128비트 ID를 생성한다', () => {
  const first = createPlan(input).id;
  const second = createPlan(input).id;
  assert.match(first, /^[0-9a-f]{32}$/);
  assert.notEqual(first, second);
});
