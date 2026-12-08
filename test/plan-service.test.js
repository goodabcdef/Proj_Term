import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlanService } from '../src/plan-service.js';

test('계획 서비스가 구독과 계획 명령을 저장소에 전달한다', async () => {
  const rows = new Map();
  const unsubscribe = () => {};
  const service = createPlanService({
    observe: (next) => { next([...rows.values()]); return unsubscribe; },
    add: async (plan) => { rows.set(plan.id, plan); },
    update: async (id, change) => { rows.set(id, change(rows.get(id))); },
    remove: async (id) => { rows.delete(id); },
  });
  const input = { title: '복습', subject: '자료구조', dueDate: '2026-12-15' };
  assert.equal(service.observe((snapshot) => assert.deepEqual(snapshot, [])), unsubscribe);
  await service.add(input);
  const [id] = rows.keys();
  await service.toggle(id);
  await assert.rejects(service.edit(id, input), /해제/);
  await service.toggle(id);
  await service.edit(id, { ...input, title: '오답 정리' });
  assert.equal(rows.get(id).title, '오답 정리');
  await service.remove(id);
  assert.equal(rows.size, 0);
});
