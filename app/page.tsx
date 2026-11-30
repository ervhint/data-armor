import Header from "@/components/header";
import Button from "@/components/button";
import SealCard from "./seal-card";

// armorRow's three steps, in order (a real sequence, so they are numbered).
const steps = [
  ["Lock", "Each secret field is sealed in its own column, locked with ML-KEM-1024 + X25519 to each reader's padlock."],
  ["Sign", "The whole row, sealed and readable fields together, is signed with ML-DSA-87."],
  ["Stamp", "The row's fingerprint is stamped on QoreChain, so a later change can be dated."],
];

// S-01 Home
export default function Home() {
  return (
    <>
      <Header />
      <main>
        <div className="px-6 sm:px-10 py-14 md:py-20 grid md:grid-cols-[1.1fr_1fr] gap-12 md:gap-16 items-center max-w-6xl mx-auto">
          <div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.02] tracking-tight text-balance wide">
              Storage sees boxes, not data.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-pretty text-ink/80">
              Data Armor is a library for app builders. It locks, signs and stamps each row on your user&apos;s device, before it reaches your database, a file or any other storage.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button href="/sign-in" className="px-6! py-3!">Try It</Button>
              <code className="font-mono text-sm px-3 py-3 border border-line">npm install data-armor</code>
            </div>
          </div>
          <SealCard />
        </div>

        <section id="how-it-works" className="px-6 sm:px-10 pb-20 max-w-6xl mx-auto scroll-mt-6">
          <h2 className="text-xl font-bold text-balance wide">One Call, Three Steps</h2>
          <code className="mt-3 block font-mono text-sm break-words">const stored = await armorRow(row, {"{ secret, readers }"})</code>
          <ol className="mt-6 grid md:grid-cols-3 border-t border-ink">
            {steps.map(([name, text], i) => (
              <li key={name} className="pt-5 pb-6 md:pe-8 border-b md:border-b-0 border-line">
                <p className="font-bold">{i + 1}. {name}</p>
                <p className="mt-2 text-sm leading-relaxed text-pretty text-ink/80">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
