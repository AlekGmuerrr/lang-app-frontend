import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { getFirebaseAuth, isFirebaseConfigured } from '../firebase';
import type { AppLanguage } from '../languages';
import { clampLessonProgress, type LessonProgress } from '../lessons';
import {
  fetchUserProfile,
  getDefaultUserProfile,
  saveLessonProgress,
  saveNativeLanguage,
  type UserProfile,
} from '../userProfile';

const LEGACY_LESSON_PROGRESS_KEY = 'lesson_progress_v1';

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  needsOnboarding: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  completeOnboarding: (nativeLanguage: AppLanguage) => Promise<void>;
  setNativeLanguage: (nativeLanguage: AppLanguage) => Promise<void>;
  updateLessonProgress: (progress: LessonProgress) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(configured);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (!configured) {
      setAuthLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        setProfile(null);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, [configured]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    setProfileLoading(true);

    (async () => {
      try {
        let next = await fetchUserProfile(user.uid, user.email);

        // One-time migrate lesson progress from pre-account AsyncStorage.
        const isDefaultProgress =
          !next.lessonProgress.inProgress &&
          next.lessonProgress.lessonIndex === 0 &&
          next.lessonProgress.stepIndex === 0;
        if (isDefaultProgress) {
          try {
            const legacy = await AsyncStorage.getItem(LEGACY_LESSON_PROGRESS_KEY);
            if (legacy) {
              const clamped = clampLessonProgress(
                JSON.parse(legacy) as LessonProgress,
              );
              const changed =
                clamped.inProgress ||
                clamped.lessonIndex > 0 ||
                clamped.stepIndex > 0;
              if (changed) {
                await saveLessonProgress(user.uid, clamped);
                next = { ...next, lessonProgress: clamped };
                await AsyncStorage.removeItem(LEGACY_LESSON_PROGRESS_KEY);
              }
            }
          } catch {
            // ignore migration failures
          }
        }

        if (!cancelled) setProfile(next);
      } catch (err) {
        console.warn('Failed to load user profile', err);
        if (!cancelled) {
          setProfile(getDefaultUserProfile(user.email));
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const completeOnboarding = useCallback(
    async (nativeLanguage: AppLanguage) => {
      if (!user) throw new Error('Not signed in');
      await saveNativeLanguage(user.uid, nativeLanguage);
      setProfile((prev) => ({
        ...(prev ?? getDefaultUserProfile(user.email)),
        nativeLanguage,
        onboardingComplete: true,
      }));
    },
    [user],
  );

  const setNativeLanguage = useCallback(
    async (nativeLanguage: AppLanguage) => {
      if (!user) throw new Error('Not signed in');
      await saveNativeLanguage(user.uid, nativeLanguage);
      setProfile((prev) => ({
        ...(prev ?? getDefaultUserProfile(user.email)),
        nativeLanguage,
        onboardingComplete: true,
      }));
    },
    [user],
  );

  const updateLessonProgress = useCallback(
    async (progress: LessonProgress) => {
      if (!user) throw new Error('Not signed in');
      await saveLessonProgress(user.uid, progress);
      setProfile((prev) => ({
        ...(prev ?? getDefaultUserProfile(user.email)),
        lessonProgress: progress,
      }));
    },
    [user],
  );

  const loading = authLoading || (!!user && profileLoading);
  const needsOnboarding = Boolean(
    user && profile && !profile.onboardingComplete,
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      configured,
      needsOnboarding,
      async signIn(email, password) {
        await signInWithEmailAndPassword(
          getFirebaseAuth(),
          email.trim(),
          password,
        );
      },
      async signUp(email, password) {
        await createUserWithEmailAndPassword(
          getFirebaseAuth(),
          email.trim(),
          password,
        );
      },
      async logOut() {
        await signOut(getFirebaseAuth());
        setProfile(null);
      },
      completeOnboarding,
      setNativeLanguage,
      updateLessonProgress,
    }),
    [
      user,
      profile,
      loading,
      configured,
      needsOnboarding,
      completeOnboarding,
      setNativeLanguage,
      updateLessonProgress,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
