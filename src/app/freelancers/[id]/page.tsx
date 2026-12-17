import Link from "next/link";
import { MapPin, Star, Clock, CheckCircle2, MessageSquare, Camera, Play } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ServiceCard } from "@/components/ServiceCard";
import { FREELANCERS, SERVICES } from "@/data/mock";

export const dynamic = "force-dynamic";

export default async function FreelancerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const freelancer = FREELANCERS.find((f) => f.id === id) ?? FREELANCERS[0];
  const theirServices = SERVICES.filter((s) => s.freelancerId === freelancer.id);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <div className="h-44 sm:h-52 bg-gradient-to-r from-[#1b1340] via-[#0f0b24] to-black border-b border-[#262626]" />

      <main className="wc-container pb-20 w-full flex-1">
        <div className="bg-[#0f0f0f] rounded-2xl border border-[#262626] p-6 sm:p-8 -mt-16 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <img
              src={freelancer.avatarUrl}
              alt={freelancer.name}
              className="w-24 h-24 rounded-2xl object-cover shrink-0 ring-4 ring-black border border-[#333333]"
            />
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display uppercase text-4xl sm:text-5xl leading-none text-white">
                  {freelancer.name}
                </h1>
                <CheckCircle2 className="w-5 h-5 text-[#30f1c7] shrink-0" />
              </div>
              <p className="text-sm font-medium text-[#b3b3b3] mt-1.5">{freelancer.role}</p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#808080] mt-2.5">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {freelancer.location}
                </span>
                <span className="flex items-center gap-1 font-semibold text-white">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />{" "}
                  {freelancer.rating} ({freelancer.reviewCount})
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Responds in {freelancer.responseTime}
                </span>
              </div>
            </div>
          </div>

          <Link href="/messages" className="wc-btn-primary self-start md:self-auto">
            <MessageSquare className="w-4 h-4" />
            Contact Me
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 mt-10">
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#0f0f0f] p-6 rounded-2xl border border-[#262626] space-y-6">
              <div className="space-y-2">
                <h2 className="text-base font-bold text-white">About</h2>
                <p className="text-sm text-[#b3b3b3] leading-relaxed">{freelancer.bio}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-5 border-t border-[#262626]">
                <div className="bg-[#161616] border border-[#262626] p-4 rounded-xl">
                  <p className="text-xs text-[#808080]">Completed</p>
                  <p className="text-xl font-black text-white mt-0.5">
                    {freelancer.completedOrders}+
                  </p>
                </div>
                <div className="bg-[#161616] border border-[#262626] p-4 rounded-xl">
                  <p className="text-xs text-[#808080]">Hourly Rate</p>
                  <p className="text-xl font-black text-[#30f1c7] mt-0.5">
                    ${freelancer.hourlyRate}/hr
                  </p>
                </div>
              </div>

              <div className="pt-5 border-t border-[#262626]">
                <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3">
                  Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {freelancer.skills.map((skill) => (
                    <span
                      key={skill}
                      className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#1a1a1a] border border-[#262626] text-[#e5e5e5]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-[#262626]">
                <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#808080] mb-3 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-[#a974ff]" />
                  Equipment &amp; Gear
                </h3>
                <ul className="space-y-2.5">
                  {freelancer.equipment.map((eq) => (
                    <li
                      key={eq}
                      className="text-xs font-medium text-[#b3b3b3] flex items-center gap-2.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#a974ff] shrink-0" />
                      {eq}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-8 space-y-10">
            <section className="space-y-5">
              <h2 className="text-xl font-bold text-white">Demo Reels &amp; Sample Work</h2>
              <div className="grid sm:grid-cols-2 gap-5">
                {freelancer.demos.map((demo) => (
                  <div
                    key={demo.title}
                    className="group relative h-52 rounded-2xl overflow-hidden border border-[#262626] bg-[#0f0f0f]"
                  >
                    <img
                      src={demo.thumbnail}
                      alt={demo.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    {demo.type === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-xl group-hover:scale-110 transition">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    )}
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                      <p className="text-sm font-bold">{demo.title}</p>
                      {demo.duration && (
                        <span className="text-[11px] font-semibold bg-black/70 border border-white/15 px-2.5 py-0.5 rounded-full">
                          {demo.duration}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-5">
              <h2 className="text-xl font-bold text-white">
                Services by {freelancer.name}
              </h2>
              <div className="grid sm:grid-cols-2 gap-5">
                {(theirServices.length > 0 ? theirServices : SERVICES.slice(0, 2)).map(
                  (service) => (
                    <ServiceCard key={service.id} service={service} />
                  )
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
