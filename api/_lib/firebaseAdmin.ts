import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export const isServerFirebaseConfigured = Boolean(
  process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
);

let dbInstance: Firestore | null = null;

/** Lazily initializes firebase-admin from server-only env vars. Returns null if not configured. */
export function getAdminDb(): Firestore | null {
  if (dbInstance) return dbInstance;
  if (!isServerFirebaseConfigured) return null;

  const projectId = process.env.FIREBASE_PROJECT_ID!;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL!;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n");

  if (getApps().length === 0) {
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  }
  dbInstance = getFirestore();
  return dbInstance;
}
