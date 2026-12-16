import "server-only";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export function firebaseConfigured() {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
}

function app() {
  if (!firebaseConfigured()) return null;
  if (!getApps().length) {
    const json = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}") as {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    initializeApp({
      credential: cert({
        projectId: json.project_id || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: json.client_email,
        privateKey: json.private_key?.replace(/\\n/g, "\n"),
      }),
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
  }
  return getApps()[0]!;
}

export function firestore(): Firestore | null {
  const ready = app();
  if (!ready) return null;
  return getFirestore(ready);
}

export function authAdmin() {
  const ready = app();
  if (!ready) return null;
  return getAuth(ready);
}
