import { signHybrid, type AnyMessage, type SignBytesVersion, type SigningMode } from "@qorechain/qoresign";
import {
  hasExactSimulation,
  resolveSignBytesVersion,
  simulateTx,
  submitWithSignBytesFallback,
} from "@qorechain/qoresign/network";
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";
import { PubKey } from "cosmjs-types/cosmos/crypto/secp256k1/keys";
import { SignMode } from "cosmjs-types/cosmos/tx/signing/v1beta1/signing";
import { AuthInfo, TxBody } from "cosmjs-types/cosmos/tx/v1beta1/tx";
import type { Keys } from "./keys.ts";

// QoreChain testnet only (NF-6, D-18). Called straight from the browser (D-17).
export const CHAIN_ID = "qorechain-diana";
export const REST = "https://api-testnet.qore.host";
export const DENOM = "uqor"; // 1 QOR = 1,000,000 uqor
export const FAUCET_URL = "https://dashboard.qorechain.io/faucet";
// ponytail: no public testnet explorer found yet (D-28), so links go to the REST tx route.
export const txUrl = (hash: string) => `${REST}/cosmos/tx/v1beta1/txs/${hash}`;

const ETH_PUBKEY = "/cosmos.evm.crypto.v1.ethsecp256k1.PubKey";
// 0.125 uqor per gas, the price real testnet txs pay (node minimum is 0.1, read 30 Nov).
const feeFor = (gas: bigint) => (gas * 125n + 999n) / 1000n;

export const toQor = (uqor: bigint) => (Number(uqor) / 1e6).toLocaleString("en", { maximumFractionDigits: 6 });

export const sendMessage = (from: string, to: string, uqor: bigint): AnyMessage => ({
  typeUrl: "/cosmos.bank.v1beta1.MsgSend",
  value: MsgSend.encode({ fromAddress: from, toAddress: to, amount: [{ denom: DENOM, amount: uqor.toString() }] }).finish(),
});

type TxArgs = {
  keys: Keys;
  accountNumber: bigint | number;
  sequence: bigint | number;
  messages: AnyMessage[];
  memo?: string;
  gasLimit: bigint;
  /** uqor; defaults to the gas limit times the gas price. */
  fee?: bigint;
  mode: SigningMode;
  signBytesVersion: SignBytesVersion;
};

/** Encode and sign one transaction (offline). */
export function signTx({ keys, accountNumber, sequence, messages, memo = "", gasLimit, fee = feeFor(gasLimit), mode, signBytesVersion }: TxArgs) {
  const bodyBytes = TxBody.encode(TxBody.fromPartial({ messages, memo })).finish();
  const authInfoBytes = AuthInfo.encode(
    AuthInfo.fromPartial({
      signerInfos: [
        {
          publicKey: { typeUrl: ETH_PUBKEY, value: PubKey.encode({ key: keys.classical.publicKey }).finish() },
          modeInfo: { single: { mode: SignMode.SIGN_MODE_DIRECT } },
          sequence: BigInt(sequence),
        },
      ],
      fee: { amount: [{ denom: DENOM, amount: fee.toString() }], gasLimit },
    }),
  ).finish();
  return signHybrid({
    chainId: CHAIN_ID,
    accountNumber,
    bodyBytes,
    authInfoBytes,
    classicalKey: keys.classical,
    pqKey: mode === "hybrid" ? keys.pq : undefined,
    mode,
    signBytesVersion,
  }).txBytes;
}

async function getJson(path: string) {
  const res = await fetch(REST + path);
  return { ok: res.ok, status: res.status, body: await res.json().catch(() => ({})) };
}

// A fetch failure is a TypeError; a testnet answering 5xx is reported the same way, so callers say "network", not "changed".
const networkDown = (status: number) => new TypeError(`The network didn't answer (HTTP ${status}). Try again.`);

/** Balance in uqor (0 for an address the chain hasn't seen yet). */
export async function balance(address: string) {
  const { ok, body } = await getJson(`/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=${DENOM}`);
  if (!ok) throw new Error("Couldn't read the balance from the chain.");
  return BigInt(body.balance?.amount ?? 0);
}

/** A short reason for a refused transaction. */
export function refusalReason(log: string) {
  if (/insufficient (funds|fee)|does not exist: unknown address/i.test(log)) return "not enough test QOR";
  return log.slice(0, 200);
}

/** Simulate for gas, sign, broadcast. Returns the tx hash once the mempool accepts it. */
export async function sendTx(keys: Keys, messages: AnyMessage[], { memo = "", mode = "hybrid" as SigningMode } = {}) {
  const { ok, status, body } = await getJson(`/cosmos/auth/v1beta1/account_info/${keys.address}`);
  if (!ok) throw status === 404 ? new Error("This address has no test QOR yet.") : networkDown(status);
  const base = { keys, messages, memo, mode, accountNumber: BigInt(body.info.account_number), sequence: BigInt(body.info.sequence) };
  const rest = { rest: REST };
  const version = await resolveSignBytesVersion({ ...rest, chainId: CHAIN_ID });

  const sim = await simulateTx({
    ...rest,
    txBytes: signTx({ ...base, gasLimit: 3_000_000n, fee: 0n, signBytesVersion: version }),
    exactSimulation: await hasExactSimulation(rest),
  }).catch((e) => {
    throw new Error(refusalReason(String(e?.details?.log ?? e?.message ?? e)));
  });

  const sent = await submitWithSignBytesFallback({
    ...rest,
    chainId: CHAIN_ID,
    signBytesVersion: version,
    sign: (v) => signTx({ ...base, gasLimit: sim.suggestedGasLimit, signBytesVersion: v }),
  });
  if (sent.code) throw new Error(refusalReason(sent.log));
  return sent.txhash;
}

/** The newest confirmed tx sent by `sender` whose memo passes `match`, searching the chain newest first (D-39). */
export async function newestTxWithMemo(sender: string, match: (memo: string) => boolean) {
  const query = encodeURIComponent(`message.sender='${sender}'`);
  for (let page = 1; ; page++) {
    const { ok, status, body } = await getJson(`/cosmos/tx/v1beta1/txs?query=${query}&order_by=ORDER_BY_DESC&limit=100&page=${page}`);
    if (!ok) throw networkDown(status);
    const txs: { body: { memo: string } }[] = body.txs ?? [];
    const at = txs.findIndex((t, i) => !body.tx_responses[i].code && match(t.body.memo));
    if (at >= 0) return { hash: body.tx_responses[at].txhash as string, time: body.tx_responses[at].timestamp as string };
    if (txs.length < 100) return undefined;
  }
}

/**
 * Wait until the tx is in a block. Throws with the reason when the chain refused it, "didn't confirm in time" when
 * it was still not found, and a network TypeError when the testnet kept failing (never mistaken for a missing tx).
 */
export async function waitForTx(hash: string, timeoutMs = 60_000) {
  let status = 404;
  for (const end = Date.now() + timeoutMs; Date.now() < end; ) {
    const { ok, body, ...res } = await getJson(`/cosmos/tx/v1beta1/txs/${hash}`);
    status = res.status;
    if (ok) {
      const r = body.tx_response;
      if (r.code) throw new Error(refusalReason(r.raw_log));
      const { memo, messages } = body.tx.body;
      return { hash, height: BigInt(r.height), time: r.timestamp as string, memo: memo as string, sender: messages[0]?.from_address as string | undefined };
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (status !== 404) throw networkDown(status);
  throw new Error("The network didn't confirm it in time.");
}
