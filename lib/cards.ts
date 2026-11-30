import { verifyRecipientCard, type RecipientCard } from "@qorechain/qoreseal";
import { fetchMlkemPublicKey } from "@qorechain/qoreseal/network";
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
