"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import type { ConversationItem } from "@/types";

export default function MessagesPage() {
  const [threads, setThreads] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    fetch("/api/messages")
      .then((res) => res.json())
      .then((data) => {
        const list: ConversationItem[] = data.conversations ?? [];
        setThreads(list);
        if (list[0]) setActiveId(list[0].id);
      })
      .catch(() => setThreads([]));
  }, []);

  const active = threads.find((c) => c.id === activeId) ?? threads[0];

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === active.id
          ? {
              ...t,
              lastMessage: draft,
              time: "Just now",
              messages: [...t.messages, { sender: "me", text: draft, time: "Just now" }],
            }
          : t
      )
    );
    setDraft("");
  }

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-8 w-full flex-1 flex">
        {!active ? (
          <div className="bg-[#0f0f0f] border border-[#262626] rounded-2xl w-full p-12 text-center text-sm text-[#999999]">
            Loading conversations...
          </div>
        ) : (
          <div className="bg-[#0f0f0f] border border-[#262626] rounded-2xl w-full grid md:grid-cols-12 overflow-hidden min-h-[580px]">
            <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#262626] flex flex-col">
              <div className="p-5 border-b border-[#262626]">
                <h1 className="font-display uppercase text-3xl leading-none text-white">
                  Messages
                </h1>
              </div>
              <div className="divide-y divide-[#1f1f1f] overflow-y-auto">
                {threads.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={`w-full text-left p-4 flex items-start gap-3 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black ${
                      c.id === active.id
                        ? "bg-[#1a1a1a] border-l-2 border-[#a974ff]"
                        : "hover:bg-white/[0.03] border-l-2 border-transparent"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center shrink-0">
                      {c.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-white truncate">{c.name}</p>
                        <span className="text-[11px] text-[#808080] shrink-0">{c.time}</span>
                      </div>
                      <p className="text-xs text-[#999999] truncate mt-0.5">{c.lastMessage}</p>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <section className="md:col-span-8 flex flex-col">
              <div className="p-4 sm:p-5 border-b border-[#262626] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center">
                    {active.initials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{active.name}</p>
                    <p className="text-xs text-[#999999]">{active.role}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                    active.online
                      ? "text-[#30f1c7] bg-[#30f1c7]/10 border-[#30f1c7]/25"
                      : "text-[#808080] bg-[#1a1a1a] border-[#262626]"
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a974ff] focus-visible:ring-offset-black`}
                >
                  {active.online ? "Online" : "Offline"}
                </span>
              </div>

              <div className="flex-1 p-5 space-y-4 overflow-y-auto bg-black/50">
                {active.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.sender === "me" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-md px-4 py-3 rounded-2xl text-sm ${
                        m.sender === "me"
                          ? "bg-white text-black rounded-br-sm font-medium"
                          : "bg-[#1a1a1a] border border-[#262626] text-white rounded-bl-sm"
                      }`}
                    >
                      <p>{m.text}</p>
                      <p
                        className={`text-[10px] mt-1.5 ${
                          m.sender === "me" ? "text-neutral-500" : "text-[#808080]"
                        }`}
                      >
                        {m.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-[#262626] flex gap-2.5 bg-[#0f0f0f]"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 rounded-full bg-[#161616] border border-[#262626] text-sm text-white placeholder:text-[#666666] focus:outline-none focus:border-white/60 transition"
                />
                <button type="submit" className="wc-btn-primary px-5 py-2.5">
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
