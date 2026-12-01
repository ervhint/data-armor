import { createSiwqMessage, signSiwq, toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { GET, POST } from "@/app/api/sign-in/route";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords, wordsProblem } from "@/lib/keys";
import { readSession, sessionCookie } from "@/lib/session";
import { signIn, signedInKeys } from "@/lib/sign-in";

const hasDb = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY && !!process.env.SESSION_SECRET;
process.env.SESSION_SECRET ??= "ci-only-test-secret"; // CI has no .env.local
const ORIGIN = "http://localhost";
const keys = keysFromWords(makeWords());

// T-2.2: the words are checked in the browser; a bad list never reaches the network.
test("a list that isn't 24 words is refused with the count", () => {
  expect(wordsProblem(makeWords().slice(0, 23))).toBe("That's 23 words. Sign in needs all 24, in order.");
  expect(wordsProblem([...makeWords(), "abandon"])).toBe("That's 25 words. Sign in needs all 24, in order.");
});

test("a word not on the list is named by its position", () => {
  const words = makeWords();
  words[4] = "qorechain";
  expect(wordsProblem(words)).toBe("Word 5 isn't on the word list. Check its spelling.");
});

test("24 real words in the wrong order are refused", () => {
  const words = Array(24).fill("abandon");
  expect(wordsProblem(words)).toBe("These 24 words don't fit together. Check their order.");
});

test("24 valid words pass", () => {
  expect(wordsProblem(makeWords())).toBeUndefined();
});

// The BFF and a fake chain at the network edge: only `keys.address` has its ML-DSA-87 key registered.
const realFetch = globalThis.fetch;
let lastPost: { body: string; res: Response } | undefined;
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.startsWith(`${ORIGIN}/api/sign-in`)) {
      if (init?.method !== "POST") return GET();
      const res = await POST(new Request(u, init));
      lastPost = { body: String(init.body), res: res.clone() };
      return res;
    }
    const pqc = u.match(/\/qorechain\/pqc\/v1\/account\/(qor1\w+)$/);
    if (!pqc) return realFetch(url, init);
    if (pqc[1] !== keys.address) return Response.json({ found: false });
    return Response.json({
      found: true,
      account: { address: keys.address, public_key: toBase64(keys.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true },
    });
  });
});
afterAll(() => vi.unstubAllGlobals());

const post = (body: unknown) =>
  POST(new Request(`${ORIGIN}/api/sign-in`, { method: "POST", body: JSON.stringify(body) }));

// T-2.1 (BFF half): the browser signs, the BFF checks against the chain and sets the session cookie.
test.skipIf(!hasDb)("signing in sets a session cookie that holds only the address", async () => {
  await signIn(keys, ORIGIN);
  expect(signedInKeys()?.address).toBe(keys.address);
  const cookie = lastPost!.res.headers.get("set-cookie")!;
  expect(cookie).toMatch(/HttpOnly/);
  expect(readSession(cookie.match(/session=([^;]+)/)![1])).toBe(keys.address);
});

// T-2.4: a used message and a wrong nonce are both refused.
test.skipIf(!hasDb)("the same sign-in message can't be used twice", async () => {
  await signIn(keys, ORIGIN);
  const again = await post(JSON.parse(lastPost!.body));
  expect(again.status).toBe(401);
});

test.skipIf(!hasDb)("a message with a nonce the BFF never gave out is refused", async () => {
  const message = createSiwqMessage({
    domain: "localhost",
    address: keys.address,
    uri: ORIGIN,
    version: "1",
    chainId: CHAIN_ID,
    nonce: "notournonce1",
    issuedAt: new Date().toISOString(),
  });
  const res = await post({ message, signature: signSiwq({ message, classicalKey: keys.classical, pqKey: keys.pq }) });
  expect(res.status).toBe(401);
});

test.skipIf(!hasDb)("an address with no signing key on chain can't sign in", async () => {
  await expect(signIn(keysFromWords(makeWords()), ORIGIN)).rejects.toThrow();
});

test("a forged session cookie is refused", () => {
  expect(readSession("eyJhZGRyZXNzIjoicW9yMSJ9.bad")).toBeUndefined();
  expect(readSession(undefined)).toBeUndefined();
});

test("a session cookie whose signature has non-ASCII characters is refused, not a crash", () => {
  const [data, sig] = sessionCookie(keys.address).split(";")[0].slice("session=".length).split(".");
  expect(readSession(`${data}.${"é".repeat(sig.length)}`)).toBeUndefined();
});
