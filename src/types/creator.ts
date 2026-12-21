export interface CreatorProfileRecord {
  id: string;
  user_id: string;
  full_name: string;
  headline: string;
  bio: string;
  location: string;
  avatar_url: string;
  skills: string[];
  equipment: string[];
  category: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export type ShowcaseMediaKind = "image" | "video";

export interface ShowcaseMediaRecord {
  id: string;
  showcase_id: string;
  media_type: ShowcaseMediaKind;
  storage_path: string;
  public_url: string;
  sort_order: number;
  created_at: string;
}

export interface ShowcaseRecord {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  creator?: {
    full_name: string;
    avatar_url: string;
    headline: string;
  };
  media?: ShowcaseMediaRecord[];
}

export interface CreatorServiceRecord {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  delivery_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  image_url?: string;
  includes?: string[];
}

export type BookingStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface BookingLeadRecord {
  id: string;
  creator_id: string;
  client_id: string;
  client_name: string;
  service_id: string | null;
  subject: string;
  message: string;
  status: BookingStatus;
  budget: number | null;
  deadline: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at?: string;
  client?: {
    full_name: string;
    avatar_url: string;
  };
  creator?: {
    full_name: string;
    avatar_url: string;
    headline: string;
  };
  service?: {
    title: string;
    price?: number;
  };
  hasReview?: boolean;
}

export interface BookingReviewRecord {
  id: string;
  booking_id: string;
  creator_id: string;
  client_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name?: string | null;
  client_name?: string;
}
