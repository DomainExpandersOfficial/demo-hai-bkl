import { requireRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export default async function FreelancerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side guard independent of middleware.
  await requireRole("creator");
  return children;
}
