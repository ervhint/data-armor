import { Suspense } from "react";
import Header from "@/components/header";

// Layout for every testnet screen (S-02 to S-07): header plus the testnet banner.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <p className="bg-ink py-2 text-sm text-white text-pretty"><span className="mx-auto block max-w-6xl px-6 sm:px-10">
        Testnet only: <span className="font-mono">qorechain-diana</span>. Test QOR has no value, and the demo data isn&apos;t real.</span>
      </p>
      <Header />
      <main className="mx-auto px-6 sm:px-10 py-10 md:py-14 max-w-6xl">
        <Suspense fallback={<p className="text-sm text-ink/70">Loading…</p>}>{children}</Suspense>
      </main>
    </>
  );
}
