# Data Armor — plan

## 1. Context and golden path (P1, G1 passed 30 Nov 2026, 11:10 WIB)

*Laras at G1: the golden path "seems alright … maybe I could see and judge later when the app is built", and the Must list is right.*

**Problem.** Apps keep their users' data in storage run by someone else: Supabase, Firebase, S3, a file server. Anyone who gets into that storage can read it: a breach, a leaked service key, an insider. Traffic and copies recorded today can be opened after Q-Day ("record now, open later"). And an admin can quietly change a row, and nobody notices.

**User.** App builders (developers) who store their users' data and want it safe today and after Q-Day, without changing their database.

**What Data Armor is.** A library with two functions.
- `armorRow(row, { secret, readers })`: the builder names the secret fields of a row. Data Armor packs them into one box, locked on the user's device with ML-KEM-1024 + X25519 (QoreSeal) to each reader's padlock from the chain's public phone book. It signs the box with ML-DSA-87 (QoreSign), ties the readable fields to the box, and stamps the box's fingerprint on QoreChain. The storage gets the readable fields plus one locked box.
- `openRow(stored, keys)`: opens the box on the reader's device and checks the signature and the stamp. Result: "Unchanged since {date}" or a red flag, "Changed after {date}".
- Builders bring their own keys (a 24-word helper is included). Works with any storage, because the builder saves and loads the rows with their own code.
- Plus a **Try It** page at data-armor.vercel.app, where builders watch it work, code included.

**Differentiator.** Of the 266 fest projects (read 30 Nov), none is a tool for builders that armors a row before it reaches any storage. About 20 apps built this step by hand for their own use. Outside the fest, post-quantum libraries only lock, and DataArmor® (EAGLYS) locks on the server, which sees the plain data first. **Data Armor locks, signs and stamps on the user's device, in one call, for any storage.**

**Golden path (60–90 s demo):**
1. Open data-armor.vercel.app → **Try It** and Sign In With QoreChain with your keys. The first time, you make 24 secret words, get test QOR from the faucet, and register your padlock and signed card (2 transactions).
2. Fill in the example **Customers** row (Name, Phone, Note), tick the secret fields, and pick the readers: you, plus anyone you add by their address (D-23).
3. Press **Armor and Save**. Lock → Sign → Stamp → Save run one by one, each with its line of code beside it.
4. See what each shelf holds: the Supabase row (readable fields plus one locked box) and the same box downloaded as a file, with the same fingerprint.
5. Open it from Supabase and from the file: "Unchanged since {date}", signature checked, stamp linked on the explorer. A second reader opens it too, signed in with their own account (in the video: a second window).
6. **Act as Admin:** change one letter in the Supabase row.
7. Open it again: a red flag, "Changed after {date}". **(the wow moment)**

**How it maps to the judging** (same five criteria for every category; FAQ, 30 Nov):

| Criterion | Weight | How Data Armor earns it |
| --- | --- | --- |
| Works as described | 25% | Live Try It page; every golden path step is real on testnet; automated tests |
| QoreChain tech usage, verified in the repo and on chain | 25% | QoreSeal ML-KEM-1024 to padlocks in the on-chain registry, signed cards, QoreSign ML-DSA-87 signatures and Sign In With QoreChain, stamps on chain |
| Post-quantum correctness and security | 20% | Hybrid lock on the user's device only, readable fields bound to the box, signature and stamp checked on opening, honest limits in the README |
| Originality | 15% | The only builder's tool among 266 projects; lock + sign + stamp in one call; any storage |
| Clarity, UX and documentation | 15% | Try It page with the code beside each step, README, `npm install data-armor` |
| Best AI-Native Build (special award) | — | `AI_USAGE.md`, written from `internal/ai-usage-notes.md` (one entry per chat) |

Encrypted Apps "main requirements" (prizes page, 30 Nov) and where we show them: ML-KEM-1024 encryption (step 3) · registered recipient keys (step 1, padlocks) · ML-DSA key binding (step 1, signed cards; checked again in step 3) · client-side encryption and decryption (steps 3 and 5).

