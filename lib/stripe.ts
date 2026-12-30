import "server-only";

import Stripe from "stripe";

export function stripeOrNull() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.startsWith("sk_test_") === false && key.startsWith("sk_live_") === false) return null;
  if (key.length < 20) return null;
  return new Stripe(key);
}

export function siteOrigin(request: Request) {
  return process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
}
