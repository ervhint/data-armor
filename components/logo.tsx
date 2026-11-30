// Data Armor mark (logo B, "Taped Box"): a box with tamper tape across it.
export default function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="8" className="fill-ink" />
      <rect x="0" y="25" width="64" height="14" className="fill-seal" />
      <path d="M0 25H64M0 39H64" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
