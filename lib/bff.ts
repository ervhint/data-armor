import type { RecipientCard } from "@qorechain/qoreseal";
import { fetchKemKey } from "@qorechain/qoreseal/network";
import { parseAddress, toHex } from "@qorechain/qoresign";
import { fetchPqKeyStatus } from "@qorechain/qoresign/network";
import { checkCard } from "@/lib/cards";
import { REST } from "@/lib/chain";
import type { Keys } from "@/lib/keys";
import { signCard } from "@/lib/setup";

// The demo app's browser calls to its own server (BFF) for signed cards. Not part of the npm package.

const same = (a: Uint8Array | undefined, b: Uint8Array) => !!a && toHex(a) === toHex(b);

/** What's already done for these keys, so Set Up never sends a step twice (AC-1.6). */
export async function setupStatus(keys: Keys) {
  const [pq, kem, card] = await Promise.all([
    fetchPqKeyStatus({ rest: REST, address: keys.address }),
    fetchKemKey({ rest: REST, address: keys.address }),
    fetch(`/api/cards?address=${keys.address}`),
  ]);
  if (pq.registered && !same(pq.publicKey, keys.pq.publicKey)) {
    throw new Error("This address already has a different ML-DSA-87 key on chain.");
  }
  const padlock = same(kem.publicKey, keys.seal.mlkemPublicKey);
  return { signingKey: pq.registered, padlock, card: padlock && card.ok };
}
export type SetupStatus = Awaited<ReturnType<typeof setupStatus>>;

/** Save the signed card through the BFF, which checks it against the chain first. */
export async function saveCard(keys: Keys) {
  const res = await fetch("/api/cards", { method: "POST", body: JSON.stringify({ card: signCard(keys) }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't save the card.");
}

/** A reader's signed card from the BFF, checked against the chain before anything is locked to it (AC-3.2). */
export async function readerCard(address: string) {
  let qor: string;
  try {
    qor = parseAddress(address.trim()).bech32;
  } catch {
    throw new Error("That isn't a QoreChain address. It starts with qor1.");
  }
  const res = await fetch(`/api/cards?address=${qor}`);
  if (!res.ok && res.status !== 404) throw new Error("Couldn't read the reader's card. Try again.");
  const { card } = await res.json();
  try {
    if (!card) throw new Error();
    await checkCard(card);
    return card as RecipientCard;
  } catch (e) {
    if (e instanceof TypeError) throw e; // network down, not a bad card
    throw new Error(`${qor} has no padlock yet. Ask them to register it on Set Up, or leave this field empty.`);
  }
}
