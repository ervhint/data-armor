import { expect, test } from "vitest";
import { rowFromText } from "@/app/(app)/check/row-text";

// T-7.3 (logic half): anything that isn't an armored row says plainly why it isn't protected; it never reaches openRow.
const armor = { v: 3, key: "row-1", secret: ["phone"], readable: ["name"], readers: ["qor1x"], signer: "qor1x", signature: { classical: { signature: "{signature}" } }, fingerprint: "ab", stamp: "CD".repeat(32) };

test.each([
  ["text that isn't JSON", "name: {customerName}", "This isn't JSON. Copy the whole row as JSON, braces included."],
  ["JSON that isn't one row", "[1, 2]", "This is JSON, but not one row. Paste a single row: one object in braces."],
  ["a plain row with no armor", '{"name": "{customerName}"}', "This row has no armor column, so it was never armored. Anyone with access to the database can read and change it."],
  ["an armor in another format", '{"name": "x", "armor": {"v": 1}}', "The armor column isn't in Data Armor's format (v3), so this row can't be checked."],
  ["an armor column with text that isn't JSON", '{"name": "x", "armor": "yes"}',"The armor column isn't in Data Armor's format (v3), so this row can't be checked."],
])("%s → not protected, with the reason", (_, text, problem) => {
  expect(rowFromText(text)).toEqual({ problem });
});

test("an armored row comes back ready to check, from an object, a one-row array or an armor kept as text", () => {
  const row = { name: "{customerName}", phone: "qoreseal:{sealed}", armor };
  expect(rowFromText(JSON.stringify(row))).toEqual({ stored: row });
  expect(rowFromText(JSON.stringify([row]))).toEqual({ stored: row });
  expect(rowFromText(JSON.stringify({ ...row, armor: JSON.stringify(armor) }))).toEqual({ stored: row });
});
