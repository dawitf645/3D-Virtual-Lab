import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Specify database ID if present in config
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Export Firebase Auth Helpers
export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
};

export type { FirebaseUser };

// Helper to get or create user profile in Firestore
export async function syncUserProfile(user: FirebaseUser, nameOverride?: string) {
  if (!user) return null;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      return snap.data();
    } else {
      const profile = {
        email: user.email || '',
        name: nameOverride || user.displayName || (user.email ? user.email.split('@')[0] : 'Lab Scientist'),
        role: 'student',
        completedLabsCount: 0,
        createdAt: new Date().toISOString(),
      };
      await setDoc(userRef, profile);
      return profile;
    }
  } catch (err) {
    console.warn('Firestore profile sync fallback (offline/unavailable):', err);
    return {
      email: user.email || '',
      name: nameOverride || user.displayName || 'Lab Scientist',
      role: 'student',
      completedLabsCount: 0,
    };
  }
}

// Helper to save lab observation
export async function saveObservation(userId: string, experimentId: string, data: any, notes?: string) {
  try {
    const obsRef = collection(db, 'observations');
    await addDoc(obsRef, {
      userId,
      experimentId,
      data,
      notes: notes || '',
      timestamp: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('Failed to save observation to Firestore:', err);
  }
}

// Helper to fetch user observations
export async function getUserObservations(userId: string) {
  try {
    const obsRef = collection(db, 'observations');
    const q = query(obsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    console.error('Failed to fetch observations:', err);
    return [];
  }
}

// Helper to save quiz score
export async function saveQuizResult(userId: string, experimentId: string, score: number, totalQuestions: number) {
  try {
    const quizRef = collection(db, 'quiz_results');
    await addDoc(quizRef, {
      userId,
      experimentId,
      score,
      totalQuestions,
      completedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to save quiz result:', err);
  }
}
