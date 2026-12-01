import { signRecipientCard } from "@qorechain/qoreseal";
import { toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { GET, PATCH, POST } from "@/app/api/shelf/route";
import { lockRow, signBox, stampMemo, type Armor } from "@/lib/armor";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords } from "@/lib/keys";
import { sessionCookie } from "@/lib/session";
import { db } from "@/lib/supabase";

const hasDb = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY && !!process.env.SESSION_SECRET;
process.env.SESSION_SECRET ||= "ci-only-test-secret"; // CI has no .env.local
const me = keysFromWords(makeWords());
const other = keysFromWords(makeWords());
const row = { name: "{customerName}", phone: "{customerPhone}", note: "{customerNote}" };
const STAMP = "AB".repeat(32);

// A fake chain at the network edge: `me` is registered, and STAMP is a confirmed send from `me` with `memo`.
// Every other request (Supabase) goes to the real network.
let memo = "";
const realFetch = globalThis.fetch;
beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith(`/cosmos/tx/v1beta1/txs/${STAMP}`)) {
      return Response.json({
        tx_response: { code: 0, height: "7", timestamp: "{stampTime}", raw_log: "" },
        tx: { body: { memo, messages: [{ from_address: me.address, to_address: me.address }] } },
      });
    }
    const [, kind, address] = u.match(/\/qorechain\/pqc\/v1\/(account|kem)\/(qor1\w+)$/) ?? [];
    if (!kind) return realFetch(url, init);
    if (address !== me.address) return Response.json({ found: false });
    return Response.json(
      kind === "account"
        ? { found: true, account: { address, public_key: toBase64(me.pq.publicKey), algorithm_id: "1", key_type: "hybrid", possession_proven: true } }
        : { found: true, key: { address, algorithm_id: 2, public_key: toBase64(me.seal.mlkemPublicKey), registered_height: "1" } },
    );
  });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  if (hasDb) await db().from("customers").delete().in("owner", [me.address, other.address]);
});

async function stored(): Promise<typeof row & { armor: Armor }> {
  const card = signRecipientCard({ chainId: CHAIN_ID, address: me.address, keys: me.seal, classicalKey: me.classical, pqKey: me.pq });
  const locked = await lockRow(row, ["phone", "note"], [card], "row-1");
  const armor = await signBox(locked, me);
  memo = stampMemo(armor);
  return { ...(locked.fields as typeof row), armor: { ...armor, stamp: STAMP } };
}

const session = (address = me.address) => sessionCookie(address).split(";")[0];
const get = (cookie = session()) => GET(new Request("http://localhost/api/shelf", { headers: { cookie } }));
const patch = (body: unknown, cookie = session()) =>
  PATCH(new Request("http://localhost/api/shelf", { method: "PATCH", headers: { cookie }, body: JSON.stringify(body) }));
const post = (body: unknown, cookie = session()) =>
  POST(new Request("http://localhost/api/shelf", { method: "POST", headers: { cookie }, body: JSON.stringify(body) }));

// T-3.6 and T-I-1: saved in `customers`, owned by the session address; no plain secret value in the request or the row.
test.skipIf(!hasDb)("a stamped row is saved for the session address, with no plain secret value", async () => {
  const body = await stored();
  expect(JSON.stringify(body)).not.toMatch(/\{customerPhone\}|\{customerNote\}/);
  const res = await post(body);
  expect(res.status).toBe(200);
  const { id } = await res.json();

  const { data } = await db().from("customers").select().eq("id", id).single();
  // D-34: each secret column holds its own sealed value, never the plain one.
  expect(data).toMatchObject({ owner: me.address, readers: [me.address], name: "{customerName}", phone: body.phone, note: body.note });
  expect(data.phone).toMatch(/^qoreseal:/);
  expect(data.armor.fingerprint).toBe(body.armor.fingerprint);
  expect(JSON.stringify(data)).not.toMatch(/\{customerPhone\}|\{customerNote\}/);
});

test("no session, no save", async () => {
  expect((await post(await stored(), "")).status).toBe(401);
});

