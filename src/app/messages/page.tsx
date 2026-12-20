import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { MessagesClient } from "./MessagesClient";

export const dynamic = "force-dynamic";

export default function MessagesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="wc-container py-8 w-full flex-1 flex">
        <Suspense
          fallback={
            <div className="bg-[#0f0f0f] border border-[#262626] rounded-2xl w-full p-12 text-center text-sm text-[#999999]">
              Loading messages...
            </div>
          }
        >
          <MessagesClient />
        </Suspense>
      </main>
    </div>
  );
}
