import { envelopeFromText, parseEnvelope } from "@qorechain/qoreseal";
import { fingerprintOf, isArmor, stampMemo, type Armor } from "@/lib/armor";
import { waitForTx } from "@/lib/chain";
import { changedValue, pickLetter, undoneValue, type AdminChange } from "@/lib/customers";
import { readSession } from "@/lib/session";
import { db } from "@/lib/supabase";

// The shelf BFF. POST = save an armored row in `customers` (U3). GET = the latest row you can read (U4).
// PATCH = Act as Admin: change one letter in your own row, or put it back (U5).

const FIELDS = ["name", "phone", "note"];

const refuse = (error: string, status = 400) => Response.json({ error }, { status });
const sessionOf = (req: Request) => readSession(req.headers.get("cookie")?.match(/(?:^|;\s*)session=([^;]+)/)?.[1]);

/** The latest row the session address can read, exactly as stored (D-33). The reader's browser checks it with openRow. */
export async function GET(req: Request) {
  const me = sessionOf(req);
  if (!me) return refuse("Sign in again to see the shelves.", 401);
  const { data, error } = await db()
    .from("customers")
    .select("id, created_at, owner, admin_change, armor, name, phone, note")
    .contains("readers", [me])
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return refuse("The database didn't answer.", 500);
  if (!data) return Response.json({ row: null });
  // Only the columns the armor names (secret ones hold their sealed value, D-34).
  const columns: string[] = isArmor(data.armor) ? [...data.armor.readable, ...data.armor.secret] : [];
  const stored = { ...Object.fromEntries(columns.map((f) => [f, (data as Record<string, unknown>)[f] ?? ""])), armor: data.armor };
  return Response.json({ row: { id: data.id, savedAt: data.created_at, owner: data.owner, adminChange: data.admin_change, stored } });
}

/** Why this row can't be saved, or undefined. The reader's browser checks everything again on opening (U4). */
async function problem(armor: Armor | undefined, fields: Record<string, unknown>, owner: string) {
  if (!isArmor(armor)) return "This isn't an armored row.";
  const { secret } = armor;
  if (!secret.length || !secret.every((f) => FIELDS.includes(f))) return "Tick at least one secret field.";
  if (JSON.stringify(armor.readable) !== JSON.stringify(FIELDS.filter((f) => !secret.includes(f)).sort())) return "The readable fields don't match.";
  // I-1: a secret column must hold a sealed value; only readable columns may travel in plain text.
  const sealed = (v: unknown) => {
    try {
      return typeof v === "string" && !!parseEnvelope(envelopeFromText(v));
    } catch {
      return false;
    }
  };
  if (!Object.entries(fields).every(([f, v]) => FIELDS.includes(f) && typeof v === "string")) return "This row has a column that isn't in the table.";
  if (!secret.every((f) => sealed(fields[f]))) return "A secret field was sent in plain text.";
  if (armor.signer !== owner || !armor.readers.includes(owner)) return "The row must be signed by you and readable by you.";
  if ((await fingerprintOf(armor, fields as Record<string, string>)) !== armor.fingerprint) return "The fingerprint doesn't match the row.";
  // I-2: a confirmed stamp from the signer, carrying this fingerprint.
  const stamp = await waitForTx(armor.stamp, 5000).catch(() => undefined);
  if (stamp?.memo !== stampMemo(armor.fingerprint) || stamp.sender !== owner) return "The stamp on chain doesn't match this row.";
}

export async function POST(req: Request) {
  const owner = sessionOf(req);
  if (!owner) return refuse("Sign in again to save.", 401);
  const { armor, ...fields } = (await req.json().catch(() => ({}))) as { armor?: Armor } & Record<string, unknown>;
  const why = await problem(armor, fields, owner).catch(() => "This isn't an armored row.");
  if (why) return refuse(why);

  const columns = Object.fromEntries(FIELDS.map((f) => [f, (fields[f] as string | undefined) ?? null]));
  const { data, error } = await db().from("customers").insert({ owner, readers: armor!.readers, ...columns, armor }).select("id").single();
  if (error) return refuse("The database didn't take the row.", 500);
  return Response.json({ id: data.id });
}

/** Act as Admin (AC-5.2): change one letter in a row you own, the way a dishonest admin could; `undo` puts it back (AC-5.4). */
export async function PATCH(req: Request) {
  const me = sessionOf(req);
  if (!me) return refuse("Sign in again to act as admin.", 401);
  const { id, undo } = (await req.json().catch(() => ({}))) as { id?: number; undo?: boolean };
  const { data } = await db().from("customers").select("name, phone, note, armor, admin_change").eq("id", id).eq("owner", me).maybeSingle();
  if (!data) return refuse("You can only change rows you own.", 404);

  const done: AdminChange | null = data.admin_change;
  if (!!done === !undo) return Response.json({ adminChange: done }); // already changed, or nothing to undo
  const secret: string[] = isArmor(data.armor) ? data.armor.secret : [];
  const change = done ?? pickLetter(data, [...FIELDS.filter((f) => !secret.includes(f)), ...secret]);
  if (!change) return refuse("This row has no letter to change.");

  const value = String(data[change.field as keyof typeof data] ?? "");
  const update = undo
    ? { [change.field]: undoneValue(value, change), admin_change: null }
    : { [change.field]: changedValue(value, change), admin_change: change };
  const { error } = await db().from("customers").update(update).eq("id", id).eq("owner", me);
  if (error) return refuse("The database didn't take the change.", 500);
  return Response.json({ adminChange: update.admin_change });
}
