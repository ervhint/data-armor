import type { RecipientCard } from "@qorechain/qoreseal";
import { checkCard } from "@/lib/cards";
import { db } from "@/lib/supabase";

// Signed cards (D-27). GET ?address= → { card } · POST { card } → saved only when it matches the chain.

export async function GET(req: Request) {
  const address = new URL(req.url).searchParams.get("address") ?? "";
  const { data, error } = await db().from("cards").select("card").eq("address", address).maybeSingle();
  if (error) return Response.json({ error: "Couldn't read the card." }, { status: 500 });
  if (!data) return Response.json({ error: "No signed card for this address." }, { status: 404 });
  return Response.json({ card: data.card });
}

export async function POST(req: Request) {
  const { card } = (await req.json().catch(() => ({}))) as { card?: RecipientCard };
  try {
    await checkCard(card!);
  } catch {
    return Response.json({ error: "This card doesn't match the keys on chain." }, { status: 400 });
  }
  const { error } = await db().from("cards").upsert({ address: card!.address, card });
  if (error) return Response.json({ error: "Couldn't save the card." }, { status: 500 });
  return Response.json({ ok: true });
}
