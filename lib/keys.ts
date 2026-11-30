import { generateMnemonic, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { addressFromPublicKey, deriveCanonicalPqKey, deriveClassicalKey } from "@qorechain/qoresign";
import { deriveSealKeys } from "@qorechain/qoreseal";

// The 24-word helper. Everything here runs in the browser and keeps keys in memory only (NF-3).

export const makeWords = () => generateMnemonic(wordlist, 256).split(" ");

/** What's wrong with a typed word list, in words a person can fix; undefined when it's fine (AC-2.2). */
export function wordsProblem(words: string[]) {
  if (words.length !== 24) return `That's ${words.length} word${words.length === 1 ? "" : "s"}. Sign in needs all 24, in order.`;
  const bad = words.findIndex((w) => !wordlist.includes(w));
  if (bad >= 0) return `Word ${bad + 1} isn't on the word list. Check its spelling.`;
  if (!validateMnemonic(words.join(" "), wordlist)) return "These 24 words don't fit together. Check their order.";
}

/** All keys from 24 words: the classical key (address), ML-DSA-87 (QoreSign), ML-KEM-1024 + X25519 (QoreSeal). */
export function keysFromWords(words: string[]) {
  const mnemonic = words.join(" ");
  const problem = wordsProblem(words);
  if (problem) throw new Error(problem);
  const classical = deriveClassicalKey({ mnemonic, type: "eth_secp256k1" });
  const address = addressFromPublicKey(classical.publicKey, "eth_secp256k1").bech32;
  return { address, classical, pq: deriveCanonicalPqKey({ mnemonic, address }), seal: deriveSealKeys({ mnemonic }) };
}
export type Keys = ReturnType<typeof keysFromWords>;

/** Three different word positions (1–24) for the backup check, in order. */
export function pickCheckPositions() {
  const picked = new Set<number>();
  while (picked.size < 3) picked.add(1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 24));
  return [...picked].sort((a, b) => a - b);
}

/** The first position whose typed word doesn't match, or undefined when all match. */
export function firstWrongWord(words: string[], answers: Record<number, string>) {
  return Object.keys(answers)
    .map(Number)
    .sort((a, b) => a - b)
    .find((p) => answers[p].trim().toLowerCase() !== words[p - 1]);
}
