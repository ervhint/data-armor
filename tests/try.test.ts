import { signRecipientCard } from "@qorechain/qoreseal";
import { toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { readerCard } from "@/lib/cards";
import { CHAIN_ID } from "@/lib/chain";
import { rowProblem } from "@/lib/customers";
import { keysFromWords, makeWords, type Keys } from "@/lib/keys";

// T-3.1: Armor and Save is refused until there's something to armor.
test("an empty row or no secret field is refused", () => {
  expect(rowProblem({}, ["phone"])).toBe("Fill in at least one field. There's nothing to armor yet.");
  expect(rowProblem({ phone: "{customerPhone}" }, [])).toBe("Tick at least one secret field. A row with nothing secret doesn't need armor.");
  expect(rowProblem({ phone: "{customerPhone}" }, ["phone"])).toBeUndefined();
});

// T-3.2: an added reader needs a padlock on chain and a card that matches it.
const registered = keysFromWords(makeWords());
const noPadlock = keysFromWords(makeWords()); // card saved, nothing on chain
const badCard = keysFromWords(makeWords()); // on chain, but its saved card was swapped
const cardOf = (k: Keys) => signRecipientCard({ chainId: CHAIN_ID, address: k.address, keys: k.seal, classicalKey: k.classical, pqKey: k.pq });
const cards = new Map([
  [registered.address, cardOf(registered)],
  [noPadlock.address, cardOf(noPadlock)],
  [badCard.address, { ...cardOf(badCard), x25519PublicKey: "11".repeat(32) }],
]);
const onChain = new Map([registered, badCard].map((k) => [k.address, k]));

beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string) => {
    const u = String(url);
    const saved = u.match(/^\/api\/cards\?address=(.*)$/);
    if (saved) {
      const card = cards.get(saved[1]);
      return card ? Response.json({ card }) : Response.json({ error: "No signed card for this address." }, { status: 404 });
    }
    const [, kind, address] = u.match(/\/qorechain\/pqc\/v1\/(account|kem)\/(qor1\w+)$/) ?? [];
    const k = onChain.get(address);
    if (!k) return Response.json({ found: false });
    return Response.json(
      kind === "account"
        ? { found: true, account: { address, public_key: toBase64(k.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true } }
        : { found: true, key: { address, algorithm_id: 2, public_key: toBase64(k.seal.mlkemPublicKey), registered_height: "1" } },
    );
  });
});
afterAll(() => vi.unstubAllGlobals());

test("a registered reader's card comes back checked", async () => {
  expect((await readerCard(registered.address)).address).toBe(registered.address);
});

test.each([
  ["no padlock on chain", () => noPadlock.address],
  ["a card that fails the chain check", () => badCard.address],
  ["no card at all", () => keysFromWords(makeWords()).address],
])("a reader with %s is refused by address", async (_, address) => {
  const a = address();
  await expect(readerCard(a)).rejects.toThrow(`${a} has no padlock yet.`);
});

test("text that isn't an address is refused", async () => {
  await expect(readerCard("qor1nope")).rejects.toThrow("That isn't a QoreChain address. It starts with qor1.");
});
