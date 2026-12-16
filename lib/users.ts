import "server-only";

import { timingSafeEqual } from "crypto";
import fs from "fs";
import path from "path";
import type { DemoUser } from "./types";
import { firebaseConfigured, authAdmin, firestore } from "./firebase";

const seedPath = path.join(process.cwd(), "data", "users.seed.json");
const localPath = path.join(process.cwd(), "data", "users.local.json");

function readUsers(file: string): DemoUser[] {
  return JSON.parse(fs.readFileSync(file, "utf8")) as DemoUser[];
}

export function demoUsers(): DemoUser[] {
  const seed = readUsers(seedPath);
  const local = fs.existsSync(localPath) ? readUsers(localPath) : [];
  const byEmail = new Map<string, DemoUser>();
  for (const user of [...seed, ...local]) byEmail.set(user.email.toLowerCase(), user);
  return [...byEmail.values()];
}

export function saveDemoUser(user: DemoUser) {
  const local = fs.existsSync(localPath) ? readUsers(localPath) : [];
  const next = local.filter((item) => item.email.toLowerCase() !== user.email.toLowerCase());
  next.push(user);
  fs.writeFileSync(localPath, JSON.stringify(next, null, 2));
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function authenticate(email: string, password: string): Promise<DemoUser | { firebase: true; idToken: string } | null> {
  if (firebaseConfigured()) {
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
      throw new Error("Firebase is on, but NEXT_PUBLIC_FIREBASE_API_KEY is missing.");
    }
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    if (!response.ok) return null;
    const body = (await response.json()) as { idToken?: string };
    if (!body.idToken) return null;
    return { firebase: true, idToken: body.idToken };
  }

  const user = demoUsers().find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) return null;
  if (!safeEqual(user.password, password)) return null;
  return user;
}

export async function sessionFromFirebaseToken(idToken: string) {
  const auth = authAdmin();
  const db = firestore();
  if (!auth || !db) return null;
  const decoded = await auth.verifyIdToken(idToken);
  const adminDoc = await db.collection("admins").doc(decoded.uid).get();
  const isAdmin = adminDoc.exists || decoded.admin === true;
  if (isAdmin) {
    return { role: "admin" as const, email: decoded.email || "", clientId: undefined };
  }
  return { role: "client" as const, email: decoded.email || "", clientId: decoded.uid };
}
