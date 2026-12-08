export function createPlan({ title, subject, dueDate }, id = crypto.randomUUID()) {
  const name = title.trim();
  const course = subject.trim();
  if (!name || name.length > 80) throw new Error('제목을 1~80자로 입력해 주세요.');
  if (!course || course.length > 30) throw new Error('과목을 1~30자로 입력해 주세요.');
  const date = new Date(dueDate + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dueDate) {
    throw new Error('올바른 마감일을 입력해 주세요.');
  }
  return { id, title: name, subject: course, dueDate, status: 'todo' };
}

export function toggleCompletion(plan) {
  return { ...plan, status: plan.status === 'todo' ? 'done' : 'todo' };
}

export function summarizePlans(plans) {
  const total = plans.length;
  const completed = plans.filter((plan) => plan.status === 'done').length;
  const percent = total ? Math.round(completed / total * 100) : 0;
  return { total, completed, percent };
}
