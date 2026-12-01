# Data Armor

**Armor your data. Storage sees boxes, not data.**

Data Armor is a library for app builders. It encrypts, signs and stamps each row on your user's device, before the row reaches your database, a file or any other storage. If anyone changes the row later, even one letter, swaps it with another row or puts back an older copy, Data Armor tells you.

![Data Armor: Armor your data. Storage sees boxes, not data.](docs/cover.png)

- **Live demo:** https://data-armor.vercel.app (Try It and Check a Row)
- **Video (under 3 min):** https://youtu.be/w_BAeWMIfQk
- **npm:** `npm install data-armor` ([on npm](https://www.npmjs.com/package/data-armor), [package README](packages/data-armor/README.md))
- **Fest page:** https://build.qorechain.io/p/data-armor · Build Before Q-Day, category Encrypted Apps
- **AI usage:** [AI_USAGE.md](AI_USAGE.md)

## The Problem

Apps keep their users' data in storage someone else runs: Supabase, Firebase, S3, a file server. Anyone who gets in can read it: a breach, a leaked service key, an insider. Data copied today can be opened later by a quantum computer ("record now, open later"). And an admin can quietly change a row, and nobody notices.

## What It Does

One call before you save, one call after you read:

```ts
const stored = await armorRow(row, { secret: ["phone", "note"], readers, keys, rowKey: row.id }); // before you save
const opened = await openRow(stored, keys, row.id);                                               // after you read
```

`armorRow` does three things on the user's device:

1. **Lock.** Each secret column is sealed on its own with **ML-KEM-1024 + X25519** (QoreSeal), to the padlock (encryption key) of every reader: the value is encrypted with AES-256-GCM, and its key is locked for each reader with ML-KEM-1024 and X25519 together. Padlocks are read from QoreChain's on-chain key registry.
2. **Sign.** The whole row, secret and readable columns together, plus its row key, is signed with **ML-DSA-87** plus a classical key (QoreSign).
3. **Stamp.** The row key and a SHA-256 fingerprint of the row go on QoreChain in a small transaction, so a later change can be dated and the newest version can be found.

Your database stores the readable columns, the sealed columns (`qoreseal:…`) and one extra JSON column, `armor`. It never sees a secret value.

`openRow` checks the signature against the signer's key on chain, rebuilds the fingerprint and compares it with the stamp. It also checks that this stamp is the newest one the signer made for the row key (so an older copy put back is caught) and, when you pass it, that the row key is the one you asked for (so a swapped row is caught). Then it opens the sealed columns if you're a reader. The result is `"unchanged"`, `"changed"` (with the check that failed) or `"not-reader"`.

## Add It to Your App

Example: an app that stores invoices. Nothing here is special to one table.

**1. Pick the secret columns in your code.** Your database doesn't mark them. You list them per table, where you save:

```ts
const INVOICE_SECRET = ["customerName", "bankAccount", "notes"]; // amount and dueDate stay readable, so you can still sort and filter
```

**2. Call `armorRow` before every save, at the spot where you save.** Nothing seals on its own: a save that skips `armorRow` stores plain text. The easiest way is one save function the whole app uses:

```ts
import { armorRow } from "data-armor";

export async function saveInvoice(invoice, keys, readers) {
  const stored = await armorRow(invoice, { secret: INVOICE_SECRET, readers, keys, rowKey: invoice.id });
  return db.from("invoices").insert(stored); // any database client works the same way
}
```

`rowKey` is the row's own key, picked before saving (for example `crypto.randomUUID()`), kept in a column you look rows up by, and reused for each new version of the row.

Not a database trigger: a trigger runs on the server, so the server would see the plain data first.

**3. Read with `openRow`.**

```ts
import { openRow } from "data-armor";

const opened = await openRow(rowFromDb, keys, invoiceId); // the row key you looked it up by
if (opened.state === "changed") showWarning(opened.why);
else render(opened.fields); // secret columns are there if you're a reader
```

Keys (24 words) and the one-time key registration are in the [package README](packages/data-armor/README.md).

### Four Ways to Check Your Data Is Protected

1. **Look at your database.** Secret columns hold `qoreseal:…` text, and every row has an `armor` column. If you can read a secret value there, that row wasn't armored.
2. **Run `openRow`.** It says `"unchanged"`. Without keys (`openRow(row)`) it still checks the signature, fingerprint, stamp and that it's the newest version; the secret columns just stay sealed.
3. **Look up the stamp.** `armor.stamp` is a transaction hash on QoreChain testnet. Its memo holds the row's fingerprint, and its block time says when the row was stamped.
4. **Use the [Check a Row](https://data-armor.vercel.app/check) page.** Paste one row from your database or upload a row file. It runs `openRow` in your browser and shows which columns are sealed, which are readable, who signed and when it was stamped. Nothing is sent to our server or saved.

## Try It

The demo at https://data-armor.vercel.app shows the whole flow on testnet, with the code beside each step:

1. **Sign In With QoreChain.** The first time, you make 24 words, get test QOR from the [faucet](https://dashboard.qorechain.io/faucet) and register your keys (2 transactions).
2. **Fill a Row** in an example Customers table, tick the secret fields and add readers by address.
3. **Armor and Save:** Lock → Sign → Stamp → Save run one by one.
4. **Two Shelves:** the same row in the database and as a downloaded file, with the same fingerprint.
5. **Open** from either: "Unchanged since {date}". A second reader opens it with their own account.
6. **Act as Admin** changes one letter in the database row. Opening it again shows a red flag: "Changed after {date}". The file still opens as unchanged.

## Encrypted Apps Requirements

| Requirement | Where in the code | On testnet |
| --- | --- | --- |
| ML-KEM-1024 encryption | [`lockRow`](lib/armor.ts#L58) seals each secret column with QoreSeal (ML-KEM-1024 + X25519) to every reader's padlock | Row sealed to two readers, stamp [`AD7341F1…30D7`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/AD7341F1D26BFF34CC362C5889030961BA91736FBAF50E54D2643F7CAF1730D7) |
| Registered recipient keys | [`registerPadlock`](lib/setup.ts#L24) puts the ML-KEM-1024 key in the on-chain registry; [`checkCard`](lib/cards.ts#L11) reads it back before every lock | `MsgRegisterKEMKey` [`AE198C79…E9AA`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/AE198C79E76D5A3952DB34785ED1AFB9E4E5B8E411665337AB491EBF26ACE9AA), [`7618725F…3CF9`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/7618725FD483B60DEFD81557B4CEF2CB9A7BA55A1C08EABB8A17852238833CF9) |
| ML-DSA key binding | [`registerSigningKey`](lib/setup.ts#L13) registers the ML-DSA-87 key with proof of possession; [`signCard`](lib/setup.ts#L30) binds the encryption keys to it; [`openRow`](lib/armor.ts#L121) checks every signature against the chain | `MsgRegisterPQCKeyV2` [`86480DEC…0F04`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/86480DECB0F65A216E56F62F1553FEC7AA820C6702E09D680D10FDF2690E0F04), [`D5911D7F…D4A9`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/D5911D7FC89EC18B7CED85A6555D492DF3E98EBF0A3AF1EE08BE2F361B1DD4A9) |
| Client-side encryption and decryption | [`armorRow`](lib/armor.ts#L92) and [`openRow`](lib/armor.ts#L121) run in the browser; the server [refuses a secret column in plain text](app/api/shelf/route.ts#L41) | Stamps from the browser, memo `data-armor:v3:{rowKey}:{fingerprint}`: [`6FD9F733…C8EF`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/6FD9F73316C8511E89360A355002A338CBE413E1F214CED37FDA3F3F85DBC8EF); before the row key (format v2): [`9C4A959A…B819`](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/9C4A959AD1FEB9AC3CEE280B37988CAEFD01EB65400001399330BB4B5F6AB819) |

Every transaction above is signed with the hybrid ML-DSA-87 layer, except the key registration itself (the network's rule: the ML-DSA key isn't on chain yet).

## Testnet Addresses

Data Armor deploys no smart contracts. It uses QoreChain's own PQC key registry, KEM key registry and plain transactions.

- **Network:** QoreChain testnet, chain id `qorechain-diana` (fixed in the code; nothing else is accepted). REST `https://api-testnet.qore.host`, RPC `https://rpc-testnet.qore.host`.
- **Demo account 1:** `qor1x23wd40rek3te2p4prum46re84gnf8fkfeqkcv`
- **Demo account 2 (second reader):** `qor1kayu7lsyqs7s7m0kz7rwt0lsf6wsd6n2mk4qv9`
- Transaction links go to the testnet REST API, as no public testnet explorer was found.

## How It Works

```mermaid
flowchart LR
  subgraph Device["User's browser"]
    K["24 words → keys<br/>(memory only)"]
    A["armorRow<br/>Lock → Sign → Stamp"]
    O["openRow<br/>Check → Open"]
  end
  subgraph Chain["QoreChain testnet"]
    R["Key registries<br/>ML-DSA-87 + ML-KEM-1024"]
    S["Stamp tx<br/>memo = fingerprint"]
  end
  DB[("Any storage<br/>readable + qoreseal:… + armor")]
  K --> A
  R -- padlocks --> A
  A -- stamp --> S
  A -- sealed row --> DB
  DB --> O
  R -- signer's key --> O
  S -- fingerprint --> O
```

- Keys never leave the browser and are never stored: a reload signs you out.
- Chain reads go straight from the browser to QoreChain, with no server in between.
- The demo's server only saves and loads rows. It checks each row's fingerprint and stamp before saving, and refuses a secret column in plain text.

## Stack

- **Library:** TypeScript, [`@qorechain/qoreseal`](https://www.npmjs.com/package/@qorechain/qoreseal), [`@qorechain/qoresign`](https://www.npmjs.com/package/@qorechain/qoresign), `@scure/bip39`. Source in [`lib/`](lib), package in [`packages/data-armor`](packages/data-armor).
- **Demo:** Next.js 16 (App Router), Tailwind 4, Supabase (Postgres) as one example database, Vercel.
- **QoreChain tech used:** QoreSeal (ML-KEM-1024 + X25519), QoreSign (ML-DSA-87 hybrid signatures), the PQC key registry, the KEM key registry, Sign In With QoreChain, hybrid ML-DSA-87 transactions.

## Run It Locally

```sh
npm install
cp .env.example .env.local   # fill in your Supabase URL, service key and a long random SESSION_SECRET
npm run dev                  # http://localhost:3000
```

The tables are in [`supabase/migrations`](supabase/migrations). Every table has row-level security on and no public access; only the server writes, with the service key.

## Tests

```sh
npm test
```

Vitest, run on every push by GitHub Actions. The chain is faked at the network edge in unit tests; tests that need the database skip without `.env.local`. The full test plan, with results and evidence from live testnet runs, is in [docs/TESTS.md](docs/TESTS.md).

## Limits and Security

- **Testnet only, for now.** A testnet can be reset, and then old stamps can't be checked. Don't use it for production data yet.
- **Every save is a transaction:** a small test fee and a few seconds for a block.
- **Readers are fixed when you seal.** To add one, armor the row again.
- **Lost words mean lost data.** There's no recovery yet.
- **It catches changes, not deletes.** Your database can still delete a row.
- **Columns your database adds** (like `id` or `created_at`) aren't signed. Check a Row lists them. Use your own row key (`rowKey`) to tie a row to its place.
- **Anyone can name you as a reader.** Sealing a row to your address needs no yes from you, so in the demo someone else's row can show on your Two Shelves. It opens with their address as the signer. Check `opened.signer` before you trust a row.
- **"Newest" means newest from the same signer.** If someone else saves a new version under the same row key, the first signer's older version still opens as unchanged. Check `opened.signer`.
- This is a hackathon build. It had a hackathon review, not an audit. Get a proper audit before real data.

## Team

Built by [ervhint](https://github.com/ervhint), with Claude Code as the AI pair. How the AI was used, its mistakes and who caught them: [AI_USAGE.md](AI_USAGE.md).

## Credits

- [QoreSeal](https://www.npmjs.com/package/@qorechain/qoreseal) and [QoreSign](https://www.npmjs.com/package/@qorechain/qoresign) by QoreChain.
- The official QoreChain workshop example, [`workshop-3/01-qoreseal`](https://github.com/qorechain/build-before-qday/tree/main/workshop-3/01-qoreseal) (Apache-2.0).
- [@scure/bip39](https://github.com/paulmillr/scure-bip39) for the 24 words, [lucide](https://lucide.dev) icons.

## Licence

[Apache-2.0](LICENSE)
