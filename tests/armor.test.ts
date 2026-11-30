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
const openAs = (k: Keys, box: string) =>
  JSON.parse(new TextDecoder().decode(open({ chainId: CHAIN_ID, purpose: "data-armor", envelope: envelopeFromText(box), keys: k.seal })));

// T-3.4: one box locked to each reader's padlock from the chain; readable fields bound to it; ML-DSA-87 signs both.
test("a row armored for two readers opens for both, and only the secret fields are in the box", async () => {
  const locked = await lockRow(row, ["phone", "note"], [cardOf(me), cardOf(other)]);
  expect(locked.readable).toEqual(["name"]);
  expect(locked.readers).toEqual([me.address, other.address]);
  expect(locked.box).not.toContain("{customerPhone}");
  expect(openAs(me, locked.box)).toEqual({ phone: "{customerPhone}", note: "{customerNote}" });
  expect(openAs(other, locked.box)).toEqual({ phone: "{customerPhone}", note: "{customerNote}" });
});

test("the signature covers the box and the readable fields, with both keys", async () => {
  const armor = await signBox(await lockRow(row, ["phone"], [cardOf(me)]), row, me);
  expect(armor.signer).toBe(me.address);
  expect(armor.signature.signatureType).toBe("ml-dsa-87-hybrid");
  expect(armor.fingerprint).toMatch(/^[0-9a-f]{64}$/);
  const check = (r: typeof row) =>
    verifyMessage({ chainId: CHAIN_ID, signer: me.address, data: signedText(armor, r), signature: armor.signature, pqPublicKey: me.pq.publicKey });
  expect(() => check(row)).not.toThrow();
  expect(() => check({ ...row, name: "{otherName}" })).toThrow(); // a readable field changed
});

// T-3.1 (library half) and I-5.
test("nothing ticked secret is refused", async () => {
  await expect(lockRow(row, [], [cardOf(me)])).rejects.toThrow("Tick at least one secret field.");
});

test("a reader whose padlock isn't on the chain is refused", async () => {
  await expect(lockRow(row, ["phone"], [cardOf(stranger)])).rejects.toThrow();
});
