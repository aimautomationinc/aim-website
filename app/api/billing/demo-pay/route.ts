import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getStore, saveStore } from "@/lib/store";
import { stripeOrNull } from "@/lib/stripe";

export async function POST(request: Request) {
  if (stripeOrNull()) {
    return NextResponse.json({ error: "Stripe is configured. Use Checkout." }, { status: 409 });
  }
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { invoiceId?: string; clientId?: string } | null;
  const clientId = session.role === "admin" ? body?.clientId || session.clientId : session.clientId;
  if (!clientId || !body?.invoiceId) return NextResponse.json({ error: "Missing invoice." }, { status: 400 });
  if (session.role === "client" && body.clientId && body.clientId !== session.clientId) {
    return NextResponse.json({ error: "That invoice belongs to someone else." }, { status: 403 });
  }
  const store = await getStore();
  const client = store.clients.find((item) => item.id === clientId);
  const invoice = client?.invoices.find((item) => item.id === body.invoiceId);
  if (!invoice) return NextResponse.json({ error: "No such invoice." }, { status: 404 });
  invoice.status = "Paid";
  invoice.paidAt = new Date().toISOString().slice(0, 10);
  await saveStore(store);
  return NextResponse.json({ ok: true, invoice });
}
