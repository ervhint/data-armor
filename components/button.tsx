import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "inline-flex items-center justify-center gap-2 text-sm font-medium active:scale-[0.96] transition-[background-color,scale,opacity] duration-150 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 disabled:pointer-events-none";

const variants = {
  primary: "rounded-md bg-ink text-white px-5 py-2.5 hover:bg-ink/85",
  secondary: "rounded-md border border-ink px-5 py-2.5 hover:bg-ink/5",
  link: "py-2.5 underline underline-offset-4 hover:decoration-2",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  href?: string; // renders a link instead of a button
  loading?: boolean;
  children: ReactNode;
};

// The one button. A link when `href` is set (external links open in a new tab).
export default function Button({ variant = "primary", href, loading, className = "", children, disabled, ...props }: Props) {
  const cls = `${base} ${variants[variant]} ${className}`;
  if (href) {
    return href.startsWith("http") ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>
    ) : (
      <Link href={href} className={cls}>{children}</Link>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
