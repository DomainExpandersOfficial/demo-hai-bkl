export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="h-[68px] sm:h-[88px] border-b border-white/5 px-5 sm:px-12 flex items-center justify-between">
        <div className="h-7 w-28 rounded-full wc-skeleton" />
        <div className="hidden lg:flex items-center gap-6">
          <div className="h-4 w-16 rounded-full wc-skeleton" />
          <div className="h-4 w-20 rounded-full wc-skeleton" />
          <div className="h-4 w-20 rounded-full wc-skeleton" />
        </div>
        <div className="h-10 w-28 rounded-full wc-skeleton" />
      </div>
      <div className="wc-container min-h-[75vh] flex flex-col items-center justify-center gap-6 py-20">
        <div className="h-3 w-40 rounded-full wc-skeleton" />
        <div className="h-16 sm:h-28 w-[min(640px,90%)] rounded-2xl wc-skeleton" />
        <div className="h-16 sm:h-28 w-[min(520px,80%)] rounded-2xl wc-skeleton" />
        <div className="h-5 w-[min(420px,85%)] rounded-full wc-skeleton mt-2" />
        <div className="flex gap-3 pt-2">
          <div className="h-12 w-36 rounded-full wc-skeleton" />
          <div className="h-12 w-36 rounded-full wc-skeleton" />
        </div>
      </div>
    </div>
  );
}
