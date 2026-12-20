import type {
  BookingLeadRecord,
  BookingReviewRecord,
  CreatorProfileRecord,
  CreatorServiceRecord,
  ShowcaseRecord,
} from "@/types/creator";
import type { ConversationRecord, MessageRecord } from "@/types/messaging";

export const PREVIEW_CLIENT_ID = "11111111-1111-4111-8111-111111111111";
export const PREVIEW_CREATOR_ID = "22222222-2222-4222-8222-222222222222";
export const PREVIEW_CREATOR_ID_2 = "33333333-3333-4333-8333-333333333333";

export function isPreviewMode() {
  return process.env.PREVIEW_MODE === "true";
}

const now = "2026-12-10T10:00:00.000Z";

export const previewCreators: CreatorProfileRecord[] = [
  {
    id: PREVIEW_CREATOR_ID,
    user_id: PREVIEW_CREATOR_ID,
    full_name: "Aarav Mehta",
    headline: "Viral Reel & Short-Form Editor",
    bio: "I edit high-retention Instagram Reels, YouTube Shorts, and creator vlogs with snappy pacing, captions, and sound design.",
    location: "Mumbai, IN",
    avatar_url:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fm=webp&fit=crop&w=1000&q=85",
    skills: ["Premiere Pro", "After Effects", "Reels & Shorts", "Sound Design", "Captions"],
    equipment: ["MacBook Pro M3 Max", "Premiere Pro", "After Effects", "DaVinci Resolve Studio"],
    category: "Reel Editing",
    is_available: true,
    created_at: now,
    updated_at: now,
  },
  {
    id: PREVIEW_CREATOR_ID_2,
    user_id: PREVIEW_CREATOR_ID_2,
    full_name: "Maya Kapoor",
    headline: "Portrait & Commercial Photo Editor",
    bio: "High-end skin retouching, Lightroom presets, product cleanup, and editorial color grading for brands and creators.",
    location: "Delhi, IN",
    avatar_url:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fm=webp&fit=crop&w=1000&q=85",
    skills: ["Lightroom", "Photoshop", "Skin Retouching", "Color Grading", "Product Photos"],
    equipment: ["Wacom Intuos Pro", "BenQ 4K Display", "Adobe Lightroom & Photoshop"],
    category: "Photo Editing",
    is_available: true,
    created_at: now,
    updated_at: now,
  },
];

export const previewServices: CreatorServiceRecord[] = [
  {
    id: "44444444-4444-4444-8444-444444444441",
    creator_id: PREVIEW_CREATOR_ID,
    title: "I will edit 5 high-retention Instagram Reels or YouTube Shorts with captions & SFX",
    description:
      "Fast-paced, hook-focused Reel editing with dynamic animated captions, trending sound effects, B-roll, and color correction.",
    category: "Reel Editing",
    price: 120,
    delivery_days: 3,
    is_active: true,
    image_url:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=800&q=80",
    includes: ["5 edited Reels (up to 60s each)", "Dynamic captions", "Sound effects & music sync", "2 rounds of revisions"],
    created_at: now,
    updated_at: now,
  },
  {
    id: "44444444-4444-4444-8444-444444444442",
    creator_id: PREVIEW_CREATOR_ID,
    title: "I will edit your 15-minute YouTube video with B-roll, motion & color grading",
    description:
      "Complete long-form YouTube editing with pacing, custom lower thirds, sound mixing, and DaVinci Resolve color.",
    category: "YouTube Editing",
    price: 180,
    delivery_days: 4,
    is_active: true,
    image_url:
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fm=webp&fit=crop&w=800&q=80",
    includes: ["Up to 15 min final runtime", "Custom motion titles & B-roll", "DaVinci Resolve color grade", "4K export"],
    created_at: now,
    updated_at: now,
  },
  {
    id: "44444444-4444-4444-8444-444444444443",
    creator_id: PREVIEW_CREATOR_ID_2,
    title: "I will professionally retouch and color grade 25 portraits or product photos",
    description:
      "Natural skin retouching, background cleanup, lighting balance, and cohesive Lightroom/Photoshop color grading.",
    category: "Photo Editing",
    price: 80,
    delivery_days: 2,
    is_active: true,
    image_url:
      "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fm=webp&fit=crop&w=800&q=80",
    includes: ["25 high-res edited photos", "Natural skin retouch", "Color correction", "Print & social-ready exports"],
    created_at: now,
    updated_at: now,
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    creator_id: PREVIEW_CREATOR_ID_2,
    title: "I will edit a cinematic wedding highlight reel & 50 candid photos",
    description:
      "Emotional storytelling highlight reel synced to licensed music plus 50 warm, film-inspired edited photos.",
    category: "Wedding & Event",
    price: 220,
    delivery_days: 5,
    is_active: true,
    image_url:
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fm=webp&fit=crop&w=800&q=80",
    includes: ["3-minute 4K highlight film", "50 color-graded candid photos", "Vertical 9:16 teaser", "Cloud gallery link"],
    created_at: now,
    updated_at: now,
  },
];

