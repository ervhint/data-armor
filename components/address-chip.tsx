import CopyButton from "./copy-button";

// The one address display: a QoreChain address (or any id) with a copy button.
export default function AddressChip({ address }: { address: string }) {
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-md border border-line bg-white ps-2.5 text-sm">
      <span className="truncate font-mono">{address}</span>
      <CopyButton text={address} />
    </span>
  );
}
