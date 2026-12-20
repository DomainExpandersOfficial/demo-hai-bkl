import { NextResponse } from "next/server";
import { getPublicShowcase } from "@/lib/creator-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const posts = await getPublicShowcase();
  return NextResponse.json({ posts }, { status: 200 });
}
