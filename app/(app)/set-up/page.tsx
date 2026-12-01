"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Field from "@/components/field";
import Notice from "@/components/notice";
import AddressChip from "@/components/address-chip";
import CopyButton from "@/components/copy-button";
import Status, { type StepState } from "@/components/status";
import { balance, FAUCET_URL, toQor, txUrl, waitForTx } from "@/lib/chain";
import { firstWrongWord, keysFromWords, makeWords, pickCheckPositions, type Keys } from "@/lib/keys";
import { signIn } from "@/lib/sign-in";
import { saveCard, setupStatus, type SetupStatus } from "@/lib/bff";
import { NEEDED_UQOR, registerPadlock, registerSigningKey } from "@/lib/setup";

const steps = [
  ["a", "Make 24 Words"],
  ["b", "Get Test QOR"],
  ["c", "Register Padlock and Signed Card"],
] as const;
type Step = (typeof steps)[number][0];

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// S-03 Set Up Keys. Words and keys stay in this page's memory only (NF-3).
export default function SetUp() {
  const [step, setStep] = useState<Step>("a");
  const [keys, setKeys] = useState<Keys>();
  const [status, setStatus] = useState<SetupStatus>();

  // After step a: skip what's already on chain (AC-1.6). Both transactions done → straight to c.
  async function start(k: Keys) {
    const s = await setupStatus(k);
    setKeys(k);
    setStatus(s);
    setStep(s.signingKey && s.padlock ? "c" : "b");
  }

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
              {open && id === "a" && <MakeWords onDone={start} />}
              {open && id === "b" && keys && <GetQor address={keys.address} next={() => setStep("c")} />}
              {open && id === "c" && keys && status && <Register keys={keys} status={status} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function MakeWords({ onDone }: { onDone: (keys: Keys) => Promise<void> }) {
  const [words, setWords] = useState<string[]>();
  const [haveWords, setHaveWords] = useState(false);
  const positions = useMemo(() => (words ? pickCheckPositions() : []), [words]);
  const keys = useMemo(() => (words ? keysFromWords(words) : undefined), [words]);
  const [wrong, setWrong] = useState<number>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function finish(k: Keys) {
    setBusy(true);
    try {
      await onDone(k);
    } catch (e) {
      setError(`Couldn't read your keys from the chain (${errorText(e)}). Check your connection and try again.`);
    } finally {
      setBusy(false);
    }
  }

  function checkBackup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const answers = Object.fromEntries(positions.map((p) => [p, String(form.get(`word${p}`))]));
    const bad = firstWrongWord(words!, answers);
    setWrong(bad);
    setError("");
    if (bad) return (e.currentTarget.elements.namedItem(`word${bad}`) as HTMLInputElement).focus();
    finish(keys!);
  }

  function useMyWords(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const box = e.currentTarget.elements.namedItem("words") as HTMLTextAreaElement;
    let k: Keys;
    try {
      k = keysFromWords(box.value.trim().toLowerCase().split(/\s+/));
    } catch {
      box.focus();
      return setError("These aren't 24 valid words. Check the spelling and the order.");
    }
    setError("");
    finish(k);
  }

  if (haveWords) {
    return (
      <form className="mt-4 space-y-4" onSubmit={useMyWords}>
        <p className="text-sm text-pretty text-ink/80">Already made your words? Type them here to finish the steps you haven&apos;t done yet.</p>
        <Field label="Your 24 Words" name="words" multiline autoComplete="off" autoCapitalize="none" spellCheck={false} hint="In order, with a space between each word." error={error} />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" loading={busy}>Continue</Button>
          <Button variant="link" onClick={() => (setHaveWords(false), setError(""))}>Make New Words Instead</Button>
        </div>
      </form>
    );
  }

  if (!words || !keys) {
    return (
      <div className="mt-4">
        <p className="text-sm text-pretty text-ink/80">Your words are made in this browser. Nobody else sees them, not even Data Armor.</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button onClick={() => setWords(makeWords())}>Make My Words</Button>
          <Button variant="link" onClick={() => setHaveWords(true)}>I Already Have Words</Button>
        </div>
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
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-medium">Your Address</span>
        <AddressChip address={keys.address} />
      </div>
      <form onSubmit={checkBackup}>
        <h3 className="text-sm font-bold">Check My Backup</h3>
        <p className="mt-1 text-sm text-ink/80">Type three of your words from your written list.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {positions.map((p) => (
            <Field
              key={p}
              label={`Word ${p}`}
              name={`word${p}`}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              error={wrong === p ? `Word ${p} doesn't match. Look at your list again.` : undefined}
            />
          ))}
        </div>
        {error && <div className="mt-4"><Notice tone="error" title="Couldn't read the chain">{error}</Notice></div>}
        <Button type="submit" className="mt-4" loading={busy}>Check My Backup</Button>
      </form>
    </div>
  );
}

function GetQor({ address, next }: { address: string; next: () => void }) {
  const [uqor, setUqor] = useState<bigint>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const low = uqor !== undefined && uqor < NEEDED_UQOR;

  async function check() {
    setLoading(true);
    setError("");
    try {
      setUqor(await balance(address));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-pretty text-ink/80">
        Registering costs a small fee, like a delivery fee for the network. Test QOR from the faucet pays it, for free.
        Copy your address, open the faucet, sign in there, and ask for test QOR.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <AddressChip address={address} />
        <Button variant="secondary" href={FAUCET_URL}>Open the Faucet</Button>
      </div>
      <p className="text-sm font-semibold" aria-live="polite">{uqor !== undefined ? `Balance: ${toQor(uqor)} QOR` : ""}</p>
      {low && (
        <Notice tone="error" title="Not enough test QOR">
          Registering needs about {toQor(NEEDED_UQOR)} QOR. Get more from the faucet, then check again. Nothing was sent.
        </Notice>
      )}
      {error && <Notice tone="error" title="Couldn't read the balance">{error} Try again in a moment.</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="secondary" loading={loading} onClick={check}>Check Balance</Button>
        <Button disabled={uqor === undefined || low} onClick={next}>Continue</Button>
      </div>
    </div>
  );
}

type Row = { state: StepState; detail?: ReactNode };
const rows = [
  { id: "signingKey", label: "Register Signing Key", already: "Already on chain." },
  { id: "padlock", label: "Register Padlock", already: "Already on chain." },
  { id: "card", label: "Save Signed Card", already: "Already saved." },
] as const;

const txLink = (hash: string) => (
  <a className="underline" href={txUrl(hash)} target="_blank" rel="noopener noreferrer">{hash.slice(0, 12)}…</a>
);

function Register({ keys, status }: { keys: Keys; status: SetupStatus }) {
  const [state, setState] = useState<Row[]>(() =>
    rows.map((r) => (status[r.id] ? { state: "done", detail: r.already } : { state: "waiting" })),
  );
  const set = (i: number, row: Row) => setState((s) => s.map((old, j) => (j === i ? row : old)));
  const router = useRouter();
  const [entering, setEntering] = useState(false);
  const [signInError, setSignInError] = useState("");

  // The keys are already in memory, so sign in with them instead of asking for the words again.
  async function goToTry() {
    setEntering(true);
    setSignInError("");
    try {
      await signIn(keys);
      router.push("/try");
    } catch (e) {
      setSignInError(`Couldn't sign you in (${errorText(e)}). Press the button again.`);
      setEntering(false);
    }
  }

  async function sendAndConfirm(i: number, send: (k: Keys) => Promise<string>) {
    set(i, { state: "running", detail: "Signing with your keys and sending." });
    const hash = await send(keys);
    set(i, { state: "running", detail: <>Sent: {txLink(hash)}. Waiting for the network to confirm it.</> });
    await waitForTx(hash);
    set(i, { state: "done", detail: <>Confirmed: {txLink(hash)}</> });
  }

  async function register() {
    const work = [
      () => sendAndConfirm(0, registerSigningKey),
      () => sendAndConfirm(1, registerPadlock),
      async () => {
        set(2, { state: "running", detail: "Signing your card and checking it against the chain." });
        await saveCard(keys);
        set(2, { state: "done", detail: "Saved. Others can now lock boxes to you." });
      },
    ];
    for (const [i, run] of work.entries()) {
      if (state[i].state === "done") continue; // never sent twice (AC-1.6)
      try {
        await run();
      } catch (e) {
        set(i, { state: "failed", detail: <>The network turned it down: {errorText(e)}. Steps that are done won&apos;t be sent again.</> });
        return;
      }
    }
  }

  const busy = state.some((r) => r.state === "running");
  const failed = state.some((r) => r.state === "failed");
  const allDone = state.every((r) => r.state === "done");

  return (
    <div className="mt-4 space-y-5">
      <div className="space-y-2 text-sm text-pretty text-ink/80">
        <p>Press Register to put two things in the public phone book on the chain:</p>
        <ul className="list-disc space-y-1 ps-5">
          <li>your signing key, so others can check that a box really came from you</li>
          <li>your padlock, so others can lock boxes that only you can open</li>
        </ul>
        <p>Each one costs a tiny test QOR fee, like a delivery fee. Then your signed card is saved. It proves the padlock is yours.</p>
      </div>
      <div className="space-y-4 border border-line bg-white p-4" aria-live="polite">
        {rows.map((r, i) => (
          <Status key={r.id} state={state[i].state} step={i + 1} label={r.label}>{state[i].detail}</Status>
        ))}
      </div>
      {signInError && <Notice tone="error" title="Couldn't Sign In">{signInError}</Notice>}
      {allDone ? (
        <Button loading={entering} onClick={goToTry}>Go to Try It</Button>
      ) : (
        <Button loading={busy} onClick={register}>{failed ? "Try Again" : "Register"}</Button>
      )}
    </div>
  );
}
