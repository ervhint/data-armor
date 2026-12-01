import { lockedBar } from "./seal";
import { txUrl } from "@/lib/chain";

export const when = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

/** One line of an opened row (inside a `dl`): the value, or the locked bar when it stayed sealed; marked when Act as Admin changed it. */
export default function OpenedField({ label, value, changed }: { label: string; value?: string; changed?: boolean }) {
  return (
    <>
      <dt className="text-ink/70 break-words">{label}</dt>
      <dd className={`break-words ${changed ? "font-semibold text-changed" : ""}`}>
        {value === undefined ? <><span className={`${lockedBar} max-w-36`} /><span className="sr-only">Locked</span></> : value}
        {changed && <span className="ms-2 font-normal">One letter changed here</span>}
      </dd>
    </>
  );
}

/** The stamp line (inside a `dl`): its time on chain and the tx link, or "Not found on chain". */
export function StampLine({ stamp }: { stamp?: { hash: string; time: string } }) {
  return (
    <>
      <dt className="text-ink/70">Stamp</dt>
      <dd>
        {stamp ? (
          <>On chain since {when(stamp.time)}: <a href={txUrl(stamp.hash)} target="_blank" rel="noopener noreferrer" className="font-mono underline break-all">{stamp.hash}</a></>
        ) : (
          <span className="font-semibold text-changed">Not found on chain</span>
        )}
      </dd>
    </>
  );
}
