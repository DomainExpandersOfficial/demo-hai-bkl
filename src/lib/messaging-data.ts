import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { initialsForName } from "@/lib/media";
import type { UserRole } from "@/lib/auth";
import type { ConversationRecord, MessageRecord } from "@/types/messaging";
import { isPreviewMode, previewConversations, previewMessages, PREVIEW_CLIENT_ID, PREVIEW_CREATOR_ID } from "@/lib/preview-data";

type SupabaseServer = Awaited<ReturnType<typeof createServerSupabaseClient>>;

type ConversationRow = {
  id: string;
  client_id: string;
  creator_id: string;
  booking_id: string | null;
  created_at: string;
  updated_at: string;
  last_message_at: string;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

async function clientOrNull(): Promise<SupabaseServer | null> {
  if (!isServerSupabaseConfigured()) return null;
  return createServerSupabaseClient();
}

async function hydrateConversations(
  supabase: SupabaseServer,
  rows: ConversationRow[],
  viewerId: string
): Promise<ConversationRecord[]> {
  if (rows.length === 0) return [];

  const conversationIds = [...new Set(rows.map((row) => row.id).filter(Boolean))];
  const userIds = [...new Set(rows.flatMap((row) => [row.client_id, row.creator_id]).filter(Boolean))];
  const creatorIds = [...new Set(rows.map((row) => row.creator_id).filter(Boolean))];
  const bookingIds = [...new Set(rows.map((row) => row.booking_id).filter(Boolean))] as string[];

  const [{ data: profiles }, { data: creatorProfiles }, { data: bookings }, { data: messages }] =
    await Promise.all([
      userIds.length
        ? supabase.from("profiles").select("id, full_name, avatar_url").in("id", userIds)
        : Promise.resolve({ data: [] as { id: string; full_name: string; avatar_url: string }[] | null }),
      creatorIds.length
        ? supabase
            .from("creator_profiles")
            .select("id, full_name, avatar_url, headline")
            .in("id", creatorIds)
        : Promise.resolve({ data: [] as { id: string; full_name: string; avatar_url: string; headline: string }[] | null }),
      bookingIds.length
        ? supabase.from("booking_leads").select("id, subject, status").in("id", bookingIds)
        : Promise.resolve({ data: [] as { id: string; subject: string; status: string }[] | null }),
      conversationIds.length
        ? supabase
            .from("messages")
            .select("conversation_id, body, created_at, sender_id, read_at")
            .in("conversation_id", conversationIds)
            .order("created_at", { ascending: false })
            .limit(1000)
        : Promise.resolve({ data: [] as { conversation_id: string; body: string; created_at: string; sender_id: string; read_at: string | null }[] | null }),
    ]);

  const profileMap = new Map(
    ((profiles ?? []) as { id: string; full_name: string; avatar_url: string }[]).map((item) => [
      item.id,
      item,
    ])
  );
  const creatorMap = new Map(
    ((creatorProfiles ?? []) as {
      id: string;
      full_name: string;
      avatar_url: string;
      headline: string;
    }[]).map((item) => [item.id, item])
  );
  const bookingMap = new Map(
    ((bookings ?? []) as { id: string; subject: string; status: string }[]).map((item) => [
      item.id,
      item,
    ])
  );

  const lastMessageByConversation = new Map<string, string>();
  const unreadByConversation = new Map<string, number>();
  for (const message of (messages ?? []) as {
    conversation_id: string;
    body: string;
    sender_id: string;
    read_at: string | null;
  }[]) {
    if (!lastMessageByConversation.has(message.conversation_id)) {
      lastMessageByConversation.set(message.conversation_id, message.body ?? "");
    }
    if (message.sender_id !== viewerId && !message.read_at) {
      unreadByConversation.set(
        message.conversation_id,
        (unreadByConversation.get(message.conversation_id) ?? 0) + 1
      );
    }
  }

  return rows.map((row) => {
    const viewerIsClient = viewerId === row.client_id;
    const counterpartId = viewerIsClient ? row.creator_id : row.client_id;
    const creator = creatorMap.get(counterpartId);
    const profile = profileMap.get(counterpartId);
    const name =
      creator?.full_name ||
      profile?.full_name ||
      (viewerIsClient ? "WellCraft Creator" : "WellCraft Client");

    return {
      ...row,
      booking: row.booking_id ? bookingMap.get(row.booking_id) ?? null : null,
      counterpart: {
        id: counterpartId,
        name,
        initials: initialsForName(name),
        role: viewerIsClient ? creator?.headline || "Creator" : "Client",
        avatarUrl: creator?.avatar_url || profile?.avatar_url || "",
      },
      lastMessage: lastMessageByConversation.get(row.id) ?? "",
      unreadCount: unreadByConversation.get(row.id) ?? 0,
    };
  });
}

/** All conversations where the authenticated user is one of the two participants. */
export async function getConversationsForUser(userId: string): Promise<ConversationRecord[]> {
  if (!userId) return [];
  if (isPreviewMode()) {
    return previewConversations
      .filter((c) => c.client_id === userId || c.creator_id === userId)
      .map((c) => {
        const convoMessages = previewMessages.filter((m) => m.conversation_id === c.id);
        const lastBody = convoMessages.length ? convoMessages[convoMessages.length - 1]?.body : c.lastMessage;
        return {
          ...c,
          lastMessage: lastBody ?? "",
          unreadCount: convoMessages.filter((m) => m.sender_id !== userId && !m.read_at).length,
        };
      });
  }
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .or(`client_id.eq.${userId},creator_id.eq.${userId}`)
    .order("last_message_at", { ascending: false })
    .limit(50);

  if (error) return [];
  return hydrateConversations(supabase, (data ?? []) as ConversationRow[], userId);
}

/** Returns null when the conversation does not exist or the user is not a participant. */
export async function getConversationForUser(
  conversationId: string,
  userId: string
): Promise<ConversationRecord | null> {
  if (!conversationId || !userId) return null;
  if (isPreviewMode()) {
    return previewConversations.find((c) => c.id === conversationId && (c.client_id === userId || c.creator_id === userId)) ?? null;
  }
  const supabase = await clientOrNull();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("id", conversationId)
    .or(`client_id.eq.${userId},creator_id.eq.${userId}`)
    .maybeSingle();

  if (error || !data) return null;
  const [conversation] = await hydrateConversations(supabase, [data as ConversationRow], userId);
  return conversation ?? null;
}

/** Chat history for a verified participant, oldest first. */
export async function getMessagesForConversation(
  conversationId: string,
  userId: string,
  limit = 200
): Promise<MessageRecord[]> {
  if (!conversationId || !userId) return [];
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.trunc(limit), 1), 500) : 200;
  if (isPreviewMode()) {
    const convo = previewConversations.find((c) => c.id === conversationId && (c.client_id === userId || c.creator_id === userId));
    if (!convo) return [];
    return previewMessages
      .filter((m) => m.conversation_id === conversationId)
      .slice(-safeLimit)
      .map((m) => ({ ...m, mine: m.sender_id === userId }));
  }
  const conversation = await getConversationForUser(conversationId, userId);
  if (!conversation) return [];

  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(safeLimit);

  if (error) return [];
  return ((data ?? []) as MessageRow[]).map((message) => ({
    ...message,
    mine: message.sender_id === userId,
  }));
}

