import { initializeApp, getApps } from "firebase/app";
import { addDoc, collection, getFirestore, serverTimestamp } from "firebase/firestore";
import { getFirebasePublicEnv } from "./firebaseEnv";

const firebaseConfig = {
  apiKey: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_API_KEY"),
  authDomain: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
  projectId: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID"),
  storageBucket: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
  appId: getFirebasePublicEnv("NEXT_PUBLIC_FIREBASE_APP_ID"),
};

/** Saves a booking made without a company's token, and returns its id. Only a browser gets here. */
export async function saveLocalBooking(booking: Record<string, unknown>): Promise<string> {
  const db = getFirestore(getApps()[0] ?? initializeApp(firebaseConfig));
  const saved = await addDoc(collection(db, "shipments"), { ...booking, createdAt: serverTimestamp() });
  return saved.id;
}
