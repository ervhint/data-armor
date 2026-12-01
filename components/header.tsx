import Link from "next/link";
import Logo from "./logo";
import Button from "./button";

const REPO = "https://github.com/ervhint/data-armor";
const navLink = "py-2 hover:underline underline-offset-4";

// The one site header, on every page.
export default function Header() {
  return (
    <header className="border-b border-line">
      <nav className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 sm:px-10 py-4">
        <Link href="/" className="flex items-center gap-2.5 py-1">
          <Logo size={28} />
          <span className="font-bold tracking-tight wide">Data Armor</span>
        </Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link href="/#how-it-works" className={navLink}>How It Works</Link>
          <Link href="/check" className={navLink}>Check a Row</Link>
          {/* Docs and GitHub (both open the repo) are hidden on phones so the header stays on 2 lines (1 Dec). */}
          <a href={`${REPO}#readme`} className={`${navLink} hidden sm:inline`}>Docs</a>
          <a href={REPO} className={`${navLink} hidden sm:inline`}>GitHub</a>
          <Button href="/sign-in" className="px-4! py-2!">Try It</Button>
        </div>
      </nav>
    </header>
  );
}
