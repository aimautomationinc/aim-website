import { NextResponse } from "next/server";
import { getPublicSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const snap = await getPublicSnapshot();
  return NextResponse.json(snap.savings);
}
