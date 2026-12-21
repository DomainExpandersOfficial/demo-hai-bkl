export default function ServiceLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <main className="wc-container py-10 sm:py-14 space-y-8">
        <div className="h-3 w-36 rounded-full wc-skeleton" />
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="h-12 sm:h-14 w-full rounded-2xl wc-skeleton" />
            <div className="h-10 w-48 rounded-full wc-skeleton" />
            <div className="h-72 sm:h-[420px] rounded-2xl wc-skeleton" />
            <div className="h-56 rounded-2xl wc-skeleton" />
          </div>
          <div className="lg:col-span-4 h-72 rounded-2xl border border-[#262626] wc-skeleton" />
        </div>
      </main>
    </div>
  );
}
