"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Notice from "@/components/notice";
import { pending } from "./draft";

/** Pick a downloaded row file and open it (AC-4.4, AC-4.5). The file stays in browser memory. */
export default function OpenFromFile({ variant = "secondary" }: { variant?: "primary" | "secondary" }) {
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
      <Button variant={variant} onClick={() => (setBad(""), input.current?.click())}>Open From File</Button>
      {bad && <div className="basis-full"><Notice tone="error" title="Can't Open That File">{bad}</Notice></div>}
    </>
  );
}
