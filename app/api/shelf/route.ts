import { fingerprintOf, stampMemo, type Armor } from "@/lib/armor";
import { waitForTx } from "@/lib/chain";
import type { Shelf } from "@/lib/customers";
import { readSession } from "@/lib/session";
import { db } from "@/lib/supabase";

// The shelf BFF. POST = save an armored row in `customers` (U3, real).
// ponytail: GET and PATCH are still the P4 mock kept in memory; U4 reads the real row, U5 makes Act as Admin real.

const FIELDS = ["name", "phone", "note"];

const g = globalThis as { shelf?: Shelf };
const shelf = () => (g.shelf ??= { saved: false, changed: false, secret: [] });

export function GET() {
  return Response.json(shelf());
}

const refuse = (error: string, status = 400) => Response.json({ error }, { status });
const sessionOf = (req: Request) => readSession(req.headers.get("cookie")?.match(/(?:^|;\s*)session=([^;]+)/)?.[1]);

/** Why this row can't be saved, or undefined. The reader's browser checks everything again on opening (U4). */
async function problem(armor: Armor | undefined, readable: Record<string, unknown>, owner: string) {
  const strings = (a: unknown) => Array.isArray(a) && a.every((s) => typeof s === "string");
  if (armor?.v !== 1 || !strings(armor.secret) || !strings(armor.readers) || typeof armor.stamp !== "string") return "This isn't an armored row.";
  const { secret } = armor;
  if (!secret.length || !secret.every((f) => FIELDS.includes(f))) return "Tick at least one secret field.";
  if (JSON.stringify(armor.readable) !== JSON.stringify(FIELDS.filter((f) => !secret.includes(f)).sort())) return "The readable fields don't match.";
  // I-1: only readable fields may travel in plain text.
  if (!Object.entries(readable).every(([f, v]) => armor.readable.includes(f) && typeof v === "string")) return "A secret field was sent in plain text.";
  if (armor.signer !== owner || !armor.readers.includes(owner)) return "The row must be signed by you and readable by you.";
  if ((await fingerprintOf(armor, readable as Record<string, string>)) !== armor.fingerprint) return "The fingerprint doesn't match the row.";
  // I-2: a confirmed stamp from the signer, carrying this fingerprint.
  const stamp = await waitForTx(armor.stamp, 5000).catch(() => undefined);
  if (stamp?.memo !== stampMemo(armor.fingerprint) || stamp.sender !== owner) return "The stamp on chain doesn't match this row.";
}

export async function POST(req: Request) {
  const owner = sessionOf(req);
  if (!owner) return refuse("Sign in again to save.", 401);
  const { armor, ...readable } = (await req.json().catch(() => ({}))) as { armor?: Armor } & Record<string, unknown>;
  const why = await problem(armor, readable, owner).catch(() => "This isn't an armored row.");
  if (why) return refuse(why);

  const columns = Object.fromEntries(FIELDS.map((f) => [f, (readable[f] as string | undefined) ?? null]));
  const { data, error } = await db().from("customers").insert({ owner, readers: armor!.readers, ...columns, armor }).select("id").single();
  if (error) return refuse("Supabase didn't take the row.", 500);
  g.shelf = { saved: true, changed: false, secret: armor!.secret }; // keeps the P4 Two Shelves mock in step until U4
  return Response.json({ id: data.id });
}

export async function PATCH(req: Request) {
  const s = shelf();
  if (!s.saved) return Response.json({ error: "Nothing is saved yet." }, { status: 404 });
  const { changed } = await req.json().catch(() => ({}));
  s.changed = changed !== false;
  return Response.json(s);
}
