export default function MessagesLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <main className="wc-container py-8">
        <div className="bg-[#0b0b0b] border border-[#262626] rounded-2xl grid md:grid-cols-12 overflow-hidden min-h-[540px]">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#262626] p-5 space-y-5">
            <div className="h-8 w-32 rounded-xl wc-skeleton" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-10 h-10 rounded-full wc-skeleton shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3.5 w-2/3 rounded-full wc-skeleton" />
                  <div className="h-3 w-full rounded-full wc-skeleton" />
                </div>
              </div>
            ))}
          </div>
          <div className="md:col-span-8 p-6 flex flex-col justify-between gap-6">
            <div className="flex items-center gap-3 pb-4 border-b border-[#262626]">
              <div className="w-10 h-10 rounded-full wc-skeleton" />
              <div className="space-y-2">
                <div className="h-3.5 w-32 rounded-full wc-skeleton" />
                <div className="h-3 w-24 rounded-full wc-skeleton" />
              </div>
            </div>
            <div className="space-y-4 flex-1">
              <div className="h-12 w-2/3 rounded-2xl wc-skeleton" />
              <div className="h-12 w-1/2 rounded-2xl wc-skeleton ml-auto" />
              <div className="h-12 w-3/5 rounded-2xl wc-skeleton" />
            </div>
            <div className="h-12 w-full rounded-xl wc-skeleton" />
          </div>
        </div>
      </main>
    </div>
  );
}
