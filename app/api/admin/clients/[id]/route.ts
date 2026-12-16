import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getStore, saveStore } from "@/lib/store";
import type { Client } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  if (session.role !== "admin") return NextResponse.json({ error: "Owners only." }, { status: 403 });
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Partial<Client> | null;
  if (!body) return NextResponse.json({ error: "Missing client." }, { status: 400 });
  const store = await getStore();
  const index = store.clients.findIndex((client) => client.id === id);
  if (index < 0) return NextResponse.json({ error: "No such client." }, { status: 404 });
  const current = store.clients[index]!;
  store.clients[index] = {
    ...current,
    company: body.company?.trim() || current.company,
    contact: body.contact?.trim() || current.contact,
    email: body.email?.trim() || current.email,
    monthlyFee: body.monthlyFee != null ? Math.max(0, Number(body.monthlyFee) || 0) : current.monthlyFee,
    annualRunRate: body.annualRunRate != null ? Math.max(0, Number(body.annualRunRate) || 0) : current.annualRunRate,
    projects: Array.isArray(body.projects) ? body.projects : current.projects,
    invoices: Array.isArray(body.invoices) ? body.invoices : current.invoices,
    stripeCustomerId: body.stripeCustomerId === undefined ? current.stripeCustomerId : body.stripeCustomerId,
  };
  await saveStore(store);
  return NextResponse.json({ client: store.clients[index] });
}
