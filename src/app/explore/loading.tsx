export default function ExploreLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <main className="wc-container pt-28 sm:pt-32 pb-20 space-y-8">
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
        <div className="h-16 w-full rounded-2xl border border-[#1f1f1f] wc-skeleton" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-[#1f1f1f] bg-[#0b0b0b] overflow-hidden">
              <div className="h-56 wc-skeleton" />
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full wc-skeleton" />
                  <div className="h-3 w-24 rounded-full wc-skeleton" />
                </div>
                <div className="h-4 w-full rounded-full wc-skeleton" />
                <div className="h-4 w-2/3 rounded-full wc-skeleton" />
                <div className="pt-3 border-t border-[#1f1f1f] flex justify-between">
                  <div className="h-4 w-16 rounded-full wc-skeleton" />
                  <div className="h-6 w-14 rounded-full wc-skeleton" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
