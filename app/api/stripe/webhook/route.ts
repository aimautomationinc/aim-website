import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStore, saveStore } from "@/lib/store";
import { stripeOrNull } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const stripe = stripeOrNull();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const store = await getStore();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const clientId = session.metadata?.clientId || session.client_reference_id || "";
    const invoiceId = session.metadata?.invoiceId || "";
    const client = store.clients.find((item) => item.id === clientId);
    if (client) {
      if (session.customer && typeof session.customer === "string") client.stripeCustomerId = session.customer;
      const invoice = client.invoices.find((item) => item.id === invoiceId);
      if (invoice && session.payment_status === "paid") {
        invoice.status = "Paid";
        invoice.paidAt = new Date().toISOString().slice(0, 10);
      }
      if (session.mode === "subscription" && session.payment_status === "paid") {
        const open = [...client.invoices].reverse().find((item) => item.kind === "subscription" && item.status !== "Paid");
        if (open) {
          open.status = "Paid";
          open.paidAt = new Date().toISOString().slice(0, 10);
        }
      }
    }
  }

  if (event.type === "invoice.paid") {
    const invoice = event.data.object as Stripe.Invoice;
    const customer = typeof invoice.customer === "string" ? invoice.customer : null;
    const client = store.clients.find((item) => item.stripeCustomerId && item.stripeCustomerId === customer);
    if (client) {
      client.invoices.unshift({
        id: invoice.id,
        label: invoice.lines.data[0]?.description || "Stripe invoice",
        amount: (invoice.amount_paid || 0) / 100,
        issued: new Date((invoice.created || Date.now() / 1000) * 1000).toISOString().slice(0, 10),
        status: "Paid",
        kind: invoice.subscription ? "subscription" : "invoice",
        paidAt: new Date().toISOString().slice(0, 10),
      });
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    const customer = typeof subscription.customer === "string" ? subscription.customer : null;
    const client = store.clients.find((item) => item.stripeCustomerId === customer);
    if (client) client.monthlyFee = 0;
  }

  await saveStore(store);
  return NextResponse.json({ received: true });
}
