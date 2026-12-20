import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import type { UserRole } from "@/lib/auth";
import { ensureConversation, getConversationsForUser, sendMessage } from "@/lib/messaging-data";
import { isUuid, readMessageBody, readText } from "@/lib/creator-validation";

export const dynamic = "force-dynamic";

function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function parseBody(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Only conversations where the authenticated user is a participant. */
export async function GET() {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  return NextResponse.json(
    { conversations: await getConversationsForUser(guard.profile.id) },
    { status: 200 }
  );
}

/** Opens or reuses a thread, then sends the first message. Sender is never read from the body. */
export async function POST(request: Request) {
  const guard = await requireApiAuth();
  if (guard.error) return guard.error;

  const body = await parseBody(request);
  if (!body) return badRequest("Invalid JSON body.");

  // Body is optional: entry links may open an empty thread without sending a greeting.
  let messageBody = "";
  if (body.body !== undefined && body.body !== null) {
    const message = readMessageBody(body.body);
    if (message.error) return badRequest(message.error);
    messageBody = message.text!;
  }

  const role = guard.profile.role as UserRole;
  const bookingId = readText(body.booking_id, 50);
  const creatorId = readText(body.creator_id, 50);
  const clientId = readText(body.client_id, 50);

  if (bookingId && !isUuid(bookingId)) return badRequest("Invalid booking id.");

  if (!bookingId && role !== "client") {
    return badRequest("Creators can reply from an existing booking conversation.", 403);
  }
  if (!bookingId && !isUuid(role === "client" ? creatorId : clientId)) {
    return badRequest("Invalid conversation participant.");
  }

  const ensured = await ensureConversation({
    actorId: guard.profile.id,
    role,
    bookingId: bookingId || undefined,
    counterpartId: role === "client" ? creatorId : clientId,
  });
  if (ensured.error || !ensured.conversation) {
    return badRequest(ensured.error ?? "Could not open conversation.", ensured.status ?? 400);
  }

  if (!messageBody) {
    return NextResponse.json({ conversationId: ensured.conversation.id, message: null }, { status: 200 });
  }

  const sent = await sendMessage(ensured.conversation.id, guard.profile.id, messageBody);
  if (sent.error || !sent.message) {
    return badRequest(sent.error ?? "Could not send message.", sent.status ?? 400);
  }

  return NextResponse.json(
    { conversationId: ensured.conversation.id, message: sent.message },
    { status: 201 }
  );
}