export const previewShowcasePosts: ShowcaseRecord[] = [
  {
    id: "55555555-5555-4555-8555-555555555551",
    creator_id: PREVIEW_CREATOR_ID,
    title: "Tech Founder Reel Campaign",
    description: "A fast-paced reel series built for a founder-led personal brand launch.",
    category: "Reel Editing",
    tags: ["reels", "captions", "launch"],
    is_published: true,
    published_at: now,
    created_at: now,
    updated_at: now,
    creator: {
      full_name: previewCreators[0].full_name,
      avatar_url: previewCreators[0].avatar_url,
      headline: previewCreators[0].headline,
    },
    media: [
      {
        id: "66666666-6666-4666-8666-666666666661",
        showcase_id: "55555555-5555-4555-8555-555555555551",
        media_type: "image",
        storage_path: "preview/tech-founder.jpg",
        public_url:
          "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fm=webp&fit=crop&w=1200&q=80",
        sort_order: 0,
        created_at: now,
      },
    ],
  },
  {
    id: "55555555-5555-4555-8555-555555555552",
    creator_id: PREVIEW_CREATOR_ID_2,
    title: "Skincare Campaign Retouch",
    description: "Natural skin retouching and cohesive color grading for a D2C skincare launch.",
    category: "Photo Editing",
    tags: ["retouch", "beauty", "product"],
    is_published: true,
    published_at: now,
    created_at: now,
    updated_at: now,
    creator: {
      full_name: previewCreators[1].full_name,
      avatar_url: previewCreators[1].avatar_url,
      headline: previewCreators[1].headline,
    },
    media: [
      {
        id: "66666666-6666-4666-8666-666666666662",
        showcase_id: "55555555-5555-4555-8555-555555555552",
        media_type: "image",
        storage_path: "preview/skincare.jpg",
        public_url:
          "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fm=webp&fit=crop&w=1200&q=80",
        sort_order: 0,
        created_at: now,
      },
    ],
  },
  {
    id: "55555555-5555-4555-8555-555555555553",
    creator_id: PREVIEW_CREATOR_ID_2,
    title: "Cinematic Wedding Highlight",
    description: "A warm, emotional highlight film with candid frames and a vertical teaser cut.",
    category: "Wedding & Event",
    tags: ["wedding", "cinematic", "highlight"],
    is_published: true,
    published_at: now,
    created_at: now,
    updated_at: now,
    creator: {
      full_name: previewCreators[1].full_name,
      avatar_url: previewCreators[1].avatar_url,
      headline: previewCreators[1].headline,
    },
    media: [
      {
        id: "66666666-6666-4666-8666-666666666663",
        showcase_id: "55555555-5555-4555-8555-555555555553",
        media_type: "image",
        storage_path: "preview/wedding.jpg",
        public_url:
          "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fm=webp&fit=crop&w=1200&q=80",
        sort_order: 0,
        created_at: now,
      },
    ],
  },
];

export const previewReviews: BookingReviewRecord[] = [
  {
    id: "77777777-7777-4777-8777-777777777771",
    booking_id: "88888888-8888-4888-8888-888888888881",
    creator_id: PREVIEW_CREATOR_ID,
    client_id: PREVIEW_CLIENT_ID,
    rating: 5,
    comment: "The reels were sharp, on-brand, and delivered before the deadline. Great communication.",
    created_at: now,
    client_name: "Kiran Rao",
  },
  {
    id: "77777777-7777-4777-8777-777777777772",
    booking_id: "88888888-8888-4888-8888-888888888882",
    creator_id: PREVIEW_CREATOR_ID_2,
    client_id: PREVIEW_CLIENT_ID,
    rating: 5,
    comment: "Beautiful retouching and very natural skin tones. The final gallery looked premium.",
    created_at: now,
    client_name: "Elena Vance",
  },
];

