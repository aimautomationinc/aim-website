import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { findClient, getStore, saveStore } from "@/lib/store";
import { siteOrigin, stripeOrNull } from "@/lib/stripe";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { invoiceId?: string; subscription?: boolean; clientId?: string } | null;
  const clientId = session.role === "admin" ? body?.clientId || session.clientId : session.clientId;
  if (!clientId || (session.role === "client" && body?.clientId && body.clientId !== session.clientId)) {
    return NextResponse.json({ error: "That portal belongs to someone else." }, { status: 403 });
  }
  const client = await findClient(clientId);
  if (!client) return NextResponse.json({ error: "No portal for this login." }, { status: 404 });

  const stripe = stripeOrNull();
  if (!stripe) {
    return NextResponse.json({ error: "stripe_unconfigured" }, { status: 409 });
  }

  const origin = siteOrigin(request);
  const invoice = body?.invoiceId ? client.invoices.find((item) => item.id === body.invoiceId) : null;
  if (body?.invoiceId && !invoice) return NextResponse.json({ error: "No such invoice." }, { status: 404 });
  if (invoice && invoice.status === "Paid") return NextResponse.json({ error: "Already paid." }, { status: 409 });

  const checkout = await stripe.checkout.sessions.create({
    mode: body?.subscription ? "subscription" : "payment",
    customer: client.stripeCustomerId || undefined,
    customer_email: client.stripeCustomerId ? undefined : client.email,
    client_reference_id: client.id,
    success_url: `${origin}/portal/billing?paid=1`,
    cancel_url: `${origin}/portal/billing?canceled=1`,
    metadata: {
      clientId: client.id,
      invoiceId: invoice?.id || "",
      kind: body?.subscription ? "subscription" : "invoice",
    },
    line_items: [
      body?.subscription
        ? {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: Math.round(client.monthlyFee * 100),
              recurring: { interval: "month" },
              product_data: { name: `${client.company} — monthly` },
            },
          }
        : {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: Math.round((invoice?.amount || 0) * 100),
              product_data: { name: invoice?.label || "Invoice" },
            },
          },
    ],
  });

  if (invoice && checkout.id) {
    const store = await getStore();
    const saved = store.clients.find((item) => item.id === client.id);
    const row = saved?.invoices.find((item) => item.id === invoice.id);
    if (row) row.stripeSessionId = checkout.id;
    await saveStore(store);
  }

  return NextResponse.json({ url: checkout.url });
}
