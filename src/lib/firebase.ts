/**
 * Everything that talks to Firebase. Loaded lazily (dynamic import) so visitors who never log in
 * barely pay for it. Data model:
 *   users/{uid}    profile + progress + denormalized totals (for the admin dashboard)
 *   daily/{date}   anonymous counters only (sessions, solves, stars, give-ups per cipher/level). No personal data.
 *   admins/{email} presence = admin. Created by hand in the Firebase console.
 *   reports/{id}   "Report a problem" messages from logged-in users. Only admins can read them.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider, connectAuthEmulator, getAuth, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut,
  type Auth, type User,
} from 'firebase/auth';
import {
  addDoc, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, increment, initializeFirestore, serverTimestamp, setDoc, updateDoc,
  type Firestore,
} from 'firebase/firestore';
import { FIREBASE_CONFIG, USE_FIREBASE_EMULATOR } from '../config';
import { emptyProgress, type Progress } from './progress';

let app: FirebaseApp, auth: Auth, db: Firestore;

function init() {
  if (app) return;
  app = initializeApp(
    USE_FIREBASE_EMULATOR ? { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-codebusters', appId: 'demo' } : FIREBASE_CONFIG,
  );
  auth = getAuth(app);
  db = initializeFirestore(app, { ignoreUndefinedProperties: true }); // progress can have optional fields
  if (USE_FIREBASE_EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    // Dev-only helper so the emulator can be driven without the popup: __emuSignIn('kid@example.com')
    (window as unknown as Record<string, unknown>).__emuSignIn = (email: string) =>
      signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true, name: email.split('@')[0] })));
  }
}

export interface CloudUser { uid: string; name: string; email: string; photo?: string }
const toUser = (u: User): CloudUser => ({ uid: u.uid, name: u.displayName || u.email?.split('@')[0] || 'Agent', email: u.email ?? '', photo: u.photoURL ?? undefined });

export function watchAuth(cb: (u: CloudUser | null) => void) {
  init();
  return onAuthStateChanged(auth, (u) => cb(u ? toUser(u) : null));
}

export async function signInGoogle() {
  init();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}

export const signOutUser = () => { init(); return signOut(auth); };

export async function loadCloudProgress(uid: string): Promise<Progress | undefined> {
  init();
  const snap = await getDoc(doc(db, 'users', uid));
  const p = snap.exists() ? (snap.data().progress as Progress | undefined) : undefined;
  return p ? { ...emptyProgress(), ...p } : undefined;
}

export const totalsOf = (p: Progress) => ({
  solved: Object.values(p.solved).reduce((a, b) => a + b, 0),
  points: p.points,
  badges: p.badges.length,
  streak: p.streak.count,
  bestMock: p.mockTests.reduce((m, t) => Math.max(m, t.score + t.bonus), 0),
  timeSec: p.timeSec ?? 0,
  hints: p.hints ?? 0,
});

export async function saveCloudProgress(user: CloudUser, p: Progress, isNew = false) {
  init();
  await setDoc(
    doc(db, 'users', user.uid),
    {
      name: user.name,
      email: user.email,
      photo: user.photo ?? null,
      progress: p,
      totals: totalsOf(p),
      lastActive: serverTimestamp(),
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
    },
    { merge: true },
  );
}

/** Anonymous usage counters for the dashboard. Fire-and-forget; never blocks or breaks the page. */
export function bumpDaily(fields: Record<string, number>) {
  init();
  const day = new Date().toISOString().slice(0, 10);
  const data = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, increment(v)]));
  setDoc(doc(db, 'daily', day), data, { merge: true }).catch(() => {});
}

export async function checkAdmin(email: string): Promise<boolean> {
  init();
  if (!email) return false;
  try { return (await getDoc(doc(db, 'admins', email))).exists(); } catch { return false; }
}

/* ── admin-only reads/writes (enforced by firestore.rules) ── */

export interface UserRow extends CloudUser {
  createdAt?: Date;
  lastActive?: Date;
  totals: ReturnType<typeof totalsOf>;
}

export async function listUsers(): Promise<UserRow[]> {
  init();
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      uid: d.id, name: x.name, email: x.email, photo: x.photo ?? undefined,
      createdAt: x.createdAt?.toDate?.(), lastActive: x.lastActive?.toDate?.(),
      totals: x.totals ?? totalsOf({ ...emptyProgress(), ...(x.progress ?? {}) }),
    };
  });
}

export async function listDaily(): Promise<{ day: string; counts: Record<string, number> }[]> {
  init();
  const snap = await getDocs(collection(db, 'daily'));
  return snap.docs.map((d) => ({ day: d.id, counts: d.data() as Record<string, number> })).sort((a, b) => a.day.localeCompare(b.day));
}

export async function resetUser(uid: string) {
  init();
  const p = emptyProgress();
  await setDoc(doc(db, 'users', uid), { progress: p, totals: totalsOf(p) }, { merge: true });
}

export const deleteUser = (uid: string) => { init(); return deleteDoc(doc(db, 'users', uid)); };

/* ── "Report a problem" ── */

export interface ReportInput {
  kind: string; // wrong-answer | typo | bug | idea | other
  message: string;
  page: string;
  problemId?: string;
  cipher?: string;
  level?: string;
  puzzle?: string; // what was on screen
  answer?: string; // the expected answer, so admins can check it quickly
}

export interface ReportRow extends ReportInput {
  id: string;
  uid: string;
  name: string;
  email: string;
  status: 'open' | 'done';
  createdAt?: Date;
}

const clip = (s: string | undefined, n: number) => (s ? s.slice(0, n) : undefined);

export async function submitReport(user: CloudUser, r: ReportInput) {
  init();
  await addDoc(collection(db, 'reports'), {
    uid: user.uid,
    name: clip(user.name, 100),
    email: user.email,
    kind: r.kind,
    message: clip(r.message.trim(), 1000),
    page: clip(r.page, 200),
    problemId: clip(r.problemId, 100),
    cipher: clip(r.cipher, 20),
    level: clip(r.level, 10),
    puzzle: clip(r.puzzle, 500),
    answer: clip(r.answer, 500),
    status: 'open',
    createdAt: serverTimestamp(),
  });
}

export async function listReports(): Promise<ReportRow[]> {
  init();
  const snap = await getDocs(collection(db, 'reports'));
  return snap.docs
    .map((d) => {
      const x = d.data();
      return { ...(x as Omit<ReportRow, 'id' | 'createdAt'>), id: d.id, createdAt: x.createdAt?.toDate?.() };
    })
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

export const setReportStatus = (id: string, status: 'open' | 'done') => { init(); return updateDoc(doc(db, 'reports', id), { status }); };
export const deleteReport = (id: string) => { init(); return deleteDoc(doc(db, 'reports', id)); };
