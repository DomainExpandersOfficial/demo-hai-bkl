export default function ClientDashboardLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <main className="wc-container py-12 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#262626]">
          <div className="space-y-3">
            <div className="h-3 w-28 rounded-full wc-skeleton" />
            <div className="h-14 w-64 rounded-2xl wc-skeleton" />
            <div className="h-4 w-72 rounded-full wc-skeleton" />
          </div>
          <div className="flex gap-3">
            <div className="h-11 w-36 rounded-full wc-skeleton" />
            <div className="h-11 w-28 rounded-full wc-skeleton" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-[#262626] wc-skeleton" />
          ))}
        </div>
        <div className="rounded-2xl border border-[#262626] bg-[#0b0b0b] p-6 sm:p-8 space-y-4">
          <div className="h-6 w-40 rounded-full wc-skeleton" />
          <div className="h-36 w-full rounded-2xl wc-skeleton" />
          <div className="h-36 w-full rounded-2xl wc-skeleton" />
        </div>
      </main>
    </div>
  );
}
