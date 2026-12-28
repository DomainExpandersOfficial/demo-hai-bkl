import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { isUuid } from "@/lib/creator-validation";
import { getCreatorRatings } from "@/lib/client-data";
import { initialsForName } from "@/lib/media";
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

async function clientOrNull() {
  if (!isServerSupabaseConfigured()) return null;
  return createServerSupabaseClient();
}

export async function getCreatorProfile(userId: string): Promise<CreatorProfileRecord | null> {
  if (!userId) return null;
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
  if (!userId) return [];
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
  if (!userId) return [];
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
  if (!userId) return [];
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
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("creator_profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as CreatorProfileRecord;
}

export async function getPublicCreators(): Promise<CreatorProfileRecord[]> {
  const supabase = createPublicSupabaseClient();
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
  if (!isUuid(creatorId)) return [];
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("showcase_posts")
    .select("*")
    .eq("creator_id", creatorId)
    .eq("is_published", true)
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

export async function getCreatorStats(userId: string) {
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
  const supabase = createPublicSupabaseClient();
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
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  let query = supabase.from("creator_services").select("*").eq("is_active", true);
  if (creatorId && isUuid(creatorId)) query = query.eq("creator_id", creatorId);

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as unknown as CreatorServiceRecord[];
}

export async function getPublicServiceById(id: string): Promise<CreatorServiceRecord | null> {
  if (!isUuid(id)) return null;
  const supabase = createPublicSupabaseClient();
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
  const supabase = createPublicSupabaseClient();

  const [profilesRes, ratingByCreator] = await Promise.all([
    supabase && creatorIds.length > 0
      ? supabase
          .from("creator_profiles")
          .select("id, full_name, avatar_url, category, skills")
          .in("id", creatorIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string; avatar_url: string; category: string; skills: string[] | null }[] | null }),
    getCreatorRatings(creatorIds),
  ]);
  const profiles = (profilesRes.data ?? []) as {
    id: string;
    full_name: string;
    avatar_url: string;
    category: string;
    skills: string[] | null;
  }[];

  const profileMap = new Map(profiles.map((item) => [item.id, item]));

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
      freelancerAvatarUrl: profile?.avatar_url || "",
      freelancerSkills: Array.isArray(profile?.skills) ? profile.skills : [],
      freelancerBadge: profile?.category || "Creator",
      rating: Number.isFinite(rating.rating) ? rating.rating : 0,
      reviewCount: Number.isFinite(rating.reviewCount) ? rating.reviewCount : 0,
      price: Number.isFinite(priceNum) ? priceNum : 0,
      deliveryDays: Number.isFinite(daysNum) && daysNum > 0 ? Math.trunc(daysNum) : 1,
      image: service.image_url || FALLBACK_IMAGE,
      previewVideo: undefined,
      description: service.description || "",
      includes: Array.isArray(service.includes) ? service.includes : [],
      createdAt: service.created_at,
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

/** Real completed booking counts via RPC (safe 0 fallback until migration 006 is applied). */
export async function getCreatorCompletedCounts(creatorIds: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const validIds = [...new Set(creatorIds.filter((id) => isUuid(id)))];
  if (validIds.length === 0) return counts;

  const supabase = createPublicSupabaseClient();
  if (!supabase) return counts;

  const { data, error } = await supabase.rpc("get_creator_completed_counts", {
    creator_ids: validIds,
  });
  if (error || !Array.isArray(data)) return counts;

  for (const row of data as { creator_id?: string; completed_orders?: number }[]) {
    if (row?.creator_id && Number.isFinite(Number(row.completed_orders))) {
      counts.set(row.creator_id, Math.max(0, Math.trunc(Number(row.completed_orders))));
    }
  }
  return counts;
}
