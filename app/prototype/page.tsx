import Link from "next/link";
import Header from "@/components/header";

// P4 click-through list: every screen, plus its designed states. Removed when the real app is built (P6).
const screens: [string, string, [string, string][]][] = [
  ["S-01", "Home", [["/", "Normal"]]],
  ["S-02", "Sign In With QoreChain", [["/sign-in", "Normal"], ["/sign-in?state=wrong-word", "Wrong Word"], ["/sign-in?state=no-padlock", "Padlock Not Registered"]]],
  ["S-03", "Set Up Keys", [["/set-up", "Step A"], ["/set-up?state=backup-wrong", "Backup Check Wrong"], ["/set-up?step=b", "Step B"], ["/set-up?step=b&state=low-balance", "Not Enough Test QOR"], ["/set-up?step=c", "Step C"], ["/set-up?step=c&state=tx-failed", "Transaction Failed"]]],
  ["S-04", "Fill a Row", [["/try", "Normal"], ["/try?state=no-padlock", "Teammate Has No Padlock"]]],
  ["S-05", "Armor and Save", [["/try/armor", "Normal"], ["/try/armor?state=stamp-failed", "Stamp Failed"], ["/try/armor?state=save-failed", "Save Failed"]]],
  ["S-06", "Two Shelves", [["/try/shelves", "Normal (or Nothing Saved Yet)"]]],
  ["S-07", "Open Result", [["/try/open?from=supabase", "From Supabase"], ["/try/open?from=file", "From File"], ["/try/open?from=supabase&as=teammate", "As Teammate"], ["/try/open?from=supabase&as=stranger", "Stranger Refused"]]],
];

export default function Prototype() {
  return (
    <>
      <Header />
      <main className="mx-auto px-6 sm:px-10 py-10 max-w-6xl">
        <h1 className="text-3xl font-extrabold tracking-tight wide">Prototype Screens</h1>
        <p className="mt-3 text-pretty text-ink/80">
          Every screen and state for review. The golden path starts at Home with Try It. Values in curly braces are filled in by the real app.
        </p>
        <ul className="mt-8 border-t border-ink">
          {screens.map(([id, name, states]) => (
            <li key={id} className="grid gap-2 border-b border-line py-4 sm:grid-cols-[12rem_1fr]">
              <p className="font-bold">{id} {name}</p>
              <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {states.map(([href, label]) => (
                  <Link key={href} href={href} className="py-1 underline underline-offset-4 hover:decoration-2">{label}</Link>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
