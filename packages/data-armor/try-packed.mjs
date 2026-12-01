// T-6.2: pack the package, install it in a fresh scratch project, typecheck a consumer, then run
// armorRow → openRow live on testnet with new keys (made in memory, never printed or saved).
// Usage (from the repo root): node packages/data-armor/try-packed.mjs
// It prints a new address; send it test QOR from the faucet, and the run goes on by itself.
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: "inherit" });
const pkg = new URL(".", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const dir = mkdtempSync(join(tmpdir(), "data-armor-try-"));
console.log(`Scratch project: ${dir}`);

run(`npm pack --pack-destination "${dir}"`, pkg);
writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "scratch", private: true, type: "module" }));
const { version } = JSON.parse(readFileSync(join(pkg, "package.json"), "utf8"));
run(`npm install --no-audit --no-fund ./data-armor-${version}.tgz typescript@5.9.3`, dir);

writeFileSync(
  join(dir, "try.ts"),
  `import { armorRow, balance, FAUCET_URL, keysFromWords, makeWords, NEEDED_UQOR, openRow, registerPadlock, registerSigningKey, signCard, waitForTx } from "data-armor";

const keys = keysFromWords(makeWords());
console.log(\`Send test QOR to \${keys.address} at \${FAUCET_URL}\`);
for (const end = Date.now() + 20 * 60_000; (await balance(keys.address)) < NEEDED_UQOR; ) {
  if (Date.now() > end) throw new Error("No test QOR arrived in 20 minutes.");
  await new Promise((r) => setTimeout(r, 5000));
}
console.log("Funded. Registering the signing key and the padlock…");
await waitForTx(await registerSigningKey(keys));
await waitForTx(await registerPadlock(keys));

const row = { name: "{customerName}", phone: "{customerPhone}", note: "{customerNote}" };
const stored = await armorRow(row, { secret: ["phone", "note"], readers: [signCard(keys)], keys, rowKey: crypto.randomUUID() });
console.log("Stored:", { name: stored.name, phone: String(stored.phone).slice(0, 24) + "…", fingerprint: stored.armor.fingerprint, stamp: stored.armor.stamp });
const opened = await openRow(stored, keys);
console.log("Opened:", opened);
if (opened.state !== "unchanged" || JSON.stringify(opened.fields) !== JSON.stringify(row)) throw new Error("T-6.2 failed: the row didn't come back.");
console.log("T-6.2 passed: the row came back unchanged.");
`,
);
writeFileSync(
  join(dir, "tsconfig.json"),
  JSON.stringify({ compilerOptions: { module: "nodenext", target: "es2022", strict: true, noEmit: true, allowImportingTsExtensions: true }, files: ["try.ts"] }),
);
run("npx tsc", dir); // the package's types work for a plain Node + TypeScript consumer
run("node try.ts", dir); // Node strips the types
