import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { filterPlans, summarizePlans } from './plans.js';
import { connectFirebase } from './firebase.js';
import { createPlanService } from './plan-service.js';
import './style.css';

const filters = [
  { value: 'all', label: '전체' },
  { value: 'todo', label: '미완료' },
  { value: 'done', label: '완료' },
];

function errorMessage(error) {
  const messages = {
    'auth/invalid-credential': '이메일과 비밀번호를 확인해 주세요.',
    'auth/email-already-in-use': '이미 가입된 이메일이에요. 로그인해 주세요.',
    'auth/weak-password': '비밀번호가 너무 짧거나 보안 기준에 맞지 않아요.',
    'auth/operation-not-allowed': 'Firebase에서 이메일/비밀번호 로그인을 사용 설정해 주세요.',
    'auth/network-request-failed': '연결을 확인한 뒤 다시 시도해 주세요.',
    'auth/too-many-requests': '시도 횟수가 너무 많아요. 잠시 뒤에 다시 시도해 주세요.',
    'permission-denied': '접근 권한이 없어요. 계정과 Firestore 규칙을 확인해 주세요.',
    unavailable: '저장 서버에 연결할 수 없어요. 연결을 확인해 주세요.',
  };
  return messages[error.code] ?? (error.code ? '작업을 완료하지 못했어요. 잠시 뒤 다시 시도해 주세요.' : error.message);
}

function AuthForm({ gateway }) {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const method = registering ? 'register' : 'login';
    setBusy(true);
    setError('');
    try {
      await gateway[method](form.get('email').trim(), form.get('password'));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <header>
        <h1>학습 계획</h1>
        <p>로그인하면 저장한 계획을 이어서 볼 수 있어요.</p>
      </header>
      <form key={registering ? 'register' : 'login'} onSubmit={submit} aria-busy={busy}>
        <h2>{registering ? '회원가입' : '로그인'}</h2>
        <label>이메일<input name="email" type="email" autoComplete="email" required /></label>
        <label>비밀번호<input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'}
          minLength={registering ? 6 : undefined} required /></label>
        <div className="actions">
          <button type="submit" disabled={busy}>{registering ? '가입하기' : '로그인'}</button>
          <button type="button" className="secondary" disabled={busy}
            onClick={() => { setRegistering(!registering); setError(''); }}>
            {registering ? '로그인으로 돌아가기' : '회원가입'}
          </button>
        </div>
        {busy && <p role="status">처리 중…</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  );
}

function PlanForm({ plan, onSave, onCancel, busy }) {
  const editing = Boolean(plan);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await onSave(Object.fromEntries(new FormData(form)))) form.reset();
  }

  return (
    <form onSubmit={submit} aria-busy={busy}>
      <h2>{editing ? '계획 수정' : '새 계획'}</h2>
      <label>제목<input name="title" required maxLength={80} defaultValue={plan?.title} autoFocus={editing} disabled={busy} /></label>
      <label>과목<input name="subject" required maxLength={30} defaultValue={plan?.subject} disabled={busy} /></label>
      <label>마감일<input name="dueDate" type="date" required defaultValue={plan?.dueDate} disabled={busy} /></label>
      <div className="actions">
        <button type="submit" disabled={busy}>{editing ? '수정 저장' : '계획 추가'}</button>
        {editing && <button type="button" className="secondary" onClick={onCancel} disabled={busy}>취소</button>}
      </div>
    </form>
  );
}

function Dashboard({ firebase, user }) {
  const service = useMemo(() => createPlanService(firebase.plans(user.uid)), [firebase, user.uid]);
  const [plans, setPlans] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const editButton = useRef(null);
  const listHeading = useRef(null);
  const progress = summarizePlans(plans ?? []);
  const editing = plans?.find((plan) => plan.id === editingId);
  const visible = filterPlans(plans ?? [], filter);

  useEffect(() => service.observe(setPlans, (failure) => setLoadError(errorMessage(failure))), [service]);

  async function run(operation) {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await operation();
      return true;
    } catch (failure) {
      setError(errorMessage(failure));
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function stopEditing() {
    setEditingId(null);
    // The edit button might have disappeared when a plan was changed elsewhere.
    requestAnimationFrame(() => {
      if (editButton.current?.isConnected) editButton.current.focus();
      else listHeading.current?.focus();
    });
  }

  function savePlan(input) {
    return run(async () => {
      if (editing) {
        await service.edit(editing.id, input);
        stopEditing();
      } else {
        await service.add(input);
        setFilter((current) => current === 'done' ? 'todo' : current);
      }
    });
  }

  function togglePlan(id) {
    return run(async () => {
      await service.toggle(id);
      if (editingId === id) setEditingId(null);
      if (filter !== 'all') listHeading.current?.focus();
    });
  }

  function deletePlan(plan) {
    if (running.current || !window.confirm(`‘${plan.title}’ 계획을 삭제할까요?`)) return;
    return run(async () => {
      await service.remove(plan.id);
      if (editingId === plan.id) setEditingId(null);
      listHeading.current?.focus();
    });
  }

  return (
    <main>
      <header>
        <h1>학습 계획</h1>
        <div className="actions">
          <p className="account">{user.email}</p>
          <button type="button" className="secondary" disabled={busy} onClick={() => run(firebase.auth.logout)}>로그아웃</button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {busy && <p role="status">처리 중…</p>}
      {!plans && !loadError && <p role="status">계획을 불러오는 중…</p>}
      {plans && !loadError && (
        <>
          <section aria-label="달성률">
            <strong>완료 {progress.completed} / {progress.total}개 · {progress.percent}%</strong>
            <progress aria-label="계획 달성률" value={progress.percent} max="100" />
          </section>

          <PlanForm key={editing?.id ?? 'new'} plan={editing} onSave={savePlan} onCancel={stopEditing} busy={busy} />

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
                        <input type="checkbox" checked={plan.status === 'done'} onChange={() => togglePlan(plan.id)} disabled={busy} />
                        <span>{plan.title}</span>
                      </label>
                      <small>{plan.subject} · <time dateTime={plan.dueDate}>{plan.dueDate}</time></small>
                    </div>
                    <div className="actions">
                      {plan.status === 'done' ? (
                        <small className="locked">완료 해제 후 수정 가능</small>
                      ) : (
                        <button type="button" className="secondary" aria-label={`${plan.title} 수정`} disabled={busy}
                          onClick={(event) => { editButton.current = event.currentTarget; setEditingId(plan.id); }}>수정</button>
                      )}
                      <button type="button" className="danger" aria-label={`${plan.title} 삭제`} disabled={busy}
                        onClick={() => deletePlan(plan)}>삭제</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function App({ firebase }) {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => firebase.auth.observe(setUser, (failure) => setError(errorMessage(failure))), [firebase]);
  if (error) return <main><h1>학습 계획</h1><p role="alert">{error}</p></main>;
  if (user === undefined) return <main><h1>학습 계획</h1><p role="status">로그인 상태를 확인하는 중…</p></main>;
  return user ? <Dashboard key={user.uid} firebase={firebase} user={user} /> : <AuthForm gateway={firebase.auth} />;
}

const root = createRoot(document.getElementById('root'));
try {
  root.render(<App firebase={connectFirebase()} />);
} catch (failure) {
  root.render(<main><h1>학습 계획</h1><p role="alert">{errorMessage(failure)}</p></main>);
}
