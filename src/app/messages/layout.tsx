import { requireAuthenticatedUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuthenticatedUser();
  return children;
}
