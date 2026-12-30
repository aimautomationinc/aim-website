import { NextResponse } from "next/server";
import { sealSession, setSessionCookie } from "@/lib/session";
import { authenticate, sessionFromFirebaseToken } from "@/lib/users";

const attempts = new Map<string, { n: number; at: number }>();

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = body?.email?.trim() || "";
  const password = body?.password || "";
  if (!email || !password) return NextResponse.json({ error: "Email and password." }, { status: 400 });

  const key = email.toLowerCase();
  const now = Date.now();
  const prior = attempts.get(key);
  if (prior && now - prior.at < 60_000 && prior.n > 8) {
    return NextResponse.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  }

  let result: Awaited<ReturnType<typeof authenticate>>;
  try {
    result = await authenticate(email, password);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Sign-in failed." }, { status: 500 });
  }
  if (!result) {
    const current = attempts.get(key);
    attempts.set(key, { n: current && now - current.at < 60_000 ? current.n + 1 : 1, at: now });
    return NextResponse.json({ error: "That email and password do not match." }, { status: 401 });
  }
  attempts.delete(key);

  if ("firebase" in result) {
    const session = await sessionFromFirebaseToken(result.idToken);
    if (!session) return NextResponse.json({ error: "Could not verify that account." }, { status: 401 });
    await setSessionCookie(await sealSession(session));
    return NextResponse.json({ role: session.role, clientId: session.clientId || null });
  }

  await setSessionCookie(
    await sealSession({ role: result.role, email: result.email, clientId: result.clientId }),
  );
  return NextResponse.json({ role: result.role, clientId: result.clientId || null });
}
