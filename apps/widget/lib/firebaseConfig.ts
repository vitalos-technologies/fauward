import { initializeApp, getApps } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getFirebasePublicEnv } from "./firebaseEnv";

const firebaseConfig = {
  apiKey: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_API_KEY"),
  authDomain: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
  projectId: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID"),
  storageBucket: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
  appId: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_APP_ID"),
};

/**
 * The database, asked for when a booking is saved, which only a browser does. Opening it while the page is
 * drawn on the server makes Firebase generate code there, and a Cloudflare Worker refuses that.
 */
export function bookingsDb(): Firestore {
  return getFirestore(getApps()[0] ?? initializeApp(firebaseConfig));
}
