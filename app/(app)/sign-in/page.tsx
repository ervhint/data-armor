"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/button";
import Field from "@/components/field";
import Notice from "@/components/notice";
import { keysFromWords, wordsProblem } from "@/lib/keys";
import { setupStatus } from "@/lib/bff";
import { signIn } from "@/lib/sign-in";

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// S-02 Sign In With QoreChain. The words make the keys here, in the browser, and never leave it (NF-3).
export default function SignIn() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [failed, setFailed] = useState("");
  const [missing, setMissing] = useState<"padlock" | "card">();
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const box = e.currentTarget.elements.namedItem("words") as HTMLTextAreaElement;
    const words = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const problem = wordsProblem(words);
    setFailed("");
    setMissing(undefined);
    if (problem) {
      box.focus();
      return setError(problem); // nothing is sent (AC-2.2)
    }
    setError("");
    setLoading(true);
    try {
      const keys = keysFromWords(words);
      const status = await setupStatus(keys);
      if (!status.padlock || !status.card) return setMissing(status.padlock ? "card" : "padlock"); // AC-2.3
      await signIn(keys);
      box.value = ""; // Next keeps this page hidden for Back; don't leave the words in it (NF-3)
      router.push("/try");
    } catch (e) {
      setFailed(e instanceof TypeError ? "Couldn't reach the network. Check your connection." : errorText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-12 md:grid-cols-[1fr_20rem]">
      <form onSubmit={submit} className="max-w-xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance wide">Sign In With QoreChain</h1>
        <p className="mt-4 text-pretty text-ink/80">
          Type your 24 secret words. They make your keys in this browser and never leave it.
        </p>

        <div aria-live="polite">
          {missing && (
            <div className="mt-6">
              <Notice title={missing === "padlock" ? "Padlock Not Registered" : "Signed Card Not Saved"}>
                These words are fine, but nobody can lock a box to you until your {missing === "padlock" ? "padlock is on the chain" : "signed card is saved"}.{" "}
                <a href="/set-up">{missing === "padlock" ? "Register it" : "Save it"} on Set Up</a> with I Already Have Words.
              </Notice>
            </div>
          )}
          {failed && (
            <div className="mt-6">
              <Notice tone="error" title="Couldn't Sign In">
                {failed} Press Sign In to try again.
              </Notice>
            </div>
          )}
        </div>

        <Field
          className="mt-8"
          label="Your 24 Words"
          name="words"
          hint="Separate the words with spaces, in the order you wrote them down."
          error={error}
          multiline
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
