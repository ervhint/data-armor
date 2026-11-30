"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import Button from "./button";

// The one copy button. With `label`: a secondary button with text. Without: a small icon button (used in AddressChip).
export default function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const icon = copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />;
  const status = <span className="sr-only" aria-live="polite">{copied ? "Copied" : ""}</span>;

  if (label) {
    return (
      <Button variant="secondary" onClick={copy}>
        {icon}
        {copied ? "Copied" : label}
        {status}
      </Button>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Copied" : "Copy"}
        className="grid size-9 shrink-0 place-items-center rounded-md hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-ink"
      >
        {icon}
      </button>
      {status}
    </>
  );
}
