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
  try {
    await updateProfile(credential.user, { displayName: name });
  } catch (e) {
    console.warn('Update profile warning:', e);
  }

  const userDoc = createUserDoc(credential.user.uid, name, email);
  try {
    await setDoc(doc(db, 'users', credential.user.uid), userDoc);
  } catch (e) {
    console.warn('Firestore setDoc warning (check Firestore security rules):', e);
  }

  return mapFirebaseUser(credential.user, name);
}

export async function signInUser(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  let name = credential.user.displayName ?? '';

  try {
    const profileDoc = await getDoc(doc(db, 'users', credential.user.uid));
    if (profileDoc.exists()) {
      name = profileDoc.data()?.name ?? name;
    }
    await updateDoc(doc(db, 'users', credential.user.uid), {
      lastLoginAt: serverTimestamp(),
    });
  } catch (e) {
    console.warn('Firestore signInUser warning (check Firestore security rules):', e);
  }

  return mapFirebaseUser(credential.user, name);
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function fetchUserProfile(uid: string): Promise<User | null> {
  try {
    const profileDoc = await getDoc(doc(db, 'users', uid));
    if (!profileDoc.exists()) return null;
    const data = profileDoc.data();
    return {
      uid,
      name: data.name ?? '',
      email: data.email ?? '',
      photoURL: data.photoURL ?? null,
      prn: data.prn ?? '22070123045',
      batch: data.batch ?? '2022 - 2026',
      division: data.division ?? 'Div A',
      branch: data.branch ?? 'Computer Science & Engineering',
      dob: data.dob ?? '14/08/2003',
      phone: data.phone ?? '+91 98765 43210',
      gender: data.gender ?? 'Male',
      verificationStatus: data.verificationStatus ?? 'verified',
      createdAt: data.createdAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
      lastLoginAt: data.lastLoginAt?.toDate?.()?.toISOString() ?? new Date().toISOString(),
      preferences: data.preferences ?? defaultPreferences(),
    };
  } catch (e) {
    console.warn('Firestore fetchUserProfile warning:', e);
    return null;
  }
}

export async function updateUserProfile(uid: string, updates: Partial<User>): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), updates);
  } catch (e) {
    console.warn('Firestore updateUserProfile warning:', e);
  }
}

export async function updateUserPreferences(
  uid: string,
  preferences: Partial<User['preferences']>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), { preferences });
  } catch (e) {
    console.warn('Firestore updateUserPreferences warning:', e);
  }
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
    prn: '22070123045',
    batch: '2022 - 2026',
    division: 'Div A',
    branch: 'Computer Science & Engineering',
    dob: '14/08/2003',
    phone: '+91 98765 43210',
    gender: 'Male',
    verificationStatus: 'verified',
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
