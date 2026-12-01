import { isArmor, type Stored } from "@/lib/armor";

/** Pasted or uploaded text → a row ready for openRow, or why it isn't protected (AC-7.3). */
export function rowFromText(text: string): { stored: Stored } | { problem: string } {
  let row: unknown;
  try {
    row = JSON.parse(text);
  } catch {
    return { problem: "This isn't JSON. Copy the whole row as JSON, braces included." };
  }
  if (Array.isArray(row) && row.length === 1) row = row[0]; // SQL tools often copy one row as a list of one
  if (!row || typeof row !== "object" || Array.isArray(row)) return { problem: "This is JSON, but not one row. Paste a single row: one object in braces." };

  let { armor } = row as { armor?: unknown };
  if (armor === undefined || armor === null) {
    return { problem: "This row has no armor column, so it was never armored. Anyone with access to the database can read and change it." };
  }
  if (typeof armor === "string") {
    try {
      armor = JSON.parse(armor); // some databases hand JSON columns back as text
    } catch {} // not JSON: the format check below says so
  }
  if (!isArmor(armor)) return { problem: "The armor column isn't in Data Armor's format (v3), so this row can't be checked." };
  return { stored: { ...row, armor } };
}
