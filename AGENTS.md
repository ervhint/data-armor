# Data Armor — agent instructions

Data Armor: a tool for app builders. It locks their users' data on the device (QoreSeal: ML-KEM-1024 + X25519), signs it (QoreSign: ML-DSA-87) and stamps it on QoreChain before the data goes to any storage. The storage only ever holds locked boxes. Built for QoreChain's Build Before Q-Day hackathon, category Encrypted Apps (Laras, 30 Nov). Workflow: `HACKATHON-WORKFLOW-V17.md` (local only, never in the repo).

- **Built from scratch** (Laras, 30 Nov). Don't copy code from other projects, and keep Data Armor's notes inside this project only.
- The name stays "Data Armor" (Laras, 30 Nov: "it's our product"); "QoreChain Data Armor" may come later. EAGLYS sells DataArmor® in the same field (see `data-armor-idea.md`, Open → 2), so don't spend time on it again unless Laras asks.

## Docs

- [PROGRESS.md](PROGRESS.md) — where we are; read it first.
- [data-armor-idea.md](data-armor-idea.md) — the idea brief, facts, similar projects, open questions. Private and gitignored; never committed.
- `docs/PLAN.md` — golden path (§1, end of P1), later build units and the decisions log.
- `internal/` — private notes, never committed. `internal/ai-usage-notes.md` is the AI usage log (see Rules).

## Stack and network

- Next.js 16 (App Router) + TypeScript + Tailwind 4 + `lucide-react` (chosen in P3). Dev server: `npm.cmd run dev` → http://localhost:3000 (PowerShell blocks `npm.ps1`). Checks: `npx tsc --noEmit`, `npx eslint app components lib`, `npx next build` (all checked 30 Nov). `npm.cmd test` (Vitest, U0; the Staging test needs `.env.local`).
- npm package `data-armor` (U6): `packages/data-armor/` (package.json, README, LICENSE copy), built with `tsc -p packages/data-armor` from `lib/index.ts` into `dist/` (gitignored). Library files in `lib/` import each other as `./x.ts` (rewritten to `.js` on build); the demo's own server calls live in `lib/bff.ts`, outside the package. `node packages/data-armor/try-packed.mjs` = T-6.2 (packs, installs in a temp project, runs live; needs faucet QOR). Never `npm publish` without Laras's yes.
- Testnet only: chain id `qorechain-diana`, REST https://api-testnet.qore.host, RPC https://rpc-testnet.qore.host. Never mainnet or real funds (Laras's rule).
- Repo https://github.com/ervhint/data-armor (public since 30 Nov, Apache-2.0, linked on the fest project page). Local git: branch `main`, remote `origin`, `gitleaks` pre-commit hook in `.git/hooks/pre-commit` (checked 30 Nov).
- Vercel team `ervhint`, project `data-armor`, live at https://data-armor.vercel.app (P7, 1 Dec). Linked to GitHub: a push to `main` deploys Production, any other branch makes a Preview (Vercel login needed). `vercel.json` pins region `icn1` (Seoul, next to Supabase Prod, D-29); `.vercelignore` keeps private files local. Env vars: Preview = Staging keys, Production = Prod keys + its own `SESSION_SECRET`. Every push needs Laras's yes, so every deploy does too.
- A new migration goes to Staging first, then to Prod with Laras's yes, before the push that needs it. `.github/workflows/keep-alive.yml` keeps both free Supabase projects awake (one read every 3 days).
- Supabase org `ervhint` (free plan, made by Laras 30 Nov): **Staging** "Data Armor - Staging", ref `jebjiiquunqignkvjwgk`, region `ap-southeast-1` (Singapore), for all of P6 and P7 testing · **Prod** "Data Armor - Prod", ref `hvafgjgrrywubmehrbri`, region `ap-northeast-2` (Seoul), no writes outside P7 and only with Laras's yes. Keys only in gitignored `.env.local`. Supabase MCP access checked 30 Nov (read only).

