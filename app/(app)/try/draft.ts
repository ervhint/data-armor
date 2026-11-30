import type { RecipientCard } from "@qorechain/qoreseal";
import { lockRow, signBox, stampOnChain, type Armor, type Row, type Stored } from "@/lib/armor";
import type { Keys } from "@/lib/keys";

// The row being armored, kept in browser memory only: a reload drops it with the keys (NF-2, NF-3).
// Each step's result is kept, so Try Again starts at the step that failed and never stamps twice (AC-3.7).
export type Draft = {
  row: Row;
  secret: string[];
  readers: RecipientCard[];
  locked?: Awaited<ReturnType<typeof lockRow>>;
  armor?: Armor;
  stamp?: Awaited<ReturnType<typeof stampOnChain>>;
  id?: number;
  failed?: string;
  running?: boolean;
};

/** Browser memory between Try It pages: the row being armored, and the file picked with Open From File. */
export const pending: { draft?: Draft; file?: { name: string; stored: Stored } } = {};

/** Index of the step to run next: 0 Lock, 1 Sign, 2 Stamp, 3 Save, 4 done. */
export const nextStep = (d: Draft) => (d.id ? 4 : d.stamp ? 3 : d.armor ? 2 : d.locked ? 1 : 0);

/** Run the steps from the first one not done yet; `changed` re-renders after each. */
export async function armorAndSave(d: Draft, keys: Keys, changed: () => void) {
  if (d.running) return; // React's dev double-run, or a second click
  d.running = true;
  d.failed = undefined;
  changed();
  try {
    d.locked ??= await lockRow(d.row, d.secret, d.readers);
    changed();
    d.armor ??= await signBox(d.locked, keys);
    changed();
    d.stamp ??= await stampOnChain(d.armor, keys);
    changed();
    const stored = { ...d.locked.fields, armor: { ...d.armor, stamp: d.stamp.hash } };
    const res = await fetch("/api/shelf", { method: "POST", body: JSON.stringify(stored) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? "Supabase didn't take the row.");
    d.id = body.id;
  } catch (e) {
    d.failed = e instanceof TypeError ? "Couldn't reach the network. Check your connection." : e instanceof Error ? e.message : String(e);
  } finally {
    d.running = false;
    changed();
  }
}
