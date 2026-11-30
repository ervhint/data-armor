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
      <ol className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {steps.map(([href, label], i) => (
          <li key={href}>
            {i < current ? (
              <Link href={href} className="py-2 text-ink/70 underline underline-offset-4 hover:text-ink">{i + 1}. {label}</Link>
            ) : (
              <span aria-current={i === current ? "step" : undefined} className={i === current ? "font-bold" : "text-ink/70"}>
                {i + 1}. {label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="text-ink/70">Signed In</span>
        <AddressChip address={address} />
      </div>
    </div>
  );
}
