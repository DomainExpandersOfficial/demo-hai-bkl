import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import {
  getConversationForUser,
  getMessagesForConversation,
  sendMessage,
} from "@/lib/messaging-data";
import { isUuid, readMessageBody } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type Context = { params: Promise<{ conversationId: string }> };

/** Chat history. A non-participant gets the same 404 as a missing conversation. */
export async function GET(_request: Request, { params }: Context) {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const { conversationId } = await params;
  if (!isUuid(conversationId)) return badRequest("Invalid conversation id.");

  const conversation = await getConversationForUser(conversationId, guard.profile.id);
  if (!conversation) return badRequest("Conversation not found.", 404);

  const messages = await getMessagesForConversation(conversationId, guard.profile.id);
  return NextResponse.json({ conversation, messages }, { status: 200 });
}

/** Sends to an existing thread. Sender identity always comes from the session. */
export async function POST(request: Request, { params }: Context) {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const { conversationId } = await params;
  if (!isUuid(conversationId)) return badRequest("Invalid conversation id.");

  const conversation = await getConversationForUser(conversationId, guard.profile.id);
  if (!conversation) return badRequest("Conversation not found.", 404);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return badRequest("Invalid JSON body.");
  }

  const message = readMessageBody(body.body);
  if (message.error) return badRequest(message.error);

  const sent = await sendMessage(conversationId, guard.profile.id, message.text!);
  if (sent.error || !sent.message) {
    return badRequest(sent.error ?? "Could not send message.", sent.status ?? 400);
  }

  return NextResponse.json({ message: sent.message }, { status: 201 });
}
