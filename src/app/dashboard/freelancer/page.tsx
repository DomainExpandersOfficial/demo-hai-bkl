import Link from "next/link";
import { ArrowUpRight, Briefcase, CheckCircle2, Images, Inbox, UserRound } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CreatorWorkspaceNav } from "@/components/creator/CreatorWorkspaceNav";
import { requireRole } from "@/lib/auth-server";
import { getCreatorProfile, getCreatorShowcase, getCreatorStats } from "@/lib/creator-data";
import { firstShowcaseMedia } from "@/lib/creator-data";

export const dynamic = "force-dynamic";

export default async function FreelancerDashboardPage() {
  const user = await requireRole("creator");
  const [profile, stats, showcase] = await Promise.all([
    getCreatorProfile(user.id),
    getCreatorStats(user.id),
    getCreatorShowcase(user.id),
  ]);

  const displayName = profile?.full_name || user.fullName || "Creator";

  const cards = [
    {
      label: "Profile",
      value: stats.profileComplete ? "Complete" : "Needs setup",
      sub: profile?.category || "Add your bio, skills and category",
      icon: <UserRound className="w-5 h-5 text-[#a974ff]" />,
    },
    {
      label: "Active services",
      value: String(stats.activeServiceCount),
      sub: `${stats.serviceCount} total packages`,
      icon: <Briefcase className="w-5 h-5 text-[#30f1c7]" />,
    },
    {
      label: "Published work",
      value: String(stats.publishedShowcaseCount),
      sub: `${stats.showcaseCount} showcase projects`,
      icon: <Images className="w-5 h-5 text-[#30c2f2]" />,
    },
    {
      label: "New leads",
      value: String(stats.newLeadCount),
      sub: "Awaiting your response",
      icon: <Inbox className="w-5 h-5 text-[#ff5975]" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <CreatorWorkspaceNav />

      <main className="wc-container py-10 sm:py-14 w-full flex-1 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#262626]">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a974ff]">
              Creator Studio
            </p>
            <h1 className="font-display uppercase text-5xl sm:text-6xl leading-[0.9] text-white">
              Welcome, {(displayName || "Creator").trim().split(/\s+/)[0] || "Creator"}
            </h1>
            <p className="text-sm text-[#999999]">
              Your workspace is backed by your authenticated account and database records.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 self-start">
            <Link href="/messages" className="wc-btn-outlined">Messages</Link>
            <Link href="/explore?view=showcase" className="wc-btn-primary">
              View showcase
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => (
            <div key={card.label} className="bg-[#0f0f0f] p-5 sm:p-6 rounded-2xl border border-[#262626]">
              <div className="flex items-center justify-between mb-4 gap-3">
                <span className="text-xs font-medium text-[#999999]">{card.label}</span>
                {card.icon}
              </div>
              <p className="text-3xl font-black text-white">{card.value}</p>
              <p className="text-xs text-[#8c8c8c] mt-1 line-clamp-1">{card.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-[#0f0f0f] p-5 sm:p-8 rounded-2xl border border-[#262626]">
            <h2 className="text-lg font-bold text-white">Workspace shortcuts</h2>
            <p className="text-xs text-[#808080] mt-0.5">Continue where you left off.</p>

            <div className="mt-6 grid sm:grid-cols-2 gap-3">
              {[
                { href: "/dashboard/freelancer/profile", label: "Edit profile", icon: UserRound },
                { href: "/dashboard/freelancer/showcase", label: "Manage showcase", icon: Images },
                { href: "/dashboard/freelancer/services", label: "Manage services", icon: Briefcase },
                { href: "/dashboard/freelancer/leads", label: "Review leads", icon: Inbox },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#262626] bg-[#080808] px-4 py-4 hover:border-white/30 transition"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                      <Icon className="w-4 h-4 text-[#a974ff]" />
                      {item.label}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#666666]" />
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0f0f0f] p-5 sm:p-8 rounded-2xl border border-[#262626]">
            <div className="flex items-center justify-between gap-3 mb-5">
              <h2 className="text-lg font-bold text-white">Recent showcase</h2>
              <Link
                href="/dashboard/freelancer/showcase"
                className="text-xs font-semibold text-[#a974ff] hover:text-white transition"
              >
                Manage →
              </Link>
            </div>

            {showcase.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-[#333333] rounded-xl">
                <p className="text-sm font-semibold text-white">Nothing published yet</p>
                <p className="text-xs text-[#808080] mt-1.5">Add a portfolio project to get started.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {showcase.slice(0, 4).map((post) => {
                  const media = firstShowcaseMedia(post);
                  return (
                    <div key={post.id} className="flex items-center gap-3 border-b border-[#262626] pb-3 last:border-0 last:pb-0">
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#080808] border border-[#262626] shrink-0 relative">
                        {media?.media_type === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={media.public_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="w-full h-full flex items-center justify-center text-[10px] text-[#808080]">
                            VIDEO
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white truncate">{post.title}</p>
                        <p className="text-xs text-[#808080]">{post.is_published ? "Published" : "Draft"}</p>
                      </div>
                      {post.is_published && <CheckCircle2 className="w-4 h-4 text-[#30f1c7] shrink-0" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
