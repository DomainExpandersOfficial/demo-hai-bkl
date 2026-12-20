"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import type { ConversationRecord } from "@/types/messaging";

function formatListTime(value?: string | null) {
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

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  loading,
  error,
  onRetry,
}: {
  conversations: ConversationRecord[];
  activeId: string;
  onSelect: (id: string) => void;
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  return (
    <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#262626] flex flex-col min-h-0">
      <div className="p-5 border-b border-[#262626] flex items-center justify-between">
        <h1 className="font-display uppercase text-3xl leading-none text-white">Messages</h1>
        <span className="text-[11px] text-[#808080]">{conversations.length} threads</span>
      </div>

      <div className="divide-y divide-[#1f1f1f] overflow-y-auto flex-1">
        {loading && (
          <div className="p-6 space-y-4">
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex gap-3 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-[#1f1f1f] shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 bg-[#1f1f1f] rounded w-2/3" />
                  <div className="h-3 bg-[#1f1f1f] rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="p-6 space-y-3 text-center">
            <AlertCircle className="w-5 h-5 text-[#ff9db0] mx-auto" />
            <p className="text-xs text-[#ff9db0]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white border border-[#333333] rounded-lg px-3 py-2 hover:border-white/40 transition"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        )}

        {!loading && !error && conversations.length === 0 && (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-bold text-white">No conversations yet</p>
            <p className="text-xs text-[#808080] leading-relaxed">
              Message a creator from their profile or a service page, or open chat from a booking.
            </p>
            <Link href="/explore" className="text-xs font-semibold text-[#a974ff] hover:text-white">
              Find a creator →
            </Link>
          </div>
        )}

        {!loading &&
          !error &&
          conversations.map((conversation) => {
            const active = conversation.id === activeId;
            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelect(conversation.id)}
                className={`w-full text-left p-4 flex items-start gap-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black ${
                  active
                    ? "bg-[#1a1a1a] border-l-2 border-[#a974ff]"
                    : "hover:bg-white/[0.03] border-l-2 border-transparent"
                }`}
              >
                {conversation.counterpart?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={conversation.counterpart.avatarUrl}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#333333]"
                  />
                ) : (
                  <span className="w-10 h-10 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center shrink-0">
                    {conversation.counterpart?.initials ?? "WC"}
                  </span>
                )}

                <span className="min-w-0 flex-1 block">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white truncate">
                      {conversation.counterpart?.name ?? "WellCraft"}
                    </span>
                    <span className="text-[10px] text-[#808080] shrink-0">
                      {formatListTime(conversation.last_message_at)}
                    </span>
                  </span>
                  {conversation.booking && (
                    <span className="block text-[10px] text-[#a974ff] truncate mt-0.5">
                      Booking: {conversation.booking.subject}
                    </span>
                  )}
                  <span className="flex items-center justify-between gap-2 mt-0.5">
                    <span
                      className={`text-xs truncate ${
                        conversation.unreadCount > 0 ? "text-white" : "text-[#999999]"
                      }`}
                    >
                      {conversation.lastMessage || "No messages yet"}
                    </span>
                    {conversation.unreadCount > 0 && (
                      <span className="shrink-0 min-w-5 h-5 rounded-full bg-[#a974ff] text-black text-[10px] font-black flex items-center justify-center px-1">
                        {conversation.unreadCount}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
      </div>
    </aside>
  );
}
