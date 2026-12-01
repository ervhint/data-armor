import { signRecipientCard } from "@qorechain/qoreseal";
import { signMessage, toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { lockRow, openRow, signBox, signedText, stampMemo } from "@/lib/armor";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords, type Keys } from "@/lib/keys";

const me = keysFromWords(makeWords());
const stranger = keysFromWords(makeWords()); // has keys, but nothing is sealed to them
const cardOf = (k: Keys) => signRecipientCard({ chainId: CHAIN_ID, address: k.address, keys: k.seal, classicalKey: k.classical, pqKey: k.pq });
const row = { name: "{customerName}", phone: "{customerPhone}", note: "{customerNote}" };
const STAMP = "AB".repeat(32);

// A fake chain at the network edge: `me` is registered, and STAMP is a confirmed send from `sender` with `memo`.
// The sender's tx search (newest first) lists `newer` (a later stamp of the same row) when set, then STAMP.
let memo = "";
let newer = "";
let sender = "";
let down = false; // the testnet answers 502 to everything
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string) => {
    const u = String(url);
    if (down) return new Response("", { status: 502 });
    if (u.includes("/cosmos/tx/v1beta1/txs?query=")) {
      const txs = [...(newer ? [[newer, "CD".repeat(32)]] : []), [memo, STAMP]];
      return Response.json({
        txs: txs.map(([m]) => ({ body: { memo: m } })),
        tx_responses: txs.map(([, txhash]) => ({ txhash, code: 0, timestamp: "{newerTime}" })),
      });
    }
    if (u.endsWith(`/cosmos/tx/v1beta1/txs/${STAMP}`)) {
      return Response.json({
        tx_response: { code: 0, height: "7", timestamp: "{stampTime}", raw_log: "" },
        tx: { body: { memo, messages: [{ from_address: sender, to_address: sender }] } },
      });
    }
    const [, kind, address] = u.match(/\/qorechain\/pqc\/v1\/(account|kem)\/(qor1\w+)$/) ?? [];
    if (!kind) throw new Error(`unexpected request ${u}`);
    if (address !== me.address) return Response.json({ found: false });
    return Response.json(
      kind === "account"
        ? { found: true, account: { address, public_key: toBase64(me.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true } }
        : { found: true, key: { address, algorithm_id: 2, public_key: toBase64(me.seal.mlkemPublicKey), registered_height: "1" } },
    );
  });
});
afterAll(() => vi.unstubAllGlobals());

/** The row as Supabase and the file hold it (D-33): readable fields plus `armor`. */
async function stored() {
  const locked = await lockRow(row, ["phone", "note"], [cardOf(me)], "row-1");
  const armor = await signBox(locked, me);
  memo = stampMemo(armor);
  sender = me.address;
  newer = "";
  return { ...(locked.fields as typeof row), armor: { ...armor, stamp: STAMP } };
}
const flip = (s: string, at = s.length - 2) => s.slice(0, at) + (s[at] === "A" ? "B" : "A") + s.slice(at + 1);

// T-4.3 / T-4.4 (library half): a reader gets every field back, with the signer and the stamp.
test("a reader opens an unchanged row: every field, the signer and the stamp", async () => {
  expect(await openRow(await stored(), me)).toEqual({
    state: "unchanged",
    fields: row,
    signer: me.address,
    rowKey: "row-1",
    stamp: { hash: STAMP, time: "{stampTime}" },
  });
});

// T-4.5 (library half): the readable fields stay visible to someone who isn't a reader.
test("someone who isn't a reader sees only the readable fields", async () => {
  expect(await openRow(await stored(), stranger)).toMatchObject({ state: "not-reader", fields: { name: row.name } });
});

// T-7.1: with no keys (Check a Row, signed out), every check still runs; sealed values stay sealed.
test("with no keys, an unchanged row is checked but its sealed values stay sealed", async () => {
  expect(await openRow(await stored())).toEqual({ state: "unchanged", fields: { name: row.name }, signer: me.address, rowKey: "row-1", stamp: { hash: STAMP, time: "{stampTime}" } });
});

test("with no keys, a changed row is still caught", async () => {
  const s = await stored();
  expect(await openRow({ ...s, name: "{otherName}" })).toMatchObject({ state: "changed", why: "The signature doesn't match: a field or the signature changed." });
});

