"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Field from "@/components/field";
import Checkbox from "@/components/checkbox";
import Notice from "@/components/notice";
import { customerFields } from "@/lib/customers";

// S-04 Try It: fill the Customers row, tick the secret fields, pick the readers.
// Prototype state: ?state=no-padlock
export default function TryRow({ searchParams }: PageProps<"/try">) {
  const { state } = use(searchParams);
  const router = useRouter();
  const [secret, setSecret] = useState<string[]>(["phone", "note"]);
  const [teammate, setTeammate] = useState(true);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const noPadlock = state === "no-padlock" && teammate;

  function toggle(f: string, on: boolean) {
    setSecret(on ? [...secret, f] : secret.filter((s) => s !== f));
  }

  function armor(e: React.FormEvent) {
    e.preventDefault();
    if (!Object.values(values).some((v) => v.trim())) return setError("Fill in at least one field. There's nothing to armor yet.");
    if (!secret.length) return setError("Tick at least one secret field. A row with nothing secret doesn't need a box.");
    if (noPadlock) return;
    sessionStorage.setItem("secret", JSON.stringify(secret));
    router.push("/try/armor");
  }

  const readers = teammate ? "[you, teammate]" : "[you]";
  const secretList = secret.map((s) => `"${s}"`).join(", ");

  return (
    <form onSubmit={armor} className="grid gap-12 lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Armor a Customers Row</h1>
        <p className="mt-4 max-w-xl text-pretty text-ink/80">
          Tick the fields that must stay secret. They go into one locked box. The other fields stay readable, so your database can still sort and search them, but they&apos;re signed too.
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
          <p className="mt-1 text-sm text-ink/80">Only these people can open the box. Their padlocks come from the chain.</p>
          <div className="mt-3 flex flex-col">
            <Checkbox checked disabled>You <span className="font-mono text-ink/70">{"{qorAddress}"}</span></Checkbox>
            <Checkbox checked={teammate} onChange={(e) => setTeammate(e.target.checked)}>
              Teammate <span className="font-mono text-ink/70">{"{teammateAddress}"}</span>
            </Checkbox>
          </div>
          {noPadlock && (
            <div className="mt-3">
              <Notice tone="error" title="Teammate has no valid padlock">
                Their padlock isn&apos;t on the chain, or its signed card doesn&apos;t match. Untick them, or ask them to register first.
              </Notice>
            </div>
          )}
        </fieldset>

        <Button type="submit" className="mt-10 px-6! py-3!">Armor and Save</Button>
      </div>

      <aside className="min-w-0 lg:pt-16">
        <p className="text-sm font-semibold">Your Code</p>
        <pre className="mt-2 overflow-x-auto border border-line bg-white p-4 font-mono text-sm leading-relaxed">
{`const stored = await armorRow(row, {
  secret: [${secretList}],
  readers: ${readers},
})`}
        </pre>
        <p className="mt-2 text-sm text-pretty text-ink/70">This updates as you tick. It&apos;s the one call your app makes.</p>
      </aside>
    </form>
  );
}
