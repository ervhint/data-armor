// The fixed example table on Try It (D-15): id, label, input hint, the value's placeholder.
export const customerFields = [
  { id: "name", label: "Name", hint: "Customer's name", value: "{customerName}" },
  { id: "phone", label: "Phone", hint: "Customer's phone number", value: "{customerPhone}" },
  { id: "note", label: "Note", hint: "A private note about the customer", value: "{customerNote}" },
];

export type Shelf = { saved: boolean; changed: boolean; secret: string[] };
