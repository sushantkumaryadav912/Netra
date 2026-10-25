import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  // @ts-ignore - exported in React Native build of Firebase Auth
  getReactNativePersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDxrAt2oqS9Hg8wx3Yp4c0z_29ZWxiTG80',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'netra-41f32.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'netra-41f32',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'netra-41f32.firebasestorage.app',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '651002232757',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:651002232757:web:1915277d48a78a2bada3fc',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-7FKJE5LLSY',
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

  if (Platform.OS === 'web') {
    auth = getAuth(app);
  } else {
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch {
      auth = getAuth(app);
    }
  }

  try {
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch {
    db = getFirestore(app);
  }
} catch (error) {
  console.warn('Firebase initialization warning:', error);
  app = (getApps()[0] || initializeApp(firebaseConfig)) as FirebaseApp;
  try {
    auth = getAuth(app);
  } catch {
    auth = {} as Auth;
  }
  try {
    db = getFirestore(app);
  } catch {
    db = {} as Firestore;
  }
}

export { app, auth, db };
export default app;
