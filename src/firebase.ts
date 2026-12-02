import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, type Firestore } from 'firebase/firestore';
import firebaseAppletConfig from '../firebase-applet-config.json';

interface FirebaseConfigShape {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const envConfig: FirebaseConfigShape = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID,
};

const rawConfig: FirebaseConfigShape =
  firebaseAppletConfig &&
  firebaseAppletConfig.projectId &&
  firebaseAppletConfig.projectId !== 'remixed-project-id'
    ? firebaseAppletConfig
    : envConfig;

export const isFirebaseConfigured = Boolean(
  rawConfig.apiKey &&
    rawConfig.projectId &&
    rawConfig.appId &&
    rawConfig.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let initError: string | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(rawConfig);
    db = rawConfig.firestoreDatabaseId
      ? getFirestore(app, rawConfig.firestoreDatabaseId)
      : getFirestore(app);
    auth = getAuth(app);
  } catch (error) {
    initError = error instanceof Error ? error.message : 'Firebase 초기화 중 오류가 발생했습니다.';
    console.error('Firebase initialization error:', error);
  }
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; offline: boolean; message?: string }> {
  if (!db || !isFirebaseConfigured) {
    return {
      ok: false,
      offline: true,
      message: 'Firebase 설정값이 연결되지 않았습니다.',
    };
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, offline: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // Permission denied on /test/connection still indicates the server responded and configuration is valid
    if (message.includes('the client is offline') || message.includes('unavailable')) {
      console.error('Please check your Firebase configuration.', message);
      return { ok: false, offline: true, message };
    }
    return { ok: true, offline: false };
  }
}

export { app, db, auth, initError };
