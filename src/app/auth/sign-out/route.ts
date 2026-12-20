import { NextResponse, type NextRequest } from "next/server";
import { signOutAction } from "../actions";

export async function POST(request: NextRequest) {
  await signOutAction();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
