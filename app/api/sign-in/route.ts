import { parseSiwqMessage, type SiwqSignature } from "@qorechain/qoresign";
import { verifySiwqWithChain } from "@qorechain/qoresign/network";
import { CHAIN_ID, REST } from "@/lib/chain";
import { sessionCookie } from "@/lib/session";
import { db } from "@/lib/supabase";

// Sign In With QoreChain (D-25). GET → { nonce } · POST { message, signature } → session cookie.
// Each nonce is deleted as it's used, so a message works once (AC-2.4, D-32).

const NONCE_MINUTES = 5;
const refused = (error: string) => Response.json({ error }, { status: 401 });

export async function GET() {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  // Anyone can call this, so expired nonces go on every call and the table holds at most 5 minutes of them.
  // ponytail: no rate limit; add one (or a stateless signed nonce) if this endpoint is ever flooded.
  await db().from("sign_in_nonces").delete().lt("created_at", new Date(Date.now() - NONCE_MINUTES * 60_000).toISOString());
  const { error } = await db().from("sign_in_nonces").insert({ nonce });
  if (error) return Response.json({ error: "Couldn't start the sign-in." }, { status: 500 });
  return Response.json({ nonce });
}

export async function POST(req: Request) {
  const { message, signature } = (await req.json().catch(() => ({}))) as { message?: string; signature?: SiwqSignature };
  let fields;
  try {
    fields = parseSiwqMessage(message!);
  } catch {
    return refused("This isn't a sign-in message.");
  }

  const since = new Date(Date.now() - NONCE_MINUTES * 60_000).toISOString();
  const { data, error } = await db().from("sign_in_nonces").delete().eq("nonce", fields.nonce).gt("created_at", since).select();
  if (error) return Response.json({ error: "Couldn't check the sign-in." }, { status: 500 });
  if (!data.length) return refused("This sign-in was already used or has expired.");

  try {
    await verifySiwqWithChain({
      rest: REST,
      message: message!,
      signature: signature!,
      address: fields.address,
      domain: new URL(req.url).host,
      nonce: fields.nonce,
      chainId: CHAIN_ID,
    });
  } catch {
    return refused("The signature doesn't match the signing key on chain.");
  }
  return Response.json({ address: fields.address }, { headers: { "Set-Cookie": sessionCookie(fields.address) } });
}
