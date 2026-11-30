"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Field from "@/components/field";
import Notice from "@/components/notice";

// S-02 Sign In With QoreChain. Prototype states: ?state=wrong-word · ?state=no-padlock
export default function SignIn({ searchParams }: PageProps<"/sign-in">) {
  const { state } = use(searchParams);
  const router = useRouter();
  const [words, setWords] = useState("");
  const [error, setError] = useState(state === "wrong-word" ? "One word isn't on the word list. Check its spelling." : "");
  const [loading, setLoading] = useState(false);

  function signIn(e: React.FormEvent) {
    e.preventDefault();
    const count = words.trim().split(/\s+/).filter(Boolean).length;
    if (count !== 24) return setError(`That's ${count} words. Sign in needs all 24, in order.`);
    setError("");
    setLoading(true);
    // ponytail: prototype only. P6 derives the keys from the words here, in the browser.
    setTimeout(() => router.push("/try"), 600);
  }

  return (
    <div className="grid gap-12 md:grid-cols-[1fr_20rem]">
      <form onSubmit={signIn} className="max-w-xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Sign In With QoreChain</h1>
        <p className="mt-4 text-pretty text-ink/80">
          Type your 24 secret words. They make your keys in this browser and never leave it.
        </p>

        {state === "no-padlock" && (
          <div className="mt-6">
            <Notice title="Your padlock isn't registered yet">
              These words are fine, but nobody can lock a box to you until your padlock is on the chain.{" "}
              <a href="/set-up?step=c">Register it now</a>.
            </Notice>
          </div>
        )}

        <Field
          className="mt-8"
          label="Your 24 Words"
          hint="Separate the words with spaces, in the order you wrote them down."
          error={error}
          multiline
          value={words}
          onChange={(e) => setWords(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="none"
        />
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button type="submit" loading={loading}>Sign In</Button>
          <Button variant="link" href="/set-up">I&apos;m New Here</Button>
        </div>
      </form>

      <aside className="text-sm text-pretty text-ink/80 md:border-l md:border-line md:ps-8">
        <h2 className="font-bold text-ink">New Here?</h2>
        <p className="mt-2">
          Make new words, get free test QOR, and register your padlock. It takes two transactions on the testnet.
        </p>
        <p className="mt-3">
          A padlock is like an open lock you give out: anyone can close a box with it, but only your words open it.
        </p>
      </aside>
    </div>
  );
}
