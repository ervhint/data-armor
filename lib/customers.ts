// The fixed example table on Try It (D-15): id, label, input hint, the value's placeholder.
export const customerFields = [
  { id: "name", label: "Name", hint: "Customer's name", value: "{customerName}" },
  { id: "phone", label: "Phone", hint: "Customer's phone number", value: "{customerPhone}" },
  { id: "note", label: "Note", hint: "A private note about the customer", value: "{customerNote}" },
];

export type Shelf = { saved: boolean; changed: boolean; secret: string[] };

/** Why Armor and Save can't run yet ("Can't Armor Yet", AC-3.1); undefined when it can. */
export function rowProblem(values: Record<string, string>, secret: string[]) {
  if (!Object.values(values).some((v) => v.trim())) return "Fill in at least one field. There's nothing to armor yet.";
  if (!secret.length) return "Tick at least one secret field. A row with nothing secret doesn't need a box.";
}
