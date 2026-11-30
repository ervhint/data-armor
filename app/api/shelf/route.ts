import { envelopeFromText, parseEnvelope } from "@qorechain/qoreseal";
import { fingerprintOf, isArmor, stampMemo, type Armor } from "@/lib/armor";
import { waitForTx } from "@/lib/chain";
import { readSession } from "@/lib/session";
import { db } from "@/lib/supabase";

// The shelf BFF. POST = save an armored row in `customers` (U3). GET = the latest row you can read (U4).
// Act as Admin (PATCH) comes in U5.

const FIELDS = ["name", "phone", "note"];

const refuse = (error: string, status = 400) => Response.json({ error }, { status });
const sessionOf = (req: Request) => readSession(req.headers.get("cookie")?.match(/(?:^|;\s*)session=([^;]+)/)?.[1]);

/** The latest row the session address can read, exactly as stored (D-33). The reader's browser checks it with openRow. */
export async function GET(req: Request) {
  const me = sessionOf(req);
  if (!me) return refuse("Sign in again to see the shelves.", 401);
  const { data, error } = await db()
    .from("customers")
    .select("id, created_at, armor, name, phone, note")
    .contains("readers", [me])
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return refuse("Supabase didn't answer.", 500);
  if (!data) return Response.json({ row: null });
  // Only the columns the armor names (secret ones hold their sealed value, D-34).
  const columns: string[] = isArmor(data.armor) ? [...data.armor.readable, ...data.armor.secret] : [];
  const stored = { ...Object.fromEntries(columns.map((f) => [f, (data as Record<string, unknown>)[f] ?? ""])), armor: data.armor };
  return Response.json({ row: { id: data.id, savedAt: data.created_at, stored } });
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
  if (error) return refuse("Supabase didn't take the row.", 500);
  return Response.json({ id: data.id });
}
