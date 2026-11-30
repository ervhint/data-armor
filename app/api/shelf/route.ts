import type { Shelf } from "@/lib/customers";

// Mock BFF for the P4 prototype: one saved Customers row, kept in memory.
// P6 replaces this with the real Supabase row; the pages keep calling the same route.
// GET = what the shelf holds · POST = save (Armor and Save) · PATCH { changed } = Act as Admin (change one letter) or undo it

const FIELDS = ["name", "phone", "note"];

const g = globalThis as { shelf?: Shelf };
const shelf = () => (g.shelf ??= { saved: false, changed: false, secret: [] });

export function GET() {
  return Response.json(shelf());
}

export async function POST(req: Request) {
  const { secret } = await req.json().catch(() => ({}));
  if (!Array.isArray(secret) || !secret.length || !secret.every((f) => FIELDS.includes(f))) {
    return Response.json({ error: "Tick at least one secret field." }, { status: 400 });
  }
  g.shelf = { saved: true, changed: false, secret };
  return Response.json(g.shelf);
}

export async function PATCH(req: Request) {
  const s = shelf();
  if (!s.saved) return Response.json({ error: "Nothing is saved yet." }, { status: 404 });
  const { changed } = await req.json().catch(() => ({}));
  s.changed = changed !== false;
  return Response.json(s);
}
