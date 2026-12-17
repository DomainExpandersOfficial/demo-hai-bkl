import { NextResponse } from "next/server";
import { CLIENT_ORDERS, FREELANCER_ORDERS } from "@/data/mock";

// Temporary mock response — swap with DB query when backend is ready
export async function GET() {
  return NextResponse.json(
    { clientOrders: CLIENT_ORDERS, freelancerOrders: FREELANCER_ORDERS },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  const body = await request.json();
  return NextResponse.json({ message: "Order endpoint ready", data: body }, { status: 201 });
}
