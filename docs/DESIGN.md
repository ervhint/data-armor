# Data Armor — design

FigJam board (stories + page flow): https://www.figma.com/board/9v00jO8jLhmFjGXO3GN9iR

## Stories (P2, draft 30 Nov)

Full text is on the board, one sticky each. Golden path steps are from docs/PLAN.md §1.

| Role | Must | Should | Could |
| --- | --- | --- | --- |
| Builder (uses the library) | US-01 `armorRow` · US-02 `openRow` · US-03 padlocks from chain + signed card check · US-04 24-word helper · US-05 register padlock and signed card · US-06 `npm install data-armor` | US-07 Supabase helper · US-08 fee grant · US-09 recovery reader | — |
| Visitor on Try It | US-10 Sign In With QoreChain (GP1) · US-11 first-time keys, faucet, register (GP1) · US-12 fill row, tick secret fields (GP2) · US-13 pick readers (GP2) · US-14 Armor and Save, four steps with code (GP3) · US-15 two shelves, same fingerprint (GP4) · US-16 open both, "Unchanged since {date}" (GP5) · US-17 red flag after the change (GP7) | — | US-18 own fields · US-19 open an uploaded box |
| Teammate (demo reader) | US-20 opens the same box (GP5) | — | — |
| Dishonest admin (acted) | US-21 changes one letter (GP6) | — | — |
| Stranger | — | US-22 is refused | — |

## Screen inventory

| ID | Screen | Route | Stories |
| --- | --- | --- | --- |
| S-01 | Home: what Data Armor is, `npm install data-armor`, Try It, link to the README | `/` | US-06 |
| S-02 | Sign In With QoreChain: type 24 words, or make new ones | `/sign-in` | US-10 |
| S-03 | Set Up Keys, 3 steps: a) Make 24 Words, b) Get Test QOR (faucet, balance), c) Register Padlock and Signed Card (2 transactions: pending → confirmed / failed) | `/set-up` | US-04, US-05, US-11 |
| S-04 | Try It: Customers row (Name, Phone, Note), secret-field ticks, readers | `/try` | US-12, US-13, US-18 |
| S-05 | Try It: Armor Steps (Lock → Sign → Stamp → Save, code beside each) | `/try/armor` | US-01, US-03, US-14 |
| S-06 | Try It: Two Shelves (Supabase row and file, fingerprints, Download, Open, Act as Admin; "Open as Teammate" removed by D-23) | `/try/shelves` | US-15, US-20, US-21, US-22 |
| S-07 | Try It: Open Result ("Unchanged since {date}" or "Changed after {date}", signature, stamp link) | `/try/open` | US-02, US-16, US-17, US-19 |

States to design in P4 (from the flow): words not valid; not enough test QOR; transaction pending / confirmed / failed with explorer link; no secret field ticked; reader has no valid padlock; stamp failed; not saved; stranger refused; unchanged (green) and changed (red flag).

No wallet pop-up: keys come from the 24 words in the browser, so there is no "wallet rejected" or "wrong network" state. The network is fixed to `qorechain-diana`.

## P3 Samples (30 Nov)

Two samples by Laras's choice (no third). Both show S-01 Home, so they can be compared side by side. Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4 + `lucide-react` (workflow §8 default). Both were deleted in P4; Sample 02's design now lives on Home (`/`).

### Sample 01 — Laras's private design reference · deleted

Built exactly from Laras's design reference (P3a), then swapped to Data Armor's content (P3b). Not picked at G3; deleted in P4. The full checklist is in `internal/` because the reference is private.

### Sample 02 — no reference (P3d) · picked, now Home (`/`)

