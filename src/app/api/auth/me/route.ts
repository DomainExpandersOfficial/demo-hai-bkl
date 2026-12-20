import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await getCurrentUserProfile();
  if (!profile) return NextResponse.json({ user: null }, { status: 200 });

  return NextResponse.json({ user: profile }, { status: 200 });
}
