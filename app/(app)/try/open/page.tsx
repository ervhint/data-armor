"use client";

import { use, useEffect, useState } from "react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import Seal from "@/components/seal";
import { customerFields, type Shelf } from "@/lib/customers";

// S-07 Open Result: "Unchanged since {date}" or the red flag "Changed after {date}".
// ?from=supabase|file · ?as=teammate|stranger
export default function OpenResult({ searchParams }: PageProps<"/try/open">) {
  const { from, as } = use(searchParams);
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [opening, setOpening] = useState(true);

  useEffect(() => {
    fetch("/api/shelf").then((r) => r.json()).then(setShelf);
    const t = setTimeout(() => setOpening(false), 700);
    return () => clearTimeout(t);
  }, []);

  const back = <Button variant="secondary" href="/try/shelves">Back to the Shelves</Button>;

  async function undo() {
    const res = await fetch("/api/shelf", { method: "PATCH", body: JSON.stringify({ changed: false }) });
    if (res.ok) setShelf(await res.json());
  }

  if (opening || !shelf) {
    return (
      <div className="flex flex-wrap items-center gap-8">
        <div className="text-line"><Seal changed={false} className="w-48 h-48 sm:w-64 sm:h-64" /></div>
        <p className="text-sm text-ink/70" aria-live="polite">Opening the box and checking its signature and stamp…</p>
      </div>
    );
  }
  if (!shelf.saved) {
    return (
      <div className="max-w-xl space-y-4">
        <Notice title="Nothing to open yet">Armor a row first, then open it here.</Notice>
        <Button href="/try">Fill a Row</Button>
      </div>
    );
  }
  if (as === "stranger") {
    return (
      <div className="max-w-xl space-y-4">
        <h1 className="text-3xl font-extrabold tracking-tight wide">Can&apos;t Open This Box</h1>
        <Notice tone="error" title="This box isn't locked to you">
          Only the readers&apos; padlocks were used to lock it, so a stranger&apos;s keys can&apos;t open it. The readable fields are still visible, as on any shelf.
        </Notice>
        {back}
      </div>
    );
  }

  const changed = shelf.changed && from !== "file";
  const reader = as === "teammate" ? "Teammate" : "You";
  const shelfName = from === "file" ? "the downloaded file" : "Supabase";

  return (
    <div className="grid gap-12 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
      <div className={changed ? "text-changed" : "text-seal"}>
        <Seal changed={changed} label="Seal" className="w-48 h-48 sm:w-64 sm:h-64" />
      </div>

      <div className="min-w-0 max-w-xl">
        <p className="text-sm text-ink/70">Opened from {shelfName} by {reader}</p>
        <h1 className={`mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide ${changed ? "text-changed" : ""}`} aria-live="polite">
          {changed ? "Changed after {date}" : "Unchanged since {date}"}
        </h1>
        <p className="mt-4 text-pretty text-ink/80">
          {changed
            ? "Someone changed this row after it was signed and stamped. Don't trust it. The downloaded file is a copy nobody touched."
            : "The box opened with your keys, and nothing in the row changed since it was stamped."}
        </p>

        <dl className="mt-8 grid grid-cols-[7rem_minmax(0,1fr)] gap-y-3 border-t border-ink pt-5 text-sm">
          <dt className="text-ink/70">Signature</dt>
          <dd className={changed ? "font-semibold text-changed" : ""}>
            {changed ? "Doesn't match the row" : <>Checked, signed by <span className="font-mono">{"{signerAddress}"}</span></>}
          </dd>
          <dt className="text-ink/70">Stamp</dt>
          <dd>
            On chain since {"{date}"}: <a href="#" className="font-mono underline break-all">{"{stampTxHash}"}</a>
          </dd>
          {customerFields.map((f) => (
            <OpenedField key={f.id} label={f.label} value={f.value} changed={changed && f.id === "name"} />
          ))}
        </dl>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {changed ? (
            <>
              <Button href="/try/open?from=file">Open From File</Button>
              <Button variant="secondary" onClick={undo}>Undo the Change</Button>
              {back}
            </>
          ) : (
            <>
              {back}
              <Button variant="link" href="/try">Armor Another Row</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function OpenedField({ label, value, changed }: { label: string; value: string; changed: boolean }) {
  return (
    <>
      <dt className="text-ink/70">{label}</dt>
      <dd className={changed ? "font-semibold text-changed" : ""}>
        {value}
        {changed && <span className="ms-2 font-normal">One letter changed here</span>}
      </dd>
    </>
  );
}
