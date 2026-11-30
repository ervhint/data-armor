# PROGRESS
Hackathon: Build Before Q-Day (QoreChain Developer Fest), category Encrypted Apps · Deadline: Thu 3 Dec 2026, 06:59 WIB (2 Dec, 23:59 UTC); target: finish on Wed 2 Dec · Track: web3 · Workflow: HACKATHON-WORKFLOW-V17.md
Phase: P6 Build (U0, U1, U2, U3, U4 accepted) · Last gate passed: G5 Plan approved (2026-11-30; Laras: "I have take a look for plan.md, and i trust you for test.md") · Waiting for user: no (start U5 in a new chat)
Golden path: docs/PLAN.md §1, steps 1–7 (Laras: "seems alright … I could see and judge later when the app is built")     App: Next.js 16 + Tailwind 4, clickable prototype at http://localhost:3000/prototype (Home is `/`) (dev server: `npm.cmd run dev`, because PowerShell blocks `npm.ps1`); localhost until P7
Accounts: GitHub https://github.com/ervhint/data-armor (public since 30 Nov; first commit f29c7d0) · Vercel team `ervhint`, project `data-armor`, address `data-armor.vercel.app` attached (no deploy) · Supabase org `ervhint`: Staging ref `jebjiiquunqignkvjwgk` (Singapore) · Prod ref `hvafgjgrrywubmehrbri` (Seoul, untouched until P7) · Network: testnet `qorechain-diana` only (Laras's rule: never mainnet)
Awards aimed for: AI-Native (AI usage log in `internal/ai-usage-notes.md`, rule in AGENTS.md)
Local git: `main`, remote `origin`, `.gitignore` (internal/, data-armor-idea.md, workflow, .env*), `gitleaks` hook works. First commit: the approved prototype, plan and design docs, Apache-2.0 LICENSE (30 Nov).

Decided so far (30 Nov):
- Category Encrypted Apps.
- For app builders: lock users' data on the device before it's saved, for any storage.
- Name stays "Data Armor" ("QoreChain Data Armor" maybe later).
- The armor does lock + sign + stamp in one step (Q2 = C).
- Builders get the library plus one small demo app that saves the same locked box to two places, Supabase and a downloaded file (Q3 = B).
- Round 2 (30 Nov): the demo is a "Try It" page for builders with the code beside each step, and Laras wants it to armor a database row, not only loose data (Q5 = C). Wow moment: a dishonest admin changes one letter in a saved box, and opening shows a red flag, "Changed after {date}"; "same box, two shelves" comes as a step before it (Q6 = B). Builders bring their own keys; Data Armor ships a 24-word helper, used by the demo (Q7 = C). Each user pays their own test fees from the faucet; a builder-paid fee grant is a Should (Q8 = A).
- Facts checked: padlocks can be registered without QoreX (an app can sign with its own keys); browser calls to the testnet REST/RPC work.

- Round 3 (30 Nov): a row is armored by ticking its secret fields. They go into one box, and the other fields stay readable but are signed (bound to the box), so changing them is caught too (Q9 = C). The demo has two people: you plus one other reader, a demo account with test words (Q10 = B). The dishonest admin is real: an "Act as Admin" button really changes one letter in the Supabase row, on demo data only (Q11 = A). Publish the library on npm as `data-armor` at the end, with Laras's yes and her npm account (Q12 = A).

- Round 4 (30 Nov): Sign In With QoreChain on the Try It page (Q13 = B). Two plain functions, `armorRow` and `openRow`; the Supabase helper is a Should (Q14 = A). Try It uses a fixed example table (Customers: Name, Phone, Note), while the library takes any row and any fields (Q15 = A). Stamp on every save, with the four steps shown live (Q16 = A).
- Golden path, judging map, MoSCoW, real vs acted, network and decisions D-01 to D-18 are drafted in docs/PLAN.md §1 and §5.

- G1 (30 Nov, 11:10 WIB): Laras passed G1. The golden path is OK for now, to be judged again once the app is built. The Must list is OK. Licence: Apache-2.0.

Open: Supabase org and Staging and Prod refs (Laras, before P6) · npm account (Laras, before publishing) · fee grant support (P5, Should only).

