import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { getFirebaseDb } from './firebase';
import type { AppLanguage } from './languages';
import {
  clampLessonProgress,
  getDefaultLessonProgress,
  type LessonProgress,
} from './lessons';

export type UserProfile = {
  email: string | null;
  nativeLanguage: AppLanguage | null;
  learningLanguage: 'spanish';
  lessonProgress: LessonProgress;
  onboardingComplete: boolean;
};

export function getDefaultUserProfile(email: string | null = null): UserProfile {
  return {
    email,
    nativeLanguage: null,
    learningLanguage: 'spanish',
    lessonProgress: getDefaultLessonProgress(),
    onboardingComplete: false,
  };
}

function usersRef(uid: string) {
  return doc(getFirebaseDb(), 'users', uid);
}

export async function fetchUserProfile(
  uid: string,
  email: string | null,
): Promise<UserProfile> {
  const snap = await getDoc(usersRef(uid));
  if (!snap.exists()) {
    const profile = getDefaultUserProfile(email);
    await setDoc(usersRef(uid), {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  }

  const data = snap.data() as Partial<UserProfile>;
  return {
    email: data.email ?? email,
    nativeLanguage: (data.nativeLanguage as AppLanguage | null) ?? null,
    learningLanguage: 'spanish',
    lessonProgress: clampLessonProgress(
      data.lessonProgress ?? getDefaultLessonProgress(),
    ),
    onboardingComplete: Boolean(
      data.onboardingComplete ?? data.nativeLanguage,
    ),
  };
}

export async function saveNativeLanguage(
  uid: string,
  nativeLanguage: AppLanguage,
): Promise<void> {
  await setDoc(
    usersRef(uid),
    {
      nativeLanguage,
      onboardingComplete: true,
      learningLanguage: 'spanish',
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function saveLessonProgress(
  uid: string,
  lessonProgress: LessonProgress,
): Promise<void> {
  const clamped = clampLessonProgress(lessonProgress);
  await setDoc(
    usersRef(uid),
    {
      lessonProgress: clamped,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function updateUserProfileFields(
  uid: string,
  fields: Partial<Pick<UserProfile, 'nativeLanguage' | 'email'>>,
): Promise<void> {
  await updateDoc(usersRef(uid), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}
