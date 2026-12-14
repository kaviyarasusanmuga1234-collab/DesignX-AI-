import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function updateFirebaseUserProfile(displayName: string, photoURL?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const payload: { displayName?: string; photoURL?: string } = { displayName };
  if (photoURL && /^https?:\/\//i.test(photoURL) && photoURL.length < 1800) {
    payload.photoURL = photoURL;
  }
  try {
    await updateProfile(user, payload);
  } catch {
    // Ignore Firebase update errors (e.g. offline or data URI restrictions); local profile still persists
  }
}

export function subscribeToAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const user = auth.currentUser;
  const headers = new Headers(init.headers);
  if (user) {
    try {
      const token = await user.getIdToken();
      headers.set('Authorization', `Bearer ${token}`);
    } catch {
      // proceed unauthenticated if token refresh fails
    }
  }
  return fetch(input, { ...init, headers });
}
