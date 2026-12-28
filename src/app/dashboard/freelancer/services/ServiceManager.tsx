"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { CREATOR_CATEGORIES } from "@/types";
import type { CreatorServiceRecord } from "@/types/creator";

type Draft = {
  id: string;
  title: string;
  description: string;
  category: string;
  price: string;
  delivery_days: string;
  image_url: string;
  includes: string;
  is_active: boolean;
};

const EMPTY_DRAFT: Draft = {
  id: "",
  title: "",
  description: "",
  category: "",
  price: "",
  delivery_days: "",
  image_url: "",
  includes: "",
  is_active: true,
};

async function parseResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export function ServiceManager({ initialServices }: { initialServices: CreatorServiceRecord[] }) {
  const router = useRouter();
  const [services, setServices] = useState(initialServices);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function reset() {
    setDraft(EMPTY_DRAFT);
    setEditing(false);
  }

  async function saveService(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    const payload = {
      title: draft.title,
      description: draft.description,
      category: draft.category,
      price: Number(draft.price),
      delivery_days: Number(draft.delivery_days),
      image_url: draft.image_url.trim(),
      includes: draft.includes.split(",").map((item) => item.trim()).filter(Boolean),
      is_active: draft.is_active,
    };

    try {
      if (editing && draft.id) {
        const result = await parseResponse(
          await fetch("/api/creator/services", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, id: draft.id }),
          })
        );
        if (result?.service) {
          setServices((current) =>
            current.map((item) => (item.id === draft.id ? (result.service as CreatorServiceRecord) : item))
          );
        }
        setMessage("Service updated.");
      } else {
        const result = await parseResponse(
          await fetch("/api/creator/services", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        );
        if (result?.service) {
          setServices((current) => [result.service as CreatorServiceRecord, ...current]);
        }
        setMessage("Service created.");
      }
      reset();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save service.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(service: CreatorServiceRecord) {
    setBusy(true);
    try {
      const result = await parseResponse(
        await fetch("/api/creator/services", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: service.id, is_active: !service.is_active }),
        })
      );
      setServices((current) =>
        current.map((item) =>
          item.id === service.id
            ? ((result?.service as CreatorServiceRecord | undefined) ?? { ...item, is_active: !service.is_active })
            : item
        )
      );
      setMessage(service.is_active ? "Service hidden from explore." : "Service published to explore.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update service.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteService(service: CreatorServiceRecord) {
    if (!window.confirm(`Delete service "${service.title}"?`)) return;
    setBusy(true);
    try {
      await parseResponse(
        await fetch(`/api/creator/services?id=${encodeURIComponent(service.id)}`, { method: "DELETE" })
      );
      setServices((current) => current.filter((item) => item.id !== service.id));
      if (draft.id === service.id) reset();
      setMessage("Service deleted.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete service.");
    } finally {
      setBusy(false);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-[#333333] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#a974ff]";

  return (
    <div className="space-y-6">
      <form onSubmit={saveService} className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              {editing ? "Edit service" : "New service"}
            </p>
            <h2 className="text-xl font-bold text-white mt-1">
              {editing ? "Update your package" : "Create a bookable package"}
            </h2>
          </div>
          {editing && (
            <button type="button" onClick={reset} className="text-xs text-[#999999] hover:text-white">
              Cancel edit
            </button>
          )}
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Title</span>
          <input
            required
            maxLength={160}
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className={fieldClass}
            placeholder="I will edit 5 high-retention Instagram Reels"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Description</span>
          <textarea
            rows={4}
            maxLength={2000}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className={fieldClass}
          />
        </label>

        <div className="grid sm:grid-cols-3 gap-4">
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Category</span>
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className={fieldClass}
            >
              <option value="">Select a category</option>
              {CREATOR_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Price (USD)</span>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={draft.price}
              onChange={(e) => setDraft({ ...draft, price: e.target.value })}
              className={fieldClass}
            />
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Delivery (days)</span>
            <input
              required
              type="number"
              min="1"
              step="1"
              value={draft.delivery_days}
              onChange={(e) => setDraft({ ...draft, delivery_days: e.target.value })}
              className={fieldClass}
            />
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Cover image URL <span className="font-normal text-[#666666]">(optional, 16:10 recommended)</span></span>
          <input
            type="url"
            maxLength={1000}
            value={draft.image_url}
            onChange={(e) => setDraft({ ...draft, image_url: e.target.value })}
            className={fieldClass}
            placeholder="https://..."
          />
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">What&apos;s included <span className="font-normal text-[#666666]">(comma separated)</span></span>
          <input
            value={draft.includes}
            onChange={(e) => setDraft({ ...draft, includes: e.target.value })}
            className={fieldClass}
            placeholder="5 edited Reels, Captions, 2 revisions"
          />
        </label>

        <label className="flex items-center gap-3 text-sm text-[#b3b3b3]">
          <input
            type="checkbox"
            checked={draft.is_active}
            onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
            className="w-4 h-4 accent-[#a974ff]"
          />
          Active — visible in public explore
        </label>

        {message && (
          <p className="text-xs text-[#a974ff] border border-[#a974ff]/30 bg-[#a974ff]/10 rounded-lg px-3 py-2">
            {message}
          </p>
        )}

        <button type="submit" disabled={busy} className="wc-btn-primary w-full py-3.5 disabled:opacity-60">
          {busy ? "Working..." : editing ? "Save service" : "Create service"}
        </button>
      </form>

      <div className="space-y-4">
        {services.length === 0 && (
          <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-10 text-center">
            <p className="text-sm font-semibold text-white">No services yet</p>
            <p className="text-xs text-[#808080] mt-1.5">Create a package above to appear in Explore.</p>
          </div>
        )}

        {services.map((service) => (
          <article key={service.id} className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-lg font-bold text-white">{service.title}</h3>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                      service.is_active
                        ? "text-[#30f1c7] border-[#30f1c7]/30 bg-[#30f1c7]/10"
                        : "text-[#999999] border-[#333333] bg-[#1a1a1a]"
                    }`}
                  >
                    {service.is_active ? "Active" : "Hidden"}
                  </span>
                </div>
                <p className="text-xs text-[#808080] mt-1.5">
                  {service.category || "Uncategorised"} · ${(Number.isFinite(Number(service.price)) ? Number(service.price) : 0).toFixed(2)} · {service.delivery_days || 1}-day delivery
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void toggleActive(service)}
                  className="text-xs font-semibold px-3 py-2 rounded-lg border border-[#333333] text-white hover:border-white/40 transition disabled:opacity-60"
                >
                  {service.is_active ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(true);
                    setDraft({
                      id: service.id,
                      title: service.title,
                      description: service.description,
                      category: service.category,
                      price: String(service.price),
                      delivery_days: String(service.delivery_days),
                      image_url: service.image_url || "",
                      includes: Array.isArray(service.includes) ? service.includes.join(", ") : "",
                      is_active: service.is_active,
                    });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[#333333] text-white hover:border-white/40 transition"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void deleteService(service)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[#ff5975]/30 text-[#ff5975] hover:bg-[#ff5975]/10 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
