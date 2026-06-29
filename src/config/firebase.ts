/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// In AI Studio, Firebase config is typically injected or stored in firebase-applet-config.json
// If it does not exist, we use a mock config for local storage fallback.
const getFirebaseConfig = () => {
  try {
    // If we have access to process or any env variables
    const configString = process.env.VITE_FIREBASE_CONFIG;
    if (configString) {
      return JSON.parse(configString);
    }
  } catch (e) {
    // Silent fail
  }
  
  // Default mock fallback for development preview
  return {
    apiKey: "AIzaSyFakeKeyForDevelopmentPreviewOnly_12345",
    authDomain: "last-minute-life-saver.firebaseapp.com",
    projectId: "last-minute-life-saver",
    storageBucket: "last-minute-life-saver.appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef123456",
    firestoreDatabaseId: "(default)"
  };
};

const firebaseConfig = getFirebaseConfig();

// Initialize Firebase safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Firebase Sign-In Error:", error);
    throw error;
  }
};

export const logout = async () => {
  try {
    await auth.signOut();
  } catch (error) {
    console.error("Firebase Sign-Out Error:", error);
    throw error;
  }
};
