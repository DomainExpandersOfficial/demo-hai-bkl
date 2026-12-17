import { NextResponse } from "next/server";
import { FREELANCERS } from "@/data/mock";

// Temporary mock response — swap with DB query when backend is ready
export async function GET() {
  return NextResponse.json({ freelancers: FREELANCERS }, { status: 200 });
}

export async function POST(request: Request) {
  const body = await request.json();
  return NextResponse.json({ message: "Freelancer endpoint ready", data: body }, { status: 201 });
}
