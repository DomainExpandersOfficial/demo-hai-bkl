export const AVATAR_BUCKET = "avatars";
export const SHOWCASE_BUCKET = "showcase-media";

export function avatarPath(userId: string, extension: string) {
  return `${userId}/avatar.${extension}`;
}

export function showcasePath(userId: string, showcaseId: string, filename: string) {
  return `${userId}/${showcaseId}/${filename}`;
}
