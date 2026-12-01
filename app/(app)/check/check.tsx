"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/button";
import Field from "@/components/field";
import Notice from "@/components/notice";
import OpenedField, { StampLine, when } from "@/components/opened-field";
import Seal from "@/components/seal";
import { openRow, type Opened, type Stored } from "@/lib/armor";
import { signedInKeys } from "@/lib/sign-in";
import { rowFromText } from "./row-text";

type Result = { problem: string } | { error: string } | { checking: true } | { opened: Opened; stored: Stored };

// Check a Row (D-38): paste or upload one row from any database; openRow runs right here in the browser.
// Nothing goes to our server and nothing is saved, only chain reads (AC-7.1). Signed in, sealed values open too (AC-7.2).
export default function Check() {
  const keys = signedInKeys();
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result>();
  const [empty, setEmpty] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function check(t = text) {
    setEmpty(!t.trim());
    if (!t.trim()) return setResult(undefined);
    const parsed = rowFromText(t);
    if ("problem" in parsed) return setResult(parsed);
    setResult({ checking: true });
    try {
      setResult({ opened: await openRow(parsed.stored, keys), stored: parsed.stored });
    } catch (e) {
      setResult({ error: e instanceof TypeError ? "Couldn't reach the network. Check your connection and try again." : e instanceof Error ? e.message : String(e) });
    }
  }

  async function picked(file?: File) {
    if (!file) return;
    const t = await file.text();
    setText(t);
    check(t);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Check a Row</h1>
        <p className="mt-4 max-w-xl text-pretty text-ink/80">
          Paste one row from your database, or upload a row file. Its signature, fingerprint and stamp are checked against QoreChain right here in your browser. Nothing is sent to our server or saved.
        </p>
        <p className="mt-3 max-w-xl text-sm text-pretty text-ink/70 break-words">
          {keys ? (
            <>Signed in as <span className="font-mono">{keys.address}</span>, so sealed values open if you&apos;re one of the row&apos;s readers.</>
          ) : (
            <>Sealed values stay sealed. <Link href="/sign-in" className="underline underline-offset-4">Sign in</Link> as one of the row&apos;s readers to open them too.</>
          )}
        </p>

        <Field
          label="Row as JSON"
          hint="One row with its armor column, for example copied from your database's table view."
          multiline
          rows={10}
          spellCheck={false}
          className="mt-8"
          value={text}
          error={empty ? "Paste a row first, or upload a row file." : undefined}
          onChange={(e) => (setText(e.target.value), setEmpty(false))}
          placeholder={'{ "id": {id}, "email": "{email}", "card": "qoreseal:…", "armor": { … } }'}
        />
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button onClick={() => check()} loading={!!result && "checking" in result}>Check</Button>
          <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => (picked(e.target.files?.[0]), (e.target.value = ""))} />
          <Button variant="secondary" onClick={() => input.current?.click()}>Upload a Row File</Button>
        </div>
      </div>

      <div className="min-w-0" aria-live="polite">{result && <Verdict result={result} signedIn={!!keys} />}</div>
    </div>
  );
}

/** What the check found: not protected, an error, or Unchanged / Changed with every column. */
function Verdict({ result, signedIn }: { result: Result; signedIn: boolean }) {
  if ("checking" in result) return <p className="text-sm text-ink/70">Checking the signature, fingerprint and stamp on QoreChain…</p>;
  if ("problem" in result) return <Notice tone="error" title="Not Protected">{result.problem}</Notice>;
  if ("error" in result) return <Notice tone="error" title="Couldn't Check the Row">{result.error}</Notice>;

  const { opened, stored } = result;
  const { secret, readable } = stored.armor;
  const changed = opened.state === "changed";
  const others = Object.keys(stored).filter((f) => f !== "armor" && !secret.includes(f) && !readable.includes(f));
  const date = opened.stamp && when(opened.stamp.time);
  const sealedNote =
    opened.state === "not-reader" ? "You're not one of this row's readers, so they stay sealed."
    : !signedIn ? "Sign in as a reader to open them."
    : changed ? "A changed row isn't opened." : undefined;

  return (
    <div className="grid gap-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
      <div className={`justify-self-center sm:justify-self-auto ${changed ? "text-changed" : "text-seal"}`}>
        <Seal changed={changed} label="Seal" className="w-32 h-32" />
      </div>
      <div className="min-w-0">
        <h2 className={`text-2xl font-extrabold tracking-tight text-balance wide ${changed ? "text-changed" : ""}`}>
          {changed ? (date ? `Changed after ${date}` : "Changed after it was signed") : `Unchanged since ${date}`}
        </h2>
        <p className="mt-3 text-sm text-pretty text-ink/80">
          {changed ? "Someone changed this row after it was signed and stamped. Don't trust it." : "The signature, the fingerprint and the stamp on chain all match this row."}
        </p>

        <dl className="mt-6 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3 border-t border-ink pt-5 text-sm">
          <dt className="text-ink/70">Check</dt>
          <dd className={changed ? "font-semibold text-changed" : ""}>{changed ? opened.why : "Signature, fingerprint and stamp checked"}</dd>
          <dt className="text-ink/70">Signed By</dt>
          <dd className="font-mono break-all">{opened.signer}</dd>
          <StampLine stamp={opened.stamp} />
          <OpenedField label="Row Key" value={opened.rowKey} />
        </dl>

        <h3 className="mt-8 text-sm font-semibold">Sealed Columns ({secret.length})</h3>
        {sealedNote && <p className="mt-1 text-sm text-ink/70">{sealedNote}</p>}
        <dl className="mt-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3 text-sm">
          {secret.map((f) => <OpenedField key={f} label={f} value={opened.fields[f]} />)}
        </dl>

        <h3 className="mt-8 text-sm font-semibold">Readable Columns ({readable.length})</h3>
        <p className="mt-1 text-sm text-ink/70">Stored as they are, but signed, so a change is caught.</p>
        <dl className="mt-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-3 text-sm">
          {readable.map((f) => <OpenedField key={f} label={f} value={opened.fields[f]} />)}
        </dl>

        {others.length > 0 && (
          <p className="mt-8 text-sm text-pretty text-ink/70 break-words">
            Not covered by the signature: <span className="font-mono">{others.join(", ")}</span>. Your database added these, so a change to them isn&apos;t caught.
          </p>
        )}
      </div>
    </div>
  );
}