## Rules

- **AI usage notes, every chat (Laras, 30 Nov).** Before a chat ends (or at its handoff), add its entry to `internal/ai-usage-notes.md`: date · chat title (Claude Code, model), then AI did · AI mistakes (and who caught them) · Tool limits · Laras decided or asked for · Checked how. AI_USAGE.md (public, for the judges and the AI-Native award) is written from it, so a missing entry means a missing part of the submission. Never skip it, even in a short chat.
- **Simplest code (`ponytail`).** Use it for the samples, the prototype, every unit and every fix: the simplest solution that works, with no extras nobody asked for. It cuts bloat, never tests, security or acceptance criteria. Load `ponytail` with the Skill tool before writing any code in a chat.
- **Claude in Chrome for all browser work.** Research, reading docs, localhost previews, screenshots, design reviews, console/network debugging, testing, Vercel checks. Never the built-in browser pane (`mcp__Claude_Browser__*`, `preview_start`) or Playwright. It is Laras's real Chrome with real logins: during research only look; never sign in, submit forms or change anything. If Chrome isn't connected, say so and ask before using anything else.
- **Write simply.** Answer first, then only the details needed. Short sentences, everyday words, one idea per sentence. Explain a technical term in a few words the first time. Keep file names, commands and code exact. For a fix, plan or choice: what's wrong, what you'll change, a small example of the result. If Laras doesn't understand, explain again in simpler words. Web3 ideas (wallets, signatures, gas, testnets, transaction states) get a short everyday example the first time and whenever asked, e.g. "A gas fee is like a delivery fee: you pay the network a small amount to process your transaction." Laras's lock words: padlock (public key), public phone book (on-chain key registry), signed card (recipient card), new lock (ML-KEM-1024 via QoreSeal), old lock (classical keys), stamp (a fingerprint on chain).
- **The idea is Laras's.** Explain and ask; label opinions as Claude's. Ask questions as A/B/C options with a suggestion, one decision at a time. Picks are "for now": show a similar app or a new insight right away.
- **One shared component per job.** From P4a on: one button, one input, one modal/sheet, one toast, one empty state, and so on, each listed below with its path. Before making any UI piece, check the list and search the code. If one almost fits, add a prop; never write a second version. Add every new shared component to the list in the same chat. Only exception: the P3 samples (P4a deletes the unpicked ones).
- **Load the skills for the work** (list below). Naming a skill doesn't load it: call the Skill tool with its name before that work, in every chat. Plugin skills use their full name with the plugin prefix (e.g. `figma:figma-use-figjam`). Before saying a skill is missing, look on disk: `~/.claude/skills/<name>/SKILL.md` for own skills, `~/.claude/plugins/cache/` for plugin skills. A skill can be installed but left out of the skill list; if it's on disk, load it with the Skill tool or ask Laras to type `/<name>`. Only if it's not on disk, say so in one line and use the fallback.
- **Commits.** Laras approves every commit and push: show files, message and branch, wait for a yes, stage only those files. Scan staged changes for secrets and keep the `gitleaks` pre-commit hook passing; never `--no-verify`. Commit as Laras's own git identity. Never add `Co-Authored-By` or "Generated with Claude Code" lines.
- **Values are `{placeholders}`, never made up.** In every page, mock and prototype, anything that changes per person, item or moment is written in curly braces: `Welcome, {username}`, `{readerCount} Readers`, `{date}`, `{qorAddress}`. Never invent a name, number, date or amount to fill a slot. Fixed text (labels, buttons, headings, sentences) is written out. Only true, fixed facts may appear as plain text (e.g. "ML-KEM-1024"). Examples from the plan stay examples and never become product copy.
- **Title Case** for UI labels (headings, buttons, nav, tabs, form labels, table headers, short statuses), written in the text, not with CSS. Sentences stay sentence case.
- **Dev server:** reuse a running localhost; never stop or restart it without Laras's yes.
- **Chats:** name them `data-armor-01`, `-02`, …. When a chat gets long, say so, make sure the files hold everything, and give a paste-ready start message for the next chat.
- Laras's own life stays out of the app, its examples and public texts. Laras has other projects: don't name them in this repo, compare them, or plan Laras's time across them. Keep costs low (free tiers).
- **Never:** secrets outside gitignored `.env*`; open or copy any file that holds wallet words; mainnet or real funds; writes to Supabase Prod outside P7.

