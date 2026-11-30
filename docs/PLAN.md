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
2. Fill in the example **Customers** row (Name, Phone, Note), tick the secret fields, and pick the readers: you and a teammate.
3. Press **Armor and Save**. Lock → Sign → Stamp → Save run one by one, each with its line of code beside it.
4. See what each shelf holds: the Supabase row (readable fields plus one locked box) and the same box downloaded as a file, with the same fingerprint.
5. Open it from Supabase and from the file: "Unchanged since {date}", signature checked, stamp linked on the explorer. The teammate opens it too.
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
  - The Try It page: Sign In With QoreChain; the example Customers row with secret-field ticks; two readers (you and a demo teammate account); the four steps with code; save to Supabase; download as a file; open both; Act as Admin; the red flag.
  - Submission: public repo with a licence, README, video of 3 minutes or less, testnet addresses, `AI_USAGE.md`, the npm package `data-armor` (published with Laras's yes).
- **Should:** a thin Supabase helper; a stranger who tries to open and is refused; the builder pays users' fees with a fee grant (check that QoreChain supports it first); a recovery reader.
- **Could:** builders add their own fields on the Try It page; open a box someone uploads.
- **Won't (this fest):** Quantum Notary for existing databases (shape B); search inside boxes; Firebase or S3 plugs; one box per field; re-locking old boxes when a reader is removed; mainnet.

**Real vs acted in the demo.** Real on testnet: keys, padlocks, signed cards, sign-in, locking and opening in the browser, stamps, Supabase rows, the file, the admin change (demo data only). Acted: the "dishonest admin" is us pressing a button on our own demo database, and the teammate is a demo account with test words.

**Network.** Testnet `qorechain-diana` only. The fest asks for "the testnet addresses it uses" (https://build.qorechain.io/prizes, read 30 Nov), and Laras's standing rule is never mainnet.

**Open questions:** Supabase org plus Staging and Prod refs (Laras, before P6) · npm account (Laras, before publishing) · does QoreChain support fee grants (check in P5, Should only).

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
| D-11 | 30 Nov | Two people in the demo: you and a teammate (demo account) | Q10; shows padlocks and signed cards between people |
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