type EnsureInput = {
  actorId: string;
  role: UserRole;
  bookingId?: string;
  counterpartId?: string;
};

type EnsureResult = {
  conversation: ConversationRecord | null;
  error?: string;
  status?: number;
};

/**
 * Finds or creates the right thread. Booking threads are derived from a real
 * booking the actor belongs to; general threads can only be started by a client.
 */
export async function ensureConversation(input: EnsureInput): Promise<EnsureResult> {
  if (isPreviewMode()) {
    const convo =
      (input.bookingId ? previewConversations.find((c) => c.booking_id === input.bookingId) : null) ??
      (input.counterpartId ? previewConversations.find((c) => c.creator_id === input.counterpartId || c.client_id === input.counterpartId) : null) ??
      previewConversations[0] ?? null;
    return { conversation: convo, error: convo ? undefined : "No preview conversation.", status: convo ? 200 : 404 };
  }
  const supabase = await clientOrNull();
  if (!supabase) {
    return { conversation: null, error: "Supabase is not configured.", status: 503 };
  }

  let clientId = "";
  let creatorId = "";
  let bookingId: string | null = null;

  if (input.bookingId) {
    const { data: booking } = await supabase
      .from("booking_leads")
      .select("id, client_id, creator_id")
      .eq("id", input.bookingId)
      .maybeSingle();

    if (!booking) return { conversation: null, error: "Booking not found.", status: 404 };
    if (input.actorId !== booking.client_id && input.actorId !== booking.creator_id) {
      return { conversation: null, error: "You are not part of this booking.", status: 403 };
    }
    clientId = booking.client_id;
    creatorId = booking.creator_id;
    bookingId = booking.id;
  } else {
    if (input.role !== "client") {
      return {
        conversation: null,
        error: "Creators can reply from an existing booking conversation.",
        status: 403,
      };
    }
    if (!input.counterpartId || input.counterpartId === input.actorId) {
      return { conversation: null, error: "Invalid conversation participant.", status: 400 };
    }

    const { data: creator } = await supabase
      .from("creator_profiles")
      .select("id")
      .eq("id", input.counterpartId)
      .maybeSingle();

    if (!creator) return { conversation: null, error: "Creator not found.", status: 404 };
    clientId = input.actorId;
    creatorId = input.counterpartId;
  }

  const findExisting = async () => {
    let query = supabase.from("conversations").select("*");
    if (bookingId) {
      query = query.eq("booking_id", bookingId);
    } else {
      query = query.eq("client_id", clientId).eq("creator_id", creatorId).is("booking_id", null);
    }
    const { data } = await query.maybeSingle();
    return data as ConversationRow | null;
  };

  let existing = await findExisting();
  if (!existing) {
    const { data, error } = await supabase
      .from("conversations")
      .insert({ client_id: clientId, creator_id: creatorId, booking_id: bookingId })
      .select("*")
      .maybeSingle();

    if (error && error.code !== "23505") {
      return { conversation: null, error: error.message, status: 400 };
    }
    existing = data as ConversationRow | null;
    if (!existing) existing = await findExisting();
  }

  if (!existing) return { conversation: null, error: "Could not open conversation.", status: 400 };

  const conversation = await getConversationForUser(existing.id, input.actorId);
  if (!conversation) {
    return { conversation: null, error: "Conversation access denied.", status: 403 };
  }
  return { conversation };
}

