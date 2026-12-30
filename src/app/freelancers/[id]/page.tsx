import Link from "next/link";
import { MapPin, Clock, CheckCircle2, MessageSquare, Camera, Play } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServiceCard } from "@/components/ServiceCard";
import { BookNowButton } from "@/components/booking/BookNowButton";
import {
  getPublicCreatorProfile,
  getPublishedCreatorShowcase,
  getPublicServices,
  publicServicesToServiceItems,
  firstShowcaseMedia,
} from "@/lib/creator-data";
import { initialsForName } from "@/lib/media";

export const dynamic = "force-dynamic";

function Unavailable() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <main className="wc-container py-24 w-full flex-1 text-center space-y-3">
        <h1 className="font-display uppercase text-5xl text-white">Creator unavailable</h1>
        <p className="text-sm text-[#999999]">
          This creator profile is not published. Browse the public showcase instead.
        </p>
        <Link href="/showcase" className="wc-btn-primary inline-flex py-3 px-6 mt-3">
          View showcase
        </Link>
      </main>
      <Footer />
    </div>
  );
}

export default async function FreelancerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getPublicCreatorProfile(id);
  if (!profile) return <Unavailable />;

  const [services, showcases] = await Promise.all([
    getPublicServices(profile.id),
    getPublishedCreatorShowcase(profile.id),
  ]);
  const serviceCards = await publicServicesToServiceItems(services);
  const creatorName = profile.full_name || "WellCraft Creator";
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const equipment = Array.isArray(profile.equipment) ? profile.equipment : [];
  const initials = initialsForName(creatorName);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <div className="h-44 sm:h-52 bg-gradient-to-r from-[#ece5ff] via-[#f4f1ff] to-[#fafaf8] dark:from-[#1b1340] dark:via-[#0f0b24] dark:to-black border-b border-[var(--border)]" />

      <main className="wc-container pb-20 w-full flex-1">
        <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 sm:p-8 -mt-16 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={creatorName}
                className="w-24 h-24 rounded-2xl object-cover shrink-0 ring-4 ring-black border border-[#333333]"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl shrink-0 ring-4 ring-black border border-[#333333] bg-[#1b1340] text-[#a974ff] flex items-center justify-center text-2xl font-black">
                {initials}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display uppercase text-4xl sm:text-5xl leading-none text-white">
                  {creatorName}
                </h1>
                {profile.is_available && <CheckCircle2 className="w-5 h-5 text-[#30f1c7] shrink-0" />}
              </div>
              <p className="text-sm font-medium text-[#b3b3b3] mt-1.5">
                {profile.headline || profile.category || "WellCraft Creator"}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#808080] mt-2.5">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {profile.location || "Location not set"}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {profile.is_available ? "Available for projects" : "Currently unavailable"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 self-start md:self-auto w-full sm:w-auto">
            {serviceCards.length > 0 ? (
              <BookNowButton
                serviceId={serviceCards[0].id}
                label="Hire this creator"
                className="wc-btn-primary py-3.5 px-6 inline-flex items-center justify-center gap-2"
              />
            ) : (
              <Link href="/explore" className="wc-btn-primary py-3.5 px-6 inline-flex items-center">
                Browse services
              </Link>
            )}
            <Link
              href={`/messages?start_creator=${profile.id}`}
              className="wc-btn-outlined py-3 px-6 inline-flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              Message
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 mt-10">
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#0f0f0f] p-6 rounded-2xl border border-[#262626] space-y-6">
              <div className="space-y-2">
                <h2 className="text-base font-bold text-white">About</h2>
                <p className="text-sm text-[#b3b3b3] leading-relaxed">
                  {profile.bio || "This creator is setting up their studio profile."}
                </p>
              </div>

              {skills.length > 0 && (
                <div className="pt-5 border-t border-[#262626]">
                  <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3">
                    Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#1a1a1a] border border-[#262626] text-[#e5e5e5]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {equipment.length > 0 && (
                <div className="pt-5 border-t border-[#262626]">
                  <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#a974ff]" />
                    Equipment &amp; Gear
                  </h3>
                  <ul className="space-y-2.5">
                    {equipment.map((item) => (
                      <li key={item} className="text-xs font-medium text-[#b3b3b3] flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#a974ff] shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>

          <div className="lg:col-span-8 space-y-10">
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-white">Published Showcase</h2>
                <Link href="/showcase" className="text-xs font-semibold text-[#a974ff] hover:text-white">
                  All work →
                </Link>
              </div>

              {showcases.length === 0 ? (
                <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-10 text-center">
                  <p className="text-sm font-semibold text-white">No published work yet</p>
                  <p className="text-xs text-[#808080] mt-1.5">Check back after this creator publishes a project.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-5">
                  {showcases.map((post) => {
                    const media = firstShowcaseMedia(post);
                    return (
                      <div key={post.id} className="wc-dark-stage group relative h-52 rounded-2xl overflow-hidden border border-[#262626] bg-[#0f0f0f]">
                        {media?.media_type === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={media.public_url}
                            alt={post.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : media?.media_type === "video" ? (
                          <video src={media.public_url} muted className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#666666]">
                            <Camera className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                        {media?.media_type === "video" && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-xl">
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            </span>
                          </div>
                        )}
                        <div className="absolute bottom-4 left-4 right-4">
                          <p className="text-sm font-bold text-white">{post.title}</p>
                          {post.category && <p className="text-[11px] text-[#b3b3b3]">{post.category}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="space-y-5">
              <h2 className="text-xl font-bold text-white">Services by {creatorName}</h2>
              {serviceCards.length === 0 ? (
                <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-10 text-center">
                  <p className="text-sm font-semibold text-white">No active services</p>
                  <p className="text-xs text-[#808080] mt-1.5">This creator has not published a package yet.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-5">
                  {serviceCards.map((service) => (
                    <ServiceCard key={service.id} service={service} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
