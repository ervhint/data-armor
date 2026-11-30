"use client";

import { use, useEffect, useState } from "react";
import Button from "@/components/button";
import Notice from "@/components/notice";
import Status, { type StepState } from "@/components/status";

// ponytail: the code lines are drafts of what armorRow does inside; P6 swaps in the real calls.
const steps = [
  ["Lock", "Secret fields go into one box, locked to each reader's padlock with ML-KEM-1024 + X25519.", "const box = await seal(pick(row, secret), padlocks)", "Locked to {readerCount} readers"],
  ["Sign", "The box and the readable fields are signed together with ML-DSA-87.", "const signature = sign(box, readable(row), keys)", "Signed by {qorAddress}"],
  ["Stamp", "The box's fingerprint goes on QoreChain, with the time.", "const stamp = await stampOnChain(fingerprint(box))", "Stamped in block {blockHeight}"],
  ["Save", "Your own code saves the row. Here it goes to Supabase.", 'await supabase.from("customers").insert(stored)', "Saved as row {rowId}"],
] as const;

const failures: Record<string, [number, string]> = {
  "stamp-failed": [2, "The stamp didn't reach QoreChain, so nothing was saved. Your test QOR may be too low."],
  "save-failed": [3, "Supabase didn't take the row. The stamp is on the chain, so saving again uses the same box."],
};

// S-05 Armor Steps: Lock → Sign → Stamp → Save, one by one, code beside each.
// Prototype states: ?state=stamp-failed · ?state=save-failed
export default function ArmorSteps({ searchParams }: PageProps<"/try/armor">) {
  const { state } = use(searchParams);
  const [failAt, failText] = failures[String(state)] ?? [-1, ""];
  const [at, setAt] = useState(0); // index of the running step
  const [run, setRun] = useState(0); // bump to retry
  const fail = run ? -1 : failAt; // a retry succeeds

  useEffect(() => {
    let i = 0;
    const timer = setInterval(async () => {
      if (i === fail) return clearInterval(timer);
      if (i === 3) {
        clearInterval(timer);
        const secret = JSON.parse(sessionStorage.getItem("secret") ?? '["phone","note"]');
        const res = await fetch("/api/shelf", { method: "POST", body: JSON.stringify({ secret }) });
        setAt(res.ok ? 4 : 3);
        return;
      }
      setAt(++i);
    }, 900);
    return () => clearInterval(timer);
  }, [fail, run]);

  const stateOf = (i: number): StepState => (i < at ? "done" : i === at ? (i === fail ? "failed" : "running") : "waiting");
  const done = at === 4;

  return (
    <div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Armor and Save</h1>
      <p className="mt-4 max-w-xl text-pretty text-ink/80">
        All of this runs in your browser. Only the locked box and its fingerprint leave it.
      </p>
      <pre className="mt-6 overflow-x-auto font-mono text-sm">const stored = await armorRow(row, {"{ secret, readers }"})</pre>

      <ol className="mt-8 border-t border-ink" aria-live="polite">
        {steps.map(([name, text, code, result], i) => (
          <li key={name} className="grid gap-x-10 gap-y-3 border-b border-line py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Status state={stateOf(i)} label={`${i + 1}. ${name}`}>
              {stateOf(i) === "done" ? result : stateOf(i) === "failed" ? null : text}
            </Status>
            <pre className={`overflow-x-auto bg-white p-3 font-mono text-sm ${stateOf(i) === "waiting" ? "text-ink/70" : ""}`}>{code}</pre>
          </li>
        ))}
      </ol>

      <div className="mt-8">
        {done ? (
          <Button href="/try/shelves" className="px-6! py-3!">See the Two Shelves</Button>
        ) : fail === at ? (
          <div className="space-y-4">
            <Notice tone="error" title={`${steps[fail][0]} Failed`}>{failText}</Notice>
            <div className="flex flex-wrap items-center gap-4">
              <Button onClick={() => (setAt(0), setRun(run + 1))}>Try Again</Button>
              {fail === 2 && <Button variant="link" href="/set-up?step=b">Get Test QOR</Button>}
            </div>
          </div>
        ) : (
          <Button loading>Armoring</Button>
        )}
      </div>
    </div>
  );
}
