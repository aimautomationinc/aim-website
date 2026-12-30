import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { revenueOf } from "@/lib/savings";
import { createAuthUser, getStore, newId, saveStore } from "@/lib/store";
import { saveDemoUser } from "@/lib/users";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getSession();
  if (!session) return { session: null, error: NextResponse.json({ error: "Sign in." }, { status: 401 }) };
  if (session.role !== "admin") return { session: null, error: NextResponse.json({ error: "Owners only." }, { status: 403 }) };
  return { session, error: null };
}

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;
  const store = await getStore();
  const revenue = revenueOf(store);
  return NextResponse.json({
    settings: store.settings,
    clients: store.clients,
    leads: store.leads,
    revenue: {
      collected: revenue.collected,
      due: revenue.due,
      mrr: revenue.mrr,
      savings: revenue.savings,
    },
  });
}

export async function PATCH(request: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;
  const body = (await request.json().catch(() => null)) as { savingsBaseline?: number; hourlyRate?: number } | null;
  const store = await getStore();
  if (body?.savingsBaseline != null) store.settings.savingsBaseline = Math.max(0, Number(body.savingsBaseline) || 0);
  if (body?.hourlyRate != null) store.settings.hourlyRate = Math.max(1, Number(body.hourlyRate) || 1);
  await saveStore(store);
  return NextResponse.json({ settings: store.settings, savings: revenueOf(store).savings });
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;
  const body = (await request.json().catch(() => null)) as {
    company?: string;
    contact?: string;
    email?: string;
    monthlyFee?: number;
    annualRunRate?: number;
  } | null;
  const company = body?.company?.trim() || "";
  const contact = body?.contact?.trim() || "";
  const email = body?.email?.trim() || "";
  if (!company || !contact || !email.includes("@")) {
    return NextResponse.json({ error: "Company, contact, and email." }, { status: 400 });
  }
  const store = await getStore();
  if (store.clients.some((client) => client.email.toLowerCase() === email.toLowerCase())) {
    return NextResponse.json({ error: "That email already has a portal." }, { status: 409 });
  }
  const id = newId("client");
  const password = `Aim-${Math.random().toString(36).slice(2, 8)}`;
  store.clients.unshift({
    id,
    company,
    contact,
    email,
    monthlyFee: Math.max(0, Number(body?.monthlyFee) || 0),
    annualRunRate: Math.max(0, Number(body?.annualRunRate) || 0),
    stripeCustomerId: null,
    projects: [],
    invoices: [],
  });
  await saveStore(store);
  saveDemoUser({ email, password, role: "client", clientId: id });
  await createAuthUser(email, password, id);
  return NextResponse.json({ clientId: id, email, password });
}
