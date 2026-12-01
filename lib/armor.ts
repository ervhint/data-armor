import { envelopeFromText, envelopeToText, open, seal, type RecipientCard } from "@qorechain/qoreseal";
import { isQoreSignError, signMessage, toHex, type MessageSignature } from "@qorechain/qoresign";
import { verifyMessageWithChain } from "@qorechain/qoresign/network";
import { checkCard } from "./cards.ts";
import { CHAIN_ID, REST, newestTxWithMemo, sendMessage, sendTx, waitForTx } from "./chain.ts";
import type { Keys } from "./keys.ts";

// armorRow = Lock → Sign → Stamp, and openRow = Check → Open, both on the user's device (PLAN §1). Each step is exported so Try It can show them one by one.

export const PURPOSE = "data-armor";
export type Row = Record<string, string>;

/** What sits beside the columns in storage (D-34, D-39). Every field but `stamp` is covered by the fingerprint. */
export type Armor = {
  v: 3;
  key: string; // the row's own key, picked by the app before saving; signed and stamped, so a swapped or older row is caught (D-39)
  secret: string[]; // columns that each hold their own sealed value, "qoreseal:…"
  readable: string[]; // columns left readable
  readers: string[]; // qor addresses every sealed value is locked to
  signer: string;
  signature: MessageSignature; // covers every column, readable and sealed
  fingerprint: string; // hex SHA-256, stamped on chain
  stamp?: string; // stamp tx hash
};
type Meta = Pick<Armor, "key" | "secret" | "readable" | "readers">;
/** Lock's result: the columns as storage will hold them, the secret ones sealed. */
type Locked = Meta & { fields: Row };
/** A row as storage holds it (D-34): every column (secret ones sealed) plus `armor`. */
export type Stored = { armor: Armor } & Record<string, unknown>;

/** A row key: 1–100 letters, digits, "_", "-" or "." (a UUID or your own id), so it fits in the stamp's memo. */
const ROW_KEY = /^[\w.-]{1,100}$/;

/** The shape check for an armor coming from storage or a file, before anything trusts it. */
export function isArmor(a: unknown): a is Armor & { stamp: string } {
  const x = a as Armor | undefined;
  const strings = (v: unknown) => Array.isArray(v) && v.every((s) => typeof s === "string");
  return x?.v === 3 && ROW_KEY.test(String(x.key)) && strings(x.secret) && strings(x.readable) && strings(x.readers)
    && [x.signer, x.fingerprint].every((s) => typeof s === "string") && /^[0-9A-F]{64}$/i.test(String(x.stamp))
    && typeof x.signature?.classical?.signature === "string";
}

/** The exact text the signer signs: which row, who it's for, and every column's name and stored value (sealed ones as sealed). */
export const signedText = (a: Meta, fields: Row) =>
  JSON.stringify(["data-armor:v3", a.key, a.secret, a.readers, [...a.readable, ...a.secret].map((f) => [f, fields[f] ?? ""])]);

/** SHA-256 of the signed text plus both signatures, so changing any part changes the fingerprint (AC-4.6). */
export async function fingerprintOf(a: Meta & Pick<Armor, "signer" | "signature">, fields: Row) {
  const all = JSON.stringify([signedText(a, fields), a.signer, a.signature.classical.signature, a.signature.pq?.signature ?? ""]);
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(all))));
}

/** The stamp's memo names the row and its version, so the newest stamp for a row can be found on chain (D-39). */
const memoPrefix = (key: string) => `data-armor:v3:${key}:`;
export const stampMemo = ({ key, fingerprint }: Pick<Armor, "key" | "fingerprint">) => memoPrefix(key) + fingerprint;

/** Lock: each secret column is sealed on its own to every reader's padlock, after their card is checked on chain (I-5). */
export async function lockRow(row: Row, secret: string[], readers: RecipientCard[], rowKey: string): Promise<Locked> {
  if (!ROW_KEY.test(rowKey)) throw new Error("The row key must be 1–100 letters, digits, _, - or . (a UUID works).");
  if (!secret.length) throw new Error("Tick at least one secret field.");
  const missing = secret.find((f) => !Object.hasOwn(row, f));
  if (missing) throw new Error(`The secret field "${missing}" isn't in the row.`);
  const recipients = await Promise.all(readers.map(checkCard));
  const sealOne = (value: string) =>
    envelopeToText(seal({ chainId: CHAIN_ID, purpose: PURPOSE, recipients, plaintext: new TextEncoder().encode(value) }));
  return {
    key: rowKey,
    secret,
    readable: Object.keys(row).filter((f) => !secret.includes(f)).sort(),
    readers: readers.map((c) => c.address),
    fields: Object.fromEntries(Object.keys(row).map((f) => [f, secret.includes(f) ? sealOne(row[f] ?? "") : row[f]])),
  };
}

