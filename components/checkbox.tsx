import type { InputHTMLAttributes, ReactNode } from "react";

// The one checkbox: native input with its label as the click target.
export default function Checkbox({ children, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className={`inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm has-disabled:cursor-default ${className}`}>
      <input type="checkbox" className="size-4 shrink-0 accent-ink" {...props} />
      <span>{children}</span>
    </label>
  );
}
