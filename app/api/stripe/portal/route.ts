import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { findClient } from "@/lib/store";
import { siteOrigin, stripeOrNull } from "@/lib/stripe";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { clientId?: string } | null;
  const clientId = session.role === "admin" ? body?.clientId || session.clientId : session.clientId;
  if (!clientId) return NextResponse.json({ error: "No client on this login." }, { status: 404 });
  const client = await findClient(clientId);
  if (!client?.stripeCustomerId) {
    return NextResponse.json({ error: "No Stripe customer yet. Pay an invoice first." }, { status: 409 });
  }
  const stripe = stripeOrNull();
  if (!stripe) return NextResponse.json({ error: "stripe_unconfigured" }, { status: 409 });
  const portal = await stripe.billingPortal.sessions.create({
    customer: client.stripeCustomerId,
    return_url: `${siteOrigin(request)}/portal/billing`,
  });
  return NextResponse.json({ url: portal.url });
}
