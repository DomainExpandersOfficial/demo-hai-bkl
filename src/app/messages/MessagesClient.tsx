"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createBrowserSupabaseClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";
import type { ConversationRecord, MessageRecord } from "@/types/messaging";
import { ConversationList } from "./ConversationList";
import { ChatPanel, type ChatStatus } from "./ChatPanel";

async function parseResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function MessagesClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currentUserId, setCurrentUserId] = useState("");
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [listStatus, setListStatus] = useState<"loading" | "ready" | "error">("loading");
  const [listError, setListError] = useState("");
  const [chatStatus, setChatStatus] = useState<ChatStatus>("idle");
  const [chatError, setChatError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const activeIdRef = useRef("");
  const conversationsRef = useRef<ConversationRecord[]>([]);
  const entryStarted = useRef(false);
  const initialLoadStarted = useRef(false);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const refreshList = useCallback(async () => {
    try {
      const response = await fetch("/api/messages", { cache: "no-store" });
      const data = await parseResponse(response);
      const list = Array.isArray(data?.conversations) ? (data.conversations as ConversationRecord[]) : [];
      setConversations(list);
      setListError("");
      setListStatus("ready");
      return list;
    } catch (error) {
      setListError(messageFromError(error));
      setListStatus("error");
      return [];
    }
  }, []);

  const openConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setChatStatus("loading");
    setChatError("");
    setSendError("");
    setMessages([]);

    try {
      const response = await fetch(`/api/messages/${id}`, { cache: "no-store" });
      const data = await parseResponse(response);
      setMessages(Array.isArray(data?.messages) ? (data.messages as MessageRecord[]) : []);
      setConversations((current) =>
        current.map((item) => (item.id === id ? { ...item, unreadCount: 0 } : item))
      );
      setChatStatus("ready");
      void fetch(`/api/messages/${id}/read`, { method: "POST" }).catch(() => undefined);
    } catch (error) {
      setChatError(messageFromError(error));
      setChatStatus("error");
    }
  }, []);

  // Session identity and the participant-scoped conversation list.
  useEffect(() => {
    if (initialLoadStarted.current) return;
    initialLoadStarted.current = true;
    let cancelled = false;
    const hasEntryParam = Boolean(
      typeof window !== "undefined" &&
        (window.location.search.includes("start_creator=") ||
          window.location.search.includes("booking=") ||
          window.location.search.includes("conversation="))
    );

    (async () => {
      try {
        const meResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const meData = await meResponse.json().catch(() => ({}));
        if (!cancelled) setCurrentUserId(typeof meData?.user?.id === "string" ? meData.user.id : "");

        const list = await refreshList();
        if (!cancelled && !hasEntryParam && !activeIdRef.current && list[0]) {
          void openConversation(list[0].id);
        }
      } catch (error) {
        if (!cancelled) {
          setListError(messageFromError(error));
          setListStatus("error");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshList, openConversation]);

  // Entry points: ?start_creator=, ?booking= and ?conversation= open or create a thread.
  useEffect(() => {
    if (entryStarted.current || listStatus !== "ready" || !currentUserId) return;
    entryStarted.current = true;

    const creatorParam = searchParams.get("start_creator");
    const bookingParam = searchParams.get("booking");
    const conversationParam = searchParams.get("conversation");
    if (!creatorParam && !bookingParam && !conversationParam) return;

    (async () => {
      try {
        let targetId = conversationParam ?? "";

        if (!targetId) {
          const payload = bookingParam ? { booking_id: bookingParam } : { creator_id: creatorParam };
          const response = await fetch("/api/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await parseResponse(response);
          targetId = data.conversationId ?? "";
          if (!targetId) throw new Error(data.error ?? "Could not open chat.");
          await refreshList();
        }

        if (targetId) await openConversation(targetId);
        router.replace("/messages");
      } catch (error) {
        setChatError(messageFromError(error));
        setChatStatus("error");
      }
    })();
  }, [currentUserId, listStatus, searchParams, refreshList, openConversation, router]);

  // Supabase Realtime. Row-level security applies to the subscribed user.
  useEffect(() => {
    if (!currentUserId || !isBrowserSupabaseConfigured()) return;

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(`wellcraft-messages-${currentUserId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as MessageRecord;
          if (!row?.id) return;
          const mine = row.sender_id === currentUserId;

          if (row.conversation_id === activeIdRef.current) {
            setMessages((current) =>
              current.some((item) => item.id === row.id)
                ? current
                : [...current, { ...row, mine }]
            );
          }

          if (!conversationsRef.current.some((item) => item.id === row.conversation_id)) {
            void refreshList();
            return;
          }

          setConversations((current) =>
            current.map((item) =>
              item.id === row.conversation_id
                ? {
                    ...item,
                    lastMessage: row.body,
                    last_message_at: row.created_at,
                    unreadCount: mine ? item.unreadCount : item.unreadCount + 1,
                  }
                : item
            )
          );

          if (!mine && row.conversation_id === activeIdRef.current) {
            setConversations((current) =>
              current.map((item) =>
                item.id === row.conversation_id ? { ...item, unreadCount: 0 } : item
              )
            );
            void fetch(`/api/messages/${row.conversation_id}/read`, {
              method: "POST",
            }).catch(() => undefined);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as MessageRecord;
          if (!row?.read_at) return;
          setMessages((current) =>
            current.map((item) => (item.id === row.id ? { ...item, read_at: row.read_at } : item))
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversations" },
        (payload) => {
          const row = payload?.new as { client_id?: string; creator_id?: string } | null | undefined;
          if (!row) return;
          if (row.client_id === currentUserId || row.creator_id === currentUserId) {
            void refreshList();
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, refreshList]);

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !activeId || sending) return;

    setSending(true);
    setSendError("");
    try {
      const response = await fetch(`/api/messages/${activeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await parseResponse(response);
      const sent = data.message as MessageRecord;
      if (sent?.id) {
        setMessages((current) =>
          current.some((item) => item.id === sent.id)
            ? current
            : [...current, { ...sent, mine: true }]
        );
        setConversations((current) =>
          current.map((item) =>
            item.id === activeId
              ? { ...item, lastMessage: sent.body, last_message_at: sent.created_at, unreadCount: 0 }
              : item
          )
        );
      }
      setDraft("");
    } catch (error) {
      setSendError(messageFromError(error));
    } finally {
      setSending(false);
    }
  }

  const activeConversation = conversations.find((item) => item.id === activeId) ?? null;
  const panelStatus: ChatStatus =
    chatStatus === "error" || chatStatus === "loading"
      ? chatStatus
      : !activeId
        ? "idle"
        : chatStatus;

  return (
    <div className="bg-[#0f0f0f] border border-[#262626] rounded-2xl w-full grid md:grid-cols-12 overflow-hidden min-h-[520px] md:min-h-[580px]">
      <ConversationList
        conversations={conversations}
        activeId={activeId}
        onSelect={(id) => void openConversation(id)}
        loading={listStatus === "loading"}
        error={listStatus === "error" ? listError : ""}
        onRetry={() => void refreshList()}
      />
      <ChatPanel
        conversation={activeConversation}
        messages={messages}
        currentUserId={currentUserId}
        status={panelStatus}
        error={chatError}
        draft={draft}
        sending={sending}
        sendError={sendError}
        onDraftChange={setDraft}
        onSend={(event) => void handleSend(event)}
        onRetry={() => {
          if (activeId) void openConversation(activeId);
        }}
      />
    </div>
  );
}
