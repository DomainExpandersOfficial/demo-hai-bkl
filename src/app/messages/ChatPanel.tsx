"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, Send } from "lucide-react";
import type { ConversationRecord, MessageRecord } from "@/types/messaging";

export type ChatStatus = "idle" | "loading" | "ready" | "error";

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit" }).format(date);
}

function formatDayTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ChatPanel({
  conversation,
  messages,
  currentUserId,
  status,
  error,
  draft,
  sending,
  sendError,
  onDraftChange,
  onSend,
  onRetry,
}: {
  conversation: ConversationRecord | null;
  messages: MessageRecord[];
  currentUserId: string;
  status: ChatStatus;
  error: string;
  draft: string;
  sending: boolean;
  sendError: string;
  onDraftChange: (value: string) => void;
  onSend: (event: React.FormEvent<HTMLFormElement>) => void;
  onRetry: () => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, status]);

  if (status === "idle") {
    return (
      <section className="md:col-span-8 flex items-center justify-center p-12 text-center">
        <div className="space-y-2">
          <p className="text-base font-bold text-white">Select a conversation</p>
          <p className="text-xs text-[#808080]">
            Choose a thread on the left, or message a creator from their profile.
          </p>
        </div>
      </section>
    );
  }

  if (status === "loading") {
    return (
      <section className="md:col-span-8 flex flex-col p-6 space-y-4 animate-pulse">
        <div className="h-10 bg-[#1a1a1a] rounded-xl w-1/2" />
        <div className="h-14 bg-[#1a1a1a] rounded-2xl w-2/3" />
        <div className="h-14 bg-[#1a1a1a] rounded-2xl w-1/2 self-end" />
        <div className="h-14 bg-[#1a1a1a] rounded-2xl w-3/5" />
      </section>
    );
  }

  if (status === "error" || !conversation) {
    return (
      <section className="md:col-span-8 flex items-center justify-center p-12 text-center">
        <div className="space-y-3">
          <AlertCircle className="w-6 h-6 text-[#ff9db0] mx-auto" />
          <p className="text-xs text-[#ff9db0]">{error || "Conversation unavailable."}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white border border-[#333333] rounded-lg px-3 py-2 hover:border-white/40 transition"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      </section>
    );
  }

  const viewerIsClient = conversation.client_id === currentUserId;
  const dashboardHref = viewerIsClient
    ? "/dashboard/client"
    : "/dashboard/freelancer/leads";

  return (
    <section className="md:col-span-8 flex flex-col min-h-0 bg-[#0b0b0b]">
      <div className="px-4 sm:px-5 py-4 border-b border-[#262626] bg-[#111111] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {conversation.counterpart?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={conversation.counterpart.avatarUrl}
              alt=""
              className="w-10 h-10 rounded-full object-cover border border-[#333333] shrink-0"
            />
          ) : (
            <span className="w-10 h-10 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center shrink-0">
              {conversation.counterpart?.initials ?? "WC"}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">
              {conversation.counterpart?.name ?? "WellCraft"}
            </p>
            <p className="text-[11px] text-[#9a9a9a] truncate">
              {conversation.counterpart?.role ?? "Member"}{conversation.booking ? " · Project chat" : " · Direct message"}
            </p>
          </div>
        </div>
        {conversation.booking ? (
          <Link
            href={dashboardHref}
            className="shrink-0 max-w-[45%] text-[11px] font-semibold text-[#c7a3ff] hover:text-white transition border border-[#a974ff]/25 bg-[#a974ff]/10 rounded-full px-3 py-1.5 truncate"
            title={conversation.booking.subject}
          >
            {conversation.booking.subject}
          </Link>
        ) : (
          <span className="shrink-0 text-[11px] text-[#808080] border border-[#2a2a2a] rounded-full px-3 py-1.5">Inbox</span>
        )}
      </div>

      <div className="flex-1 px-4 sm:px-5 py-5 space-y-4 overflow-y-auto min-h-[340px] max-h-[56vh] bg-[radial-gradient(circle_at_top,rgba(169,116,255,0.08),transparent_35%),linear-gradient(180deg,#0a0a0a_0%,#050505_100%)]">
        {conversation.booking && (
          <div className="flex justify-center">
            <div className="text-[11px] text-[#bdbdbd] bg-[#141414] border border-[#2a2a2a] rounded-full px-3 py-1.5">
              Booking thread: <span className="text-white">{conversation.booking.subject}</span>
            </div>
          </div>
        )}
        {messages.length === 0 ? (
          <div className="pt-14 text-center space-y-2">
            <p className="text-sm font-semibold text-white">Start the conversation</p>
            <p className="text-xs text-[#808080] max-w-xs mx-auto leading-relaxed">
              Share project details, timeline, and files context. Messages are private between you and this creator/client.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.mine ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[88%] sm:max-w-[72%] ${message.mine ? "items-end" : "items-start"} flex flex-col gap-1`}>
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    message.mine
                      ? "bg-white text-black rounded-br-md font-medium"
                      : "bg-[#161616] border border-[#2a2a2a] text-[#f2f2f2] rounded-bl-md"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.body}</p>
                </div>
                <p className={`px-1 flex items-center gap-2 text-[10px] ${message.mine ? "text-[#8a8a8a]" : "text-[#7a7a7a]"}`}>
                  <span>{formatDayTime(message.created_at)}</span>
                  {message.mine && <span className={message.read_at ? "text-[#a974ff]" : ""}>{message.read_at ? "Seen" : "Sent"}</span>}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 sm:p-4 border-t border-[#262626] bg-[#101010] space-y-2">
        {sendError && <p className="text-xs text-[#ff9db0]">{sendError}</p>}
        <form onSubmit={onSend} className="flex gap-2.5 items-end">
          <div className="flex-1">
            <input
              type="text"
              value={draft}
              maxLength={4000}
              onChange={(event) => onDraftChange(event.target.value)}
              placeholder="Type your message..."
              className="w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#2d2d2d] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-[#a974ff]/60 transition"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="wc-btn-primary px-4 sm:px-5 py-3 shrink-0 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{sending ? "Sending..." : "Send"}</span>
          </button>
        </form>
        <p className="text-[10px] text-[#666666] px-1">Keep communication clear and project-specific.</p>
      </div>
    </section>
  );
}
