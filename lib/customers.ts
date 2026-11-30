// The fixed example table on Try It (D-15): id, label, input hint, the value's placeholder.
export const customerFields = [
  { id: "name", label: "Name", hint: "Customer's name", value: "{customerName}" },
  { id: "phone", label: "Phone", hint: "Customer's phone number", value: "{customerPhone}" },
  { id: "note", label: "Note", hint: "A private note about the customer", value: "{customerNote}" },
];

/** Why Armor and Save can't run yet ("Can't Armor Yet", AC-3.1); undefined when it can. */
export function rowProblem(values: Record<string, string>, secret: string[]) {
  if (!Object.values(values).some((v) => v.trim())) return "Fill in at least one field. There's nothing to armor yet.";
  if (!secret.length) return "Tick at least one secret field. A row with nothing secret doesn't need armor.";
}

/** What Act as Admin changed (U5, D-35): one letter of one column, and the letter that was there. */
export type AdminChange = { field: string; at: number; was: string };

const isLetter = (c: string) => /[a-z]/i.test(c);
const nextLetter = (c: string) => (c === "z" ? "a" : c === "Z" ? "A" : String.fromCharCode(c.charCodeAt(0) + 1));
const putLetter = (value: string, at: number, letter: string) => value.slice(0, at) + letter + value.slice(at + 1);

/** The letter a dishonest admin changes: the middle letter of the first column with letters, readable columns first. */
export function pickLetter(row: Record<string, unknown>, columns: string[]): AdminChange | undefined {
  for (const field of columns) {
    const value = String(row[field] ?? "");
    const letters = [...value].flatMap((c, at) => (isLetter(c) ? [at] : []));
    const at = letters[Math.floor((letters.length - 1) / 2)];
    if (at !== undefined) return { field, at, was: value[at] };
  }
}

/** The column's value with the letter changed (Act as Admin) or put back (Undo). */
export const changedValue = (value: string, { at, was }: AdminChange) => putLetter(value, at, nextLetter(was));
export const undoneValue = (value: string, { at, was }: AdminChange) => putLetter(value, at, was);
