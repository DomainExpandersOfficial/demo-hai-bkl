import { NextResponse, type NextRequest } from "next/server";
import { signOut } from "@/auth";
import { signOutAction } from "../actions";

export async function POST(request: NextRequest) {
  await Promise.allSettled([
    signOut({ redirect: false }),
    signOutAction(),
  ]);
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