- P2 (30 Nov): FigJam board https://www.figma.com/board/9v00jO8jLhmFjGXO3GN9iR with 22 stories (US-01 to US-22) and 2 page flows. Screen inventory S-01 to S-07 in docs/DESIGN.md. - G2 (30 Nov): Laras: "for P2, is ok". Still open: Try It as one page with panels (A, Claude's pick) or separate pages (B); decided after G3: separate pages (D-20).
- P3 plan (Laras, 30 Nov): 2 samples, not 3. Sample 01 builds Laras's one design reference exactly (P3a + P3b). Sample 02 is made without a reference (P3d). The workflow's third sample is dropped by Laras's choice.

- P3 (30 Nov, chat `data-armor-P3-01`): app scaffolded (Next.js 16, TypeScript, Tailwind 4, lucide-react). Sample 01 = design reference 01 built exactly, then swapped to Data Armor's content (checklist in docs/DESIGN.md). Sample 02 = no reference, "security printing" direction. Both show S-01 Home and were checked in Chrome at 1366px and 375px.
- G3 pick (30 Nov): Sample 02 ("security printing"), with rounded buttons (`rounded-md`). `better-interface` findings on Sample 02 fixed. Logo: B "Taped Box" picked, in `components/logo.tsx` and `app/icon.svg`. Try It: separate pages (D-20). P4a deletes Sample 01.

- G3 (30 Nov): Laras: "i think everything is ok right for the P3? im gonna continue P4 in next session". Direction: Sample 02 (`/samples/02`) with rounded buttons, logo B, the "Seal" word inside the rosette, all 8 `better-interface` findings fixed. Colour tokens in `app/globals.css`; shared `Logo` listed in AGENTS.md.
- P3c research done after G3 (30 Nov): Stripe quickstart, Sigstore Rekor, QoreX wallet docs; notes in docs/DESIGN.md "P3c research". Key facts for P4: the faucet needs its own sign-in on the QoreChain Dashboard, so S-03 copies the address and opens the faucet; a 3-word backup check; a testnet banner. Try It: separate pages (Laras, D-20).

- Fest project page created (30 Nov): https://build.qorechain.io/p/data-armor · tagline "Armor your data. Storage sees boxes, not data." · Encrypted Apps · description and plan filled · kits QoreSeal + QoreSign (TypeScript, Declared) · network features: hybrid ML-DSA-87 tx, PQC key registration, QoreSeal key registry, Sign In With QoreChain · AI-Native ticked · Regional Indonesia. GitHub repo linked (30 Nov). The "How it's made" line about reusing another project's code was replaced with "Key registration and Sign In With QoreChain are written from scratch for Data Armor." (D-21). Still to add: cover, video, demo link, testnet addresses. Kits show "Declared" until the repo's dependency files use them (P6).

- P4a (30 Nov, chat `data-armor-P4-01`): Sample 02 moved to Home (`/`). Shared components built (list in AGENTS.md). All 7 screens S-01 to S-07 built with their states, plus `/prototype` listing every screen and state. Mock BFF `app/api/shelf/route.ts`. Golden path walked in Chrome at 1366px; every screen at 375px has no sideways scroll; `tsc` and `eslint` clean. Notes, image list and open items in docs/DESIGN.md "P4 All pages".
- `app/samples/` deleted with Laras's yes (30 Nov).

- P4 after review (30 Nov): Laras's changes: "I'm New Here" on Sign In; header, banner and content in one centred column; Copy Words on Set Up (new shared `CopyButton`). G4 (30 Nov): Laras: "for me all the pages are ok".

- D-21 (30 Nov): built from scratch, no code copied from other projects (Laras: "we create from fresh"). P5 must plan Sign In With QoreChain and padlock registration as fresh units (more build time in P6).

