import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { BLUEPRINT_LIMITS, type UserTracker } from '../types/wiki';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  tracker: UserTracker | null;
  authError: string | null;
  isSigningIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  toggleBookmark: (itemId: string) => Promise<void>;
  toggleRedeemedCode: (codeId: string) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tracker, setTracker] = useState<UserTracker | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const syncUserDocument = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const trackerRef = doc(db, 'users', firebaseUser.uid, 'tracker', 'state');

    const safeDisplayName = (
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'Ranger'
    ).slice(0, BLUEPRINT_LIMITS.NAME_MAX);
    const safePhoto = (firebaseUser.photoURL || '').slice(
      0,
      BLUEPRINT_LIMITS.IMAGE_URL_MAX,
    );

    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          displayName: safeDisplayName,
          ...(safePhoto ? { photoURL: safePhoto } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName: safeDisplayName,
          ...(safePhoto ? { photoURL: safePhoto } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `users/${firebaseUser.uid}`,
      );
    }

    try {
      const trackerSnap = await getDoc(trackerRef);
      if (!trackerSnap.exists()) {
        const initialTracker: UserTracker = {
          uid: firebaseUser.uid,
          redeemedCodes: [],
          bookmarkedIds: [],
        };
        await setDoc(trackerRef, {
          ...initialTracker,
          updatedAt: serverTimestamp(),
        });
        setTracker(initialTracker);
      } else {
        const data = trackerSnap.data();
        setTracker({
          uid: firebaseUser.uid,
          redeemedCodes: Array.isArray(data.redeemedCodes)
            ? data.redeemedCodes.slice(0, BLUEPRINT_LIMITS.ARRAY_MAX)
            : [],
          bookmarkedIds: Array.isArray(data.bookmarkedIds)
            ? data.bookmarkedIds.slice(0, BLUEPRINT_LIMITS.ARRAY_MAX)
            : [],
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `users/${firebaseUser.uid}/tracker/state`,
      );
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        let adminVerified =
          firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL;
        if (!adminVerified && firebaseUser.emailVerified) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
            if (adminDoc.exists()) {
              adminVerified = true;
            }
          } catch {
            // Not in admins collection
          }
        }
        setIsAdmin(adminVerified);
        if (firebaseUser.emailVerified) {
          await syncUserDocument(firebaseUser);
        }
      } else {
        setIsAdmin(false);
        setTracker(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [syncUserDocument]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Browser blocked the sign-in popup. Please allow popups and try again.',
        );
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to sign in.',
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  }, []);

  const toggleBookmark = useCallback(
    async (itemId: string) => {
      if (!user || !tracker) return;
      const exists = tracker.bookmarkedIds.includes(itemId);
      const next = exists
        ? tracker.bookmarkedIds.filter((id) => id !== itemId)
        : [itemId, ...tracker.bookmarkedIds].slice(0, BLUEPRINT_LIMITS.ARRAY_MAX);

      const previous = tracker;
      setTracker({ ...tracker, bookmarkedIds: next });

      try {
        await updateDoc(doc(db, 'users', user.uid, 'tracker', 'state'), {
          bookmarkedIds: next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        setTracker(previous);
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `users/${user.uid}/tracker/state`,
        );
      }
    },
    [tracker, user],
  );

  const toggleRedeemedCode = useCallback(
    async (codeId: string) => {
      if (!user || !tracker) return;
      const exists = tracker.redeemedCodes.includes(codeId);
      const next = exists
        ? tracker.redeemedCodes.filter((id) => id !== codeId)
        : [codeId, ...tracker.redeemedCodes].slice(
            0,
            BLUEPRINT_LIMITS.ARRAY_MAX,
          );

      const previous = tracker;
      setTracker({ ...tracker, redeemedCodes: next });

      try {
        await updateDoc(doc(db, 'users', user.uid, 'tracker', 'state'), {
          redeemedCodes: next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        setTracker(previous);
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `users/${user.uid}/tracker/state`,
        );
      }
    },
    [tracker, user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        tracker,
        authError,
        isSigningIn,
        signInWithGoogle,
        signOut,
        toggleBookmark,
        toggleRedeemedCode,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
