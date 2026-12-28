export interface ServiceItem {
  id: string;
  title: string;
  category: string;
  freelancerId: string;
  freelancerName: string;
  freelancerAvatar: string;
  freelancerAvatarUrl?: string;
  freelancerSkills?: string[];
  freelancerBadge: string;
  rating: number;
  reviewCount: number;
  price: number;
  deliveryDays: number;
  image: string;
  previewVideo?: string;
  description: string;
  includes: string[];
  createdAt?: string;
}

export interface Freelancer {
  id: string;
  name: string;
  initials: string;
  role: string;
  category?: string;
  location: string;
  rating: number;
  reviewCount: number;
  completedOrders: number;
  responseTime: string;
  hourlyRate: number;
  bio: string;
  skills: string[];
  equipment: string[];
  demos: { title: string; type: "video" | "photo"; thumbnail: string; duration?: string }[];
  avatarUrl: string;
  createdAt?: string;
}



export const CREATOR_CATEGORIES = [
  "Reel Editing",
  "Video Recording",
  "Photo Editing",
  "YouTube Editing",
  "Color Grading",
  "Wedding & Event",
  "Product Shoots",
  "Thumbnails & Posters",
  "Drone & Aerial",
  "Podcast Production",
] as const;
