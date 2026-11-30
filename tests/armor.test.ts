import { envelopeFromText, open, signRecipientCard } from "@qorechain/qoreseal";
import { toBase64, verifyMessage } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { lockRow, signBox, signedText } from "@/lib/armor";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords, type Keys } from "@/lib/keys";

const me = keysFromWords(makeWords());
const other = keysFromWords(makeWords());
const stranger = keysFromWords(makeWords()); // nothing on chain
const cardOf = (k: Keys) => signRecipientCard({ chainId: CHAIN_ID, address: k.address, keys: k.seal, classicalKey: k.classical, pqKey: k.pq });

// A fake chain at the network edge: `me` and `other` have their ML-DSA-87 key and padlock registered.
const onChain = new Map([me, other].map((k) => [k.address, k]));
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string) => {
    const [, kind, address] = String(url).match(/\/qorechain\/pqc\/v1\/(account|kem)\/(qor1\w+)$/) ?? [];
    const k = onChain.get(address);
    if (!kind) throw new Error(`unexpected request ${url}`);
    if (!k) return Response.json({ found: false });
    return Response.json(
      kind === "account"
        ? { found: true, account: { address, public_key: toBase64(k.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true } }
        : { found: true, key: { address, algorithm_id: 2, public_key: toBase64(k.seal.mlkemPublicKey), registered_height: "1" } },
    );
  });
});
afterAll(() => vi.unstubAllGlobals());

const row = { name: "{customerName}", phone: "{customerPhone}", note: "{customerNote}" };
const openAs = (k: Keys, sealed: string) =>
  new TextDecoder().decode(open({ chainId: CHAIN_ID, purpose: "data-armor", envelope: envelopeFromText(sealed), keys: k.seal }));

// T-3.4: each secret column sealed on its own to each reader's padlock from the chain (D-34); ML-DSA-87 signs every column.
test("each secret column holds its own sealed value, and both readers open it", async () => {
  const locked = await lockRow(row, ["phone", "note"], [cardOf(me), cardOf(other)]);
  expect(locked.readable).toEqual(["name"]);
  expect(locked.readers).toEqual([me.address, other.address]);
  expect(locked.fields.name).toBe("{customerName}");
  expect(locked.fields.phone).toMatch(/^qoreseal:/);
  expect(JSON.stringify(locked.fields)).not.toMatch(/\{customerPhone\}|\{customerNote\}/);
  for (const k of [me, other]) {
    expect(openAs(k, locked.fields.phone)).toBe("{customerPhone}");
    expect(openAs(k, locked.fields.note)).toBe("{customerNote}");
  }
});

test("the signature covers every column, readable and sealed, with both keys", async () => {
  const locked = await lockRow(row, ["phone", "note"], [cardOf(me)]);
  const armor = await signBox(locked, me);
  expect(armor.signer).toBe(me.address);
  expect(armor.signature.signatureType).toBe("ml-dsa-87-hybrid");
  expect(armor.fingerprint).toMatch(/^[0-9a-f]{64}$/);
  const check = (r: typeof row) =>
    verifyMessage({ chainId: CHAIN_ID, signer: me.address, data: signedText(armor, r), signature: armor.signature, pqPublicKey: me.pq.publicKey });
  const f = locked.fields as typeof row;
  expect(() => check(f)).not.toThrow();
  expect(() => check({ ...f, name: "{otherName}" })).toThrow(); // a readable field changed
  expect(() => check({ ...f, phone: f.note, note: f.phone })).toThrow(); // two sealed values swapped
});

// T-3.1 (library half) and I-5.
test("nothing ticked secret is refused", async () => {
  await expect(lockRow(row, [], [cardOf(me)])).rejects.toThrow("Tick at least one secret field.");
});

test("a reader whose padlock isn't on the chain is refused", async () => {
  await expect(lockRow(row, ["phone"], [cardOf(stranger)])).rejects.toThrow();
});
