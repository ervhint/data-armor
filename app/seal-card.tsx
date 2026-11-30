"use client";

import { useState } from "react";
import Seal, { lockedBar } from "@/components/seal";
import Button from "@/components/button";

// Home hero: a sealed Customers row. "Act as Admin" turns the seal red (the golden path's wow moment, as a preview).
export default function SealCard() {
  const [changed, setChanged] = useState(false);
  const seal = changed ? "text-changed border-changed" : "text-seal border-seal";

  return (
    <div className="min-w-0">
      <div className={`relative overflow-hidden border-2 p-6 sm:p-8 bg-white ${seal}`}>
        <Seal changed={changed} className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 opacity-15" />
        <p className="relative text-sm font-semibold text-ink">Customers Row</p>
        <dl className="relative mt-5 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-3 text-sm text-ink">
          <dt className="text-ink/70">Name</dt>
          <dd className={changed ? "text-changed underline decoration-wavy" : ""}>{"{customerName}"}</dd>
          <dt className="text-ink/70">Phone</dt>
          <dd><span className={`${lockedBar} max-w-32`} /><span className="sr-only">Locked</span></dd>
          <dt className="text-ink/70">Note</dt>
          <dd><span className={`${lockedBar} max-w-44`} /><span className="sr-only">Locked</span></dd>
          <dt className="text-ink/70">Fingerprint</dt>
          <dd className="font-mono text-xs break-all pt-0.5">{"{fingerprint}"}</dd>
        </dl>

        <div className="relative mt-6 flex items-center gap-4 border-t border-line pt-5">
          <Seal changed={changed} label="Seal" className="w-28 h-28 shrink-0" />
          <p className="text-sm font-semibold" aria-live="polite">
            {changed ? "Changed after {date}" : "Unchanged since {date}"}
          </p>
        </div>
      </div>

      <Button variant="link" className="mt-2" onClick={() => setChanged(!changed)}>
        {changed ? "Undo the Change" : "Act as Admin: Change One Letter"}
      </Button>
    </div>
  );
}
