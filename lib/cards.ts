import { verifyRecipientCard, type RecipientCard } from "@qorechain/qoreseal";
import { fetchMlkemPublicKey } from "@qorechain/qoreseal/network";
import { parseAddress } from "@qorechain/qoresign";
import { fetchPqKeyStatus } from "@qorechain/qoresign/network";
import { CHAIN_ID, REST } from "@/lib/chain";

/**
 * Check a signed card against the keys its account has on chain (I-5).
 * Returns the hybrid recipient to lock to; throws when anything doesn't match.
 * Runs in the BFF (before saving) and in the browser (before locking).
 */
export async function checkCard(card: RecipientCard) {
  if (card?.chainId !== CHAIN_ID) throw new Error("This card is not for QoreChain testnet.");
  const [pq, mlkemPublicKey] = await Promise.all([
    fetchPqKeyStatus({ rest: REST, address: card.address }),
    fetchMlkemPublicKey({ rest: REST, address: card.address }),
  ]);
  if (!pq.publicKey) throw new Error("This address has no ML-DSA-87 key on chain.");
  return verifyRecipientCard({ card, chainId: CHAIN_ID, pqPublicKey: pq.publicKey, mlkemPublicKey });
}

/** Browser: a reader's signed card from the BFF, checked against the chain before anything is locked to it (AC-3.2). */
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