- P5 (30 Nov, chat `data-armor-P5-01`): build plan in docs/PLAN.md §2–§6 (7 units, D-22: Laras merged 9 → 7). D-23 (Laras): no demo teammate account; readers are the signed-in person plus any added addresses; a second reader is a real second account; anyone can try everything alone. D-24 stamp = send to yourself with the fingerprint in the memo (Claude's pick). Test plan docs/TESTS.md (Sonnet subagent). Faucet: https://dashboard.qorechain.io/faucet (D-28).

| Build phase | Unit | Status | Tests | Notes |
| --- | --- | --- | --- | --- |
| A. Setup | U0 Skeleton and tests | accepted (commit 7603a54, GitHub Actions ✅) | `npm test`: 2 passed (T-0.1, T-0.3, T-0.4, T-0.5 done) | T-0.2 passed (one job, 22 s); CI has no keys, so the Staging test skips there |
| B. Your keys | U1 Keys and setup | accepted (Laras, 30 Nov) | `npm test`: 11 passed; T-1.1 to T-1.6 ✅ | T-1.4 and T-1.6 passed live (Laras, 30 Nov: both txs confirmed, card saved; second run sent nothing). Staging table `cards` (2 migrations in `supabase/migrations/`). D-30 key type, D-31 "I Already Have Words" |
| B. Your keys | U2 Sign In With QoreChain | accepted (Laras, 30 Nov; commit fede945) | `npm test`: 20 passed; T-2.1 to T-2.5 ✅ | T-2.1 and T-2.5 passed live (Laras, 30 Nov). Staging table `sign_in_nonces` (D-32), `SESSION_SECRET` in `.env.local` |
| C. Armor and open | U3 Armor and Save | accepted (Laras, 30 Nov; commit 570ab0e plus a CI fix commit, GitHub Actions ✅) | `npm test`: 37 passed; T-3.1 to T-3.7 ✅ | T-3.3 and T-3.5 passed live (Laras, 30 Nov: row 6 saved, stamp tx `CB0EFF04F0A9…` confirmed with the fingerprint). T-3.7 passed as an automated test (fake chain); not run live. Staging table `customers` (migration `20261130150000_customers.sql`). D-33 box format. `lib/armor.ts` (lockRow, signBox, stampOnChain, armorRow) |
| C. Armor and open | U4 Two Shelves and Open | accepted (Laras, 30 Nov; commit 16e7068, GitHub Actions ✅; chat `data-armor-P6-U4-01`) | `npm test`: 48 passed; T-4.1 to T-4.6 ✅ (live on row 21; T-4.5 with Laras's second account `qor1kayu7lsyqs7s7m0kz7rwt0lsf6wsd6n2mk4qv9`, kept for U5) | Red seal: one straight cut (Laras picked C). 375px checked (simulated). Load error: Try Again instead of "Reload" (a reload signs you out), checked live. `next build` passed after the last fix. | D-34 (Laras, option A): each secret column holds its own sealed value; U3's lock, sign and save check changed with it, so armor a new row to test (row 6 is the old v1 format and won't open). `openRow` and `isArmor` in `lib/armor.ts`; GET `/api/shelf` reads the latest `customers` row you can read; mock PATCH, Act as Admin, Open as Teammate and Open as a Stranger removed (Act as Admin returns real in U5). Live T-4.1 to T-4.5 need Laras's words |
| D. Wow and ship | U5 Second reader and Act as Admin | todo | — | |
| D. Wow and ship | U6 npm package | todo | — | publish needs Laras's yes |

Blockers: none. In U0, Laras pastes the Staging keys into `.env.local` herself.
Supabase region (Laras, 30 Nov): Asia-Pacific for Staging and Prod (Supabase picks the exact place). Real regions (read 30 Nov): Staging Singapore, Prod Seoul. **P7 must-do (D-29): set the Vercel server region to Seoul (`icn1`) before the first deploy**, to sit next to Prod.
Next action: U5 Second reader and Act as Admin (docs/PLAN.md §4, tests T-5.x in docs/TESTS.md), in a new chat `data-armor-P6-U5-01`. Start from `lib/armor.ts` (`armorRow`, `openRow`, stored format D-34: each secret column holds its own sealed value), `app/api/shelf/route.ts` (POST and GET real; PATCH was removed, U5 adds a real Act as Admin on demo rows only) and `app/(app)/try/open/open-result.tsx` (U5 marks which field changed). Second test account for the reader: `qor1kayu7lsyqs7s7m0kz7rwt0lsf6wsd6n2mk4qv9`. Staging: row 21 (v2, opens), row 6 (old v1, won't open; delete only with Laras's yes). Keys live in memory only: a reload signs you out, so no `next build` while a live sign-in is in use. Open: npm account (before U6 publishes), testnet explorer.
