import { NextResponse } from "next/server";
import { assistantReply } from "@/lib/assistant";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    choice?: string;
    history?: { role: string; content: string }[];
  } | null;
  const choice = body?.choice?.trim() || "start";
  const turn = await assistantReply(choice, body?.history || []);
  return NextResponse.json(turn);
}
