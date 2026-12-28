"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { CREATOR_CATEGORIES } from "@/types";
import type { ShowcaseMediaKind, ShowcaseRecord } from "@/types/creator";
import {
  convertImageFileToWebP,
  convertVideoFileToWebM,
  friendlyUploadError,
} from "@/lib/media";
import { uploadCreatorMedia } from "@/lib/storage-client";

type Draft = {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string;
  is_published: boolean;
};

const EMPTY_DRAFT: Draft = {
  id: "",
  title: "",
  description: "",
  category: "",
  tags: "",
  is_published: false,
};

async function parseResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export function ShowcaseManager({ initialPosts }: { initialPosts: ShowcaseRecord[] }) {
  const router = useRouter();
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function reset() {
    setDraft(EMPTY_DRAFT);
    setEditing(false);
  }

  async function savePost(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    const payload = {
      title: draft.title,
      description: draft.description,
      category: draft.category,
      tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      is_published: draft.is_published,
    };

    try {
      if (editing && draft.id) {
        const result = await parseResponse(
          await fetch("/api/creator/showcase", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, id: draft.id }),
          })
        );
        if (result?.post) {
          setPosts((current) =>
            current.map((item) =>
              item.id === draft.id ? { ...item, ...(result.post as ShowcaseRecord) } : item
            )
          );
        }
        setMessage("Showcase post updated.");
      } else {
        const result = await parseResponse(
          await fetch("/api/creator/showcase", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        );
        if (result?.post) {
          setPosts((current) => [{ ...(result.post as ShowcaseRecord), media: [] }, ...current]);
        }
        setMessage("Showcase post created.");
      }
      reset();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save post.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(post: ShowcaseRecord) {
    setBusy(true);
    setMessage("");
    try {
      const result = await parseResponse(
        await fetch("/api/creator/showcase", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: post.id, is_published: !post.is_published }),
        })
      );
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, ...((result?.post as Partial<ShowcaseRecord> | undefined) ?? { is_published: !post.is_published }) }
            : item
        )
      );
      setMessage(post.is_published ? "Post unpublished." : "Post published to /showcase.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update visibility.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(post: ShowcaseRecord) {
    if (!window.confirm(`Delete "${post.title}" and all its media?`)) return;
    setBusy(true);
    try {
      await parseResponse(
        await fetch(`/api/creator/showcase?id=${encodeURIComponent(post.id)}`, { method: "DELETE" })
      );
      setPosts((current) => current.filter((item) => item.id !== post.id));
      if (draft.id === post.id) reset();
      setMessage("Showcase post deleted.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete post.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadMedia(post: ShowcaseRecord, file: File) {
    setBusy(true);
    const isVideo =
      file.type.startsWith("video/") || /\.(webm|mp4|mov|mkv)$/i.test(file.name);
    setMessage(
      isVideo
        ? "Preparing WebM video — please keep this tab open..."
        : "Converting image to WebP and uploading..."
    );
    try {
      const converted = isVideo
        ? await convertVideoFileToWebM(file)
        : await convertImageFileToWebP(file, 0.85, 1920);
      const mediaType: ShowcaseMediaKind = isVideo ? "video" : "image";

      setMessage(`Uploading ${isVideo ? "WebM video" : "WebP image"}...`);
      const upload = await uploadCreatorMedia({
        file: converted,
        purpose: "showcase",
        showcaseId: post.id,
      });

      const mediaResult = await parseResponse(
        await fetch("/api/creator/showcase-media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            showcase_id: post.id,
            media_type: mediaType,
            storage_path: upload.path,
            public_url: upload.public_url,
            sort_order: (post.media?.length ?? 0) + 1,
          }),
        })
      );
      if (mediaResult?.media) {
        setPosts((current) =>
          current.map((item) =>
            item.id === post.id
              ? { ...item, media: [...(item.media ?? []), mediaResult.media] }
              : item
          )
        );
      }
      setMessage(`${isVideo ? "WebM video" : "WebP image"} added to showcase post.`);
      router.refresh();
    } catch (error) {
      setMessage(friendlyUploadError(error, "Could not upload media."));
    } finally {
      setBusy(false);
    }
  }

  async function deleteMedia(post: ShowcaseRecord, mediaId: string) {
    setBusy(true);
    try {
      await parseResponse(
        await fetch(`/api/creator/showcase-media?id=${encodeURIComponent(mediaId)}`, {
          method: "DELETE",
        })
      );
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, media: (item.media ?? []).filter((media) => media.id !== mediaId) }
            : item
        )
      );
      setMessage("Media removed.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove media.");
    } finally {
      setBusy(false);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-[#333333] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#a974ff]";

  return (
    <div className="space-y-6">
      <form onSubmit={savePost} className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              {editing ? "Edit showcase" : "New showcase"}
            </p>
            <h2 className="text-xl font-bold text-white mt-1">
              {editing ? "Update your project" : "Add a portfolio project"}
            </h2>
          </div>
          {editing && (
            <button type="button" onClick={reset} className="text-xs text-[#999999] hover:text-white">
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <label className="space-y-2">
            <span className="text-xs font-semibold text-[#b3b3b3]">Title</span>
            <input
              required
              maxLength={160}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className={fieldClass}
              placeholder="Cinematic launch reel for D2C brand"
            />
          </label>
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
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Description</span>
          <textarea
            rows={4}
            maxLength={4000}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className={fieldClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-xs font-semibold text-[#b3b3b3]">Tags <span className="font-normal text-[#666666]">(comma separated)</span></span>
          <input
            value={draft.tags}
            onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
            className={fieldClass}
            placeholder="reels, product launch, 4k"
          />
        </label>

        <label className="flex items-center gap-3 text-sm text-[#b3b3b3]">
          <input
            type="checkbox"
            checked={draft.is_published}
            onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })}
            className="w-4 h-4 accent-[#a974ff]"
          />
          Publish publicly to /showcase
        </label>

        {message && (
          <p className="text-xs text-[#a974ff] border border-[#a974ff]/30 bg-[#a974ff]/10 rounded-lg px-3 py-2">
            {message}
          </p>
        )}

        <button type="submit" disabled={busy} className="wc-btn-primary w-full py-3.5 disabled:opacity-60">
          {busy ? "Working..." : editing ? "Save changes" : "Create showcase"}
        </button>
      </form>

      <div className="space-y-4">
        {posts.length === 0 && (
          <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-10 text-center">
            <p className="text-sm font-semibold text-white">No showcase posts yet</p>
            <p className="text-xs text-[#808080] mt-1.5">Create your first portfolio project above.</p>
          </div>
        )}

        {posts.map((post) => (
          <article key={post.id} className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-lg font-bold text-white">{post.title}</h3>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                      post.is_published
                        ? "text-[#30f1c7] border-[#30f1c7]/30 bg-[#30f1c7]/10"
                        : "text-[#999999] border-[#333333] bg-[#1a1a1a]"
                    }`}
                  >
                    {post.is_published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="text-xs text-[#808080] mt-1.5">
                  {post.category || "Uncategorised"}
                  {Array.isArray(post.tags) && post.tags.length > 0 ? ` · ${post.tags.join(", ")}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => togglePublish(post)}
                  className="text-xs font-semibold px-3 py-2 rounded-lg border border-[#333333] text-white hover:border-white/40 transition disabled:opacity-60"
                >
                  {post.is_published ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(true);
                    setDraft({
                      id: post.id,
                      title: post.title,
                      description: post.description,
                      category: post.category,
                      tags: Array.isArray(post.tags) ? post.tags.join(", ") : "",
                      is_published: post.is_published,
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
                  onClick={() => void deletePost(post)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-[#ff5975]/30 text-[#ff5975] hover:bg-[#ff5975]/10 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>

            <div className="mt-5 border-t border-[#262626] pt-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-xs font-semibold text-[#b3b3b3]">Media</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileRefs.current[post.id]?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a974ff] hover:text-white transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add WebP / WebM media
                </button>
                <input
                  ref={(node) => { fileRefs.current[post.id] = node; }}
                  type="file"
                  accept="image/webp,image/jpeg,image/png,image/avif,video/webm,video/mp4,video/quicktime,.webp,.jpg,.jpeg,.png,.avif,.webm,.mp4,.mov"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadMedia(post, file);
                    event.target.value = "";
                  }}
                />
              </div>

              {(post.media?.length ?? 0) === 0 ? (
                <p className="text-xs text-[#666666]">No media uploaded.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {post.media?.map((media) => (
                    <div key={media.id} className="relative group aspect-video rounded-lg overflow-hidden border border-[#262626] bg-[#080808]">
                      {media.media_type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={media.public_url} alt="Showcase media" className="w-full h-full object-cover" />
                      ) : (
                        <video src={media.public_url} className="w-full h-full object-cover" muted playsInline />
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void deleteMedia(post, media.id)}
                        aria-label="Remove media"
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 text-[#ff5975] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
