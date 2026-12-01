import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

// T-6.1: the built package exports the library, with types.
const names = ["armorRow", "openRow", "makeWords", "keysFromWords", "wordsProblem", "registerSigningKey", "registerPadlock", "signCard", "checkCard", "waitForTx"];

test("the built package exports armorRow, openRow, the 24-word helper and padlock registration, with types", async () => {
  execSync("npx tsc -p packages/data-armor", { stdio: "inherit" });
  const built = "../packages/data-armor/dist/index.js"; // a variable, so tsc doesn't need dist to exist
  const lib: Record<string, unknown> = await import(built);
  const types = readFileSync("packages/data-armor/dist/index.d.ts", "utf8");
  for (const name of names) {
    expect(typeof lib[name], name).toBe("function");
    expect(types, name).toContain(name);
  }
}, 60_000);
