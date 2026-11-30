import { decodeTxRaw, pqcLayers, verifyHybridTx } from "@qorechain/qoresign";
import { TxBody } from "cosmjs-types/cosmos/tx/v1beta1/tx";
import { expect, test } from "vitest";
import { CHAIN_ID, sendMessage, signTx } from "@/lib/chain";
import { keysFromWords, makeWords } from "@/lib/keys";

const keys = keysFromWords(makeWords());
const base = { keys, accountNumber: 7, sequence: 2, gasLimit: 200_000n, memo: "data-armor:test" };
const messages = [sendMessage(keys.address, keys.address, 1n)];

// Groundwork for T-1.4 and the stamp: a hybrid tx the chain would accept, checked with QoreSign's verifier.
test("signTx makes a hybrid tx that verifies with both keys", () => {
  const txBytes = signTx({ ...base, messages, mode: "hybrid", signBytesVersion: "v2" });
  const result = verifyHybridTx({
    txBytes,
    chainId: CHAIN_ID,
    accountNumber: 7,
    classicalPublicKey: keys.classical.publicKey,
    classicalKeyType: keys.classical.type,
    pqPublicKey: keys.pq.publicKey,
    signBytesVersion: "v2",
  });
  expect(result.valid).toBe(true);
  expect(TxBody.decode(decodeTxRaw(txBytes).bodyBytes).memo).toBe("data-armor:test");
});

test("classicalOnly mode (for registering the ML-DSA-87 key) has no PQC layer", () => {
  const txBytes = signTx({ ...base, messages, mode: "classicalOnly", signBytesVersion: "v2" });
  expect(pqcLayers(decodeTxRaw(txBytes).bodyBytes)).toHaveLength(0);
  const result = verifyHybridTx({
    txBytes,
    chainId: CHAIN_ID,
    accountNumber: 7,
    classicalPublicKey: keys.classical.publicKey,
    classicalKeyType: keys.classical.type,
  });
  expect(result.valid).toBe(true);
});