test("a plain value for a secret field is refused (I-1)", async () => {
  const res = await post({ ...(await stored()), phone: "{customerPhone}" });
  expect([res.status, (await res.json()).error]).toEqual([400, "A secret field was sent in plain text."]);
});

test("a readable field changed after signing is refused", async () => {
  const res = await post({ ...(await stored()), name: "{otherName}" });
  expect([res.status, (await res.json()).error]).toEqual([400, "The fingerprint doesn't match the row."]);
});

test("a stamp whose memo isn't this row's fingerprint is refused (I-2)", async () => {
  const body = await stored();
  memo = stampMemo({ key: "row-1", fingerprint: "00".repeat(32) });
  const res = await post(body);
  expect([res.status, (await res.json()).error]).toEqual([400, "The stamp on chain doesn't match this row."]);
});

// T-4.1 (BFF half): the latest row you can read, exactly as stored, so the file and Supabase share one fingerprint (T-4.2).
test.skipIf(!hasDb)("GET gives the latest row you can read, as stored, with no plain secret value", async () => {
  const body = await stored();
  const { id } = await (await post(body)).json();

  const res = await get();
  expect(res.status).toBe(200);
  const { row } = await res.json();
  expect(row).toMatchObject({ id, stored: body });
  expect(row.savedAt).toBeTruthy();
  expect(JSON.stringify(row)).not.toMatch(/\{customerPhone\}|\{customerNote\}/);
});

test.skipIf(!hasDb)("GET shows nothing to someone who isn't a reader", async () => {
  const res = await get(session(keysFromWords(makeWords()).address));
  expect(await res.json()).toEqual({ row: null });
});

test("GET needs a session", async () => {
  expect((await get("")).status).toBe(401);
});

// T-5.2: Act as Admin changes one letter in your own row, and Undo puts it back. Another owner's row is refused and untouched.
test.skipIf(!hasDb)("Act as Admin changes one letter in your own row, and Undo puts it back", async () => {
  const body = await stored();
  const { id } = await (await post(body)).json();

  const res = await patch({ id });
  expect(res.status).toBe(200);
  const { row } = await (await get()).json();
  expect(row.adminChange).toEqual({ field: "name", at: 6, was: "m" }); // the middle letter of "{customerName}", moved one on
  expect(row.stored.name).toBe("{custonerName}");
  expect({ ...row.stored, name: body.name }).toEqual(body); // nothing else changed

  expect((await patch({ id, undo: true })).status).toBe(200);
  const after = (await (await get()).json()).row;
  expect([after.stored, after.adminChange]).toEqual([body, null]);
});

test.skipIf(!hasDb)("with no readable letters, Act as Admin changes a letter inside a sealed value", async () => {
  const card = signRecipientCard({ chainId: CHAIN_ID, address: me.address, keys: me.seal, classicalKey: me.classical, pqKey: me.pq });
  const locked = await lockRow({ ...row, name: "" }, ["phone", "note"], [card], "row-1");
  const armor = await signBox(locked, me);
  memo = stampMemo(armor);
  const body = { ...(locked.fields as typeof row), armor: { ...armor, stamp: STAMP } };
  const { id } = await (await post(body)).json();

  await patch({ id });
  const { row: shelf } = await (await get()).json();
  expect(shelf.adminChange.field).toBe("phone");
  expect(shelf.stored.phone).not.toBe(body.phone);
  expect(shelf.stored.phone).toHaveLength(body.phone.length);
});

test.skipIf(!hasDb)("Act as Admin refuses another owner's row and leaves it untouched", async () => {
  const theirs = { owner: other.address, readers: [other.address], name: "{otherName}", armor: { v: 2 } };
  const { data } = await db().from("customers").insert(theirs).select("id").single();
  const res = await patch({ id: data!.id });
  expect([res.status, (await res.json()).error]).toEqual([404, "You can only change rows you own."]);
  const { data: after } = await db().from("customers").select("name, admin_change").eq("id", data!.id).single();
  expect(after).toEqual({ name: "{otherName}", admin_change: null });
});

test("Act as Admin needs a session", async () => {
  expect((await patch({ id: 1 }, "")).status).toBe(401);
});
