"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import { lockedBar } from "@/components/seal";
import type { Stored } from "@/lib/armor";
import { customerFields } from "@/lib/customers";
import { pending } from "../draft";

type ShelfRow = { id: number; savedAt: string; stored: Stored };

// S-06 Two Shelves: the latest row you can read, from Supabase, and the same row as a file (AC-4.1, AC-4.2).
export default function Shelves() {
  const [row, setRow] = useState<ShelfRow | null>();
  const [error, setError] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    fetch("/api/shelf")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b) => setRow(b.row), () => setError(true));
  }, [tries]);

  // Never say "reload": a reload forgets the keys and signs you out (NF-3).
  if (error) {
    return (
      <div className="max-w-xl space-y-4">
        <Notice tone="error" title="Couldn't Load the Shelves">Supabase didn&apos;t answer. You&apos;re still signed in, so just try again.</Notice>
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

  const { stored } = row;
  const fileName = `customers-row-${row.id}.json`;
  const fileHref = "data:application/json," + encodeURIComponent(JSON.stringify(stored, null, 2));
  const fields = (
    <dl className="mt-5 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-3 text-sm">
      {customerFields.map((f) => (
        <Field key={f.id} label={f.label} locked={stored.armor.secret.includes(f.id)} value={String(stored[f.id] ?? "")} />
      ))}
      <dt className="text-ink/70">Fingerprint</dt>
      <dd className="font-mono text-xs break-all pt-0.5">{stored.armor.fingerprint}</dd>
    </dl>
  );

  return (
    <div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Same Box, Two Shelves</h1>
      <p className="mt-4 max-w-xl text-pretty text-ink/80">
        Each shelf holds the readable fields and a sealed value in each secret column. The fingerprints match, so it&apos;s the same row.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="min-w-0 border-2 border-ink bg-white p-6">
          <h2 className="font-bold">Supabase Row</h2>
          <p className="text-sm text-ink/70">Table customers, row {row.id}</p>
          {fields}
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer py-2 font-medium">Sealed Values</summary>
            <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-all bg-paper p-3 font-mono text-xs">
              {stored.armor.secret.map((f) => `${f}: ${stored[f]}`).join("\n\n")}
            </pre>
          </details>
        </section>

        <section className="min-w-0 border-2 border-ink bg-white p-6">
          <h2 className="font-bold">Downloaded File</h2>
          <p className="text-sm text-ink/70 break-all">{fileName}</p>
          {fields}
          <a href={fileHref} download={fileName} className="mt-5 inline-flex items-center gap-2 py-2 text-sm font-medium underline underline-offset-4 hover:decoration-2">
            <Download size={16} aria-hidden="true" /> Download File
          </a>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button href="/try/open?from=supabase" className="px-6! py-3!">Open From Supabase</Button>
        <OpenFromFile />
      </div>
    </div>
  );
}

/** Pick a downloaded row file and open it (AC-4.4, AC-4.5). The file stays in browser memory. */
function OpenFromFile() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState("");

  async function picked(file?: File) {
    if (!file) return;
    try {
      pending.file = { name: file.name, stored: JSON.parse(await file.text()) };
      router.push("/try/open?from=file");
    } catch {
      setBad(`${file.name} isn't a row file. Pick the .json file you downloaded from Two Shelves.`);
    }
  }

  return (
    <>
      <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => (picked(e.target.files?.[0]), (e.target.value = ""))} />
      <Button variant="secondary" onClick={() => (setBad(""), input.current?.click())}>Open From File</Button>
      {bad && <div className="basis-full"><Notice tone="error" title="Can't Open That File">{bad}</Notice></div>}
    </>
  );
}

function Field({ label, locked, value }: { label: string; locked: boolean; value: string }) {
  return (
    <>
      <dt className="text-ink/70">{label}</dt>
      <dd className="break-words">{locked ? <><span className={`${lockedBar} max-w-36`} /><span className="sr-only">Locked</span></> : value}</dd>
    </>
  );
}