- **Idea:** security printing (banknote and certificate line patterns, called guilloché). Their job is to prove a paper wasn't changed, the same job as Data Armor.
- **Colors:** paper `#EEF1F4`, ink `#14213D`, seal blue `#1F4FD8`, lines `#9FB3C8`, changed red `#C8102E` (only for the changed state).
- **Fonts:** Archivo (wide 125% cut for headlines, normal for text), IBM Plex Mono only for code.
- **The one risk:** the hero shows a sealed Customers row with a dense rosette seal. "Act as Admin: Change One Letter" turns it red, cuts it with one straight line (like a torn wax seal) and says "Changed after {date}" (the golden path's wow moment, on the home page).
- Also shows `npm install data-armor` and the three steps under the one `armorRow` call. Checked in Chrome at 1366 and 375, both states. Respects reduced motion.

### P3c research (30 Nov, done after G3)

For the screens the samples don't cover: S-02 Sign In, S-03 Set Up Keys, S-04 to S-07 Try It. A `researcher` subagent looked at Stripe and Sigstore; the main chat read the QoreX docs because the subagent found no Web3 evidence.

**Stripe payments quickstart** — https://docs.stripe.com/payments/quickstart
- Adopt (US-14): numbered steps with the code beside each step. Use it for Lock → Sign → Stamp → Save.
- Adapt (US-05, US-11): its "test your page" step lists named outcomes (succeeds, declined). Show the same for transactions: confirmed and failed, each with what to do.
- Avoid (US-14): long text per step. Keep each step to one line of text and one line of code.

**Sigstore Rekor search** — https://search.sigstore.dev/?logIndex=1000
- Adopt (US-16, US-20): one record card with the time shown as "{relativeTime} ({date})" and the hash. Fits "Unchanged since {date}".
- Adapt (US-15): the raw body sits in a collapsed "Raw Body" block. Use it to show what each shelf really holds (the locked box) without filling the screen.
- Avoid (US-17): no clear pass or fail. Ours needs a plain "Unchanged" or red "Changed after {date}" flag (Sample 02's seal already does this).

**QoreX wallet docs (QoreChain's own wallet)** — https://docs.qorechain.io/qorex/getting-started, https://docs.qorechain.io/qorex/testnet-features
- Adopt (US-04, US-11): after making the 24 words, a backup check asks for three of them ("Check my backup"). Use it on S-03 step a.
- Adopt (US-11): every testnet screen has a banner, "test tokens only, not real QOR". Put one on S-02 and S-03.
- Adapt (US-11): the faucet is the QoreChain Dashboard Faucet and needs its own sign-in, so QoreX gives "Copy address" and "Open the testnet faucet" buttons. S-03 step b should do the same (copy `{qorAddress}`, open the faucet, then show the balance), not request funds itself.
- Adapt (US-05): QoreX checks with the network before you sign and "sends nothing" if the check fails. Check the balance before the 2 registration transactions and stop with a clear message if it's too low.
- Avoid (US-04): QoreX hides the words in a phone vault behind biometrics. A browser has no vault, so show the words once with a plain warning instead.

Not found: a public QoreChain testnet explorer or a fest project with a live demo (build.qorechain.io project pages had no demo links); Mintscan and the Keplr docs didn't load.

**Try It, one page or separate pages?** Research points to one page with numbered panels (as in Stripe), so the code and the result stay in view together; S-02 and S-03 stay separate pages because they're one-time setup. Laras decided: **separate pages** (30 Nov), against the research's pick. Routes for now: `/try`, `/try/armor`, `/try/shelves`, `/try/open`.

## P4 All pages (30 Nov, chat `data-armor-P4-01`)

Open http://localhost:3000/prototype for every screen and state. The golden path starts at Home → Try It.

**Tokens** (from Sample 02): colours `paper`, `ink`, `seal`, `line`, `changed` in `app/globals.css`; fonts Archivo (text, `wide` utility = 125% width for headlines) and IBM Plex Mono (code only), loaded once in `app/layout.tsx`. Buttons `rounded-md`; cards and code boxes square. Grey text is never lighter than `text-ink/70` (contrast about 5.7:1 on paper).

**Image list** (Claude's pick, for now): no photos or stock images on any screen. The direction is drawn, not photographed.

| Screen | Pictures and media |
| --- | --- |
| S-01 Home | Logo (`components/logo.tsx`), seal rosette (SVG, drawn in code) on the Customers row card |
| S-02 Sign In | Logo only |
| S-03 Set Up Keys | Logo only; status icons (lucide) |
| S-04 Fill a Row | Logo only |
| S-05 Armor and Save | Status icons (lucide) |
| S-06 Two Shelves | Striped "locked" bars (CSS), download icon |
| S-07 Open Result | Large seal rosette: blue "Seal" (unchanged) or red with one straight cut (changed; was "out of line" until 30 Nov, U4) |

**States designed:** words wrong / wrong count (S-02) · padlock not registered (S-02) · backup check wrong (S-03a) · not enough test QOR (S-03b) · transaction pending / confirmed / failed (S-03c) · no secret field ticked, teammate has no padlock (S-04) · each step running / done / stamp failed / save failed, with Try Again (S-05) · loading, nothing saved yet, load error, admin change (S-06) · opening, unchanged, changed, stranger refused, nothing to open (S-07). Prototype states are opened with `?state=…` (listed on `/prototype`).

**Mock data:** one BFF route, `app/api/shelf/route.ts` (GET the shelf, POST save, PATCH Act as Admin), kept in memory. P6 swaps it for the Supabase row; the pages keep calling it. Chain steps (keys, balance, register, stamp) are timers for now; per D-17 they will run in the browser.

**Open for P6:** ~~the faucet address~~ (done in U1: `FAUCET_URL` in `lib/chain.ts`); the explorer link for tx hashes (no public testnet explorer found in P3c); the code lines on S-05 are drafts of what `armorRow` does inside.

## Review log

- 30 Nov: P2 draft on the board (22 stories, 7 screens, 2 page flows). 
- 30 Nov: G2 passed (Laras: "for P2, is ok"). Open for P3: Try It as one page with panels or separate pages.
- 30 Nov: G3 pick: Sample 02 (Laras: "let's go with sample/02, but i want the buttons have radius"). Buttons now `rounded-md` (6px); the seal card and the `npm install` box stay square. Sample 01's font and video questions no longer matter.
- 30 Nov: `better-interface` review of Sample 02 (asked by Laras, before fixing): Block, 2 HIGH (sideways scroll at 320px from the fixed-width locked bars; nav links hidden below 640px with no menu), 2 MEDIUM (seal blue also used for hover and static code; raw hex, no colour tokens), 4 LOW (steps section outside `<main>`, small Act as Admin target, no balanced headings, no press feedback). Contrast all pass (lowest 5.44:1).
- 30 Nov: all 8 findings fixed (Laras: "fix the findings"). Colour tokens in `app/globals.css` (`paper`, `ink`, `seal`, `line`, `changed`); seal blue is now only for the seal, hover is an underline or a lighter navy; nav links stay visible on phones and wrap; locked bars shrink; steps inside `<main>`; Act as Admin is 40px tall; balanced headings; press feedback. Rechecked in Chrome at 320, 683 and 1366px: no sideways scroll.
- 30 Nov: logo options at `/samples/logo` (Laras asked for a logo): A Sealed Box, B Taped Box, C Rosette Box, all in Sample 02's colours. 
- 30 Nov: logo picked: B Taped Box (Laras: "i like the logo B, let's go with that"). Now `components/logo.tsx` (in Sample 02's nav) and `app/icon.svg` (browser tab icon). The options page and Next's default `favicon.ico` were removed.
- 30 Nov: Laras asked what the rosette is; the AI explained it (the seal: blue = unchanged, red and out of line = changed) and offered a label. Laras picked A: the word "Seal" in the white centre of the rosette (Laras: "i thought the \"Seal\" will be inside the picture"; the AI had first put it underneath). Bold, in the seal colour (blue, red when changed); the rosette grew from 80 to 112px so the word stays about 12px tall. Checked in Chrome in both states.
- 30 Nov: G3 passed (Laras: "i think everything is ok right for the P3?"). Direction: Sample 02.
- 30 Nov (P4): all 7 screens built as a clickable prototype; golden path walked in Chrome at 1366px (green → Act as Admin → red; the file stays green); every screen checked at 375px for sideways scroll (none). Fixes while checking: Next.js wanted a loading boundary for pages that read `?state=` (added once in the app layout); the word "Changed" spilled out of the seal (it now keeps "Seal"); faint grey text raised to `ink/70` for contrast.
- 30 Nov (P4b): `design-critic` review (Opus, fresh, Chrome at 1366px + 375px frames): FAIL, swap test borderline pass, 12 findings. Fixed and rechecked in Chrome: (1) the dev server was serving the old Sample 01 stylesheet (Inter, no `wide`), so saving `app/globals.css` again fixed it; headlines now use Archivo at 125%. (2, 3) The red result now offers Open From File and Undo the Change, and Act as Admin can be undone on Two Shelves. (4) The seal's inner ring now visibly slips (rotate + shift) and plays once on opening. (5) An empty row is refused ("Can't Armor Yet"). (6) Stamp Failed says it once and links Get Test QOR. (8) Opening shows a seal outline. (9) Screen readers hear "Name Is Secret" and "1. Lock, done". (10) No blue → magenta fade on the Home card. (11) Open Result lists every field and marks the changed one. (12) Set Up step b: Check Balance and Continue in one row. **Not fixed, asking Laras:** (7) at 1366px the content column stops at about 1112px on the left while the header runs full width (changes the approved G3 look).

- 30 Nov: Sign In's second button renamed "Make New Words Instead" → "I'm New Here" (Laras picked B; the AI had suggested "Set Up New Keys").
- 30 Nov: P4b finding 7 fixed (Laras picked A): header, testnet banner and page content share one centred column (`max-w-6xl mx-auto`), so wide screens have even space on both sides. Checked in Chrome at 1366px on Home, Sign In and Fill a Row.
- 30 Nov: Set Up step a got a **Copy Words** button (Laras's idea), with a warning under it that copied words can stay in clipboard history. New shared `CopyButton`; `AddressChip` now uses it too. Checked in Chrome.
- 30 Nov: Laras asked what the Try It table is for; the AI explained it's a fixed example (D-15) and offered one extra sentence (A) or none (B). Laras: "for me all the pages are ok" (taken as B).
- **30 Nov: G4 passed. Prototype approved** (Laras: "for me all the pages are ok"). Still open: deleting `app/samples/` (needs Laras's yes).
- 30 Nov: `app/samples/` (Sample 01 and 02) deleted with Laras's yes. P4a done.
- 30 Nov (P5, D-23): no demo teammate account. Changes planned in P6: S-04 readers become "You ({qorAddress})" plus an optional Add a Reader address field (U3); S-06 loses "Open as Teammate" and "Open as a Stranger" (U5, U4); a stranger is refused when opening a file they aren't a reader of (S-07, U4).
- 30 Nov (U4, chat `data-armor-P6-U4-01`): Laras on the red seal: "even the seal picture is uneven". The slipped inner ring looked like a drawing mistake, not a broken seal. Options A (colour only), B (smaller slip), C (even rings plus one straight cut, like a torn wax seal); Laras saw C live and said "Keep C". The cut opens once (500 ms), not at all with reduced motion; the word "Seal" stays in the centre.
