import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createPlan, summarizePlans, toggleCompletion } from './plans.js';
import './style.css';

function App() {
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState('');
  const progress = summarizePlans(plans);

  function addPlan(event) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const plan = createPlan(Object.fromEntries(new FormData(form)));
      setPlans((current) => [...current, plan]);
      setError('');
      form.reset();
    } catch (failure) {
      setError(failure.message);
    }
  }

  function togglePlan(id) {
    setPlans((current) => current.map((item) => item.id === id ? toggleCompletion(item) : item));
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

      <form onSubmit={addPlan}>
        <h2>새 계획</h2>
        <label>제목<input name="title" required maxLength={80} /></label>
        <label>과목<input name="subject" required maxLength={30} /></label>
        <label>마감일<input name="dueDate" type="date" required /></label>
        <button type="submit">계획 추가</button>
        {error && <p role="alert">{error}</p>}
      </form>

      <section aria-labelledby="plan-list">
        <h2 id="plan-list">내 계획</h2>
        {plans.length === 0 ? <p>아직 등록한 계획이 없어요.</p> : (
          <ul>
            {plans.map((plan) => (
              <li key={plan.id}>
                <label>
                  <input type="checkbox" checked={plan.status === 'done'} onChange={() => togglePlan(plan.id)} />
                  <span>{plan.title}</span>
                </label>
                <small>{plan.subject} · <time dateTime={plan.dueDate}>{plan.dueDate}</time></small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