/** Sign: ML-DSA-87 + the classical key sign every column, readable and sealed, together. */
export async function signBox({ fields, ...meta }: Locked, keys: Keys): Promise<Armor> {
  const signature = signMessage({ chainId: CHAIN_ID, signer: keys.address, data: signedText(meta, fields), classicalKey: keys.classical, pqKey: keys.pq });
  const signed = { v: 3 as const, ...meta, signer: keys.address, signature };
  return { ...signed, fingerprint: await fingerprintOf(signed, fields) };
}

/** Stamp: send the smallest amount to yourself with the fingerprint in the memo (D-24). Resolves once it's in a block. */
export async function stampOnChain(armor: Armor, keys: Keys) {
  const hash = await sendTx(keys, [sendMessage(keys.address, keys.address, 1n)], { memo: stampMemo(armor) });
  return waitForTx(hash);
}

/**
 * The one call an app makes. Returns the row to store: every column (secret ones sealed) plus `armor`, never a plain secret.
 * `rowKey` is the row's own key, picked before saving (e.g. `crypto.randomUUID()`); use the same key for each new version of the row.
 */
export async function armorRow<R extends Row>(
  row: R,
  { secret, readers, keys, rowKey }: { secret: (keyof R & string)[]; readers: RecipientCard[]; keys: Keys; rowKey: string },
) {
  const locked = await lockRow(row, secret, readers, rowKey);
  const armor = await signBox(locked, keys);
  const stamp = await stampOnChain(armor, keys);
  return { ...locked.fields, armor: { ...armor, stamp: stamp.hash } } as R & { armor: Armor & { stamp: string } };
}

export type Opened = {
  state: "unchanged" | "changed" | "not-reader";
  why?: string; // which check failed, when changed
  fields: Row; // the readable fields, plus the secret ones when they opened
  signer: string;
  rowKey: string;
  stamp?: { hash: string; time: string }; // missing when the stamp tx can't be found
};

// A network that's down is an error to show, never a "Changed" (I-3).
const offline = (e: unknown) => e instanceof TypeError || isQoreSignError(e, "NETWORK_UNAVAILABLE");

/**
 * Open a stored row on the reader's device. "Unchanged" only when the signature (against the signer's key on chain),
 * the fingerprint and the stamp all check out (I-3); then each sealed column opens if it's locked to `keys`.
 * It must also be the newest version the signer stamped for its row key (an older copy put back is "Changed"), and
 * when you pass the `rowKey` you looked the row up by, it must be that row (a swapped row is "Changed") (D-39).
 * With no keys, the row is only checked: sealed columns stay sealed (Check a Row, AC-7.2).
 */
export async function openRow({ armor, ...rest }: Stored, keys?: Keys, rowKey?: string): Promise<Opened> {
  if (!isArmor(armor)) throw new Error("This isn't an armored row.");
  const stored: Row = Object.fromEntries([...armor.readable, ...armor.secret].map((f) => [f, String(rest[f] ?? "")]));
  const readable: Row = Object.fromEntries(armor.readable.map((f) => [f, stored[f]]));
  const stamp = await waitForTx(armor.stamp, 5000).catch((e) => {
    if (offline(e)) throw e;
    return undefined;
  });
  const base = { fields: readable, signer: armor.signer, rowKey: armor.key, stamp: stamp && { hash: stamp.hash, time: stamp.time } };
  const changed = (why: string): Opened => ({ state: "changed", why, ...base });

  try {
    await verifyMessageWithChain({ rest: REST, chainId: CHAIN_ID, signer: armor.signer, data: signedText(armor, stored), signature: armor.signature });
  } catch (e) {
    if (offline(e)) throw e;
    return changed("The signature doesn't match: a field or the signature changed.");
  }
  if ((await fingerprintOf(armor, stored)) !== armor.fingerprint) return changed("The fingerprint doesn't match the row.");
  if (stamp?.memo !== stampMemo(armor) || stamp.sender !== armor.signer) return changed("The stamp on chain doesn't match this row.");
  if (rowKey !== undefined && rowKey !== armor.key) return changed(`This is another row: its key is ${armor.key}, not ${rowKey}.`);
  const newest = await newestTxWithMemo(armor.signer, (m) => m.startsWith(memoPrefix(armor.key)) && /^[0-9a-f]{64}$/.test(m.slice(memoPrefix(armor.key).length)));
  if (newest && newest.hash.toUpperCase() !== stamp.hash.toUpperCase()) return changed(`This is an older copy: a newer version of this row was stamped on ${newest.time}.`);
  if (!keys) return { ...base, state: "unchanged" };

  const openOne = (f: string) => new TextDecoder().decode(open({ chainId: CHAIN_ID, purpose: PURPOSE, envelope: envelopeFromText(stored[f]), keys: keys.seal }));
  try {
    return { ...base, state: "unchanged", fields: { ...readable, ...Object.fromEntries(armor.secret.map((f) => [f, openOne(f)])) } };
  } catch {
    return { ...base, state: "not-reader" }; // the signature already proved each sealed value is the one signed
  }
}
