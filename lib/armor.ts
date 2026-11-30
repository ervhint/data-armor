import { envelopeToText, seal, type RecipientCard } from "@qorechain/qoreseal";
import { signMessage, toHex, type MessageSignature } from "@qorechain/qoresign";
import { checkCard } from "@/lib/cards";
import { CHAIN_ID, sendMessage, sendTx, waitForTx } from "@/lib/chain";
import type { Keys } from "@/lib/keys";

// armorRow = Lock → Sign → Stamp, on the user's device (PLAN §1). Each step is exported so Try It can show them one by one.

export const PURPOSE = "data-armor";
export type Row = Record<string, string>;

/** What sits beside the readable fields in storage. Every field but `stamp` is covered by the fingerprint. */
export type Armor = {
  v: 1;
  secret: string[]; // field names inside the box
  readable: string[]; // field names left readable, bound to the box by the signature
  readers: string[]; // qor addresses the box is locked to
  box: string; // QoreSeal envelope, "qoreseal:…"
  signer: string;
  signature: MessageSignature;
  fingerprint: string; // hex SHA-256, stamped on chain
  stamp?: string; // stamp tx hash
};
type Locked = Pick<Armor, "secret" | "readable" | "readers" | "box">;

/** The exact text the signer signs: the box, who it's for, and the readable fields' names and values. */
export const signedText = (a: Locked, row: Row) =>
  JSON.stringify(["data-armor:v1", a.secret, a.readers, a.readable.map((f) => [f, row[f] ?? ""]), a.box]);

/** SHA-256 of the signed text plus both signatures, so changing any part changes the fingerprint (AC-4.6). */
export async function fingerprintOf(a: Locked & Pick<Armor, "signer" | "signature">, row: Row) {
  const all = JSON.stringify([signedText(a, row), a.signer, a.signature.classical.signature, a.signature.pq?.signature ?? ""]);
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(all))));
}

export const stampMemo = (fingerprint: string) => `data-armor:v1:${fingerprint}`;

/** Lock: the secret fields go into one box, locked to each reader's padlock after their card is checked on chain (I-5). */
export async function lockRow(row: Row, secret: string[], readers: RecipientCard[]): Promise<Locked> {
  if (!secret.length) throw new Error("Tick at least one secret field.");
  const recipients = await Promise.all(readers.map(checkCard));
  const plaintext = new TextEncoder().encode(JSON.stringify(Object.fromEntries(secret.map((f) => [f, row[f] ?? ""]))));
  return {
    secret,
    readable: Object.keys(row).filter((f) => !secret.includes(f)).sort(),
    readers: readers.map((c) => c.address),
    box: envelopeToText(seal({ chainId: CHAIN_ID, purpose: PURPOSE, recipients, plaintext })),
  };
}

/** Sign: ML-DSA-87 + the classical key sign the box and the readable fields together. */
export async function signBox(locked: Locked, row: Row, keys: Keys): Promise<Armor> {
  const signature = signMessage({ chainId: CHAIN_ID, signer: keys.address, data: signedText(locked, row), classicalKey: keys.classical, pqKey: keys.pq });
  const signed = { v: 1 as const, ...locked, signer: keys.address, signature };
  return { ...signed, fingerprint: await fingerprintOf(signed, row) };
}

/** Stamp: send the smallest amount to yourself with the fingerprint in the memo (D-24). Resolves once it's in a block. */
export async function stampOnChain(armor: Armor, keys: Keys) {
  const hash = await sendTx(keys, [sendMessage(keys.address, keys.address, 1n)], { memo: stampMemo(armor.fingerprint) });
  return waitForTx(hash);
}

/** The one call an app makes. Returns the row to store: the readable fields plus `armor`, never a secret value. */
export async function armorRow(row: Row, { secret, readers, keys }: { secret: string[]; readers: RecipientCard[]; keys: Keys }) {
  const armor = await signBox(await lockRow(row, secret, readers), row, keys);
  const stamp = await stampOnChain(armor, keys);
  return { ...Object.fromEntries(armor.readable.map((f) => [f, row[f]])), armor: { ...armor, stamp: stamp.hash } };
}
