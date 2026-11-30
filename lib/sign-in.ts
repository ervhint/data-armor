import { createSiwqMessage, signSiwq } from "@qorechain/qoresign";
import { CHAIN_ID } from "@/lib/chain";
import type { Keys } from "@/lib/keys";

// Browser side of Sign In With QoreChain. The keys stay in this module's memory only:
// a reload forgets them, so the visitor signs in again (NF-3, AC-2.5).

let signedIn: Keys | undefined;
export const signedInKeys = () => signedIn;

/** Ask the BFF for a nonce, sign the message with both keys, and send it back for the chain check. */
export async function signIn(keys: Keys, origin = location.origin) {
  const start = await fetch(`${origin}/api/sign-in`);
  if (!start.ok) throw new Error("Couldn't start the sign-in.");
  const { nonce } = await start.json();

  const url = new URL(origin);
  const message = createSiwqMessage({
    domain: url.host,
    scheme: url.protocol.slice(0, -1),
    address: keys.address,
    statement: "Sign in to Data Armor.",
    uri: origin,
    version: "1",
    chainId: CHAIN_ID,
    nonce,
    issuedAt: new Date().toISOString(),
  });
  const signature = signSiwq({ message, classicalKey: keys.classical, pqKey: keys.pq });

  const res = await fetch(`${origin}/api/sign-in`, { method: "POST", body: JSON.stringify({ message, signature }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't sign in.");
  signedIn = keys;
}
