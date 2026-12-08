function validateFields({ title, subject, dueDate }) {
  const name = title.trim();
  const course = subject.trim();
  if (!name || name.length > 80) throw new Error('제목을 1~80자로 입력해 주세요.');
  if (!course || course.length > 30) throw new Error('과목을 1~30자로 입력해 주세요.');
  const date = new Date(dueDate + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dueDate) {
    throw new Error('올바른 마감일을 입력해 주세요.');
  }
  return { title: name, subject: course, dueDate };
}

// getRandomValues is available on the JCloud HTTP endpoint.
function newPlanId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function createPlan(input, id = newPlanId()) {
  return { id, ...validateFields(input), status: 'todo' };
}

// State controls the edit and completion operations for each plan status.
const planStates = {
  todo: {
    edit: (plan, input) => ({ ...plan, ...validateFields(input) }),
    toggle: (plan) => ({ ...plan, status: 'done' }),
  },
  done: {
    edit: () => { throw new Error('완료 표시를 해제한 뒤 수정해 주세요.'); },
    toggle: (plan) => ({ ...plan, status: 'todo' }),
  },
};

export function editPlan(plan, input) {
  return planStates[plan.status].edit(plan, input);
}

export function toggleCompletion(plan) {
  return planStates[plan.status].toggle(plan);
}

const filterStrategies = {
  all: () => true,
  todo: (plan) => plan.status === 'todo',
  done: (plan) => plan.status === 'done',
};

export function filterPlans(plans, filter) {
  return plans.filter(filterStrategies[filter]);
}

export function summarizePlans(plans) {
  const total = plans.length;
  const completed = filterPlans(plans, 'done').length;
  const percent = total ? Math.round(completed / total * 100) : 0;
  return { total, completed, percent };
}
