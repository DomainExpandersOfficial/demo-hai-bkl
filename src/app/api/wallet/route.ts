import { NextResponse } from "next/server";

// TODO: Connect Stripe/Razorpay webhook & wallet ledger
export async function GET() {
  return NextResponse.json({ coins: 0, transactions: [] }, { status: 200 });
}

export async function POST(request: Request) {
  const body = await request.json();
  return NextResponse.json({ message: "Wallet endpoint ready", data: body }, { status: 201 });
}
