"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { CREATOR_CATEGORIES } from "@/types";
import type { CreatorProfileRecord } from "@/types/creator";
import { convertImageFileToWebP } from "@/lib/media";

function listToText(items: string[] | null | undefined) {
  return Array.isArray(items) ? items.join(", ") : "";
}

function textToList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ProfileForm({ profile }: { profile: CreatorProfileRecord | null }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");

  async function uploadAvatar(file: File) {
    setSaving(true);
    setMessage("");
    try {
      const webp = await convertImageFileToWebP(file);
      const data = new FormData();
      data.append("file", webp);
      data.append("purpose", "avatar");

      const response = await fetch("/api/upload", { method: "POST", body: data });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error ?? "Upload failed.");
      if (typeof result?.public_url !== "string" || !result.public_url) {
        throw new Error("Upload succeeded without a file URL.");
      }

      setAvatarUrl(result.public_url);
      setMessage("Profile image uploaded. Save the profile to apply it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const form = new FormData(event.currentTarget);
    const payload = {
      full_name: form.get("full_name"),
      headline: form.get("headline"),
      bio: form.get("bio"),
      location: form.get("location"),
      category: form.get("category"),
      skills: textToList(String(form.get("skills") ?? "")),
      equipment: textToList(String(form.get("equipment") ?? "")),
      is_available: form.get("is_available") === "on",
      avatar_url: avatarUrl,
    };

    try {
      const response = await fetch("/api/creator/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.error ?? "Could not save profile.");

      setMessage("Profile saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-[#333333] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#a974ff]";

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
            Profile image
          </p>
          <p className="text-xs text-[#808080] mt-1.5">
            WebP only. Stored in Supabase Storage under your account.
          </p>
        </div>

        <div className="relative w-full aspect-square rounded-2xl border border-[#333333] bg-[#080808] overflow-hidden flex items-center justify-center">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={profile?.full_name ?? "Profile"} className="w-full h-full object-cover" />
          ) : (
            <UserPlaceholder />
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/webp,.webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadAvatar(file);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={saving}
          className="wc-btn-outlined w-full py-3 inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <UploadCloud className="w-4 h-4" />
          Upload WebP image
        </button>
      </div>

      <div className="lg:col-span-8 bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 sm:p-8 space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Full name</span>
            <input name="full_name" required maxLength={80} defaultValue={profile?.full_name ?? ""} className={fieldClass} />
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Headline</span>
            <input name="headline" maxLength={120} defaultValue={profile?.headline ?? ""} placeholder="Viral Reel & Short-Form Editor" className={fieldClass} />
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Bio</span>
          <textarea name="bio" rows={5} maxLength={2000} defaultValue={profile?.bio ?? ""} className={fieldClass} />
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Location</span>
            <input name="location" maxLength={100} defaultValue={profile?.location ?? ""} placeholder="Mumbai, IN" className={fieldClass} />
          </label>
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Category</span>
            <select name="category" defaultValue={profile?.category ?? ""} className={fieldClass}>
              <option value="">Select a category</option>
              {CREATOR_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Skills <span className="font-normal text-[#666666]">(comma separated)</span></span>
          <input name="skills" maxLength={1000} defaultValue={listToText(profile?.skills)} placeholder="Premiere Pro, Captions, Sound Design" className={fieldClass} />
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Equipment <span className="font-normal text-[#666666]">(comma separated)</span></span>
          <input name="equipment" maxLength={1000} defaultValue={listToText(profile?.equipment)} placeholder="Sony FX3, MacBook Pro M3, DaVinci Resolve" className={fieldClass} />
        </label>

        <label className="flex items-center gap-3 text-sm text-[#b3b3b3]">
          <input type="checkbox" name="is_available" defaultChecked={profile?.is_available ?? true} className="w-4 h-4 accent-[#a974ff]" />
          Available for new projects
        </label>

        {message && (
          <p className="text-xs text-[#a974ff] border border-[#a974ff]/30 bg-[#a974ff]/10 rounded-lg px-3 py-2">
            {message}
          </p>
        )}

        <button type="submit" disabled={saving} className="wc-btn-primary w-full py-3.5 disabled:opacity-60">
          {saving ? "Saving..." : "Save profile"}
        </button>
      </div>
    </form>
  );
}

function UserPlaceholder() {
  return (
    <div className="text-center space-y-2">
      <div className="mx-auto w-16 h-16 rounded-full bg-[#1b1340] border border-[#a974ff]/30 flex items-center justify-center text-2xl font-black text-[#a974ff]">
        WC
      </div>
      <p className="text-xs text-[#666666]">Add your profile image</p>
    </div>
  );
}
