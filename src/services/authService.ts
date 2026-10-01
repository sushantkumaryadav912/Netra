import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/src/lib/firebase';
import type { User, RoutePreference } from '@/src/types';

export async function registerUser(name: string, email: string, password: string): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: name });

  const userDoc = createUserDoc(credential.user.uid, name, email);
  await setDoc(doc(db, 'users', credential.user.uid), userDoc);

  return mapFirebaseUser(credential.user, name);
}

export async function signInUser(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const profileDoc = await getDoc(doc(db, 'users', credential.user.uid));
  const name = profileDoc.exists() ? profileDoc.data()?.name ?? credential.user.displayName ?? '' : credential.user.displayName ?? '';

  await updateDoc(doc(db, 'users', credential.user.uid), {
    lastLoginAt: serverTimestamp(),
  });

  return mapFirebaseUser(credential.user, name);
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function fetchUserProfile(uid: string): Promise<User | null> {
  const profileDoc = await getDoc(doc(db, 'users', uid));
  if (!profileDoc.exists()) return null;
  const data = profileDoc.data();
  return {
    uid,
    name: data.name ?? '',
    email: data.email ?? '',
    photoURL: data.photoURL ?? null,
    createdAt: data.createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
    lastLoginAt: data.lastLoginAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
    preferences: data.preferences ?? defaultPreferences(),
  };
}

export async function updateUserProfile(uid: string, updates: Partial<User>): Promise<void> {
  await updateDoc(doc(db, 'users', uid), updates);
}

export async function updateUserPreferences(
  uid: string,
  preferences: Partial<User['preferences']>
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { preferences });
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
    if (!firebaseUser) {
      callback(null);
      return;
    }
    const profile = await fetchUserProfile(firebaseUser.uid);
    callback(profile ?? mapFirebaseUser(firebaseUser, firebaseUser.displayName ?? ''));
  });
}

function mapFirebaseUser(fbUser: FirebaseUser, name: string): User {
  return {
    uid: fbUser.uid,
    name,
    email: fbUser.email ?? '',
    photoURL: fbUser.photoURL,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    preferences: defaultPreferences(),
  };
}

function createUserDoc(uid: string, name: string, email: string) {
  return {
    uid,
    name,
    email,
    photoURL: null,
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
    preferences: defaultPreferences(),
  };
}

function defaultPreferences(): User['preferences'] {
  return {
    routePreference: 'shortest' as RoutePreference,
    theme: 'system',
    cameraAccess: false,
    notifications: true,
    analytics: true,
    crashReports: true,
    mapQuality: 'standard',
    offlineMaps: true,
    autoReroute: true,
    arMode: 'auto',
  };
}