export const previewBookings: BookingLeadRecord[] = [
  {
    id: "88888888-8888-4888-8888-888888888881",
    creator_id: PREVIEW_CREATOR_ID,
    client_id: PREVIEW_CLIENT_ID,
    client_name: "Preview Client",
    service_id: previewServices[0].id,
    subject: "5 Viral Instagram Reels Pack",
    message: "Need 5 reels for our product launch. Looking for punchy captions and trending audio.",
    budget: 120,
    deadline: "2026-12-18",
    status: "in_progress",
    started_at: now,
    completed_at: null,
    cancelled_at: null,
    created_at: now,
    updated_at: now,
    creator: {
      full_name: previewCreators[0].full_name,
      avatar_url: previewCreators[0].avatar_url,
      headline: previewCreators[0].headline,
    },
    client: { full_name: "Preview Client", avatar_url: "" },
    service: { title: previewServices[0].title, price: previewServices[0].price },
    hasReview: false,
  },
  {
    id: "88888888-8888-4888-8888-888888888882",
    creator_id: PREVIEW_CREATOR_ID_2,
    client_id: PREVIEW_CLIENT_ID,
    client_name: "Preview Client",
    service_id: previewServices[2].id,
    subject: "25 Product Photos Retouch",
    message: "Please keep skin texture natural and match our warm brand palette.",
    budget: 80,
    deadline: "2026-12-14",
    status: "completed",
    started_at: now,
    completed_at: now,
    cancelled_at: null,
    created_at: now,
    updated_at: now,
    creator: {
      full_name: previewCreators[1].full_name,
      avatar_url: previewCreators[1].avatar_url,
      headline: previewCreators[1].headline,
    },
    client: { full_name: "Preview Client", avatar_url: "" },
    service: { title: previewServices[2].title, price: previewServices[2].price },
    hasReview: true,
  },
  {
    id: "88888888-8888-4888-8888-888888888883",
    creator_id: PREVIEW_CREATOR_ID,
    client_id: PREVIEW_CLIENT_ID,
    client_name: "Preview Client",
    service_id: previewServices[1].id,
    subject: "YouTube Vlog Edit (12 min)",
    message: "Need clean pacing, subtitles, and a cinematic color grade.",
    budget: 180,
    deadline: "2026-12-22",
    status: "pending",
    started_at: null,
    completed_at: null,
    cancelled_at: null,
    created_at: now,
    updated_at: now,
    creator: {
      full_name: previewCreators[0].full_name,
      avatar_url: previewCreators[0].avatar_url,
      headline: previewCreators[0].headline,
    },
    client: { full_name: "Preview Client", avatar_url: "" },
    service: { title: previewServices[1].title, price: previewServices[1].price },
    hasReview: false,
  },
];

export const previewConversationId = "99999999-9999-4999-8999-999999999991";

export const previewConversations: ConversationRecord[] = [
  {
    id: previewConversationId,
    client_id: PREVIEW_CLIENT_ID,
    creator_id: PREVIEW_CREATOR_ID,
    booking_id: previewBookings[0].id,
    created_at: now,
    updated_at: now,
    last_message_at: now,
    booking: { id: previewBookings[0].id, subject: previewBookings[0].subject, status: previewBookings[0].status },
    counterpart: {
      id: PREVIEW_CREATOR_ID,
      name: previewCreators[0].full_name,
      initials: "AM",
      role: previewCreators[0].headline,
      avatarUrl: previewCreators[0].avatar_url,
    },
    lastMessage: "Uploaded the v2 Reel cuts with captions. Take a look when you can.",
    unreadCount: 1,
  },
];

export const previewMessages: MessageRecord[] = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
    conversation_id: previewConversationId,
    sender_id: PREVIEW_CREATOR_ID,
    body: "Hey! I wrapped up the first 3 Reel cuts from your raw clips.",
    created_at: "2026-12-10T09:30:00.000Z",
    read_at: "2026-12-10T09:31:00.000Z",
    mine: false,
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
    conversation_id: previewConversationId,
    sender_id: PREVIEW_CLIENT_ID,
    body: "Awesome! Did you add the animated captions and beat sync?",
    created_at: "2026-12-10T09:35:00.000Z",
    read_at: "2026-12-10T09:36:00.000Z",
    mine: true,
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3",
    conversation_id: previewConversationId,
    sender_id: PREVIEW_CREATOR_ID,
    body: "Uploaded the v2 Reel cuts with captions. Take a look when you can.",
    created_at: "2026-12-10T10:00:00.000Z",
    read_at: null,
    mine: false,
  },
];
