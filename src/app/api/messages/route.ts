import { NextResponse } from "next/server";
import { CONVERSATIONS } from "@/data/mock";

// Temporary mock response — swap with DB / realtime query when backend is ready
export async function GET() {
  return NextResponse.json({ conversations: CONVERSATIONS }, { status: 200 });
}

export async function POST(request: Request) {
  const body = await request.json();
  return NextResponse.json({ message: "Message endpoint ready", data: body }, { status: 201 });
}
