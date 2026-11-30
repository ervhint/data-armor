"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import { lockedBar } from "@/components/seal";
import { customerFields, type Shelf } from "@/lib/customers";

// What the downloaded file holds (prototype: placeholders only).
const fileHref = "data:application/json," + encodeURIComponent(JSON.stringify({ readable: "{readableFields}", box: "{lockedBox}", signature: "{signature}", stamp: "{stampTxHash}" }, null, 2));

// S-06 Two Shelves: the same box in Supabase and in a file. Act as Admin changes one letter in Supabase.
export default function Shelves() {
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [error, setError] = useState(false);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    fetch("/api/shelf").then((r) => r.json()).then(setShelf, () => setError(true));
  }, []);

  async function actAsAdmin(changed: boolean) {
    setActing(true);
    const res = await fetch("/api/shelf", { method: "PATCH", body: JSON.stringify({ changed }) });
    if (res.ok) setShelf(await res.json());
    setActing(false);
  }

  if (error) return <Notice tone="error" title="Couldn't load the shelves">Supabase didn&apos;t answer. Reload the page to try again.</Notice>;
  if (!shelf) return <p className="text-sm text-ink/70" aria-live="polite">Loading the shelves…</p>;
  if (!shelf.saved) {
    return (
      <div className="max-w-xl space-y-4">
        <Notice title="Nothing is saved yet">Fill in a row and armor it first. Then the same box shows up here twice.</Notice>
        <Button href="/try">Fill a Row</Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Same Box, Two Shelves</h1>
      <p className="mt-4 max-w-xl text-pretty text-ink/80">
        Each shelf holds only the readable fields and one locked box. The fingerprints match, so it&apos;s the same box.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className={`border-2 bg-white p-6 ${shelf.changed ? "border-changed" : "border-ink"}`}>
          <h2 className="font-bold">Supabase Row</h2>
          <p className="text-sm text-ink/70">Table customers, row {"{rowId}"}</p>
          <dl className="mt-5 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-3 text-sm">
            {customerFields.map((f) => (
              <Row key={f.id} label={f.label} locked={shelf.secret.includes(f.id)} changed={shelf.changed && f.id === "name"} value={f.value} />
            ))}
            <dt className="text-ink/70">Fingerprint</dt>
            <dd className="font-mono text-xs break-all pt-0.5">{"{fingerprint}"}</dd>
          </dl>
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer py-2 font-medium">Raw Box</summary>
            <pre className="mt-2 overflow-x-auto bg-paper p-3 font-mono text-xs">{"{lockedBox}"}</pre>
          </details>
          {shelf.changed && <p className="mt-4 text-sm font-semibold text-changed">One letter was changed in this row after it was saved.</p>}
        </section>

        <section className="border-2 border-ink bg-white p-6">
          <h2 className="font-bold">Downloaded File</h2>
          <p className="text-sm text-ink/70">{"{fileName}"}</p>
          <dl className="mt-5 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-3 text-sm">
            {customerFields.map((f) => (
              <Row key={f.id} label={f.label} locked={shelf.secret.includes(f.id)} value={f.value} />
            ))}
            <dt className="text-ink/70">Fingerprint</dt>
            <dd className="font-mono text-xs break-all pt-0.5">{"{fingerprint}"}</dd>
          </dl>
          <a href={fileHref} download="customer-row.json" className="mt-5 inline-flex items-center gap-2 py-2 text-sm font-medium underline underline-offset-4 hover:decoration-2">
            <Download size={16} aria-hidden="true" /> Download File
          </a>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button href="/try/open?from=supabase" className="px-6! py-3!">Open From Supabase</Button>
        <Button variant="secondary" href="/try/open?from=file">Open From File</Button>
        <Button variant="secondary" href="/try/open?from=supabase&as=teammate">Open as Teammate</Button>
        <Button variant="link" href="/try/open?from=supabase&as=stranger">Open as a Stranger</Button>
      </div>

      <section className="mt-12 max-w-xl border-t border-line pt-6">
        <h2 className="font-bold">Act as Admin</h2>
        <p className="mt-1 text-sm text-pretty text-ink/80">
          This really changes one letter in the saved Supabase row, the way a dishonest admin could. The file stays as it was.
        </p>
        <Button variant="secondary" className="mt-4 border-changed! text-changed" loading={acting} onClick={() => actAsAdmin(!shelf.changed)}>
          {shelf.changed ? "Undo the Change" : "Change One Letter"}
        </Button>
      </section>
    </div>
  );
}

function Row({ label, locked, changed, value }: { label: string; locked: boolean; changed?: boolean; value: string }) {
  return (
    <>
      <dt className="text-ink/70">{label}</dt>
      <dd className={changed ? "text-changed underline decoration-wavy" : ""}>
        {locked ? <><span className={`${lockedBar} max-w-36`} /><span className="sr-only">Locked</span></> : value}
      </dd>
    </>
  );
}
