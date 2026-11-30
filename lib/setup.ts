import { buildRegisterKemKeyMessage, signRecipientCard } from "@qorechain/qoreseal";
import { fetchKemKey } from "@qorechain/qoreseal/network";
import { buildRegisterPqKeyMessage, toHex } from "@qorechain/qoresign";
import { fetchPqKeyStatus } from "@qorechain/qoresign/network";
import { CHAIN_ID, REST, sendTx } from "@/lib/chain";
import type { Keys } from "@/lib/keys";

// Set Up, step c: ML-DSA-87 key (tx 1) → padlock (tx 2) → signed card (saved through the BFF).
// The register functions return the tx hash once sent; wait for it with `waitForTx`.

/** 0.1 QOR covers both registrations with room to spare (≈0.038 + ≈0.034 QOR in the first real run, 30 Nov). */
export const NEEDED_UQOR = 100_000n;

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

/** The signed card ties the X25519 key to the padlock; the BFF checks it against the chain before saving. */
export async function saveCard(keys: Keys) {
  const card = signRecipientCard({
    chainId: CHAIN_ID,
    address: keys.address,
    keys: keys.seal,
    classicalKey: keys.classical,
    pqKey: keys.pq,
  });
  const res = await fetch("/api/cards", { method: "POST", body: JSON.stringify({ card }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Couldn't save the card.");
}
