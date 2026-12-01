import Link from "next/link";
import Logo from "./logo";
import Button from "./button";

const REPO = "https://github.com/ervhint/data-armor";
const navLink = "py-2 hover:underline underline-offset-4";

// The one site header, on every page.
export default function Header() {
  return (
    <header className="border-b border-line">
      {/* Phones: logo and Try It on the first line, the four links on the second. Wider: all on one line. */}
      <nav className="mx-auto max-w-6xl flex flex-wrap items-center gap-x-6 gap-y-3 px-6 sm:px-10 py-4">
        <Link href="/" className="flex items-center gap-2.5 py-1">
          <Logo size={28} />
          <span className="font-bold tracking-tight wide">Data Armor</span>
        </Link>
        <div className="order-last flex w-full flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-6 text-sm sm:order-none sm:ml-auto sm:w-auto">
          <Link href="/#how-it-works" className={navLink}>How It Works</Link>
          <Link href="/check" className={navLink}>Check a Row</Link>
          <a href={`${REPO}#readme`} className={navLink}>Docs</a>
          <a href={REPO} className={navLink}>GitHub</a>
        </div>
        <Button href="/sign-in" className="ml-auto px-4! py-2! sm:ml-0">Try It</Button>
      </nav>
    </header>
  );
}
