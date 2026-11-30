import { signRecipientCard } from "@qorechain/qoreseal";
import { toBase64 } from "@qorechain/qoresign";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { POST } from "@/app/api/shelf/route";
import { lockRow, signBox, stampMemo, type Armor } from "@/lib/armor";
import { CHAIN_ID } from "@/lib/chain";
import { keysFromWords, makeWords } from "@/lib/keys";
import { sessionCookie } from "@/lib/session";
import { db } from "@/lib/supabase";

const hasDb = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY && !!process.env.SESSION_SECRET;
process.env.SESSION_SECRET ||= "ci-only-test-secret"; // CI has no .env.local
const me = keysFromWords(makeWords());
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
  if (hasDb) await db().from("customers").delete().eq("owner", me.address);
});

async function stored(): Promise<{ name: string; armor: Armor }> {
  const card = signRecipientCard({ chainId: CHAIN_ID, address: me.address, keys: me.seal, classicalKey: me.classical, pqKey: me.pq });
  const armor = await signBox(await lockRow(row, ["phone", "note"], [card]), row, me);
  memo = stampMemo(armor.fingerprint);
  return { name: row.name, armor: { ...armor, stamp: STAMP } };
}

const session = () => sessionCookie(me.address).split(";")[0];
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
  expect(data).toMatchObject({ owner: me.address, readers: [me.address], name: "{customerName}", phone: null, note: null });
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
  memo = stampMemo("00".repeat(32));
  const res = await post(body);
  expect([res.status, (await res.json()).error]).toEqual([400, "The stamp on chain doesn't match this row."]);
});
