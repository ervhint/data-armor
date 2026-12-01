import { buildRegisterKemKeyMessage, signRecipientCard } from "@qorechain/qoreseal";
import { buildRegisterPqKeyMessage } from "@qorechain/qoresign";
import { CHAIN_ID, sendTx } from "./chain.ts";
import type { Keys } from "./keys.ts";

// Set Up, step c: ML-DSA-87 key (tx 1) → padlock (tx 2) → signed card.
// The register functions return the tx hash once sent; wait for it with `waitForTx`.

/** 0.1 QOR covers both registrations with room to spare (≈0.038 + ≈0.034 QOR in the first real run, 30 Nov). */
export const NEEDED_UQOR = 100_000n;

/** Tx 1: the ML-DSA-87 key with proof of possession, signed with the classical key only (the network's rule). */
export async function registerSigningKey(keys: Keys) {
  const message = buildRegisterPqKeyMessage({
    chainId: CHAIN_ID,
    account: keys.address,
    pqKey: keys.pq,
    classicalPublicKey: keys.classical.publicKey,
  });
  return sendTx(keys, [message], { mode: "classicalOnly" });
}

/** Tx 2: the ML-KEM-1024 padlock in the public phone book, hybrid signed. */
export async function registerPadlock(keys: Keys) {
  const message = buildRegisterKemKeyMessage({ sender: keys.address, mlkemPublicKey: keys.seal.mlkemPublicKey });
  return sendTx(keys, [message]);
}

/** The signed card ties the X25519 key to the padlock. Store it anywhere; readers check it against the chain (`checkCard`). */
export const signCard = (keys: Keys) =>
  signRecipientCard({ chainId: CHAIN_ID, address: keys.address, keys: keys.seal, classicalKey: keys.classical, pqKey: keys.pq });