type SendResult = {
  message: MessageRecord | null;
  error?: string;
  status?: number;
};

export async function sendMessage(
  conversationId: string,
  senderId: string,
  body: string
): Promise<SendResult> {
  const cleanBody = typeof body === "string" ? body.trim() : "";
  if (!cleanBody) return { message: null, error: "Message is required.", status: 400 };
  if (isPreviewMode()) {
    const msg: MessageRecord = {
      id: (globalThis.crypto?.randomUUID?.() ?? `preview-${Date.now()}`),
      conversation_id: conversationId,
      sender_id: senderId,
      body: cleanBody,
      created_at: new Date().toISOString(),
      read_at: null,
      mine: true,
    };
    return { message: msg, error: undefined, status: 201 };
  }
  const supabase = await clientOrNull();
  if (!supabase) return { message: null, error: "Supabase is not configured.", status: 503 };

  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: senderId, body: cleanBody })
    .select("*")
    .maybeSingle();

  if (error) return { message: null, error: error.message, status: 400 };
  if (!data) return { message: null, error: "Could not send message.", status: 400 };

  return { message: { ...(data as MessageRow), mine: true } };
}

/** Marks only the other participant's messages as read. RLS enforces this too. */
export async function markConversationRead(conversationId: string, viewerId: string) {
  if (isPreviewMode()) {
    return previewConversations.some((c) => c.id === conversationId && (c.client_id === viewerId || c.creator_id === viewerId));
  }
  const supabase = await clientOrNull();
  if (!supabase) return false;

  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", viewerId)
    .is("read_at", null);

  return !error;
}