## Skills

- All code, every phase: `ponytail`.
- Every UI change, from P4 on: `better-interface`. Check the change with it before saying it's done; fix what it finds, but ask first if a fix changes the approved look.
- P1 Idea: `grilling`, `domain-modeling`.
- P2 Stories + flow: `figma:figma-use-figjam`, `figma:figma-generate-diagram`.
- P3 Samples, P4 All pages: `frontend-design:frontend-design`.
- P5 Plan: `to-tickets`.
- P6 Build: `tdd`, `codebase-design` (once, for the architecture), `clean-code`, `supabase:supabase`, `supabase:supabase-postgres-best-practices`; `/simplify` if code feels bloated.
- P7 Test + ship: `/code-review`, `/security-review`.

## Shared components

- `Logo` — `components/logo.tsx`: the Data Armor mark (logo B, "Taped Box"), prop `size` (px, default 24). Uses the `ink` and `seal` colour tokens. The same mark is the site icon, `app/icon.svg`.
- `Button` — `components/button.tsx`: the one button. `variant` primary / secondary / link, `loading` (spinner, disabled), `href` makes it a link (external opens a new tab).
- `Field` — `components/field.tsx`: the one text input. `label`, `hint`, `error`, `multiline` (textarea).
- `Checkbox` — `components/checkbox.tsx`: native checkbox with its label as the click target.
- `Notice` — `components/notice.tsx`: the one message box for errors, empty states and short help. `tone` info / error, `title`.
- `Status` — `components/status.tsx`: one step or transaction line: waiting / running / done / failed, with a detail under it. Prop `step`: while waiting, a plain step number shows instead of an icon, plus "Waiting" when there is no detail (an empty circle looked clickable, Laras 30 Nov).
- `AddressChip` — `components/address-chip.tsx`: an address or id with a copy button (uses `CopyButton`).
- `CopyButton` — `components/copy-button.tsx`: the one copy button. With `label`: a secondary button with text (e.g. Copy Words); without: an icon button. Shows "Copied" for 2 s.
- `Seal` + `lockedBar` — `components/seal.tsx`: the guilloché rosette (blue when unchanged; red with one straight cut through the rings when `changed`) and the striped "locked value" bar.
- `Header` — `components/header.tsx`: the one site header (logo, How It Works, Check a Row, Docs, GitHub, Try It; all shown on phones too, Laras 1 Dec).
- `OpenedField` + `StampLine` — `components/opened-field.tsx`: one line of an opened row inside a `dl` (the value, or the locked bar when sealed; `changed` marks it, `wavy` marks it with a wavy underline only, as on Two Shelves) and the stamp line (time on chain + tx link, or "Not found on chain"). Also exports `when` (date format). Used by Open and Check a Row.
- `TrySteps` — `components/try-steps.tsx`: the Try It progress (Fill a Row → Armor and Save → Two Shelves → Open) plus the signed-in address (prop `address`). On phones: numbered circles with only the current step's name (Laras picked A, 1 Dec). Shown by `app/(app)/try/signed-in.tsx`, which sends anyone without keys in memory to Sign In.
- `OpenFromFile` — `app/(app)/try/open-from-file.tsx`: the Open From File button (picks a downloaded row file, keeps it in memory, goes to Open). Prop `variant` primary / secondary. Used on Two Shelves and on the red Open result.
- Not built yet (YAGNI until a page needs one): modal/sheet, toast, skeleton, select. Testnet banner lives in `app/(app)/layout.tsx`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
