import { Check, Circle, LoaderCircle, X } from "lucide-react";
import type { ReactNode } from "react";

export type StepState = "waiting" | "running" | "done" | "failed";

const icons = {
  waiting: <Circle size={18} className="text-line" aria-hidden="true" />,
  running: <LoaderCircle size={18} className="motion-safe:animate-spin" aria-hidden="true" />,
  done: <Check size={18} className="text-seal" aria-hidden="true" />,
  failed: <X size={18} className="text-changed" aria-hidden="true" />,
};

const words = { waiting: "Waiting", running: "In progress", done: "Done", failed: "Failed" };

// The one step / transaction status line: icon, label, and a detail (e.g. tx hash link) under it.
export default function Status({ state, label, children }: { state: StepState; label: string; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0">{icons[state]}</span>
      <div className="min-w-0">
        <p className={`text-sm font-semibold ${state === "waiting" ? "text-ink/70" : ""}`}>
          {label}
          <span className="sr-only">, {words[state].toLowerCase()}</span>
        </p>
        {children && <div className={`mt-0.5 text-sm text-pretty ${state === "failed" ? "text-changed" : "text-ink/75"}`}>{children}</div>}
      </div>
    </div>
  );
}
