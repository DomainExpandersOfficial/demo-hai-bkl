import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />
      <main className="wc-container flex-1 flex flex-col items-center justify-center text-center py-28 gap-5">
        <p className="wc-eyebrow text-[#a974ff]">404 · Not found</p>
        <h1 className="font-display uppercase text-[clamp(3rem,9vw,6.5rem)] leading-[0.98] text-white">
          Page not found
        </h1>
        <p className="text-sm sm:text-base text-[#9a9a9a] max-w-md leading-relaxed">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className="wc-btn-primary px-6 py-3">
            Go home
          </Link>
          <Link href="/explore" className="wc-btn-outlined px-6 py-3">
            Explore creators
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
