export default function ExploreLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <main className="wc-container pt-8 sm:pt-10 pb-16 space-y-8">
        <div className="space-y-4">
          <div className="h-3 w-32 rounded-full wc-skeleton" />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-3 w-full max-w-2xl">
              <div className="h-12 sm:h-16 w-full rounded-2xl wc-skeleton" />
              <div className="h-4 w-3/4 rounded-full wc-skeleton" />
            </div>
            <div className="h-12 w-full lg:max-w-md rounded-xl wc-skeleton" />
          </div>
          <div className="h-11 w-48 rounded-xl wc-skeleton" />
        </div>
        <div className="h-16 w-full rounded-2xl border border-white/[0.06] wc-skeleton" />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 w-24 shrink-0 rounded-full wc-skeleton" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-white/[0.08] bg-[#0e0e0f] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] w-full wc-skeleton" />
              <div className="p-4 space-y-3.5">
                <div className="space-y-2">
                  <div className="h-4 w-full rounded-full wc-skeleton" />
                  <div className="h-4 w-3/5 rounded-full wc-skeleton" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full wc-skeleton shrink-0" />
                  <div className="h-3 w-24 rounded-full wc-skeleton" />
                </div>
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  <div className="h-4 w-20 rounded-full wc-skeleton" />
                  <div className="h-3.5 w-10 rounded-full wc-skeleton" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
