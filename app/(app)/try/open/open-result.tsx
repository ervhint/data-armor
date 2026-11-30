"use client";

import { use, useEffect, useState } from "react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import Seal, { lockedBar } from "@/components/seal";
import { openRow, type Opened, type Stored } from "@/lib/armor";
import { txUrl } from "@/lib/chain";
import { customerFields } from "@/lib/customers";
import { signedInKeys } from "@/lib/sign-in";
import { pending } from "../draft";

const errorText = (e: unknown) => (e instanceof TypeError ? "Couldn't reach the network. Check your connection." : e instanceof Error ? e.message : String(e));
const when = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

type Result = { opened?: Opened; error?: string }; // neither = nothing to open

/** The row to open: the latest one from Supabase, or the file picked on Two Shelves. null when there's none. */
async function load(from?: string): Promise<Stored | null> {
  if (from === "file") return pending.file?.stored ?? null;
  const res = await fetch("/api/shelf");
  if (!res.ok) throw new Error("Supabase didn't answer. Try again.");
  return (await res.json()).row?.stored ?? null;
}

// S-07 Open Result: the sealed fields open in the browser and is checked against the chain (AC-4.3 to AC-4.6). ?from=supabase|file
export default function OpenResult({ searchParams }: PageProps<"/try/open">) {
  const { from } = use(searchParams);
  const keys = signedInKeys()!; // the layout only renders this page with keys in memory
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    load(typeof from === "string" ? from : undefined)
      .then(async (stored): Promise<Result> => (stored ? { opened: await openRow(stored, keys) } : {}))
      .then(setResult, (e) => setResult({ error: errorText(e) }));
  }, [from, keys]);

  const back = <Button variant="secondary" href="/try/shelves">Back to the Shelves</Button>;
  const shelfName = from === "file" ? (pending.file?.name ?? "the file") : "Supabase";

  if (!result) {
    return (
      <div className="flex flex-wrap items-center gap-8">
        <div className="text-line"><Seal changed={false} className="w-48 h-48 sm:w-64 sm:h-64" /></div>
        <p className="text-sm text-ink/70" aria-live="polite">Opening the sealed fields and checking the signature and stamp…</p>
      </div>
    );
  }
  if (result.error) {
    return (
      <div className="max-w-xl space-y-4">
        <Notice tone="error" title="Couldn't Open the Box">{result.error}</Notice>
        {back}
      </div>
    );
  }
  if (!result.opened) {
    return (
      <div className="max-w-xl space-y-4">
        {from === "file" ? (
          <Notice title="No File Picked">Pick the downloaded file with Open From File on Two Shelves. A reload forgets it.</Notice>
        ) : (
          <Notice title="Nothing to Open Yet">Armor a row first, then open it here.</Notice>
        )}
        {from === "file" ? back : <Button href="/try">Fill a Row</Button>}
      </div>
    );
  }

  const { state, why, fields, signer, stamp } = result.opened;
  const changed = state === "changed";
  const stampLine = (
    <>
      <dt className="text-ink/70">Stamp</dt>
      <dd>
        {stamp ? (
          <>On chain since {when(stamp.time)}: <a href={txUrl(stamp.hash)} target="_blank" rel="noopener noreferrer" className="font-mono underline break-all">{stamp.hash}</a></>
        ) : (
          <span className="font-semibold text-changed">Not found on chain</span>
        )}
      </dd>
    </>
  );
  const fieldLines = customerFields.map((f) => <OpenedField key={f.id} label={f.label} value={fields[f.id]} />);

  if (state === "not-reader") {
    return (
      <div className="max-w-xl">
        <h1 className="text-3xl font-extrabold tracking-tight wide">Can&apos;t Open This Box</h1>
        <div className="mt-6">
          <Notice tone="error" title="You're Not a Reader of This Box">
            Its secret fields were sealed only to the readers&apos; padlocks, so your keys can&apos;t open them. The readable fields are still visible, as on any shelf.
          </Notice>
        </div>
        <dl className="mt-8 grid grid-cols-[7rem_minmax(0,1fr)] gap-y-3 border-t border-ink pt-5 text-sm">
          <dt className="text-ink/70">Signed By</dt>
          <dd className="font-mono break-all">{signer}</dd>
          {stampLine}
          {fieldLines}
        </dl>
        <div className="mt-8">{back}</div>
      </div>
    );
  }

  const date = stamp ? when(stamp.time) : undefined;
  return (
    <div className="grid gap-12 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
      <div className={changed ? "text-changed" : "text-seal"}>
        <Seal changed={changed} label="Seal" className="w-48 h-48 sm:w-64 sm:h-64" />
      </div>

      <div className="min-w-0 max-w-xl">
        <p className="text-sm text-ink/70 break-all">Opened from {shelfName} by You ({keys.address})</p>
        <h1 className={`mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide ${changed ? "text-changed" : ""}`} aria-live="polite">
          {changed ? (date ? `Changed after ${date}` : "Changed after it was signed") : `Unchanged since ${date}`}
        </h1>
        <p className="mt-4 text-pretty text-ink/80">
          {changed
            ? "Someone changed this row after it was signed and stamped. Don't trust it."
            : "The sealed fields opened with your keys, and nothing in the row changed since it was stamped."}
        </p>

        <dl className="mt-8 grid grid-cols-[7rem_minmax(0,1fr)] gap-y-3 border-t border-ink pt-5 text-sm">
          <dt className="text-ink/70">Signature</dt>
          <dd className={changed ? "font-semibold text-changed" : ""}>
            {changed ? why : <>Checked, signed by <span className="font-mono break-all">{signer}</span></>}
          </dd>
          {stampLine}
          {fieldLines}
        </dl>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {back}
          {!changed && <Button variant="link" href="/try">Armor Another Row</Button>}
        </div>
      </div>
    </div>
  );
}

/** A field's value, or the locked bar when it stayed sealed. */
function OpenedField({ label, value }: { label: string; value?: string }) {
  return (
    <>
      <dt className="text-ink/70">{label}</dt>
      <dd className="break-words">
        {value === undefined ? <><span className={`${lockedBar} max-w-36`} /><span className="sr-only">Locked</span></> : value}
      </dd>
    </>
  );
}
