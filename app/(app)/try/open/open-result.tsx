"use client";

import { use, useEffect, useState } from "react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import Seal, { lockedBar } from "@/components/seal";
import { openRow, type Opened, type Stored } from "@/lib/armor";
import { txUrl } from "@/lib/chain";
import { customerFields } from "@/lib/customers";
import { signedInKeys } from "@/lib/sign-in";
import { actAsAdmin, loadShelf, pending, type ShelfRow } from "../draft";
import OpenFromFile from "../open-from-file";

const errorText = (e: unknown) => (e instanceof TypeError ? "Couldn't reach the network. Check your connection." : e instanceof Error ? e.message : String(e));
const when = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

type Result = { opened?: Opened; shelf?: ShelfRow; error?: string }; // no `opened` = nothing to open

/** The row to open: the latest one from the database, Supabase in this demo (with what Act as Admin changed), or the file picked on Two Shelves. */
async function load(from?: string): Promise<{ stored?: Stored; shelf?: ShelfRow }> {
  if (from === "file") return { stored: pending.file?.stored };
  const shelf = (await loadShelf()) ?? undefined;
  return { stored: shelf?.stored, shelf };
}

// S-07 Open Result: the sealed fields open in the browser and is checked against the chain (AC-4.3 to AC-4.6). ?from=database|file
export default function OpenResult({ searchParams }: PageProps<"/try/open">) {
  const { from } = use(searchParams);
  const keys = signedInKeys()!; // the layout only renders this page with keys in memory
  const [result, setResult] = useState<Result>();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    load(typeof from === "string" ? from : undefined)
      .then(async ({ stored, shelf }): Promise<Result> => (stored ? { opened: await openRow(stored, keys), shelf } : {}))
      .then(setResult, (e) => setResult({ error: errorText(e) }));
  }, [from, keys, tries]);

  /** Undo the Act as Admin change, then open the row again (AC-5.4). */
  async function undo(id: number) {
    setResult(undefined);
    try {
      await actAsAdmin(id, true);
      setTries(tries + 1);
    } catch (e) {
      setResult({ error: errorText(e) });
    }
  }

  const back = <Button variant="secondary" href="/try/shelves">Back to the Shelves</Button>;
  const shelfName = from === "file" ? (pending.file?.name ?? "the file") : "the database";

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
  // Act as Admin knows which letter it changed, so that field is marked (AC-4.6); from the row alone it can't be known.
  const adminChange = result.shelf?.adminChange;
  const fieldLines = customerFields.map((f) => (
    <OpenedField key={f.id} label={f.label} value={fields[f.id]} changed={state === "changed" && f.id === adminChange?.field} />
  ));
  const canUndo = !!adminChange && result.shelf?.owner === keys.address;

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
          {changed ? (
            <>
              <OpenFromFile variant="primary" />
              {canUndo && <Button variant="secondary" onClick={() => undo(result.shelf!.id)}>Undo the Change</Button>}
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

/** A field's value, or the locked bar when it stayed sealed; marked when Act as Admin changed it. */
function OpenedField({ label, value, changed }: { label: string; value?: string; changed?: boolean }) {
  return (
    <>
      <dt className="text-ink/70">{label}</dt>
      <dd className={`break-words ${changed ? "font-semibold text-changed" : ""}`}>
        {value === undefined ? <><span className={`${lockedBar} max-w-36`} /><span className="sr-only">Locked</span></> : value}
        {changed && <span className="ms-2 font-normal">One letter changed here</span>}
      </dd>
    </>
  );
}
