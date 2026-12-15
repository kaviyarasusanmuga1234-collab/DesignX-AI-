import { initializeApp, getApps } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const resolvedFirebaseConfig = {
  ...firebaseConfig,
  authDomain:
    (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
    firebaseConfig.authDomain,
};

const app = getApps().length === 0 ? initializeApp(resolvedFirebaseConfig) : getApps()[0];
export const auth = getAuth(app);

// Persist sessions reliably across reloads and redirect sign-in flows
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence fallback errors in restricted/private browser contexts
});

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export type GoogleAuthErrorKind =
  | 'unauthorized-domain'
  | 'popup-blocked'
  | 'popup-closed'
  | 'cancelled-request'
  | 'network'
  | 'unknown';

export interface GoogleAuthErrorInfo {
  code: string;
  kind: GoogleAuthErrorKind;
  message: string;
  hostname?: string;
  projectId: string;
  authorizedDomainsUrl: string;
  canUseRedirectFallback: boolean;
}

export class GoogleAuthError extends Error {
  info: GoogleAuthErrorInfo;

  constructor(info: GoogleAuthErrorInfo) {
    super(info.message);
    this.name = 'GoogleAuthError';
    this.info = info;
  }
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function classifyGoogleAuthError(err: unknown): GoogleAuthErrorInfo {
  const code = String((err as { code?: string })?.code || 'auth/unknown');
  const rawMessage = String((err as { message?: string })?.message || 'Google sign-in failed.');
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const projectId = resolvedFirebaseConfig.projectId;
  const authorizedDomainsUrl = `https://console.firebase.google.com/project/${projectId}/authentication/settings`;
  const canUseRedirectFallback = !isEmbeddedIframe();

  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      kind: 'unauthorized-domain',
      hostname,
      projectId,
      authorizedDomainsUrl,
      canUseRedirectFallback: false,
      message: `Domain "${hostname}" is not authorized in Firebase Auth. Add "${hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`,
    };
  }

  if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
    return {
      code,
      kind: 'popup-blocked',
      hostname,
      projectId,
      authorizedDomainsUrl,
      canUseRedirectFallback,
      message: 'Browser blocked the Google sign-in popup. Allow popups or continue with Redirect Sign-In.',
    };
  }

  if (code === 'auth/popup-closed-by-user') {
    return {
      code,
      kind: 'popup-closed',
      hostname,
      projectId,
      authorizedDomainsUrl,
      canUseRedirectFallback,
      message: 'Sign-in popup was closed before completing. Try again or use Redirect Sign-In.',
    };
  }

  if (code === 'auth/cancelled-popup-request') {
    return {
      code,
      kind: 'cancelled-request',
      hostname,
      projectId,
      authorizedDomainsUrl,
      canUseRedirectFallback,
      message: 'Another Google sign-in popup is already open. Please finish or close it and try again.',
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      code,
      kind: 'network',
      hostname,
      projectId,
      authorizedDomainsUrl,
      canUseRedirectFallback,
      message: 'Network error while contacting Google Auth. Check your internet connection or ad-blocker.',
    };
  }

  return {
    code,
    kind: 'unknown',
    hostname,
    projectId,
    authorizedDomainsUrl,
    canUseRedirectFallback,
    message: rawMessage,
  };
}

let inFlightSignIn: Promise<User | null> | null = null;

/**
 * Signs in with Google using signInWithPopup (works in AI Studio iframe & desktop browsers).
 * Automatically falls back to signInWithRedirect on standalone Vercel/web deployments if popups are blocked,
 * prevents duplicate popup cancellation races, and surfaces actionable Firebase Auth errors.
 */
export async function signInWithGoogle(): Promise<User | null> {
  if (inFlightSignIn) {
    return inFlightSignIn;
  }

  inFlightSignIn = (async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      const info = classifyGoogleAuthError(err);

      // On standalone deployments (e.g. Vercel on mobile/strict browsers), automatically fall back to redirect when popups are blocked
      if (info.kind === 'popup-blocked' && info.canUseRedirectFallback) {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }

      throw new GoogleAuthError(info);
    } finally {
      inFlightSignIn = null;
    }
  })();

  return inFlightSignIn;
}

/**
 * Explicit redirect sign-in for standalone deployments (Vercel / mobile browsers)
 * when popup sign-in is blocked by browser policies or extensions.
 */
export async function signInWithGoogleRedirect(): Promise<void> {
  try {
    await signInWithRedirect(auth, googleProvider);
  } catch (err) {
    throw new GoogleAuthError(classifyGoogleAuthError(err));
  }
}

/**
 * Completes any pending Google redirect sign-in on page load.
 */
export async function completeGoogleRedirectSignIn(): Promise<{
  user: User | null;
  error?: GoogleAuthErrorInfo;
}> {
  try {
    const result = await getRedirectResult(auth);
    return { user: result?.user || null };
  } catch (err) {
    return { user: null, error: classifyGoogleAuthError(err) };
  }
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
