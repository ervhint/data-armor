"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import TrySteps from "@/components/try-steps";
import { signedInKeys } from "@/lib/sign-in";

// Try It needs keys in memory. A new visit or a reload has none, so it goes to Sign In (AC-2.5).
export default function SignedIn({ children }: { children: ReactNode }) {
  const router = useRouter();
  const keys = signedInKeys();
  useEffect(() => {
    if (!keys) router.replace("/sign-in");
  }, [keys, router]);
  if (!keys) return null;

  return (
    <>
      <TrySteps address={keys.address} />
      {children}
    </>
  );
}
