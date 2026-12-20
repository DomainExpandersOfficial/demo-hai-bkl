import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { isUuid } from "@/lib/creator-validation";
import { getCreatorRating } from "@/lib/client-data";
import { initialsForName } from "@/lib/media";
import { isPreviewMode, previewCreators, previewServices, previewShowcasePosts, previewBookings } from "@/lib/preview-data";
import type { ServiceItem } from "@/types";
import type {
  BookingLeadRecord,
  CreatorProfileRecord,
  CreatorServiceRecord,
  ShowcaseMediaRecord,
  ShowcaseRecord,
} from "@/types/creator";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=800&q=80";

function usePublicDemoData() {
  return isPreviewMode() || !isServerSupabaseConfigured();
}

async function clientOrNull() {
  if (!isServerSupabaseConfigured()) return null;
  return createServerSupabaseClient();
}

export async function getCreatorProfile(userId: string): Promise<CreatorProfileRecord | null> {
  if (isPreviewMode()) {
    return previewCreators.find((c) => c.id === userId || c.user_id === userId) ?? null;
  }
  const supabase = await clientOrNull();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("creator_profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as CreatorProfileRecord;
}

export async function getCreatorServices(userId: string): Promise<CreatorServiceRecord[]> {
  if (isPreviewMode()) return previewServices.filter((s) => s.creator_id === userId);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("creator_services")
    .select("*")
    .eq("creator_id", userId)
    .order("created_at", { ascending: false });

  if (error) return [];
  return (data ?? []) as unknown as CreatorServiceRecord[];
}

export async function getCreatorShowcase(userId: string): Promise<ShowcaseRecord[]> {
  if (isPreviewMode()) return previewShowcasePosts.filter((p) => p.creator_id === userId);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("showcase_posts")
    .select("*")
    .eq("creator_id", userId)
    .order("created_at", { ascending: false });

  if (error) return [];
  const posts = (data ?? []) as unknown as ShowcaseRecord[];
  if (posts.length === 0) return posts;

  const ids = [...new Set(posts.map((post) => post.id).filter(Boolean))];
  const { data: media } = ids.length
    ? await supabase
        .from("showcase_media")
        .select("*")
        .in("showcase_id", ids)
        .order("sort_order", { ascending: true })
    : { data: [] as ShowcaseMediaRecord[] | null };

  const mediaByPost = new Map<string, ShowcaseMediaRecord[]>();
  for (const item of (media ?? []) as unknown as ShowcaseMediaRecord[]) {
    const list = mediaByPost.get(item.showcase_id) ?? [];
    list.push(item);
    mediaByPost.set(item.showcase_id, list);
  }

  return posts.map((post) => ({ ...post, media: mediaByPost.get(post.id) ?? [] }));
}

export async function getCreatorLeads(userId: string): Promise<BookingLeadRecord[]> {
  if (isPreviewMode()) return previewBookings.filter((b) => b.creator_id === userId);
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("booking_leads")
    .select("*")
    .eq("creator_id", userId)
    .order("created_at", { ascending: false });

  if (error) return [];
  const leads = (data ?? []) as unknown as BookingLeadRecord[];
  if (leads.length === 0) return leads;

  const serviceIds = [...new Set(leads.map((lead) => lead.service_id).filter(Boolean))] as string[];
  const { data: services } = serviceIds.length
    ? await supabase.from("creator_services").select("id, title").in("id", serviceIds)
    : { data: [] as { id: string; title: string }[] | null };

  const serviceMap = new Map(
    ((services ?? []) as { id: string; title: string }[]).map((item) => [item.id, item])
  );

  return leads.map((lead) => ({
    ...lead,
    client: lead.client_name
      ? { full_name: lead.client_name, avatar_url: "" }
      : { full_name: "WellCraft Client", avatar_url: "" },
    service: lead.service_id ? serviceMap.get(lead.service_id) : undefined,
  }));
}

export async function getPublicCreatorProfile(id: string): Promise<CreatorProfileRecord | null> {
  if (!isUuid(id)) return null;
  if (usePublicDemoData()) return previewCreators.find((c) => c.id === id) ?? null;
  return getCreatorProfile(id);
}

export async function getPublicCreators(): Promise<CreatorProfileRecord[]> {
  if (usePublicDemoData()) return previewCreators;
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("creator_profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) return [];
  return (data ?? []) as unknown as CreatorProfileRecord[];
}

export async function getPublishedCreatorShowcase(creatorId: string): Promise<ShowcaseRecord[]> {
  if (usePublicDemoData()) return previewShowcasePosts.filter((p) => p.creator_id === creatorId && p.is_published);
  const posts = await getCreatorShowcase(creatorId);
  return posts.filter((post) => post.is_published);
}

export async function getCreatorStats(userId: string) {
  if (isPreviewMode()) {
    const profile = previewCreators.find((c) => c.id === userId);
    const services = previewServices.filter((s) => s.creator_id === userId);
    const showcase = previewShowcasePosts.filter((p) => p.creator_id === userId);
    const leads = previewBookings.filter((b) => b.creator_id === userId);
    return {
      profileComplete: Boolean(profile?.full_name && profile?.category),
      serviceCount: services.length,
      activeServiceCount: services.filter((service) => service.is_active).length,
      showcaseCount: showcase.length,
      publishedShowcaseCount: showcase.filter((post) => post.is_published).length,
      newLeadCount: leads.filter((lead) => lead.status === "pending").length,
    };
  }
  const [services, showcase, leads, profile] = await Promise.all([
    getCreatorServices(userId),
    getCreatorShowcase(userId),
    getCreatorLeads(userId),
    getCreatorProfile(userId),
  ]);

  return {
    profileComplete: Boolean(profile?.full_name && profile?.category),
    serviceCount: services.length,
    activeServiceCount: services.filter((service) => service.is_active).length,
    showcaseCount: showcase.length,
    publishedShowcaseCount: showcase.filter((post) => post.is_published).length,
    newLeadCount: leads.filter((lead) => lead.status === "pending").length,
  };
}

export async function getPublicShowcase(): Promise<ShowcaseRecord[]> {
  if (usePublicDemoData()) return previewShowcasePosts;
  const supabase = await clientOrNull();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("showcase_posts")
    .select("*")
    .eq("is_published", true)
    .order("published_at", { ascending: false })
    .limit(60);

  if (error) return [];
  const posts = (data ?? []) as unknown as ShowcaseRecord[];
  if (posts.length === 0) return posts;

  const creatorIds = [...new Set(posts.map((post) => post.creator_id).filter(Boolean))];
  const ids = [...new Set(posts.map((post) => post.id).filter(Boolean))];

  const [{ data: creators }, { data: media }] = await Promise.all([
    creatorIds.length
      ? supabase.from("creator_profiles").select("id, full_name, avatar_url, headline, category").in("id", creatorIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string; avatar_url: string; headline: string; category: string }[] | null }),
    ids.length
      ? supabase.from("showcase_media").select("*").in("showcase_id", ids).order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] as ShowcaseMediaRecord[] | null }),
  ]);

  const creatorMap = new Map(
    ((creators ?? []) as {
      id: string;
      full_name: string;
      avatar_url: string;
      headline: string;
      category: string;
    }[]).map((item) => [item.id, item])
  );
  const mediaByPost = new Map<string, ShowcaseMediaRecord[]>();
  for (const item of (media ?? []) as unknown as ShowcaseMediaRecord[]) {
    const list = mediaByPost.get(item.showcase_id) ?? [];
    list.push(item);
    mediaByPost.set(item.showcase_id, list);
  }

  return posts.map((post) => {
    const creator = creatorMap.get(post.creator_id);
    return {
      ...post,
      creator: creator
        ? { full_name: creator.full_name, avatar_url: creator.avatar_url, headline: creator.headline }
        : undefined,
      media: mediaByPost.get(post.id) ?? [],
    };
  });
}

