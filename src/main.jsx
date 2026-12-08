import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPlan, editPlan, filterPlans, summarizePlans, toggleCompletion } from './plans.js';
import './style.css';

const filters = [
  { value: 'all', label: '전체' },
  { value: 'todo', label: '미완료' },
  { value: 'done', label: '완료' },
];

function PlanForm({ plan, onSave, onCancel }) {
  const [error, setError] = useState('');
  const editing = Boolean(plan);

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      onSave(Object.fromEntries(new FormData(form)));
      form.reset();
      setError('');
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>{editing ? '계획 수정' : '새 계획'}</h2>
      <label>제목<input name="title" required maxLength={80} defaultValue={plan?.title} autoFocus={editing} /></label>
      <label>과목<input name="subject" required maxLength={30} defaultValue={plan?.subject} /></label>
      <label>마감일<input name="dueDate" type="date" required defaultValue={plan?.dueDate} /></label>
      <div className="actions">
        <button type="submit">{editing ? '수정 저장' : '계획 추가'}</button>
        {editing && <button type="button" className="secondary" onClick={onCancel}>취소</button>}
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function App() {
  const [plans, setPlans] = useState([]);
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const editButton = useRef(null);
  const listHeading = useRef(null);
  const progress = summarizePlans(plans);
  const editing = plans.find((plan) => plan.id === editingId);
  const visible = filterPlans(plans, filter);

  function stopEditing() {
    setEditingId(null);
    editButton.current?.focus();
  }

  function savePlan(input) {
    if (editing) {
      const updated = editPlan(editing, input);
      setPlans((current) => current.map((plan) => plan.id === updated.id ? updated : plan));
      stopEditing();
      return;
    }
    const plan = createPlan(input);
    setPlans((current) => [...current, plan]);
    if (filter === 'done') setFilter('todo');
  }

  function togglePlan(id) {
    setPlans((current) => current.map((item) => item.id === id ? toggleCompletion(item) : item));
    if (editingId === id) setEditingId(null);
    if (filter !== 'all') listHeading.current?.focus();
  }

  function deletePlan(plan) {
    if (!window.confirm(`‘${plan.title}’ 계획을 삭제할까요?`)) return;
    setPlans((current) => current.filter(({ id }) => id !== plan.id));
    if (editingId === plan.id) setEditingId(null);
    listHeading.current?.focus();
  }

  return (
    <main>
      <header>
        <h1>학습 계획</h1>
        <p>이 화면에서 추가한 계획은 새로고침하면 사라집니다.</p>
      </header>

      <section aria-label="달성률">
        <strong>완료 {progress.completed} / {progress.total}개 · {progress.percent}%</strong>
        <progress aria-label="계획 달성률" value={progress.percent} max="100" />
      </section>

      <PlanForm key={editing?.id ?? 'new'} plan={editing} onSave={savePlan} onCancel={stopEditing} />

      <section aria-labelledby="plan-list">
        <h2 id="plan-list" tabIndex={-1} ref={listHeading}>내 계획</h2>
        <div className="actions filters" role="group" aria-label="상태별 필터">
          {filters.map(({ value, label }) => (
            <button type="button" className="secondary" key={value} aria-pressed={filter === value}
              onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>
        {visible.length === 0 ? (
          <p>{plans.length === 0 ? '아직 등록한 계획이 없어요.' : '이 상태에 해당하는 계획이 없어요.'}</p>
        ) : (
          <ul>
            {visible.map((plan) => (
              <li key={plan.id}>
                <div>
                  <label>
                    <input type="checkbox" checked={plan.status === 'done'} onChange={() => togglePlan(plan.id)} />
                    <span>{plan.title}</span>
                  </label>
                  <small>{plan.subject} · <time dateTime={plan.dueDate}>{plan.dueDate}</time></small>
                </div>
                <div className="actions">
                  {plan.status === 'done' ? (
                    <small className="locked">완료 해제 후 수정 가능</small>
                  ) : (
                    <button type="button" className="secondary" aria-label={`${plan.title} 수정`}
                      onClick={(event) => { editButton.current = event.currentTarget; setEditingId(plan.id); }}>수정</button>
                  )}
                  <button type="button" className="danger" aria-label={`${plan.title} 삭제`}
                    onClick={() => deletePlan(plan)}>삭제</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
