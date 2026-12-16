import { NextResponse } from "next/server";
import { getStore, newId, saveStore } from "@/lib/store";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    email?: string;
    company?: string;
    message?: string;
    topic?: string;
    companyWebsite?: string;
  } | null;
  if (!body) return NextResponse.json({ error: "Missing note." }, { status: 400 });
  if (body.companyWebsite) return NextResponse.json({ ok: true });
  const name = body.name?.trim() || "";
  const email = body.email?.trim() || "";
  const message = body.message?.trim() || "";
  if (!name || !email || !message || !email.includes("@")) {
    return NextResponse.json({ error: "Name, email, and a note." }, { status: 400 });
  }
  const store = await getStore();
  store.leads.unshift({
    id: newId("lead"),
    name,
    email,
    company: body.company?.trim() || "",
    message,
    topic: body.topic?.trim() || "",
    createdAt: new Date().toISOString(),
  });
  await saveStore(store);
  return NextResponse.json({ ok: true });
}
