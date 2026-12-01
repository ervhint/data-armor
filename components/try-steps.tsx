"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AddressChip from "./address-chip";

// The Try It pages are a real sequence, so the steps are numbered.
const steps = [
  ["/try", "Fill a Row"],
  ["/try/armor", "Armor and Save"],
  ["/try/shelves", "Two Shelves"],
  ["/try/open", "Open"],
];

// The one Try It progress bar, plus who is signed in.
export default function TrySteps({ address }: { address: string }) {
  const path = usePathname();
  const current = steps.findIndex(([href]) => href === path);

  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
      {/* Phones: numbered circles, and only the current step's name shows (the others stay for screen readers). */}
      <ol className="flex items-center gap-2 text-sm sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
        {steps.map(([href, label], i) => {
          const circle = `sm:hidden inline-grid size-8 place-items-center rounded-full border ${
            i === current ? "border-ink bg-ink text-white" : i < current ? "border-ink/70" : "border-line"
          }`;
          const text = (
            <>
              <span aria-hidden className={circle}>{i + 1}</span>
              <span className={i === current ? "" : "max-sm:sr-only"}>
                <span className="max-sm:hidden">{i + 1}. </span>{label}
              </span>
            </>
          );
          return (
            <li key={href}>
              {i < current ? (
                <Link href={href} className="flex items-center gap-2 py-2 text-ink/70 hover:text-ink sm:underline sm:underline-offset-4">{text}</Link>
              ) : (
                <span aria-current={i === current ? "step" : undefined} className={`flex items-center gap-2 ${i === current ? "font-bold" : "text-ink/70"}`}>
                  {text}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex w-full min-w-0 items-center gap-2 text-sm sm:w-auto">
        <span className="shrink-0 text-ink/70">Signed In</span>
        <AddressChip address={address} />
      </div>
    </div>
  );
}
