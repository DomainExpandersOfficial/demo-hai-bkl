export default function CreatorDashboardLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <div className="h-14 border-b border-[#262626] bg-[#080808]" />
      <main className="wc-container py-10 sm:py-14 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#262626]">
          <div className="space-y-3">
            <div className="h-3 w-28 rounded-full wc-skeleton" />
            <div className="h-14 w-64 rounded-2xl wc-skeleton" />
          </div>
          <div className="flex gap-3">
            <div className="h-11 w-28 rounded-full wc-skeleton" />
            <div className="h-11 w-36 rounded-full wc-skeleton" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-[#262626] wc-skeleton" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-64 rounded-2xl border border-[#262626] wc-skeleton" />
          <div className="lg:col-span-5 h-64 rounded-2xl border border-[#262626] wc-skeleton" />
        </div>
      </main>
    </div>
  );
}
