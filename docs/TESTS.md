# Data Armor — Test Plan

This file is the test plan, written from the acceptance criteria (AC) in `docs/PLAN.md` §4, plus the non-functional items (NF) in §2 and the invariants (I) in §3. Results are filled in during the P6 unit reports and in P7. Every row has the same ID as in PLAN.md, and "Covers" points to the matching AC.

**Where tests run**
- `npm test` is Vitest, run on localhost against Supabase Staging and the `qorechain-diana` testnet.
- e2e tests run with Claude in Chrome on localhost, at 1440px and at 375px.
- GitHub Actions re-runs `npm test` on every push to `main`.

**Result key:** ✅ passed · ❌ failed · ⏭ skipped · blank = not run yet.

Testnet only (`qorechain-diana`). Never mainnet. Values that change per person or moment are written as {placeholders}.

## U0 — Skeleton and Tests

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-0.1 | AC-0.1 | unit | Run `npm test` on localhost | The Vitest suite runs and passes | | |
| T-0.2 | AC-0.2 | CI run | Push to `main`; open the GitHub Actions run | The same suite runs in one job, with npm caching and cancel-in-progress | | |
| T-0.3 | AC-0.3 | manual | Read `.env.example`; run `git check-ignore .env.local` | Every variable name is listed with no values; `.env.local` is ignored | | |
| T-0.4 | AC-0.4 | unit | Smoke test: seal a sample row with generated keys, then open it | The row comes back unchanged | | |
| T-0.5 | AC-0.5 | integration | Connect to Supabase with the server key | The test reaches Staging | | |

## U1 — Keys and Setup

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-1.1 | AC-1.1 | unit | Press Make 24 Words on Set Up; check network and storage | 24 valid words and {qorAddress} show; nothing is stored or sent | ✅ | `tests/keys.test.ts` (24 words, address, refuses bad lists); Chrome 30 Nov: 0 items in local/session storage |
| T-1.2 | AC-1.2 | e2e | Backup check asks for 3 words; enter one wrong, then all right | Wrong: "Word {checkPosition} doesn't match" shows and Continue is blocked. All right: step b opens | ✅ | `tests/keys.test.ts` (logic); Chrome 30 Nov: wrong word 10 flagged, right words opened step b |
| T-1.3 | AC-1.3 | e2e | Step b: press Check Balance with too little test QOR; press Copy Address and Open Faucet | Balance read from the chain; "Not enough test QOR" shows and Register stays off; Copy Address and Open Faucet work | ✅ | Chrome 30 Nov: new address showed "Balance: 0 QOR" and "Not enough test QOR", Continue off. Copy and faucet link not clicked |
| T-1.4 | AC-1.4 | e2e golden | With enough test QOR, press Register | Transaction 1 (ML-DSA-87 key) and transaction 2 (padlock) each go pending → confirmed with a hash link; on a failure, the reason and Try Again show | ✅ | Laras in Chrome, 30 Nov, address `qor1x23wd40rek3te2p4prum46re84gnf8fkfeqkcv`: tx 1 `86480DECB0F6…` (MsgRegisterPQCKeyV2, code 0, possession proven) and tx 2 `AE198C79E76D…` (MsgRegisterKEMKey, code 0, carries the ML-DSA-87 layer), both confirmed with links. Failure path not run live |
| T-1.5 | AC-1.5 | integration | After both confirm, save the signed card through the BFF; then send a card with a wrong signature | The card is checked against the chain and saved; the BFF refuses the wrong card | ✅ | `tests/cards.test.ts` with Staging: good card saved and served back; forged card and keyless address refused (chain faked at the network edge). Real chain: Laras's card saved after T-1.4 (Staging row, 30 Nov) |
| T-1.6 | AC-1.6 | e2e | Run Set Up again on a partly or fully registered address | Done steps are skipped; no transaction is sent twice | ✅ | Laras in Chrome, 30 Nov: reload → I Already Have Words → step 3 with every line "Already". Chain: the address still has exactly 2 txs (sequence 2) |

