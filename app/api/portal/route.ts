import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { findClient } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const requested = new URL(request.url).searchParams.get("client");
  const clientId = session.role === "admin" ? requested || session.clientId : session.clientId;
  if (!clientId) return NextResponse.json({ error: "No client on this login." }, { status: 404 });
  if (session.role === "client" && requested && requested !== session.clientId) {
    return NextResponse.json({ error: "That portal belongs to someone else." }, { status: 403 });
  }
  const client = await findClient(clientId);
  if (!client) return NextResponse.json({ error: "No portal for this login yet." }, { status: 404 });
  const stripe = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.length > 20);
  return NextResponse.json({
    client,
    stripe,
    viewer: session.role,
  });
}
