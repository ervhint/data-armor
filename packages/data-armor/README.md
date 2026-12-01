# data-armor

Encrypt and sign a row on your user's device, before it goes to your database.

You pick which columns are secret. Data Armor seals those with post-quantum encryption, signs the whole row, and puts a fingerprint of it on QoreChain. Your database only ever stores the sealed version. If anyone changes it later, even one letter, swaps it with another row or puts back an older copy, `openRow` tells you.

Under the hood:

- **Encryption:** ML-KEM-1024 + X25519, via [QoreSeal](https://www.npmjs.com/package/@qorechain/qoreseal). Each secret column is sealed on its own.
- **Signature:** ML-DSA-87 + a classical key, via [QoreSign](https://www.npmjs.com/package/@qorechain/qoresign). It covers every column, secret or not.
- **Stamp:** a SHA-256 fingerprint of the row, in a small transaction on QoreChain testnet.

## Install

```sh
npm install data-armor
```

Works in modern browsers and Node 20+. ESM only.

## How it fits in your app

You add one call before you save, and one after you read. Your database, tables and API stay as they are.

```ts
// before
await db.from("house_plans").insert(plan);

// after
const stored = await armorRow(plan, { secret: ["address", "floorPlan"], readers, keys, rowKey: plan.id });
await db.from("house_plans").insert(stored);
```

You pick the secret columns in your code, per table: your database doesn't mark them. Nothing is sealed automatically. If a save skips `armorRow`, that row goes in as plain text. So the easiest way is one save function that every part of your app uses:

```ts
import { armorRow } from "data-armor";

export async function saveArmored(table, row, secret, keys, readers) {
  const stored = await armorRow(row, { secret, readers, keys, rowKey: row.id });
  return db.from(table).insert(stored);
}
```

Why not a database trigger? A trigger runs on the server, so the server would see the plain data first. `armorRow` runs on the user's device, so it doesn't.

## Step by step

### 1. Keys (once per user)

Keys come from 24 words. Your user keeps the words. The library never stores or sends them.

```ts
import { keysFromWords, makeWords } from "data-armor";

const words = makeWords();          // show these to the user to write down
const keys = keysFromWords(words);  // keep in memory only
```

### 2. Register the keys (once per user)

Each user puts their signing key and their encryption key on chain, so others can find and trust them. This costs a small test fee, so the address needs test QOR from the [faucet](https://dashboard.qorechain.io/faucet).

```ts
import { registerPadlock, registerSigningKey, signCard, waitForTx } from "data-armor";

await waitForTx(await registerSigningKey(keys));
await waitForTx(await registerPadlock(keys));
const card = signCard(keys); // save this card anywhere; others use it to encrypt for this user
```

### 3. Armor a row

```ts
import { armorRow } from "data-armor";

const plan = { id: crypto.randomUUID(), title: "{title}", address: "{address}", floorPlan: "{floorPlan}" };
const stored = await armorRow(plan, {
  secret: ["address", "floorPlan"], // your choice, per table
  readers: [card],                  // signed cards of everyone who may read it
  keys,                             // the signer
  rowKey: plan.id,                  // the row's own key, picked before saving
});
```

`stored` has the same columns as `plan`. `address` and `floorPlan` now hold `qoreseal:…` text, `title` stays readable, and there's one new `armor` column (JSON) with the row key, the signature and the stamp. So your table needs one extra JSON column, `armor`.

**The row key.** Give every row a key before you save it, for example `crypto.randomUUID()`, and keep it in a column you look rows up by. Use the same key when you save a new version of the row. The key is signed and goes into the stamp, so `openRow` can tell when a row was swapped with another one, or when an older copy was put back. A database id that's only made on insert doesn't work, because the key must exist before `armorRow` signs. Keys are 1–100 letters, digits, `_`, `-` or `.`.

### 4. Read it back

```ts
import { openRow } from "data-armor";

const opened = await openRow(rowFromDb, keys, id); // id: the row key you looked it up by
opened.state;  // "unchanged" | "changed" | "not-reader"
opened.fields; // the plain row (secret columns only if you're a reader)
opened.why;    // when "changed": which check failed
opened.stamp;  // { hash, time } of the stamp on chain
opened.rowKey; // the row key it was signed with
```

`openRow` says `"unchanged"` only when the signature, the fingerprint and the stamp all match, the row's stamp is the newest one its signer made for that row key, and (when you pass it) the row key is the one you asked for.

Without keys, `openRow(rowFromDb)` only checks the row: the signature, the fingerprint, the stamp and that it's the newest version. The secret columns stay sealed.

If you want to show the steps one by one, `armorRow` is also split into `lockRow` → `signBox` → `stampOnChain`. To check someone's card against the chain yourself, use `checkCard` (`armorRow` already does it).

## How to check your data is protected

Four ways:

1. **Look at your database.** Secret columns should hold `qoreseal:…` text, and every row should have an `armor` column. If you can read a secret value there, that row wasn't armored.
2. **Run `openRow`.** It should say `"unchanged"`. If anything was changed after saving, or it's another row or an older copy, it says `"changed"` and why.
3. **Look at the stamp.** `armor.stamp` is a transaction hash on QoreChain testnet. Its memo holds the row key and the row's fingerprint (`data-armor:v3:{rowKey}:{fingerprint}`), and the block time shows when it was stamped.
4. **Use the [Check a Row](https://data-armor.vercel.app/check) page.** Paste one row from your database or upload a row file. It runs `openRow` in your browser and shows which columns are sealed, which are readable, who signed and when it was stamped. Nothing is sent to a server or saved.

## Limits

- **Testnet only, for now.** It runs on QoreChain testnet (`qorechain-diana`), which is built in. A testnet can be reset, and then old stamps can't be checked, so don't use it for production data yet.
- **Every save is a transaction.** `armorRow` pays a small test fee and waits for a block, usually a few seconds.
- **Everyone registers first.** The signer and every reader need their keys on chain.
- **Readers are fixed when you seal.** To add a reader, armor the row again.
- **Lost words mean lost data.** There's no recovery yet.
- **Reading needs the network.** If the chain can't be reached, `openRow` throws an error. It never says `"changed"` just because it's offline.
- **It catches changes, not deletes.** Your database can still delete a row.
- **"Newest" means newest from the same signer.** If another person saves a new version of the row under the same key, the older one from the first signer still opens as unchanged. Keep one signer per row, or check the signer in `opened`.
- **Format v3.** Rows armored with 0.1.x (format v2) don't open with this version.
- Values are strings. This was built during a hackathon and hasn't been audited.

## Credits

- [QoreSeal](https://www.npmjs.com/package/@qorechain/qoreseal) and [QoreSign](https://www.npmjs.com/package/@qorechain/qoresign) by QoreChain.
- The official QoreChain workshop example, [`workshop-3/01-qoreseal`](https://github.com/qorechain/build-before-qday/tree/main/workshop-3/01-qoreseal) (Apache-2.0).
- [@scure/bip39](https://github.com/paulmillr/scure-bip39) for the 24 words.

Source and a live demo: https://github.com/ervhint/data-armor · Apache-2.0