## U2 — Sign In With QoreChain

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-2.1 | AC-2.1 | e2e golden | Sign in with registered words | The browser signs the message, the BFF checks it and sets the session cookie, Fill a Row opens with {qorAddress} shown | ✅ | `tests/sign-in.test.ts` with Staging (BFF half): signed in, cookie is HttpOnly and holds the address. Laras in Chrome, 30 Nov: signed in with her words, Fill a Row opened with her address. Staging afterwards: 0 unused nonces (each one used once and deleted) |
| T-2.2 | AC-2.2 | unit | Sign in with a word not on the list, then with fewer or more than 24 words | An inline error shows; no request is sent | ✅ | `tests/sign-in.test.ts` (23, 25, a word off the list, wrong order); Chrome 30 Nov: "That's 23 words…" and "Word 24 isn't on the word list…" inline, no request in the network log |
| T-2.3 | AC-2.3 | e2e | Sign in with valid words that have no padlock on chain | "Padlock not registered" shows with a link to Set Up | ✅ | Chrome 30 Nov, throwaway words: "Padlock Not Registered" with a Set Up link; only chain reads and the card lookup ran, no sign-in request |
| T-2.4 | AC-2.4 | integration | Send the BFF a sign-in message that was already used, then one with a wrong nonce | Both are refused | ✅ | `tests/sign-in.test.ts` with Staging: the same message twice → 401, a nonce the BFF never gave out → 401, an address with no signing key → refused (chain faked at the network edge) |
| T-2.5 | AC-2.5 | e2e | Open a Try It page with no keys in memory (new visit, then a reload) | The visitor is sent to Sign In | ✅ | Chrome 30 Nov: new visit to `/try` and `/try/armor` → `/sign-in`, no console errors. Laras, 30 Nov: reload after a real sign-in → Sign In |

## U3 — Armor and Save

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-3.1 | AC-3.1 | unit | Open Fill a Row; tick no secret field; press Armor and Save | Readers show "You ({qorAddress})" plus an optional Add a Reader field; with no secret field ticked it is refused ("Can't Armor Yet") | ✅ | `tests/try.test.ts` (`rowProblem`: empty row, nothing ticked) and `tests/armor.test.ts` (`lockRow` refuses an empty secret list). Page view needs a real sign-in (Laras) |
| T-3.2 | AC-3.2 | unit | Add a reader address with no padlock, then one whose card fails the chain check | "{qorAddress} has no padlock yet" shows inline; they can't continue | ✅ | `tests/try.test.ts` (`readerCard`: no padlock on chain, a swapped card, no card at all, not an address; chain faked at the network edge) |
| T-3.3 | AC-3.3 | e2e golden | Fill the row, tick the secret fields, press Armor and Save | Lock → Sign → Stamp → Save run one by one, each with its line of code and status; then Two Shelves opens | ✅ | Laras in Chrome, 30 Nov: all four steps finished. Staging: row 6, owner `qor1x23wd40rek3te2p4prum46re84gnf8fkfeqkcv`, Name readable, Phone and Note empty (secret, inside a `qoreseal:` box), signature `ml-dsa-87-hybrid` |
| T-3.4 | AC-3.4 | unit | Armor a row for two readers; inspect the result | Each secret column sealed on its own with ML-KEM-1024 + X25519 to each reader's padlock from the chain; ML-DSA-87 signs every column (D-34) | ✅ (rerun for D-34, 30 Nov: each column opens for both readers; the signature breaks when a readable field changes or two sealed values are swapped) | `tests/armor.test.ts`: both readers open the box, only secret fields inside; hybrid signature verifies and breaks when a readable field changes; a reader with no padlock on chain is refused |
| T-3.5 | AC-3.5 | e2e, testnet | Armor and Save; look up the stamp transaction on testnet | One stamp transaction from the visitor's address, memo holds the fingerprint, confirmed, hash kept | ✅ | Testnet tx `CB0EFF04F0A9…` (block 11017103, code 0): MsgSend from Laras's address to itself, memo `data-armor:v1:33d13ddc…86b3` = row 6's fingerprint, carries the ML-DSA-87 layer, fee 0.024 QOR; hash kept in the row; saved 3 s after the stamp |
| T-3.6 | AC-3.6 | integration | After the stamp confirms, the BFF saves the row; inspect the request body and the `customers` row | Row saved in `customers`, owned by the session address; no plain secret value in the request or the row | ✅ | `tests/shelf.test.ts` with Staging: saved with owner = session address, secret columns null, no secret value in body or row; refused: no session, a plain secret value, a readable field changed, a stamp memo that isn't the fingerprint (stamp tx faked at the network edge) |
| T-3.7 | AC-3.7 | e2e | Make the stamp fail (not enough test QOR), then make the save fail | Stamp: the step shows failed with Get Test QOR and Try Again. Save: Try Again saves without stamping again | ✅ (logic) | `tests/retry.test.ts`, chain and BFF faked at the network edge: an unfunded address fails at Stamp, and Try Again keeps the locked, signed box and saves nothing; a failed save retries without any new transaction. Both tests caught a deliberate break (re-locking, re-stamping). Not run live: test QOR can't be moved off the faucet (Laras, 30 Nov) |

