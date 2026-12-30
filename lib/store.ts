import "server-only";

import fs from "fs";
import path from "path";
import type { Client, Invoice, Lead, Project, Store } from "./types";
import { publicSnapshot } from "./savings";
import { authAdmin, firebaseConfigured, firestore } from "./firebase";

const seedPath = path.join(process.cwd(), "data", "store.json");
const localPath = path.join(process.cwd(), "data", "store.local.json");

function readJson(file: string): Store {
  return JSON.parse(fs.readFileSync(file, "utf8")) as Store;
}

function readFileStore(): Store {
  if (fs.existsSync(localPath)) return readJson(localPath);
  return readJson(seedPath);
}

function writeFileStore(store: Store) {
  fs.writeFileSync(localPath, JSON.stringify(store, null, 2));
}

async function readFirebaseStore(): Promise<Store> {
  const db = firestore();
  if (!db) return readFileStore();
  const settingsSnap = await db.doc("settings/public").get();
  const settingsData = settingsSnap.data() || {};
  const settings = {
    savingsBaseline: Number(settingsData.savingsBaseline || 0),
    hourlyRate: Number(settingsData.hourlyRate || 52),
  };
  const clientSnaps = await db.collection("clients").get();
  const clients: Client[] = [];
  for (const doc of clientSnaps.docs) {
    const data = doc.data();
    const [projectsSnap, invoicesSnap] = await Promise.all([
      doc.ref.collection("projects").get(),
      doc.ref.collection("invoices").get(),
    ]);
    clients.push({
      id: doc.id,
      company: String(data.company || ""),
      contact: String(data.contact || ""),
      email: String(data.email || ""),
      monthlyFee: Number(data.monthlyFee || 0),
      annualRunRate: Number(data.annualRunRate || 0),
      stripeCustomerId: (data.stripeCustomerId as string | null) ?? null,
      projects: projectsSnap.docs.map((project) => project.data() as Project),
      invoices: invoicesSnap.docs.map((invoice) => invoice.data() as Invoice),
    });
  }
  const caseSnaps = await db.collection("caseStudies").get();
  const leadSnaps = await db.collection("leads").get();
  return {
    settings,
    clients,
    cases: caseSnaps.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Store["cases"][number]),
    leads: leadSnaps.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Lead),
  };
}

async function writeFirebaseStore(store: Store) {
  const db = firestore();
  if (!db) {
    writeFileStore(store);
    return;
  }
  const batch = db.batch();
  batch.set(db.doc("settings/public"), {
    savingsBaseline: store.settings.savingsBaseline,
    hourlyRate: store.settings.hourlyRate,
    total: publicSnapshot(store).savings.total,
    updatedAt: new Date().toISOString(),
  });
  for (const study of store.cases) {
    const { id, ...rest } = study;
    batch.set(db.collection("caseStudies").doc(id), rest);
  }
  await batch.commit();

  for (const client of store.clients) {
    const { projects, invoices, ...rest } = client;
    await db.collection("clients").doc(client.id).set(rest);
    for (const project of projects) {
      await db.collection("clients").doc(client.id).collection("projects").doc(project.id).set(project);
    }
    for (const invoice of invoices) {
      await db.collection("clients").doc(client.id).collection("invoices").doc(invoice.id).set(invoice);
    }
  }
  for (const lead of store.leads) {
    const { id, ...rest } = lead;
    await db.collection("leads").doc(id).set(rest);
  }
}

export async function getStore(): Promise<Store> {
  if (firebaseConfigured()) return readFirebaseStore();
  return readFileStore();
}

export async function saveStore(store: Store) {
  if (firebaseConfigured()) {
    await writeFirebaseStore(store);
    return;
  }
  writeFileStore(store);
}

export async function getPublicSnapshot() {
  return publicSnapshot(await getStore());
}

export async function findClient(id: string) {
  const store = await getStore();
  return store.clients.find((client) => client.id === id) || null;
}

export function newId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export async function createAuthUser(email: string, password: string, clientId: string) {
  if (!firebaseConfigured()) return;
  const auth = authAdmin();
  if (!auth) return;
  try {
    await auth.createUser({ uid: clientId, email, password, emailVerified: false });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== "auth/uid-already-exists" && code !== "auth/email-already-exists") throw error;
  }
}
