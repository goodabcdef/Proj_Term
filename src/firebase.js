import { initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth,
  onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getFirestore,
  onSnapshot, runTransaction, setDoc,
} from 'firebase/firestore';

export function connectFirebase() {
  const emulated = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === 'true';
  const config = emulated ? {
    apiKey: 'local-emulator', authDomain: 'localhost', projectId: 'demo-study-plan', appId: 'local-app',
  } : {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  if (Object.values(config).some((value) => !value)) {
    throw new Error('Firebase 설정이 필요합니다. README의 실행 안내를 확인해 주세요.');
  }
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (emulated) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return {
    auth: {
      observe: (listener, fail) => onAuthStateChanged(auth, listener, fail),
      login: (email, password) => signInWithEmailAndPassword(auth, email, password),
      register: (email, password) => createUserWithEmailAndPassword(auth, email, password),
      logout: () => signOut(auth),
    },
    plans: (uid) => firestorePlanRepository(db, uid),
  };
}

// Adapter maps the Firestore document ID and fields to the plan model.
const planConverter = {
  toFirestore({ title, subject, dueDate, status }) {
    return { title, subject, dueDate, status };
  },
  fromFirestore(snapshot, options) {
    const { title, subject, dueDate, status } = snapshot.data(options);
    return { id: snapshot.id, title, subject, dueDate, status };
  },
};

// Repository hides the storage path. Observer publishes acknowledged snapshots.
function firestorePlanRepository(db, uid) {
  const plans = collection(db, 'users', uid, 'plans').withConverter(planConverter);
  const planRef = (id) => doc(plans, id);
  return {
    observe(next, fail) {
      return onSnapshot(plans, { includeMetadataChanges: true }, (snapshot) => {
        if (!snapshot.metadata.hasPendingWrites) next(snapshot.docs.map((item) => item.data()));
      }, fail);
    },
    add: (plan) => setDoc(planRef(plan.id), plan),
    update: (id, change) => runTransaction(db, async (transaction) => {
      const ref = planRef(id);
      const current = await transaction.get(ref);
      if (!current.exists()) throw new Error('이미 삭제된 계획이에요.');
      transaction.set(ref, change(current.data()));
    }),
    remove: (id) => deleteDoc(planRef(id)),
  };
}