## U4 — Two Shelves and Open

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-4.1 | AC-4.1 | e2e | Open Two Shelves after a save; also check loading, empty and error states | Latest row from Supabase: readable fields, a locked bar per secret field, the fingerprint. States: loading, "Nothing saved yet", load error | ✅ | Laras + Claude in Chrome, 30 Nov: row 21 (Cora 2) on both shelves, Phone and Note as locked bars, same fingerprint `4d3e56b3…b539`. Empty state live with the second account (`qor1kayu7l…mk4qv9`): "Nothing Saved Yet" with Fill a Row and Open From File. Load error forced live (a fake failed `/api/shelf` in the page): "Couldn't Load the Shelves … You're still signed in, so just try again." with a Try Again button; after undoing the fake, Try Again loaded the shelf with no reload and no sign-out (the P4 text said "Reload the page", which would sign you out; fixed). 375px (simulated in the page): no sideways scroll. `tests/shelf.test.ts`: GET gives the latest row you can read, nothing to a non-reader, 401 without a session |
| T-4.2 | AC-4.2 | e2e | Press Download on Two Shelves | The same stored row saves as a `.json` file with the same fingerprint as Supabase | ✅ | Laras downloaded `customers-row-21.json`: `phone` and `note` hold `qoreseal:…`, `armor.v` 2, fingerprint `4d3e56b3…b539` = the Supabase row (read by Claude from the file) |
| T-4.3 | AC-4.3 | e2e golden | A reader opens the row from Supabase | Box opens in the browser; signature checked against the signer's key on chain; stamp memo matches; "Unchanged since {date}" with every field, the signer and the stamp link | ✅ | Laras + Claude in Chrome, 30 Nov: "Unchanged since Nov 30, 2026, 4:12 PM", Name, Phone and Note shown, signed by Laras's address, stamp tx `147E8C2F…DB5F7` linked; no console errors |
| T-4.4 | AC-4.4 | e2e | Pick the downloaded file with Open From File | The same result shows | ✅ | Claude in Chrome, 30 Nov: Open From File with `customers-row-21.json` → same "Unchanged" result. Live tamper: a copy with Name "Cora 3" → red "Changed after Nov 30, 2026, 4:12 PM", Phone and Note kept sealed |
| T-4.5 | AC-4.5 | e2e | Someone who is not a reader opens the file | "You're not a reader of this box" shows; the readable fields are still visible | ✅ | Claude in Chrome, 30 Nov: Laras's second account (`qor1kayu7l…mk4qv9`) opened the row 21 file: "Can't Open This Box", "You're Not a Reader of This Box", signed by Laras's first address, stamp shown, Name "Cora 2" visible, Phone and Note locked; no console errors. Also `tests/open.test.ts` (a stranger's keys → "not-reader") |
| T-4.6 | AC-4.6 | unit | Open copies where one part changed: a readable field, a sealed value (was "the box", D-34), the signature, the fingerprint (one test each) | Red flag "Changed after {date}" each time, with the changed field marked when known | ✅ | `tests/open.test.ts` (chain faked at the network edge): each of the four parts changed gives "changed" with the stamp's date and the check that caught it; a stamp memo that isn't the fingerprint gives "changed"; a non-armored row is an error, never a pass (I-3). The AC asks for the changed field "when known": from the row alone it never is (one signature covers all fields), so U4 names the check that failed; in U5 Act as Admin knows which letter it changed, so the field is marked there. Real testnet, 30 Nov: Staging row 6 opened with a stranger's keys passes every check ("not a reader"); with one letter of Name changed it gives "changed" |

## U5 — Second Reader and Act as Admin

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-5.1 | AC-5.1 | e2e, two windows | Lock a row for you and a second address; the second account signs in with its own words in another window and opens Two Shelves | It sees the box and opens it: "Unchanged since {date}", opened by `{qorAddress}` | ✅ | 30 Nov: row 45 locked for `qor1x23wd…feqkcv` and `qor1kayu7l…mk4qv9`. Laras signed in with the second account's words (same window, which forgets the first keys); Claude in Chrome moved to Two Shelves with Next's in-page router (no reload): row 45 shown, no Act as Admin (not the owner). Open From Supabase: "Unchanged since Nov 30, 2026, 10:29 PM", "Opened from Supabase by You (qor1kayu7l…mk4qv9)", Name, Phone and Note opened, signed by the first address; no console errors |
| T-5.2 | AC-5.2 | integration | Call Act as Admin on your own row, then on another owner's row | Own row: the BFF changes one letter. Another owner's row: refused, row untouched | ✅ | `tests/shelf.test.ts` (Staging, chain faked at the network edge): your row's Name "{customerName}" becomes "{custonerName}" (middle letter, one step on) with `admin_change` `{ field: "name", at: 6, was: "m" }` and nothing else changed; Undo gives back the exact stored row and `admin_change` null; with no readable letters a letter inside the sealed Phone changes (same length); another owner's row → 404 "You can only change rows you own.", row untouched; no session → 401 |
| T-5.3 | AC-5.3 | e2e golden | Press Act as Admin; open from Supabase; open the downloaded file | Two Shelves shows the change and Undo; Supabase opens with the red flag "Changed after {date}"; the file still shows "Unchanged" | ✅ | Laras signed in (`qor1x23wd…feqkcv`); Claude in Chrome did the rest, by clicks only, 30 Nov: row 45 armored for both accounts (Name "Dara U5" readable, Phone and Note sealed, stamp tx `AD7341F1…30D7`, block 11035626), Open From Supabase "Unchanged since Nov 30, 2026, 10:29 PM". Change One Letter: Supabase side "Dasa U5" with red border, wavy underline, "One letter was changed in Name after it was saved." and Undo the Change; file side still "Dara U5", same fingerprint. Open From Supabase: red "Changed after Nov 30, 2026, 10:29 PM", Name marked "One letter changed here", Phone and Note sealed, Open From File / Undo the Change / Back. Open From File (`customers-row-45.json`, rebuilt read only from Staging into gitignored `internal/`, same fingerprint and size as the page's Download link): "Unchanged", all three fields |
| T-5.4 | AC-5.4 | e2e | After the change, press Undo; open from Supabase | The letter comes back; opening shows "Unchanged" again | ✅ | Claude in Chrome, 30 Nov: Undo the Change on the red Open result → the row opened again by itself: "Unchanged since …", Name "Dara U5"; no console errors. Staging row 45 read only: `name` "Dara U5", `admin_change` null. Undo from Two Shelves is covered by `tests/shelf.test.ts` |
| T-5.5 | AC-5.5 | e2e | Open Two Shelves after saving a row | There is no "Open as Teammate" or "Open as a Stranger" button | ✅ | Claude in Chrome, 30 Nov, row 45: Two Shelves shows only Download File, Open From Supabase, Open From File and (owner only) Change One Letter |

## U6 — npm Package data-armor

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-6.1 | AC-6.1 | unit | Build the library; check its exports and types | `data-armor` exports `armorRow`, `openRow`, the 24-word helper and padlock registration, with types | ✅ | `tests/package.test.ts` builds `packages/data-armor` (tsc) and checks `dist/index.js` exports and `dist/index.d.ts` names: armorRow, openRow, makeWords, keysFromWords, wordsProblem, registerSigningKey, registerPadlock, signCard, checkCard, waitForTx (30 Nov) |
| T-6.2 | AC-6.2 | integration | Run `npm pack`; in a fresh scratch project install it and run `armorRow` → `openRow` on a sample row | The row comes back | ✅ | 1 Dec: `node packages/data-armor/try-packed.mjs`: tarball (14 files with README) installed in a temp project; `tsc` on the consumer file clean; new in-memory keys `qor14gg05r…ht9u3` funded by Laras from the faucet; signing key and padlock registered; `armorRow` stamp tx `4F3E5015…4E43` (2026-12-01T02:43:59Z), phone stored as `qoreseal:…`; `openRow` → "unchanged", all three fields back |
| T-6.3 | AC-6.3 | manual | Read the package README | It has install, a short example, honest limits and credits (QoreSeal, QoreSign, the official workshop example) | ✅ | 1 Dec: Laras read it ("everything looks good for me") after a rewrite in a plain developer voice and the "Testnet only, for now" swap. `packages/data-armor/README.md`, in the tarball (`npm pack --dry-run`: 15 files) |
| T-6.4 | AC-6.4 | manual | Laras says yes; publish to npm with Laras's npm account | The package is on npm; nothing was published before the yes | | |

## U7 — Check a Row and Builder Docs

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-7.1 | AC-7.2 | unit | `openRow` on an armored row with no keys | Signature, fingerprint and stamp checked; "unchanged" or "changed" as for a reader; sealed values not opened | ✅ | 1 Dec: `tests/open.test.ts` (chain faked at the network edge): `openRow(row)` with no keys → "unchanged" with only the readable field and the stamp; a changed readable field → "changed" with the signature check named. Failed first (red: "not-reader"), then passed |
| T-7.2 | AC-7.1, AC-7.2 | e2e | On Check a Row, paste a downloaded row file, then one with a letter changed; once signed out, once signed in as a reader | Unchanged with sealed/readable columns, signer, stamp; then Changed with the check; signed in, sealed values open; no request to our server | ✅ | 1 Dec, Claude in Chrome. Signed in (Laras typed account 1's words; Claude did the rest, no reload): Two Shelves → Download File `customers-row-62.json` → header link Check a Row → Upload a Row File → "Unchanged since Nov 30, 2026, 11:41 PM", "Signed in as qor1x23wd…feqkcv", Sealed Columns phone and note opened (values shown), Readable Columns name; network log on Check: only 2 GETs to `api-testnet.qore.host` (stamp tx, signer's key), none to localhost; no console errors. Open From Database (Open page, now using `OpenedField` + `StampLine`) → Unchanged, Name, Phone, Note shown. Signed out, `/check` at 1366px: Staging row 62 copied whole from the database (with `id`, `owner`, `readers`, `created_at`, `admin_change`) → "Unchanged since Nov 30, 2026, 11:41 PM", Sealed Columns phone and note (locked), Readable Columns name, signed by `qor1x23wd…feqkcv`, stamp `9C4A959A…B819`, plus "Not covered by the signature: id, owner, readers, created_at, admin_change". Name changed one letter → red "Changed after Nov 30, 2026, 11:41 PM", "The signature doesn't match…". Upload a Row File with the same row → same Unchanged. Network log during Check: only 2 GETs to `api-testnet.qore.host` (stamp tx, signer's key), none to localhost. No console errors. 375px (page in a 375px frame): no sideways scroll |
| T-7.3 | AC-7.3 | e2e | Paste a plain row (no `armor`), then text that isn't JSON | "Not protected" with the reason; never Unchanged | ✅ | 1 Dec: `tests/check.test.ts` (not JSON, not one row, no armor, wrong armor format, armor text that isn't JSON; a one-row list and an armor kept as text still check). Chrome, `/check`: a plain row → "Not Protected: This row has no armor column, so it was never armored…"; `id,email` text → "Not Protected: This isn't JSON…"; empty box → field error "Paste a row first, or upload a row file." |
| T-7.4 | AC-7.4 | manual | Read the package README and the repo README | Secret columns in code, `armorRow` before every save, `openRow`, the three checks, a generic example | ✅ | Laras, 1 Dec: "both readme is ok" (README.md and packages/data-armor/README.md; both list four checks, the 4th is the Check a Row page) |

## Non-Functional and Invariants

| ID | Covers | Type | Steps (short) | Expected | Result | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| T-NF-1 | NF-1 | e2e | Walk the golden path at 1440px and at 375px; check for sideways scroll on every page | The golden path works at both widths; no sideways scroll | | |
| T-NF-2 | NF-2 | integration | Armor and Save a row; read every BFF request body and the stored Supabase row; search for the plain secret values | No request and no row holds a plain secret value | | |
| T-NF-3 | NF-3 | e2e | After sign-in, check localStorage, sessionStorage, cookies, console logs and request bodies for the 24 words or private keys; then reload | None found; after a reload the visitor must sign in again | | |
| T-NF-4 | NF-4 | e2e | Armor and open a row; read the browser network requests | Padlocks, ML-DSA keys and stamps are fetched from the chain by the browser; signed cards are checked against the chain each time they are used | | |
| T-NF-5 | NF-5 | unit | Time lock + sign of the example row on a laptop; time Armor and Save with the confirmed stamp on testnet | Lock + sign under 1 s; Armor and Save at most 20 s | | |
| T-NF-6 | NF-6 | unit | Check that the chain id `qorechain-diana` is fixed in the code; try any other chain id | The other chain id is refused | | |
| T-NF-7 | NF-7 | integration | List the Supabase tables: RLS state and policies; search the client code for the service key; try a read and write with the anon key | RLS on for every table, no anon policies; anon access is denied; the service key appears only in server code | | |
| T-NF-8 | NF-8 | manual | Run Lighthouse mobile on Home (4G, mid-range phone setting) | Home loads in under 2 s | | |
| T-I-1 | I-1 | integration | After Armor and Save, query the `customers` row and search for plain secret values | Supabase holds no plain secret field; secret columns are empty | | |
| T-I-2 | I-2 | integration | For every saved row, look up the stamp transaction on testnet | Each row has a confirmed stamp sent by the row's signer, with a memo equal to the row's fingerprint | | |
| T-I-3 | I-3 | unit | Open a good row, then copies with a bad signature, a changed readable field, and a missing or wrong stamp | "Unchanged" only when the signature, the field binding and the stamp all check out; anything else is "Changed" or a clear error, never a silent pass | | |
| T-I-4 | I-4 | e2e | Same checks as T-NF-3, plus a look at server logs and the Supabase rows | The 24 words and private keys exist only in browser memory | | |
| T-I-5 | I-5 | integration | Lock with a padlock that is not on the chain; use a card whose signature does not match the chain | Locking refuses a padlock not read from the chain; a card that fails the chain check is refused | | |

## Golden Path

The e2e golden tests, in the order of the golden path (PLAN §1, steps 1–7). Run at 1440px, then repeat at 375px.

1. **Sign In and Set Up** (step 1): open Try It, make 24 words, get test QOR, press Register, then sign in. T-1.4, then T-2.1.
2. **Fill a Row** (step 2): fill Name, Phone and Note, tick the secret fields, check the readers. Covered inside T-3.3.
3. **Armor and Save** (step 3): press Armor and Save and watch Lock → Sign → Stamp → Save. T-3.3.
4. **Two Shelves** (step 4): see the Supabase row and the downloaded file with the same fingerprint. Covered by T-3.3 (Two Shelves opens); details in T-4.1 and T-4.2.
5. **Open** (step 5): open from Supabase and see "Unchanged since {date}". T-4.3. A second reader opens it too: T-5.1.
6. **Act as Admin** (step 6): change one letter in the Supabase row. T-5.3.
7. **Open Again** (step 7): the red flag "Changed after {date}" shows; the file still shows "Unchanged". T-5.3 (the wow moment).
