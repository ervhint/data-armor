"use client";

import { use, useState } from "react";
import Button from "@/components/button";
import Field from "@/components/field";
import Notice from "@/components/notice";
import AddressChip from "@/components/address-chip";
import CopyButton from "@/components/copy-button";

// ponytail: placeholders until P6 makes real words in the browser.
const words = Array.from({ length: 24 }, (_, i) => `{word${i + 1}}`);
import Status, { type StepState } from "@/components/status";

// ponytail: faucet address not confirmed yet (QoreChain Dashboard faucet, needs its own sign-in). Set it in P6.
const FAUCET_URL = "#faucet";

const steps = [
  ["a", "Make 24 Words"],
  ["b", "Get Test QOR"],
  ["c", "Register Padlock and Signed Card"],
] as const;
type Step = (typeof steps)[number][0];

// S-03 Set Up Keys.
// Prototype states: ?step=b · ?step=c · ?state=backup-wrong · ?state=low-balance · ?state=tx-failed
export default function SetUp({ searchParams }: PageProps<"/set-up">) {
  const { step: startStep, state } = use(searchParams);
  const [step, setStep] = useState<Step>(startStep === "b" || startStep === "c" ? startStep : "a");

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Set Up Your Keys</h1>
      <p className="mt-4 text-pretty text-ink/80">Three steps, once. After this you sign in with your words.</p>

      <ol className="mt-10 border-t border-ink">
        {steps.map(([id, title], i) => {
          const open = id === step;
          const done = steps.findIndex(([s]) => s === step) > i;
          return (
            <li key={id} className="border-b border-line py-6">
              <h2 className={`font-bold ${open ? "text-lg" : done ? "" : "text-ink/70"}`}>
                {i + 1}. {title}
                {done && <span className="ms-2 text-sm font-normal text-ink/70">Done</span>}
              </h2>
              {open && id === "a" && <MakeWords state={state} next={() => setStep("b")} />}
              {open && id === "b" && <GetQor state={state} next={() => setStep("c")} />}
              {open && id === "c" && <Register state={state} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function MakeWords({ state, next }: { state?: string | string[]; next: () => void }) {
  const [made, setMade] = useState(state === "backup-wrong");
  const [error, setError] = useState(state === "backup-wrong" ? "Word {checkPosition} doesn't match. Look at your list again." : "");

  if (!made) {
    return (
      <div className="mt-4">
        <p className="text-sm text-pretty text-ink/80">Your words are made in this browser. Nobody else sees them, not even Data Armor.</p>
        <Button className="mt-4" onClick={() => setMade(true)}>Make My Words</Button>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-6">
      <Notice title="Write these down now">
        Anyone with these words can open your boxes. They won&apos;t be shown again, and they can&apos;t be reset.
      </Notice>
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 border border-line bg-white p-4 font-mono text-sm">
        {words.map((w, i) => (
          <li key={i}><span className="text-ink/70">{i + 1}.</span> {w}</li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <CopyButton text={words.join(" ")} label="Copy Words" />
        <p className="min-w-60 flex-1 text-sm text-pretty text-ink/70">
          Copied words can stay in your clipboard history. Paste them somewhere safe, then copy something else.
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          next();
        }}
      >
        <h3 className="text-sm font-bold">Check My Backup</h3>
        <p className="mt-1 text-sm text-ink/80">Type three of your words from your written list.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <Field label="Word {checkPosition1}" autoComplete="off" error={error} />
          <Field label="Word {checkPosition2}" autoComplete="off" />
          <Field label="Word {checkPosition3}" autoComplete="off" />
        </div>
        <Button type="submit" className="mt-4">Check My Backup</Button>
      </form>
    </div>
  );
}

function GetQor({ state, next }: { state?: string | string[]; next: () => void }) {
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const low = state === "low-balance";

  function check() {
    setLoading(true);
    setTimeout(() => (setLoading(false), setChecked(true)), 600);
  }

  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-pretty text-ink/80">
        Registering costs a small fee, like a delivery fee for the network. Test QOR from the faucet pays it, for free.
        Copy your address, open the faucet, sign in there, and ask for test QOR.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <AddressChip address="{qorAddress}" />
        <Button variant="secondary" href={FAUCET_URL}>Open the Faucet</Button>
      </div>
      <p className="text-sm font-semibold" aria-live="polite">{checked ? <>Balance: {"{balance}"} QOR</> : ""}</p>
      {checked && low && (
        <Notice tone="error" title="Not enough test QOR">
          Registering needs about {"{feeEstimate}"} QOR. Get more from the faucet, then check again. Nothing was sent.
        </Notice>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="secondary" loading={loading} onClick={check}>Check Balance</Button>
        <Button disabled={!checked || low} onClick={next}>Continue</Button>
      </div>
    </div>
  );
}

function Register({ state }: { state?: string | string[] }) {
  const [tx, setTx] = useState<[StepState, StepState]>(["waiting", "waiting"]);
  const failed = state === "tx-failed";

  function register() {
    setTx(["running", "waiting"]);
    setTimeout(() => setTx(["done", "running"]), 900);
    setTimeout(() => setTx(["done", failed ? "failed" : "done"]), 1800);
  }

  const busy = tx.includes("running");
  const allDone = tx.every((t) => t === "done");

  return (
    <div className="mt-4 space-y-5">
      <p className="text-sm text-pretty text-ink/80">
        Your padlock goes in the public phone book on the chain, so others can lock boxes to you. Your signed card proves the padlock is yours.
        That&apos;s two transactions: you sign each one with your keys, and the network confirms it.
      </p>
      <div className="space-y-4 border border-line bg-white p-4">
        <Status state={tx[0]} label="Register Padlock">
          {tx[0] === "running" && "Sent. Waiting for the network to confirm it."}
          {tx[0] === "done" && <>Confirmed: <a className="underline" href="#">{"{padlockTxHash}"}</a></>}
        </Status>
        <Status state={tx[1]} label="Register Signed Card">
          {tx[1] === "running" && "Sent. Waiting for the network to confirm it."}
          {tx[1] === "done" && <>Confirmed: <a className="underline" href="#">{"{cardTxHash}"}</a></>}
          {tx[1] === "failed" && <>The network turned it down: {"{txError}"}. Your padlock is already registered, so try only this one again.</>}
        </Status>
      </div>
      {allDone ? (
        <Button href="/try">Go to Try It</Button>
      ) : (
        <Button loading={busy} onClick={register}>{tx[1] === "failed" ? "Try Again" : "Register Both"}</Button>
      )}
    </div>
  );
}
