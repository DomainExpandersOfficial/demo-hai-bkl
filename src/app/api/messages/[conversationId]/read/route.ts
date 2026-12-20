import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getConversationForUser, markConversationRead } from "@/lib/messaging-data";
import { isUuid } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ conversationId: string }> };

/** Marks only the other participant's messages as read for this viewer. */
export async function POST(_request: Request, { params }: Context) {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const { conversationId } = await params;
  if (!isUuid(conversationId)) {
    return NextResponse.json({ error: "Invalid conversation id." }, { status: 400 });
  }

  const conversation = await getConversationForUser(conversationId, guard.profile.id);
  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const ok = await markConversationRead(conversationId, guard.profile.id);
  if (!ok) {
    return NextResponse.json({ error: "Could not mark messages as read." }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
