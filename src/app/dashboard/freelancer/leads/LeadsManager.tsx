"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, MessageSquare, Play, X } from "lucide-react";
import type { BookingLeadRecord, BookingStatus } from "@/types/creator";
import { CREATOR_TRANSITIONS } from "@/lib/creator-validation";
import { detectCountryFromBrowser, formatMoneyFromUsd } from "@/lib/format";
import { initialsForName } from "@/lib/media";

async function parseResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

const ICONS: Partial<Record<BookingStatus, typeof Check>> = {
  accepted: Check,
  rejected: X,
  in_progress: Play,
  completed: Check,
  cancelled: X,
};

export function LeadsManager({ initialLeads }: { initialLeads: BookingLeadRecord[] }) {
  const router = useRouter();
  const [leads, setLeads] = useState(initialLeads);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [countryCode, setCountryCode] = useState("US");

  useEffect(() => {
    setCountryCode(detectCountryFromBrowser());
  }, []);

  async function updateStatus(lead: BookingLeadRecord, status: BookingStatus) {
    setBusyId(lead.id);
    setMessage("");
    try {
      await parseResponse(
        await fetch("/api/leads", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: lead.id, status }),
        })
      );
      setLeads((current) =>
        current.map((item) => (item.id === lead.id ? { ...item, status } : item))
      );
      setMessage(`Booking marked ${status.replace("_", " ")}.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update booking.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-4">
      {message && (
        <p className="text-xs text-[#a974ff] border border-[#a974ff]/30 bg-[#a974ff]/10 rounded-lg px-3 py-2">
          {message}
        </p>
      )}

      {leads.length === 0 && (
        <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-10 text-center">
          <p className="text-sm font-semibold text-white">No booking leads yet</p>
          <p className="text-xs text-[#808080] mt-1.5">
            Client enquiries will appear here with their real account identity.
          </p>
        </div>
      )}

      {leads.map((lead) => {
        const options = CREATOR_TRANSITIONS[lead.status] ?? [];
        const budgetNum = Number(lead.budget);
        const hasBudget = lead.budget !== null && lead.budget !== undefined && Number.isFinite(budgetNum);
        const clientName = lead.client?.full_name || lead.client_name || "WellCraft Client";
        return (
          <article key={lead.id} className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#1b1340] border border-[#a974ff]/30 text-[#a974ff] flex items-center justify-center text-[10px] font-black shrink-0">
                    {initialsForName(clientName)}
                  </span>
                  <p className="text-sm font-semibold text-white">
                    {clientName}
                  </p>
                  <span className="text-[11px] text-[#666666]">{formatDate(lead.created_at)}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-[#a974ff]/30 text-[#a974ff] bg-[#a974ff]/10">
                    {(lead.status ?? "pending").replace("_", " ")}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white">{lead.subject || "Untitled project"}</h3>
                <p className="text-sm text-[#b3b3b3] leading-relaxed whitespace-pre-wrap">
                  {lead.message}
                </p>
                <p className="text-xs text-[#808080] flex flex-wrap gap-x-3 gap-y-1">
                  {lead.service?.title && <span>Service: {lead.service.title}</span>}
                  {hasBudget && <span>Budget: {formatMoneyFromUsd(budgetNum, { countryCode })}</span>}
                  <span>Deadline: {formatDate(lead.deadline)}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/messages?booking=${lead.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold border border-[#30c2f2]/30 text-[#30c2f2] hover:bg-[#30c2f2]/10 transition"
                >
                  <MessageSquare className="w-3 h-3" /> Message client
                </Link>
                {options.length === 0 ? (
                  <span className="text-xs text-[#666666]">No further actions available</span>
                ) : (
                  options.map((status) => {
                    const Icon = ICONS[status] ?? Clock;
                    return (
                      <button
                        key={status}
                        type="button"
                        disabled={busyId === lead.id}
                        onClick={() => void updateStatus(lead, status)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold capitalize border border-[#333333] text-white hover:border-white/40 transition disabled:opacity-60"
                      >
                        <Icon className="w-3 h-3" />
                        {status.replace("_", " ")}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