// T-4.6: one part changed each time → the red flag, with the stamp's date and the check that caught it.
const SIG = "The signature doesn't match: a field or the signature changed.";
type S = Awaited<ReturnType<typeof stored>>;
test.each<[string, string, (s: S) => S]>([
  ["a readable field", SIG, (s) => ({ ...s, name: "{otherName}" })],
  ["a sealed value", SIG, (s) => ({ ...s, phone: flip(s.phone) })],
  [
    "the signature",
    SIG,
    (s) => ({
      ...s,
      armor: { ...s.armor, signature: { ...s.armor.signature, classical: { ...s.armor.signature.classical, signature: flip(s.armor.signature.classical.signature, 10) } } },
    }),
  ],
  ["the fingerprint", "The fingerprint doesn't match the row.", (s) => ({ ...s, armor: { ...s.armor, fingerprint: "00".repeat(32) } })],
])("%s changed → Changed after the stamp's date", async (_, why, change) => {
  expect(await openRow(change(await stored()), me)).toMatchObject({ state: "changed", why, stamp: { hash: STAMP, time: "{stampTime}" } });
});

test("a stamp whose memo isn't this row's fingerprint → changed", async () => {
  const s = await stored();
  memo = stampMemo({ key: "row-1", fingerprint: "00".repeat(32) });
  expect(await openRow(s, me)).toMatchObject({ state: "changed", why: "The stamp on chain doesn't match this row." });
});

test("something that isn't an armored row is a clear error, not a pass (I-3)", async () => {
  await expect(openRow({ name: "{customerName}" } as never, me)).rejects.toThrow("This isn't an armored row.");
});

// T-I-3: a stamp that isn't on chain, or one sent by someone else, is never a pass.
test("a stamp that can't be found on chain → changed", async () => {
  const s = await stored();
  expect(await openRow({ ...s, armor: { ...s.armor, stamp: "CD".repeat(32) } }, me)).toMatchObject({ state: "changed", why: "The stamp on chain doesn't match this row." });
});

test("a stamp sent by someone else → changed", async () => {
  const s = await stored();
  sender = stranger.address;
  expect(await openRow(s, me)).toMatchObject({ state: "changed", why: "The stamp on chain doesn't match this row." });
});

// T-NF-6: a signature made for another chain id doesn't verify on qorechain-diana.
test("a signature made for another chain → changed", async () => {
  const s = await stored();
  const signature = signMessage({ chainId: "qorechain-mainnet", signer: me.address, data: signedText(s.armor, s as never), classicalKey: me.classical, pqKey: me.pq });
  expect(await openRow({ ...s, armor: { ...s.armor, signature } }, me)).toMatchObject({ state: "changed", why: SIG });
});

test("an armor whose signature isn't a signature is a clear error, not a network error", async () => {
  const s = await stored();
  await expect(openRow({ ...s, armor: { ...s.armor, signature: {} as never } }, me)).rejects.toThrow("This isn't an armored row.");
});

// I-3: a testnet that keeps failing is a network error to show, never a red flag on a good row.
test("a testnet answering 502 while opening → network error, not Changed", { timeout: 10_000 }, async () => {
  const s = await stored();
  down = true;
  await expect(openRow(s, me)).rejects.toThrow(TypeError);
  down = false;
});

// D-39: the row key is signed and stamped, so a swapped row or an older copy put back is caught.
test("a newer stamp for the same row key → this is an older copy → changed", async () => {
  const s = await stored();
  newer = stampMemo({ key: "row-1", fingerprint: "11".repeat(32) });
  expect(await openRow(s, me)).toMatchObject({ state: "changed", why: "This is an older copy: a newer version of this row was stamped on {newerTime}." });
});

test("a newer stamp for another row key doesn't count", async () => {
  const s = await stored();
  newer = stampMemo({ key: "row-10", fingerprint: "11".repeat(32) });
  expect(await openRow(s, me)).toMatchObject({ state: "unchanged" });
});

test("opened as row-2 but the row is row-1 (swapped) → changed", async () => {
  expect(await openRow(await stored(), me, "row-2")).toMatchObject({ state: "changed", why: "This is another row: its key is row-1, not row-2." });
});

test("the row key is signed: changing it → changed", async () => {
  const s = await stored();
  expect(await openRow({ ...s, armor: { ...s.armor, key: "row-2" } }, me)).toMatchObject({ state: "changed", why: SIG });
});
