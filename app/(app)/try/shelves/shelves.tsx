"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import { lockedBar } from "@/components/seal";
import type { Stored } from "@/lib/armor";
import { customerFields } from "@/lib/customers";
import { signedInKeys } from "@/lib/sign-in";
import { actAsAdmin, asSaved, loadShelf, type ShelfRow } from "../draft";
import OpenFromFile from "../open-from-file";

// S-06 Two Shelves: the latest row you can read, from Supabase, and the same row as a file (AC-4.1, AC-4.2).
// The owner can Act as Admin: one letter really changes in the Supabase row; the file keeps the row as saved (AC-5.2).
export default function Shelves() {
  const me = signedInKeys()!.address; // the layout only renders this page with keys in memory
  const [row, setRow] = useState<ShelfRow | null>();
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);
  const [acting, setActing] = useState(false);
  const [adminError, setAdminError] = useState("");

  useEffect(() => {
    loadShelf().then(setRow, () => setError(true));
  }, [tries]);

  async function toggleChange(r: ShelfRow) {
    setActing(true);
    setAdminError("");
    try {
      await actAsAdmin(r.id, !!r.adminChange);
      setRow(await loadShelf());
    } catch (e) {
      setAdminError(e instanceof Error ? e.message : String(e));
    }
    setActing(false);
  }

  // Never say "reload": a reload forgets the keys and signs you out (NF-3).
  if (error) {
    return (
      <div className="max-w-xl space-y-4">
        <Notice tone="error" title="Couldn't Load the Shelves">The database didn&apos;t answer. You&apos;re still signed in, so just try again.</Notice>
        <Button onClick={() => (setError(false), setRow(undefined), setTries(tries + 1))}>Try Again</Button>
      </div>
    );
  }
  if (row === undefined) return <p className="text-sm text-ink/70" aria-live="polite">Loading the shelves…</p>;
  if (!row) {
    return (
      <div className="max-w-xl space-y-4">
        <Notice title="Nothing Saved Yet">Fill in a row and armor it first. Then the same row shows up here twice. Got a file from someone? Open it here.</Notice>
        <div className="flex flex-wrap items-center gap-4">
          <Button href="/try">Fill a Row</Button>
          <OpenFromFile />
        </div>
      </div>
    );
  }

  const { stored, adminChange } = row;
  const saved = asSaved(row);
  const changedLabel = customerFields.find((f) => f.id === adminChange?.field)?.label;
  const fileName = `customers-row-${row.id}.json`;
  const fileHref = "data:application/json," + encodeURIComponent(JSON.stringify(saved, null, 2));
  const fields = (shelf: Stored, changed?: string) => (
    <dl className="mt-5 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-3 text-sm">
      {customerFields.map((f) => (
        <Field key={f.id} label={f.label} locked={shelf.armor.secret.includes(f.id)} changed={f.id === changed} value={String(shelf[f.id] ?? "")} />
      ))}
      <dt className="text-ink/70">Fingerprint</dt>
      <dd className="font-mono text-xs break-all pt-0.5">{shelf.armor.fingerprint}</dd>
    </dl>
  );

  return (
    // Wide screens: the Open buttons sit beside the intro, so the next step shows without scrolling (Laras, A).
    // Phones: one column in the order intro, shelves, Open buttons, Act as Admin.
    <div className="grid gap-x-8 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Same Box, Two Shelves</h1>
        <p className="mt-4 max-w-xl text-pretty text-ink/80">
          Each shelf holds the readable fields and a sealed value in each secret column.{" "}
          {adminChange
            ? "The fingerprints still match, but one letter in the database row changed. Open it to see if Data Armor notices."
            : "The fingerprints match, so it's the same row."}
        </p>
      </div>

      <div className="order-2 lg:order-none mt-8 lg:mt-0 lg:self-end flex flex-wrap items-center gap-4 lg:justify-end">
        <Button href="/try/open?from=database" className="px-6! py-3!">Open From Database</Button>
        <OpenFromFile />
      </div>

      <div className="order-1 lg:order-none lg:col-span-2 mt-8 grid gap-6 md:grid-cols-2">
        <section className={`min-w-0 border-2 bg-white p-6 ${adminChange ? "border-changed" : "border-ink"}`}>
          <h2 className="font-bold">Database Row</h2>
          <p className="text-sm text-ink/70">Table customers, row {row.id}</p>
          {fields(stored, adminChange?.field)}
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer py-2 font-medium">Sealed Values</summary>
            <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-all bg-paper p-3 font-mono text-xs">
              {stored.armor.secret.map((f) => `${f}: ${stored[f]}`).join("\n\n")}
            </pre>
          </details>
          <div aria-live="polite">
            {changedLabel && <p className="mt-4 text-sm font-semibold text-changed">One letter was changed in {changedLabel} after it was saved.</p>}
          </div>
        </section>

        <section className="min-w-0 border-2 border-ink bg-white p-6">
          <h2 className="font-bold">Downloaded File</h2>
          <p className="text-sm text-ink/70 break-all">{fileName}</p>
          {fields(saved)}
          <a href={fileHref} download={fileName} className="mt-5 inline-flex items-center gap-2 py-2 text-sm font-medium underline underline-offset-4 hover:decoration-2">
            <Download size={16} aria-hidden="true" /> Download File
          </a>
        </section>
      </div>

      {row.owner === me && (
        <section className="order-3 lg:order-none lg:col-span-2 mt-12 max-w-xl border-t border-line pt-6">
          <h2 className="font-bold">Act as Admin</h2>
          <p className="mt-1 text-sm text-pretty text-ink/80">
            This really changes one letter in the saved database row, the way a dishonest admin could. The file stays as it was.
          </p>
          <Button variant="secondary" className="mt-4 border-changed! text-changed" loading={acting} onClick={() => toggleChange(row)}>
            {adminChange ? "Undo the Change" : "Change One Letter"}
          </Button>
          {adminError && <div className="mt-4"><Notice tone="error" title="Couldn't Change the Row">{adminError}</Notice></div>}
        </section>
      )}
    </div>
  );
}

function Field({ label, locked, changed, value }: { label: string; locked: boolean; changed?: boolean; value: string }) {
  return (
    <>
      <dt className="text-ink/70">{label}</dt>
      <dd className={`break-words ${changed ? "text-changed underline decoration-wavy" : ""}`}>{locked ? <><span className={`${lockedBar} max-w-36`} /><span className="sr-only">Locked</span></> : value}</dd>
    </>
  );
}
