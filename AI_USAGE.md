# AI Usage

Data Armor was built by one person, Laras ([ervhint](https://github.com/ervhint)), with **Claude Code** as the AI pair, from 29 Nov to 2 Dec 2026. This file says how: the workflow, what the AI made, what the human decided, the AI's mistakes and who caught them, and how the work was checked.

It is written from a private log that got one entry per chat, as a project rule (`AGENTS.md`: "Never skip it, even in a short chat"). Nothing below is reconstructed from memory.

## In Short

- **Tool:** Claude Code (desktop app), mostly Claude Opus 5.5; Claude Sonnet 5.5 for the test skeleton (U0) and a subagent that drafted the test plan.
- **Chats:** 22, mostly one per phase or build unit (`data-armor-P1-01`, `-P6-U3-01`, `-P7-02`, …), each handed off through `PROGRESS.md`.
- **The AI wrote** nearly all code, tests and docs, ran the checks, and drove the browser for testing.
- **The human** owned the idea, every product choice, every gate, every commit, push, deploy and publish, and every step that needs wallet words or a sign-in.
- **The AI made mistakes.** Every chat logged them with who caught them: Laras, tests, reviews or the AI's own checks. The main ones are below.

## Workflow

The project followed a fixed phase plan with a human gate at the end of each phase. Nothing moved on without Laras's yes.

| Phase | What happened | Gate |
| --- | --- | --- |
| P1 Idea | AI grilled the idea in 4 rounds of A/B/C questions, each with its pick; checked the name; read all 266 fest projects for similar ones | G1: golden path, Must list, licence |
| P2 Stories | 22 user stories and two page flows in FigJam | G2 |
| P3 Samples | Two visual directions built as real pages; Laras picked one and a logo | G3 |
| P4 Pages | All 7 screens with their states, shared components, a design-critic subagent review | G4 |
| P5 Plan | Build plan (7 units with acceptance criteria), test plan, decisions log | G5 |
| P6 Build | Units U0–U7, test-first, one chat per unit; Laras ran the live wallet steps | Each unit accepted by Laras |
| P7 Ship | Tests and reviews, Vercel + Supabase Prod deploy, npm publish, submission | G6, G7 |

Rules the AI worked under (all in [`AGENTS.md`](AGENTS.md)):

- **The idea is the human's.** The AI explains and asks; its opinions are labelled as its own; questions come as A/B/C options with a suggestion.
- **Ask before anything outward.** Every commit, push, deploy, migration to Prod and npm publish waited for an explicit yes, quoted in the log.
- **Keys stay with the human.** The AI never saw or typed the 24 wallet words. Laras signed in herself; then the AI drove the page by clicks only (a reload forgets the keys by design).
- **Testnet only**, built from scratch (no code copied from other projects), simplest code that works, one shared component per UI job.

## What the AI Made

- **Library** (`lib/`): `armorRow` and `openRow`, keys from 24 words, key registration, signed recipient cards, chain calls, Sign In With QoreChain. Published as [`data-armor`](https://www.npmjs.com/package/data-armor) (0.1.0, then 0.2.0).
- **Demo app:** Next.js pages (Home, Sign In, Set Up, Try It's four steps, Check a Row), the server routes, Supabase migrations with row-level security.
- **Tests:** 75 Vitest tests, written before the code in each unit, plus the live test plan with results in [`docs/TESTS.md`](docs/TESTS.md).
- **Docs:** both READMEs, `docs/PLAN.md` (plan and 39 decisions), `docs/DESIGN.md`, this file.
- **Design:** the "security printing" look, the seal rosette, the logo, the cover image.
- **Research:** the fest rules and FAQ, the QoreSeal and QoreSign packages, how other wallets do backups and testnet banners, which key type most testnet accounts use.
- **Ops:** Vercel config (region next to the database), a Supabase keep-alive job, the npm package build and a packed-install test.
- **Demo video:** edited from Laras's 15 silent screen recordings with HyperFrames: AI voice and music (ElevenLabs), the problem animation, code cards, click and explain highlights, subtitles from the voice's word timings, blur on private data, a 4K render and the thumbnail.

## What the Human Decided

Laras made the product calls. Some of the ones that changed the product most:

- **"Armor the data, not Supabase"**: lock data before any storage, for app builders (29–30 Nov).
- **Encrypted Apps** over the AI's suggested category.
- **Armor a database row**, not loose data, and the "Act as Admin changes one letter" wow moment.
- **Sign In With QoreChain** (the AI had suggested no sign-in).
- **No pretend teammate.** A second reader is a real second account: "in real world, it's not like that right?" (D-23).
- **One sealed value per column** instead of the AI's one box per row: "as the dev, i will decide which column should be encrypted … put all the encrypted data into one is a bit uncommon" (D-34).
- **Never show "Supabase" to visitors**: "our dev not only use supabase" (D-36).
- **Check a Row as a Must**, after asking where a builder can be sure their data is protected (D-38).
- **Fix the row-swap gap now** (option B), when the AI's review found it (D-39).
- **Build everything from scratch** (D-21), the licence, the look, the logo, the phone layout, the tagline.
- **The video shows how a builder uses it**, not just the demo page ("nice demo page, but how do I use it in my own app?"), and she reviewed four drafts before the 4K render.

## AI Mistakes and Who Caught Them

**Caught by Laras:**

| What the AI got wrong | How it came up |
| --- | --- |
| Designed one encrypted box per row, which isn't how developers expect column encryption to work | She asked why Phone and Note were NULL in the database |
| Kept a "demo teammate account" from an early decision and wrote "You, always" for readers, which read as her | She asked why a pretend teammate was needed |
| Named Supabase all over the demo, making Data Armor look Supabase-only | "our dev not only use supabase" |
| An example function named `saveCustomer` made the library look tied to one table | "what happen if the user is building something like a house plan?" |
| Hid Check a Row on phones, leaving no way to reach it there | "how can i access it in my phone?" |
| Made the cover for full 16:9 without checking how the fest page crops it | A screenshot: "seems like it's getting cut right?" |
| Fixed the word on the broken seal when she meant the whole picture was uneven | "it's not the seal that is not in the middle" |
| Explanations that made the project sound weak ("ordinary AES", "none of the pieces is new") | "so what we're building is useless?" |
| Raised two warnings from other fest projects as blockers without checking whether they applied (they didn't: browser calls to the testnet work) | She asked whether it was really a problem |
| Guessed a label position and a fee instead of asking or measuring | The live run showed 0.034 QOR, not the guessed 0.18 |
| Video drafts: highlight boxes too tight or sliding while the page moved, click rings that stayed after the click, a file picker blurred so much the picked file was hidden, a pen too small to see | Screenshots of each draft: "you highlighted what? i cannot see", "only my sensitive data" |

**Caught by tests, reviews or tools:**

- **Spec review:** the signature didn't cover which row it was, so a swapped row or an older copy opened as "Unchanged". Fixed with a signed, stamped row key and a newest-stamp check (format v3).
- **Code and security review (P7):** the 24 words stayed in a hidden Sign In box after sign-in; a testnet 5xx showed a false red flag; malformed data read as a network error; a cookie crash; nonce table growth. All fixed.
- **Design-critic subagent:** the picked fonts never loaded (the dev server served an old stylesheet). The AI's own browser check had missed it.
- **CI:** 4 tests needed a secret CI doesn't have; the AI hadn't run the suite without keys before pushing.
- **Tests and `tsc`:** a migration that closed the table to the server too, a wrong module format in the package build, a lost backslash in a regex, a type that dropped the row's field names.

**Caught by the AI itself:**

- Its first push made Vercel's first-ever deploy go to Production against an empty database, before Laras's yes. No writes happened; migrations were applied first, with her yes.
- Ran a build while Laras was signed in, which reloaded the page and signed her out. Rule added: no build during a live sign-in.
- A non-standard LICENSE copy, a hard-coded version in a test script, a header layout that wrapped to three lines.
- The first video draft played every speed change at normal speed (the renderer ignores that setting), found on a frame sheet; speed changes were then built into the clips.

## Tool Limits

- **Wallet steps stay human.** The faucet needs Laras's own sign-in and the AI must never see the words, so every live wallet test was run by her, with the AI checking the chain and database afterwards.
- **npm publish and npm login** needed her browser 2FA.
- **Chrome couldn't shrink below the screen width**, so 375 px phone layouts were checked in a same-page frame, then on her real phone after deploy.
- No public testnet explorer was found, so transaction links go to the testnet REST API.
- **The AI can't hear.** Voice lines were checked by transcribing them back, and the music and sound levels were measured, not listened to; Laras judged the sound. It never viewed the recording that held her wallet words.
- Some sites showed bot checks; the AI never touched a CAPTCHA and read an API instead (npm registry).

## How the Work Was Checked

- **Every unit:** `npm test`, `tsc --noEmit`, `eslint`, `next build`, GitHub Actions.
- **Live on testnet:** each unit's golden steps with Laras's real accounts; stamps, memos and key registrations read back from the chain; database rows read back (read only) to confirm no secret is stored in plain text.
- **Reviews:** `/code-review`, a two-agent spec review, a security pass, `better-interface` UI reviews, a design-critic subagent.
- **After deploy:** a Production smoke test (one made-up row, armored and opened), PageSpeed (Performance 99, LCP 0.9 s), and the phone look on Laras's phone.

## Chat Log (Short)

| Date | Chat | Main work |
| --- | --- | --- |
| 29–30 Nov | Idea brainstorm | Quantum threats to stored data, three shapes, 254 fest projects read |
| 30 Nov | `data-armor-P1-01` | Name check, category, 4 grilling rounds, golden path (G1), repo and Vercel name, fest page |
| 30 Nov | `data-armor-P2-01` | 22 stories, FigJam flows (G2) |
| 30 Nov | `data-armor-P3-01` | Two samples, logo, `better-*` review (G3) |
| 30 Nov | `data-armor-P4-01` | All screens and states, design-critic review, first commit, repo public (G4) |
| 30 Nov | `data-armor-P5-01` | Build plan, test plan, Supabase regions (G5) |
| 30 Nov | `data-armor-P6-U0` to `-U5-01` | Tests, keys and setup, sign-in, armor and save, two shelves and open, Act as Admin |
| 30 Nov–1 Dec | `data-armor-P6-U6-01`, `-U6-publish-01` | npm package, packed-install test, `data-armor@0.1.0` |
| 30 Nov, 1 Dec | Two question chats | Fest rules (team, categories, demo show); what makes the encryption different |
| 1 Dec | `data-armor-P6-U7-01` | Check a Row page, root README |
| 1 Dec | `data-armor-P7-testnet-01` | Testnet addresses, cover image, fest page text |
| 1 Dec | `data-armor-P7-01` | Tests, reviews, fixes, row key (v3) (G6) |
| 1 Dec | `data-armor-P7-02` | Vercel and Prod deploy, `data-armor@0.2.0`, phone fixes |
| 1 Dec | `data-armor-P7-03` | This file, video script, README and fest page finish |
| 1 Dec | `data-armor-video-check-01` | Clip check, video edit (4 drafts), 4K render, thumbnail |