export async function getPublicServices(creatorId?: string): Promise<CreatorServiceRecord[]> {
  if (usePublicDemoData()) {
    return previewServices.filter((s) => s.is_active && (!creatorId || s.creator_id === creatorId));
  }
  const supabase = await clientOrNull();
  if (!supabase) return [];

  let query = supabase.from("creator_services").select("*").eq("is_active", true);
  if (creatorId && isUuid(creatorId)) query = query.eq("creator_id", creatorId);

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as unknown as CreatorServiceRecord[];
}

export async function getPublicServiceById(id: string): Promise<CreatorServiceRecord | null> {
  if (!isUuid(id)) return null;
  if (usePublicDemoData()) return previewServices.find((s) => s.id === id && s.is_active) ?? null;
  const supabase = await clientOrNull();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("creator_services")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as CreatorServiceRecord;
}

export async function publicServicesToServiceItems(services: CreatorServiceRecord[]): Promise<ServiceItem[]> {
  if (!Array.isArray(services) || services.length === 0) return [];

  const creatorIds = [...new Set(services.map((service) => service.creator_id).filter(Boolean))];
  let profiles: { id: string; full_name: string; avatar_url: string; category: string }[] = [];

  if (usePublicDemoData()) {
    profiles = previewCreators
      .filter((c) => creatorIds.includes(c.id))
      .map((c) => ({ id: c.id, full_name: c.full_name, avatar_url: c.avatar_url, category: c.category }));
  } else {
    const supabase = await clientOrNull();
    if (supabase && creatorIds.length > 0) {
      const { data } = await supabase
        .from("creator_profiles")
        .select("id, full_name, avatar_url, category")
        .in("id", creatorIds);
      profiles = (data ?? []) as typeof profiles;
    }
  }

  const profileMap = new Map(profiles.map((item) => [item.id, item]));
  const ratingByCreator = new Map(
    await Promise.all(
      creatorIds.map(async (creatorId) => [creatorId, await getCreatorRating(creatorId)] as const)
    )
  );

  return services.map((service) => {
    const profile = profileMap.get(service.creator_id);
    const name = profile?.full_name || "WellCraft Creator";
    const rating = ratingByCreator.get(service.creator_id) ?? { rating: 0, reviewCount: 0 };
    const priceNum = Number(service.price);
    const daysNum = Number(service.delivery_days);
    return {
      id: service.id,
      title: service.title || "Untitled service",
      category: service.category || "Studio",
      freelancerId: service.creator_id,
      freelancerName: name,
      freelancerAvatar: initialsForName(name),
      freelancerBadge: profile?.category || "Creator",
      rating: Number.isFinite(rating.rating) ? rating.rating : 0,
      reviewCount: Number.isFinite(rating.reviewCount) ? rating.reviewCount : 0,
      price: Number.isFinite(priceNum) ? priceNum : 0,
      deliveryDays: Number.isFinite(daysNum) && daysNum > 0 ? Math.trunc(daysNum) : 1,
      image: service.image_url || FALLBACK_IMAGE,
      previewVideo: undefined,
      description: service.description || "",
      includes: Array.isArray(service.includes) ? service.includes : [],
    };
  });
}

export async function publicServiceToServiceItem(service: CreatorServiceRecord): Promise<ServiceItem> {
  const [item] = await publicServicesToServiceItems([service]);
  return item;
}

export function firstShowcaseMedia(post: ShowcaseRecord) {
  const media = Array.isArray(post?.media) ? post.media : [];
  return media.find((item) => item?.media_type === "image" && item.public_url) ?? media.find((item) => Boolean(item?.public_url)) ?? null;
}


export async function getPublicShowcaseByCreator(creatorId: string): Promise<ShowcaseRecord[]> {
  return getPublishedCreatorShowcase(creatorId);
}
