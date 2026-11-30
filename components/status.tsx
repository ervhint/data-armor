import { Check, LoaderCircle, X } from "lucide-react";
import type { ReactNode } from "react";

export type StepState = "waiting" | "running" | "done" | "failed";

const icons = {
  running: <LoaderCircle size={18} className="motion-safe:animate-spin" aria-hidden="true" />,
  done: <Check size={18} className="text-seal" aria-hidden="true" />,
  failed: <X size={18} className="text-changed" aria-hidden="true" />,
};

const words = { waiting: "Waiting", running: "In progress", done: "Done", failed: "Failed" };

// The one step / transaction status line: icon, label, and a detail (e.g. tx hash link) under it.
// While waiting, the step number stands in for the icon: a plain number, so it never looks clickable.
export default function Status({ state, step, label, children }: { state: StepState; step: number; label: string; children?: ReactNode }) {
  const detail = children ?? (state === "waiting" ? "Waiting" : null);
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 w-[18px] shrink-0 text-center text-sm font-semibold tabular-nums text-ink/70">
        {state === "waiting" ? <span aria-hidden="true">{step}</span> : icons[state]}
      </span>
      <div className="min-w-0">
        <p className={`text-sm font-semibold ${state === "waiting" ? "text-ink/70" : ""}`}>
          {label}
          <span className="sr-only">, {words[state].toLowerCase()}</span>
        </p>
        {detail && <div className={`mt-0.5 text-sm text-pretty ${state === "failed" ? "text-changed" : "text-ink/75"}`}>{detail}</div>}
      </div>
    </div>
  );
}
