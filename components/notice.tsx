import type { ReactNode } from "react";

const tones = {
  info: "border-ink",
  error: "border-changed",
};

// The one message box: errors, empty states and short help. `role="alert"` for errors.
export default function Notice({ tone = "info", title, children }: { tone?: keyof typeof tones; title: string; children?: ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : undefined} className={`border-l-4 bg-white px-4 py-3 ${tones[tone]}`}>
      <p className={`text-sm font-semibold ${tone === "error" ? "text-changed" : ""}`}>{title}</p>
      {children && <div className="mt-1 text-sm text-pretty text-ink/80 [&_a]:underline">{children}</div>}
    </div>
  );
}
