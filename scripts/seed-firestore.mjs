import { readFileSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT || readFileSync(new URL("../service-account.json", import.meta.url), "utf8");
const json = JSON.parse(raw);
initializeApp({ credential: cert(json) });

const db = getFirestore();
const auth = getAuth();
const store = JSON.parse(readFileSync(new URL("../data/store.json", import.meta.url), "utf8"));
const users = JSON.parse(readFileSync(new URL("../data/users.seed.json", import.meta.url), "utf8"));

await db.doc("settings/public").set({
  savingsBaseline: store.settings.savingsBaseline,
  hourlyRate: store.settings.hourlyRate,
});

for (const study of store.cases) {
  const { id, ...rest } = study;
  await db.collection("caseStudies").doc(id).set(rest);
}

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

for (const user of users) {
  if (user.role === "admin") {
    const record = await auth.createUser({ email: user.email, password: user.password }).catch(async (error) => {
      if (error.code !== "auth/email-already-exists") throw error;
      return auth.getUserByEmail(user.email);
    });
    await auth.setCustomUserClaims(record.uid, { admin: true });
    await db.collection("admins").doc(record.uid).set({ email: user.email });
    continue;
  }
  const record = await auth.createUser({
    uid: user.clientId,
    email: user.email,
    password: user.password,
  }).catch(async (error) => {
    if (error.code !== "auth/uid-already-exists" && error.code !== "auth/email-already-exists") throw error;
    return auth.getUserByEmail(user.email);
  });
  await db.collection("clients").doc(user.clientId).set({ email: user.email }, { merge: true });
  console.log("client", user.email, record.uid);
}

console.log("Seeded Firestore.");
