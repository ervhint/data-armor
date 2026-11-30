import { signRecipientCard, type RecipientCard } from "@qorechain/qoreseal";
import { toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { GET, POST } from "@/app/api/cards/route";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords } from "@/lib/keys";
import { db } from "@/lib/supabase";

const hasDb = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY;
const keys = keysFromWords(makeWords());
const card = signRecipientCard({ chainId: CHAIN_ID, address: keys.address, keys: keys.seal, classicalKey: keys.classical, pqKey: keys.pq });

// A fake chain at the network edge: only `keys.address` has its ML-DSA-87 key and padlock registered.
// Every other request (Supabase) goes to the real network.
const realFetch = globalThis.fetch;
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const pqc = String(url).match(/\/qorechain\/pqc\/v1\/(account|kem)\/(qor1\w+)$/);
    if (!pqc) return realFetch(url, init);
    const [, kind, address] = pqc;
    if (address !== keys.address) return Response.json({ found: false });
    return Response.json(
      kind === "account"
        ? { found: true, account: { address, public_key: toBase64(keys.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true } }
        : { found: true, key: { address, algorithm_id: 2, public_key: toBase64(keys.seal.mlkemPublicKey), registered_height: "1" } },
    );
  });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  if (hasDb) await db().from("cards").delete().eq("address", keys.address);
});

const post = (body: unknown) => POST(new Request("http://localhost/api/cards", { method: "POST", body: JSON.stringify(body) }));
const get = (address: string) => GET(new Request(`http://localhost/api/cards?address=${address}`));

// T-1.5: a card that matches the chain is saved; one that doesn't is refused.
test("the BFF refuses a card whose signature doesn't match the chain", async () => {
  const forged: RecipientCard = { ...card, x25519PublicKey: "11".repeat(32) };
  const res = await post({ card: forged });
  expect(res.status).toBe(400);
});

test("the BFF refuses a card for an address with no keys on chain", async () => {
  const other = keysFromWords(makeWords());
  const res = await post({
    card: signRecipientCard({ chainId: CHAIN_ID, address: other.address, keys: other.seal, classicalKey: other.classical, pqKey: other.pq }),
  });
  expect(res.status).toBe(400);
});

test.skipIf(!hasDb)("the BFF saves a card that matches the chain, and serves it back", async () => {
  expect((await post({ card })).status).toBe(200);
  const res = await get(keys.address);
  expect(res.status).toBe(200);
  expect((await res.json()).card).toEqual(card);
});

test.skipIf(!hasDb)("an address with no saved card gets 404", async () => {
  expect((await get(keysFromWords(makeWords()).address)).status).toBe(404);
});