**Scope (MoSCoW):**
- **Must:**
  - The library `data-armor`: `armorRow` and `openRow` (lock, sign, tie the readable fields, stamp, check); padlocks fetched straight from the chain; signed card check; 24-word key helper; padlock registration.
  - The Try It page: Sign In With QoreChain; the example Customers row with secret-field ticks; readers: you plus optional added addresses (D-23); the four steps with code; save to Supabase; download as a file; open both; Act as Admin; the red flag.
  - Check a Row page (D-38): a builder pastes or uploads one row from their own database and sees if it's protected, in the browser.
  - Docs that say plainly: the builder picks the secret columns in code, and calls `armorRow` before every save (nothing seals on its own) (D-38).
  - Submission: public repo with a licence, README, video of 3 minutes or less, testnet addresses, `AI_USAGE.md`, the npm package `data-armor` (published with Laras's yes).
- **Should:** a thin Supabase helper; a stranger who tries to open and is refused; the builder pays users' fees with a fee grant (check that QoreChain supports it first); a recovery reader.
- **Could:** builders add their own fields on the Try It page. (Opening a row someone uploads became the Check a Row Must, D-38.)
- **Won't (this fest):** Quantum Notary for existing databases (shape B); search inside boxes; Firebase or S3 plugs; one box per field; re-locking old boxes when a reader is removed; mainnet.

**Real vs acted in the demo.** Real on testnet: keys, padlocks, signed cards, sign-in, locking and opening in the browser, stamps, Supabase rows, the file, the admin change (demo data only), the second reader (a real second account, D-23). Acted: the "dishonest admin" is us pressing a button on our own demo database.

**Network.** Testnet `qorechain-diana` only. The fest asks for "the testnet addresses it uses" (https://build.qorechain.io/prizes, read 30 Nov), and Laras's standing rule is never mainnet.

**Open questions:** see §6.

## 2. Non-functional (P5)

- **NF-1** The golden path works at 1440px and 375px, with no sideways scroll.
- **NF-2** Plain secret field values never leave the browser: no request to our BFF and no Supabase row holds one.
- **NF-3** The 24 words and private keys live only in browser memory: never in localStorage, cookies, logs or requests. A page reload means signing in again.
- **NF-4** Padlocks (KEM keys), ML-DSA keys and stamps are read straight from the chain in the browser (D-17). Signed cards are checked against the chain every time they're used.
- **NF-5** Lock + sign of the example row takes under 1 s on a laptop. Armor and Save, including the stamp being confirmed, finishes in 20 s or less on testnet.
- **NF-6** Testnet only: chain id `qorechain-diana` is fixed in the code, and any other chain id is refused.
- **NF-7** RLS is on for every table, with no anon policies. The Supabase service key is used only on the server.
- **NF-8** Home loads in under 2 s on a mid-range phone on 4G (Lighthouse mobile).

## 3. Data and chain (P5; the ER diagram and RLS details come in P6 architecture)

**Supabase tables** (written only by the BFF with the service key; RLS on, no anon access; D-26):
- `cards`: `address` (key), `card` (the signed recipient card, JSON), `created_at`. The BFF saves a card only after checking its signature against the chain keys (D-27). Anyone can read cards through the BFF.
- `customers`: `id`, `owner` (qor address), `readers` (list of qor addresses), `name`, `phone`, `note` (plain when readable; a secret column holds its own sealed value `qoreseal:…`, D-34), `armor` (JSON: version, secret and readable field names, readers, signature, signer, fingerprint, stamp tx hash), `admin_change` (JSON `{ field, at, was }` while Act as Admin's letter is changed, else null, D-35), `created_at`.
- No sessions table: the session is a signed httpOnly cookie that holds only the address and an expiry (D-25).
- `sign_in_nonces`: `nonce` (key), `created_at`. The BFF adds one per sign-in and deletes it when it's used, so a sign-in message works once, within 5 minutes (D-32).

**On chain (QoreChain's, not ours):** the PQC key registry (ML-DSA-87 keys), the KEM key registry (padlocks), and stamp transactions (D-24). No smart contracts.

**Asset flows.** Faucet → user: test QOR (100 per 24 h per address). The user pays the fees: 2 registration transactions once, then 1 stamp transaction per save (a send of the smallest amount to themselves, with the fingerprint in the memo). No QOR ever goes to Data Armor. Should: a builder's fee grant pays users' fees.

**Permissions.** No contracts and no admin keys on chain. Only an account's owner can register or change its keys. Our server's Supabase service key can change any row: that's exactly the "dishonest admin" the stamp catches. Act as Admin works only on the signed-in person's own row.

**Invariants** (must always hold):
- **I-1** Supabase never holds a plain secret field.
- **I-2** Every saved row has a confirmed stamp transaction, sent by the row's signer, whose memo equals the row's fingerprint.
- **I-3** `openRow` says "Unchanged" only when the signature, the binding of the readable fields and the stamp all check out. Anything else is "Changed" or a clear error, never a silent pass.
- **I-4** The 24 words and private keys exist only in browser memory (NF-3).
- **I-5** Every padlock used to lock comes from the chain, and every signed card is checked against the chain.

**Transaction states** (register ML-DSA key, register padlock, stamp): signing → pending (sent, waiting for a block) → confirmed (hash + link) or failed (reason: not enough test QOR, already registered, network error) → Try Again.

## 4. Build phases and units (P5)

Split with `to-tickets` (kept here, not in separate files, so there is one plan). Laras picked 7 units (D-22). Order: U0 → U1 → U2 → U3 → U4 → U5 → U6, then Shoulds. Total estimate about 17.5 h.

| Build phase | Units | What you can test at the end |
| --- | --- | --- |
| A. Setup | U0 | `npm test` runs locally and on GitHub |
| B. Your keys | U1, U2 | Make an account on testnet and sign in |
| C. Armor and open | U3, U4 | Golden path steps 1–5 |
| D. Wow and ship | U5, U6 | Steps 6–7 (red flag), a second reader, the npm package |

### U0 — Skeleton and tests  (Must · setup)
Covers: — Screens: — Depends on: Supabase Staging ref from Laras · Est: 1.5 h
Acceptance (Given/When/Then):
- AC-0.1 Given the repo, when `npm test` runs on localhost, then the Vitest suite runs and passes.
- AC-0.2 Given a push to `main`, when GitHub Actions runs, then the same suite runs in one job with npm caching and cancel-in-progress.
- AC-0.3 Given `.env.example`, then it lists every variable name and no values; real keys sit only in the gitignored `.env.local`.
- AC-0.4 Given `@qorechain/qoreseal` and `@qorechain/qoresign` are installed, when a smoke test seals and opens a sample row with generated keys, then it gets the row back.
- AC-0.5 Given the Supabase Staging keys, when a test connects with the server key, then it reaches Staging.
Tests: T-0.1 (unit), T-0.2 (CI run), T-0.3 (manual), T-0.4 (unit), T-0.5 (integration)

### U1 — Keys and setup: 24 words, backup check, test QOR, padlock, signed card  (Must · demo-critical)
Covers: US-04, US-05, US-11 · Screens: S-03 · Depends on: U0 · Est: 4 h
- AC-1.1 Given a new visitor on Set Up, when they press Make 24 Words, then 24 valid words and their `{qorAddress}` show, and nothing is stored or sent.
- AC-1.2 Given the backup check asks for 3 words, when one is wrong, then "Word {checkPosition} doesn't match" shows and they can't continue; when all are right, they go to step b.
- AC-1.3 Given step b, when they press Check Balance, then the balance is read from the chain; below the needed amount, "Not enough test QOR" shows and Register stays off. Copy Address and Open Faucet work.
- AC-1.4 Given enough test QOR, when they press Register, then transaction 1 (ML-DSA-87 key with proof of possession) and transaction 2 (padlock, hybrid signed) each go pending → confirmed with a hash link, or failed with the reason and Try Again.
- AC-1.5 Given both transactions are confirmed, then the signed card is made, checked against the chain and saved through the BFF; the BFF refuses a card whose signature doesn't match the chain.
- AC-1.6 Given an address that is already partly or fully registered, when Set Up runs again, then done steps are skipped, not sent twice.
Tests: T-1.1 (unit), T-1.2 (e2e), T-1.3 (e2e), T-1.4 (e2e golden, testnet), T-1.5 (integration), T-1.6 (e2e)

### U2 — Sign In With QoreChain  (Must · demo-critical)
Covers: US-10 · Screens: S-02 · Depends on: U1 · Est: 2 h
- AC-2.1 Given registered words, when the visitor signs in, then the browser signs a Sign In With QoreChain message, the BFF checks it against the chain and sets the session cookie, and Fill a Row opens with `{qorAddress}` shown.
- AC-2.2 Given a word not on the list or not 24 words, when they sign in, then an inline error shows and nothing is sent.
- AC-2.3 Given valid words with no padlock on chain, when they sign in, then "Padlock not registered" shows with a link to Set Up.
- AC-2.4 Given a sign-in message that was already used or has the wrong nonce, when it reaches the BFF, then it is refused.
- AC-2.5 Given no keys in memory (new visit or reload), when a Try It page opens, then it sends the visitor to Sign In.
Tests: T-2.1 (e2e golden), T-2.2 (unit), T-2.3 (e2e), T-2.4 (integration), T-2.5 (e2e)

### U3 — Armor and Save  (Must · demo-critical)
Covers: US-01, US-03, US-12, US-13, US-14 · Screens: S-04, S-05 · Depends on: U2 · Est: 3.5 h
- AC-3.1 Given Fill a Row, then readers show "You ({qorAddress})" always plus an optional Add a Reader address field (replaces the fixed Teammate tick, D-23); with no secret field ticked, Armor and Save is refused ("Can't Armor Yet").
- AC-3.2 Given an added address with no padlock or a card that fails the chain check, then "{qorAddress} has no padlock yet" shows inline and they can't continue.
- AC-3.3 Given a filled row, when they press Armor and Save, then Lock → Sign → Stamp → Save run one by one, each with its line of code and its status, then Two Shelves opens.
- AC-3.4 Given the readers, then each secret field is sealed in its own column with ML-KEM-1024 + X25519 to each reader's padlock read from the chain, and ML-DSA-87 signs every column, readable and sealed, together (D-34; was one box per row, D-33).
- AC-3.5 Given the signed box, then one stamp transaction from the visitor's address carries the fingerprint in its memo, is confirmed on testnet, and its hash is kept.
- AC-3.6 Given the stamp is confirmed, then the BFF saves the row in `customers`, owned by the session address; the request and the row hold no plain secret value.
- AC-3.7 Given the stamp fails (e.g. not enough test QOR), then that step shows failed with Get Test QOR and Try Again; given the save fails, Try Again saves without stamping again.
Tests: T-3.1 (unit), T-3.2 (unit), T-3.3 (e2e golden), T-3.4 (unit), T-3.5 (e2e, testnet), T-3.6 (integration), T-3.7 (e2e)

### U4 — Two Shelves and Open  (Must · demo-critical)
Covers: US-02, US-15, US-16, US-22 (Should, comes free here) · Screens: S-06, S-07 · Depends on: U3 · Est: 3.5 h
- AC-4.1 Given a saved row, when Two Shelves opens, then it shows the latest row you own or can read, from Supabase: readable fields, a locked bar per secret field, the fingerprint; with loading, "Nothing saved yet" and load-error states.
- AC-4.2 Given Two Shelves, when they press Download, then the same stored row saves as a `.json` file with the same fingerprint as Supabase.
- AC-4.3 Given a reader opens from Supabase, then the box opens in the browser, the signature is checked against the signer's key on chain, the stamp transaction's memo matches, and "Unchanged since {date}" shows with every field, the signer and the stamp link.
- AC-4.4 Given the downloaded file, when they pick it with Open From File, then the same result shows.
- AC-4.5 Given someone who is not a reader opens a file, then "You're not a reader of this box" shows, and the readable fields are still visible (replaces "Open as a Stranger").
- AC-4.6 Given a copy where a readable field, the box, the signature or the fingerprint changed, when it is opened, then the red flag "Changed after {date}" shows, with the changed field marked when known.
Tests: T-4.1 (e2e), T-4.2 (e2e), T-4.3 (e2e golden), T-4.4 (e2e), T-4.5 (e2e), T-4.6 (unit, each part tampered)

### U5 — Second reader and Act as Admin  (Must · demo-critical, the wow moment)
Covers: US-17, US-20, US-21 · Screens: S-06, S-07 · Depends on: U4 · Est: 1.5 h
- AC-5.1 Given a box locked for you and a second address, when that second account signs in (own words, other window or device), then it sees the box on Two Shelves and opens it: "Unchanged since {date}", opened by `{qorAddress}`.
- AC-5.2 Given your own saved row, when you press Act as Admin, then the BFF changes one letter in that Supabase row (only rows you own), and Two Shelves shows the change and Undo.
- AC-5.3 Given the changed row, when you open from Supabase, then the red flag "Changed after {date}" shows; opening the downloaded file still shows "Unchanged".
- AC-5.4 Given the change, when you press Undo, then the letter comes back and opening shows "Unchanged" again.
- AC-5.5 "Open as Teammate" is gone from Two Shelves (D-23).
Tests: T-5.1 (e2e, two windows), T-5.2 (integration, can't touch another owner's row), T-5.3 (e2e golden), T-5.4 (e2e), T-5.5 (e2e)

### U6 — npm package `data-armor`  (Must · submission)
Covers: US-06 · Screens: S-01 · Depends on: U4 · Est: 1.5 h
- AC-6.1 Given the library, when it builds, then the package `data-armor` exports `armorRow`, `openRow`, the 24-word helper and padlock registration, with types.
- AC-6.2 Given the packed package (`npm pack`), when a fresh scratch project installs it and runs `armorRow` → `openRow` on a sample row, then it gets the row back.
- AC-6.3 The package README has install, a short example, honest limits and credits (QoreSeal, QoreSign, the official workshop example).
- AC-6.4 It is published to npm only after Laras's yes, with Laras's npm account.
Tests: T-6.1 (unit), T-6.2 (integration), T-6.3 (manual), T-6.4 (manual)

### U7 — Check a Row and builder docs  (Must · D-38)
Covers: US-06 · Depends on: U4, U6 · Est: 2 h
- AC-7.1 Given one row copied from any database (pasted JSON or an uploaded `.json` file), when the builder presses Check, then the page runs `openRow` in the browser and shows Unchanged or Changed (with the check that failed), which columns are sealed and which are readable, the signer and the stamp (time and link). Nothing is sent to our server or saved.
- AC-7.2 Given no sign-in, when a row is checked, then the signature, fingerprint and stamp are still checked; sealed values stay sealed. Signed in as a reader, the sealed values open too.
- AC-7.3 Given a row that isn't armored (no `armor`, or not JSON), when it is checked, then the page says plainly it is not protected and why; never "Unchanged".
- AC-7.4 The package README and the repo README (the site's Docs link) say: the builder picks the secret columns in code; calls `armorRow` before every save, at the spot where they save (nothing seals on its own); reads with `openRow`; and the three ways to check data is protected (the database shows `qoreseal:…` and an `armor` column, `openRow` says Unchanged, the stamp on chain, or the Check a Row page). The example is generic, not only Customers.
Tests: T-7.1 (unit), T-7.2 (e2e), T-7.3 (e2e), T-7.4 (manual)

### Shoulds (only if time allows, in this order)
- Fee grant: the builder pays users' fees (the testnet answers fee-grant queries, checked 30 Nov; a real grant isn't tested yet).
- Supabase helper (US-07).
- Recovery reader (US-09).

## 5. Decisions log

| ID | Date | Decision | Why |
| --- | --- | --- | --- |
| D-01 | 30 Nov | Category Encrypted Apps | Laras: "i will go for the bigger ones" |
| D-02 | 30 Nov | For app builders: lock users' data on the device before it's saved | Laras confirmed "for app builder" |
| D-03 | 30 Nov | Keep the name Data Armor | Laras: "it's our product"; EAGLYS's DataArmor® noted in the brief |
| D-04 | 30 Nov | Lock + sign + stamp in one step | Q2 |
| D-05 | 30 Nov | The library plus one demo page; same box on two shelves (Supabase and a file) | Q3; shows "any storage" without many plugs |
| D-06 | 30 Nov | The demo is a Try It page for builders, armoring a database row | Q5 plus Laras's "database row" |
| D-07 | 30 Nov | Wow moment: Act as Admin changes one letter, opening shows a red flag | Q6, Q11 (real change on demo data) |
| D-08 | 30 Nov | Builders bring their own keys; a 24-word helper ships with it | Q7 |
| D-09 | 30 Nov | Each user pays their own test fees (faucet) | Q8; fee grant is a Should |
| D-10 | 30 Nov | A row's secret fields go into one box; the readable fields are tied to it | Q9; small size, database can still sort, every change is caught |
| D-11 | 30 Nov | Two people in the demo: you and a teammate (demo account) | Q10; shows padlocks and signed cards between people. **Replaced by D-23** |
| D-12 | 30 Nov | Publish on npm as `data-armor` at the end, with Laras's yes | Q12 |
| D-13 | 30 Nov | Sign In With QoreChain on the Try It page | Q13 (Laras chose it over no sign-in); it also fixes the "login" weak spot in the brief |
| D-14 | 30 Nov | Two plain functions, `armorRow` and `openRow`; the Supabase helper is a Should | Q14 |
| D-15 | 30 Nov | Try It uses a fixed example table (Customers: Name, Phone, Note); the library itself takes any row and any fields | Q15, Laras: "it's for example right? but for the app itself, should be flexible" |
| D-16 | 30 Nov | Stamp on every save, with the four steps shown live | Q16 |
| D-17 | 30 Nov | Chain calls go straight from the browser, no server in between | Tested 30 Nov; FAQ: since 28 Nov the endpoints allow browser calls |
| D-18 | 30 Nov | Testnet only | Fest asks for testnet addresses; Laras's rule |
| D-19 | 30 Nov | Licence Apache-2.0 | Laras at G1 |
| D-20 | 30 Nov | Try It is separate pages (S-04 `/try`, S-05 `/try/armor`, S-06 `/try/shelves`, S-07 `/try/open`), not one page with panels | Laras: "Separate pages" (the P3c research had suggested one page; Laras chose otherwise) |
| D-21 | 30 Nov | Built from scratch: no code copied from other projects; Sign In With QoreChain and padlock registration are written fresh in P6 | Laras: "we create from fresh" |
| D-22 | 30 Nov | 7 build units (U0–U6) | Laras merged Claude's 9 into 7: keys + setup in one unit, shelves + open in one unit |
| D-23 | 30 Nov | No demo teammate account. Readers are the signed-in person (always) plus any addresses they add. A second reader is a real second account that signs in on its own. "Open as Teammate" is removed. Replaces D-11 | Laras: register the teammate like any user, as in the real world; anyone can try everything alone |
| D-24 | 30 Nov | The stamp is a send of the smallest amount to yourself, with `data-armor:v1:{fingerprint}` in the memo | Claude's pick: QoreChain has no stamp call; the memo and block time can be read back from the chain |
| D-25 | 30 Nov | Sign-in: the browser signs a Sign In With QoreChain message, the BFF checks it against the chain and sets an httpOnly cookie with only the address; keys stay in browser memory | Rule 13 (BFF) and NF-3; QoreSign ships sign-in checking |
| D-26 | 30 Nov | Supabase is written only by the BFF with the service key; RLS on, no anon policies | Rule 13; the session is ours, not Supabase Auth |
| D-27 | 30 Nov | Signed cards are stored in Supabase through the BFF and checked against the chain when saved and when used | A card (about 6.7 KB) is too big for the chain; the chain check means a hacked server can't swap one |
| D-28 | 30 Nov | Faucet: https://dashboard.qorechain.io/faucet. Transaction links go to the REST tx URL until a testnet explorer is found | Faucet from the brief; no public explorer found in P3c |
| D-29 | 30 Nov | P7: set the Vercel server region to Seoul (`icn1`) before the first deploy. Supabase Staging is in Singapore (`ap-southeast-1`), Prod in Seoul (`ap-northeast-2`) | Supabase picked the cities; the live site's server should sit next to Prod; Laras: "you need to write it ya, so none of us will forget" |
| D-30 | 30 Nov | Keys use the Ethereum-style key type (`eth_secp256k1`, path m/44'/60'/0'/0/0), not the Cosmos one | Claude's pick in U1: 92 of the last 100 key registrations on testnet use it, as QoreChain wallets do, so the same 24 words give the same address there; both types work on chain |
| D-32 | 30 Nov | Sign-in nonces live in a small Supabase table (`sign_in_nonces`) and are deleted when used, instead of a signed nonce cookie | Claude's pick in U2, confirmed by Laras ("Yes, commit and push"): a cookie can't tell that a message was already used (AC-2.4); the table can. Session secret `SESSION_SECRET` in `.env.local` (Vercel needs it in P7) |
| D-33 | 30 Nov | The stored row is the readable fields plus `armor`: `{ v, secret, readable, readers, box, signer, signature, fingerprint, stamp }`. The signature covers the box, the readers and the readable fields' names and values; the fingerprint is SHA-256 of that text plus the signer and both signatures; the stamp memo is `data-armor:v1:{fingerprint}`. The BFF saves only a row whose fingerprint it can rebuild and whose stamp tx (sent by the signer) carries it | Claude's pick in U3, confirmed by Laras ("i'll follow whatever best from you"): any change to a readable field, the box, the signature or the fingerprint shows up when opening (AC-4.6); the BFF check keeps I-1 and I-2 true in the database |
| D-34 | 30 Nov | Each secret column holds its own sealed value (`qoreseal:…`, one QoreSeal envelope per column, to every reader). `armor` keeps `{ v: 2, secret, readable, readers, signer, signature, fingerprint, stamp }`, with no box. The signature and fingerprint cover every column's name and stored value; the memo is `data-armor:v2:{fingerprint}`. The BFF refuses a secret column that isn't a sealed value. Replaces the one-box part of D-33; v1 rows (Staging row 6) no longer open | Laras (option A): "as the dev, i will decide which column should be encrypted … put all the encrypted data into one is a bit uncommon". Column-level encryption is what developers know (AWS Database Encryption SDK, MongoDB field-level encryption). Cost: about 1.6 KB of ML-KEM material per sealed column per reader. Upgrade if size matters: one sealed key per row and AES-256-GCM per column (envelope encryption) |
| D-31 | 30 Nov | Set Up has "I Already Have Words", so someone whose words are already made can finish the steps not done yet (AC-1.6); Set Up shows 3 lines: Register Signing Key (tx 1), Register Padlock (tx 2), Save Signed Card | Claude's pick in U1, to be confirmed by Laras: keys live only in memory, so a reload or a failed step otherwise means new words |
| D-36 | 30 Nov | Try It never names Supabase to the visitor: "Database Row", "Open From Database", "Opened from the database", errors "The database didn't…", the Save step's code `await db.insert("customers", stored)`, Home "before it reaches your database, a file or any other storage". The URL is `/try/open?from=database`. Our demo server still uses Supabase (Staging, Prod) | Laras: "our dev not only use supabase … change it all". Data Armor works with any storage |
| D-37 | 30 Nov | Two Shelves: on wide screens (lg and up) Open From Database and Open From File sit to the right of the intro, so the next step shows without scrolling; on phones the order stays intro, shelves, Open buttons, Act as Admin. While Act as Admin's letter is changed, the intro says "The fingerprints still match, but one letter in the database row changed. Open it to see if Data Armor notices." | Laras pointed at the empty space beside the intro and picked A (move the buttons there) over a wider text or no change |
| D-38 | 1 Dec | New Must U7: a Check a Row page (paste or upload one row, `openRow` in the browser, no save) plus builder docs: secret columns are picked in code, `armorRow` is called before every save, and three ways to check data is protected | Laras asked where a builder sets the secret columns, where data gets sealed on insert, and where a builder can be sure the data is protected; none had a page. Claude offered A (page, Should) / B (docs only) / C (both); Laras: "i want C, but make it as a MUST" |
| D-35 | 30 Nov | Act as Admin (`PATCH /api/shelf`, own rows only) moves the middle letter of the first column with letters one step along the alphabet (readable columns first, else inside a sealed value) and writes `{ field, at, was }` in a new `customers.admin_change` column (migration `20261130220000_customers_admin_change.sql`). Undo puts the letter back and clears it. Open marks that field; the Downloaded File side shows the row as saved (the change undone) | Claude's pick in U5, confirmed by Laras when she accepted U5 ("ok, do it"): the row alone can't say which field changed (one signature covers all), and Undo needs the old letter; the demo's own record is the honest place for both |
| D-39 | 1 Dec | Format v3: `armorRow` takes a `rowKey` the app picks before saving (Try It: `crypto.randomUUID()`). The key is in `armor.key`, in the signed text and in the stamp memo `data-armor:v3:{rowKey}:{fingerprint}`. `openRow(stored, keys?, rowKey?)` also says Changed when the row key isn't the one asked for (a swapped row) or when the signer has a newer stamp for that key (an older copy put back; found with the chain's tx search by sender, newest first). v2 rows no longer open; package `data-armor@0.2.0` | The P7 spec review found the signature didn't cover which row it is, so a swap or a rollback opened as Unchanged. Claude offered A (say it in Limits) / B (fix it) / C (A now, B later); Laras: "B". Limit: "newest" is per signer |

## 6. Open questions

- **Supabase org plus Staging and Prod refs** (Laras, before U0: blocks U0).
- npm account (Laras, before U6 publishes).
- A testnet explorer for transaction links (fallback in D-28).
- ~~The QOR denomination and fee~~ Answered in U1: `uqor` (1 QOR = 1,000,000 uqor), node minimum 0.1 uqor per gas, real txs pay 0.125. In the first real Set Up (T-1.4) the ML-DSA-87 key used ≈299k gas (0.038 QOR) and the padlock ≈268k gas (0.034 QOR); Set Up asks for 0.1 QOR.

## 7. P7 plan (Laras's yes, 1 Dec: "let's do stage 1"; done stage by stage)

**Stage 1 · Test on localhost (→ G6).** `npm test`, `tsc`, `eslint`, `next build`, latest GitHub Actions run green. T-NF and T-I tests (docs/TESTS.md): T-NF-5, T-NF-6, T-I-3, T-I-5 by Claude; T-NF-7, T-I-1, T-I-2 read only (Supabase MCP, chain); T-NF-1 to T-NF-4 and T-I-4 in Claude in Chrome on localhost (Laras signs in herself); T-NF-8 after the deploy. Reviews: `/code-review`, `spec-review`, `/security-review`; real findings fixed (a `lib/` fix means `data-armor@0.1.1`, publish with Laras's yes). G6: Laras follows a 5–8 step click-through on localhost. Ask before commit and push.

**Stage 2 · Deploy (→ G7).** Look (only) whether the repo is connected to Vercel. `vercel.json` with `"regions": ["icn1"]` (D-29) before the first deploy. Laras pastes the env vars into Vercel: Preview = Staging keys, Production = Prod keys plus a new `SESSION_SECRET` (made by a command that copies it to her clipboard). Preview deploy with Vercel Authentication, golden path walked there. Prod: check it's empty (read only), apply the 5 migrations in `supabase/migrations/` with Laras's yes, no seed data. Production deploy with her yes; check the functions region is `icn1`; smoke test (one test row, with her yes); Laras checks the phone look; T-NF-8 Lighthouse.

**Stage 3 · Submission.** `AI_USAGE.md` from `internal/ai-usage-notes.md`; featured image (`docs/cover.png` draft) for `{featuredImage}`; video of 3 min or less (Claude writes the demo script, Laras records and uploads) for `{videoUrl}`; README: "hackathon review, not an audit" plus open findings, links rechecked; fest page text for Laras to paste; final PROGRESS.md and this chat's AI usage entry; commit and push with her yes.
