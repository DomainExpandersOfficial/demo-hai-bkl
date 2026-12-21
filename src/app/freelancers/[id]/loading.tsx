export default function FreelancerLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5" />
      <div className="h-44 sm:h-52 border-b border-[#262626] wc-skeleton" />
      <main className="wc-container pb-20 space-y-10">
        <div className="bg-[#0b0b0b] rounded-2xl border border-[#262626] p-6 sm:p-8 -mt-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 rounded-2xl wc-skeleton shrink-0" />
            <div className="space-y-3">
              <div className="h-9 w-56 rounded-xl wc-skeleton" />
              <div className="h-4 w-44 rounded-full wc-skeleton" />
              <div className="h-3 w-36 rounded-full wc-skeleton" />
            </div>
          </div>
          <div className="flex flex-col gap-2 w-full sm:w-44">
            <div className="h-12 rounded-full wc-skeleton" />
            <div className="h-11 rounded-full wc-skeleton" />
          </div>
        </div>
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 h-72 rounded-2xl border border-[#262626] wc-skeleton" />
          <div className="lg:col-span-8 space-y-6">
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="h-52 rounded-2xl wc-skeleton" />
              <div className="h-52 rounded-2xl wc-skeleton" />
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="h-80 rounded-2xl wc-skeleton" />
              <div className="h-80 rounded-2xl wc-skeleton" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
