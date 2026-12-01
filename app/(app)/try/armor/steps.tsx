"use client";

import { useEffect, useReducer } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Notice from "@/components/notice";
import Status, { type StepState } from "@/components/status";
import { FAUCET_URL, txUrl } from "@/lib/chain";
import { signedInKeys } from "@/lib/sign-in";
import { armorAndSave, nextStep, pending, type Draft } from "../draft";

// Each step: name, what it does, the line of code that does it, what it shows when done, what a failure means.
const steps: [string, string, string, (d: Draft) => React.ReactNode, string][] = [
  ["Lock", "Each secret field is sealed in its own column, locked to each reader's padlock with ML-KEM-1024 + X25519.", "const locked = await lockRow(row, secret, readers, rowKey)",
    (d) => `Locked to ${d.readers.length} reader${d.readers.length === 1 ? "" : "s"}`, "Nothing was locked or saved."],
  ["Sign", "Every column, readable and sealed, is signed together with ML-DSA-87.", "const armor = await signBox(locked, keys)",
    (d) => <>Signed by <span className="font-mono break-all">{d.armor?.signer}</span></>, "Nothing was saved."],
  ["Stamp", "The row's fingerprint goes on QoreChain, with the time.", "const stamp = await stampOnChain(armor, keys)",
    (d) => <>Stamped in block {String(d.stamp?.height)}. <a href={txUrl(d.stamp!.hash)} target="_blank" rel="noreferrer" className="underline underline-offset-4">See the Transaction</a></>,
    "The stamp didn't reach QoreChain, so nothing was saved."],
  ["Save", "Your own code saves the row, in any database or file. Here our server puts it in a database.", 'await db.insert("customers", stored)',
    (d) => `Saved as row ${d.id}`, "The stamp is on the chain, so Try Again saves the same row without stamping again."],
];

/** "not enough test QOR" → "Not enough test QOR." */
const sentence = (s: string) => s[0].toUpperCase() + s.slice(1).replace(/\.?$/, ".");

// S-05 Armor Steps: Lock → Sign → Stamp → Save, one by one, code beside each.
export default function ArmorSteps() {
  const router = useRouter();
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const d = pending.draft;
  const keys = signedInKeys()!; // the layout only renders this page with keys in memory

  useEffect(() => {
    if (!d) return router.replace("/try"); // nothing filled in (e.g. opened straight from the steps bar)
    if (nextStep(d) < 4 && !d.failed) armorAndSave(d, keys, rerender);
  }, [d, keys, router]);
  if (!d) return null;

  const at = nextStep(d);
  const stateOf = (i: number): StepState => (i < at ? "done" : i > at ? "waiting" : d.failed ? "failed" : "running");

  return (
    <div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Armor and Save</h1>
      <p className="mt-4 max-w-xl text-pretty text-ink/80">
        All of this runs in your browser. Only the sealed values, the readable fields and the fingerprint leave it.
      </p>
      <pre className="mt-6 overflow-x-auto font-mono text-sm">const stored = await armorRow(row, {"{ secret, readers, keys, rowKey }"})</pre>

      <ol className="mt-8 border-t border-ink" aria-live="polite">
        {steps.map(([name, text, code, result], i) => (
          <li key={name} className="grid gap-x-10 gap-y-3 border-b border-line py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Status state={stateOf(i)} step={i + 1} label={name}>
              {stateOf(i) === "done" ? result(d) : stateOf(i) === "failed" ? null : text}
            </Status>
            <pre className={`overflow-x-auto bg-white p-3 font-mono text-sm ${stateOf(i) === "waiting" ? "text-ink/70" : ""}`}>{code}</pre>
          </li>
        ))}
      </ol>

      <div className="mt-8">
        {at === 4 ? (
          <Button href="/try/shelves" className="px-6! py-3!">See the Two Shelves</Button>
        ) : d.failed ? (
          <div className="space-y-4">
            <Notice tone="error" title={`${steps[at][0]} Failed`}>{sentence(d.failed)} {steps[at][4]}</Notice>
            <div className="flex flex-wrap items-center gap-4">
              <Button onClick={() => armorAndSave(d, keys, rerender)}>Try Again</Button>
              {at === 2 && <Button variant="link" href={FAUCET_URL}>Get Test QOR</Button>}
            </div>
          </div>
        ) : (
          <Button loading>Armoring</Button>
        )}
      </div>
    </div>
  );
}
