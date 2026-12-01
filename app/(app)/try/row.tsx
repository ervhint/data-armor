"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Field from "@/components/field";
import Checkbox from "@/components/checkbox";
import Notice from "@/components/notice";
import { readerCard } from "@/lib/bff";
import { customerFields, rowProblem } from "@/lib/customers";
import { signedInKeys } from "@/lib/sign-in";
import { pending } from "./draft";

const errorText = (e: unknown) => (e instanceof TypeError ? "Couldn't reach the network. Check your connection." : e instanceof Error ? e.message : String(e));

// S-04 Try It: fill the Customers row, tick the secret fields, pick the readers (you, plus anyone you add, D-23).
export default function TryRow() {
  const router = useRouter();
  const address = signedInKeys()!.address; // the layout only renders this page with keys in memory
  const [secret, setSecret] = useState<string[]>(["phone", "note"]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [reader, setReader] = useState("");
  const [error, setError] = useState("");
  const [readerError, setReaderError] = useState("");
  const [failed, setFailed] = useState("");
  const [checking, setChecking] = useState(false);

  function toggle(f: string, on: boolean) {
    setSecret(on ? [...secret, f] : secret.filter((s) => s !== f));
  }

  async function armor(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const readerBox = e.currentTarget.elements.namedItem("reader") as HTMLInputElement;
    const problem = rowProblem(values, secret);
    setError(problem ?? "");
    setFailed("");
    if (problem) return;
    setChecking(true);
    try {
      // Each reader's card is checked against the chain here, and again when the fields are sealed (I-5).
      const mine = await readerCard(address);
      const added = reader.trim();
      let theirs;
      try {
        theirs = added ? await readerCard(added) : undefined;
      } catch (e) {
        readerBox.focus();
        return setReaderError(errorText(e)); // AC-3.2
      }
      const readers = theirs && theirs.address !== mine.address ? [mine, theirs] : [mine];
      const row = Object.fromEntries(customerFields.map(({ id }) => [id, values[id] ?? ""]));
      pending.draft = { row, rowKey: crypto.randomUUID(), secret: customerFields.map((f) => f.id).filter((f) => secret.includes(f)), readers };
      router.push("/try/armor");
    } catch (e) {
      setFailed(errorText(e));
    } finally {
      setChecking(false);
    }
  }

  const secretList = secret.map((s) => `"${s}"`).join(", ");
  const readersList = reader.trim() ? "[yourCard, theirCard]" : "[yourCard]"; // signed cards, checked on chain

  return (
    <form onSubmit={armor} className="grid gap-12 lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Armor a Customers Row</h1>
        <p className="mt-4 max-w-xl text-pretty text-ink/80">
          Tick the fields that must stay secret. Each one is sealed in its own column. The other fields stay readable, so your database can still sort and search them, but they&apos;re signed too.
        </p>

        <fieldset className="mt-8 space-y-5">
          <legend className="text-lg font-bold">Customers Row</legend>
          {customerFields.map(({ id, label, hint }) => (
            <div key={id} className="grid items-end gap-x-6 gap-y-1 sm:grid-cols-[minmax(0,1fr)_7rem]">
              <Field label={label} placeholder={hint} autoComplete="off" value={values[id] ?? ""} onChange={(e) => (setValues({ ...values, [id]: e.target.value }), setError(""))} />
              <Checkbox checked={secret.includes(id)} onChange={(e) => (toggle(id, e.target.checked), setError(""))}>
                <span className="sr-only">{label} Is </span>Secret
              </Checkbox>
            </div>
          ))}
          {error && <Notice tone="error" title="Can't Armor Yet">{error}</Notice>}
        </fieldset>

        <fieldset className="mt-10">
          <legend className="text-lg font-bold">Readers</legend>
          <p className="mt-1 text-sm text-ink/80">Only these people can open the sealed fields. Their padlocks come from the chain.</p>
          <div className="mt-3">
            <Checkbox checked disabled>You <span className="font-mono text-ink/70 break-all">({address})</span></Checkbox>
          </div>
          <Field
            className="mt-4 max-w-xl"
            label="Add a Reader (Optional)"
            name="reader"
            placeholder="qor1…"
            hint="Their QoreChain address. They need a registered padlock."
            error={readerError}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="none"
            value={reader}
            onChange={(e) => (setReader(e.target.value), setReaderError(""))}
          />
        </fieldset>

        <div aria-live="polite">
          {failed && (
            <div className="mt-8">
              <Notice tone="error" title="Couldn't Check the Readers">{failed} Press Armor and Save to try again.</Notice>
            </div>
          )}
        </div>

        <Button type="submit" loading={checking} className="mt-10 px-6! py-3!">Armor and Save</Button>
      </div>

      <aside className="min-w-0 lg:pt-16">
        <p className="text-sm font-semibold">Your Code</p>
        <pre className="mt-2 overflow-x-auto border border-line bg-white p-4 font-mono text-sm leading-relaxed">
{`const stored = await armorRow(row, {
  secret: [${secretList}],
  readers: ${readersList},
  keys,
  rowKey: crypto.randomUUID(),
})`}
        </pre>
        <p className="mt-2 text-sm text-pretty text-ink/70">This updates as you tick. It&apos;s the one call your app makes.</p>
      </aside>
    </form>
  );
}
