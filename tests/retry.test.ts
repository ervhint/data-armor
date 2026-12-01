import { signRecipientCard } from "@qorechain/qoreseal";
import { toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { armorAndSave, nextStep, type Draft } from "@/app/(app)/try/draft";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords } from "@/lib/keys";

// T-3.7 (logic; the live run needs an account low on test QOR): a failed step keeps what's done, and Try Again
// starts at the failed step. The chain and the BFF are faked at the network edge.
const me = keysFromWords(makeWords());
const card = signRecipientCard({ chainId: CHAIN_ID, address: me.address, keys: me.seal, classicalKey: me.classical, pqKey: me.pq });
const row = { name: "{customerName}", phone: "{customerPhone}", note: "{customerNote}" };

let saveWorks = false;
let saves = 0;
let chainWrites = 0; // anything that would send a tx
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u === "/api/shelf") {
      saves++;
      return saveWorks ? Response.json({ id: 6 }) : Response.json({ error: "The database didn't take the row." }, { status: 500 });
    }
    if (u.includes("/cosmos/auth/v1beta1/account_info/")) return Response.json({}, { status: 404 }); // never funded
    if (init?.method === "POST") chainWrites++;
    const [, kind] = u.match(/\/qorechain\/pqc\/v1\/(account|kem)\/(qor1\w+)$/) ?? [];
    if (!kind) throw new Error(`unexpected request ${u}`);
    return Response.json(
      kind === "account"
        ? { found: true, account: { address: me.address, public_key: toBase64(me.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true } }
        : { found: true, key: { address: me.address, algorithm_id: 2, public_key: toBase64(me.seal.mlkemPublicKey), registered_height: "1" } },
    );
  });
});
afterAll(() => vi.unstubAllGlobals());

test("the stamp fails with no test QOR; Try Again keeps the locked and signed box", async () => {
  const d: Draft = { row, rowKey: "row-1", secret: ["phone", "note"], readers: [card] };
  await armorAndSave(d, me, () => {});
  expect([nextStep(d), d.failed]).toEqual([2, "This address has no test QOR yet."]);
  const { locked, armor } = d;

  await armorAndSave(d, me, () => {});
  expect(d.locked).toBe(locked); // not locked again
  expect(d.armor).toBe(armor); // not signed again
  expect(saves).toBe(0); // nothing saved without a stamp
});

test("the save fails after the stamp; Try Again saves without stamping again", async () => {
  const d: Draft = { row, rowKey: "row-1", secret: ["phone"], readers: [card] };
  await armorAndSave(d, me, () => {}); // lock + sign, then the stamp fails (no QOR)
  d.stamp = { hash: "AB".repeat(32), height: 7n, time: "{stampTime}", memo: "", sender: me.address }; // as if the stamp confirmed

  await armorAndSave(d, me, () => {});
  expect([nextStep(d), d.failed]).toEqual([3, "The database didn't take the row."]);

  saveWorks = true;
  await armorAndSave(d, me, () => {});
  expect([nextStep(d), d.failed, d.id]).toEqual([4, undefined, 6]);
  expect(chainWrites).toBe(0); // no tx was ever broadcast
});
