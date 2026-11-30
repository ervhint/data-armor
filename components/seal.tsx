// The seal: a guilloché rosette (banknote-style line pattern) drawn as SVG paths.
// Blue and in line = unchanged. Red with the inner ring slipped out of line = changed.
// Colour comes from the parent's text colour (text-seal / text-changed).

function rosette(R: number, r: number, d: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 720; i++) {
    const t = (i / 720) * Math.PI * 2 * 7;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    pts.push(`${(100 + x).toFixed(2)},${(100 + y).toFixed(2)}`);
  }
  return "M" + pts.join("L");
}

const outer = rosette(70, 10, 24);
const inner = rosette(48, 6, 14);
const turns = Array.from({ length: 10 }, (_, i) => i * 3.6);

export default function Seal({ changed, className, label }: { changed: boolean; className: string; label?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      {turns.map((a) => (
        <g key={a} fill="none" stroke="currentColor" strokeWidth="0.35">
          <path d={outer} transform={`rotate(${a} 100 100)`} />
          <path d={inner} style={{ "--a": `${a}deg` } as React.CSSProperties} className={`seal-ring ${changed ? "slipped" : ""}`} />
        </g>
      ))}
      {label && (
        <text x="100" y="101" textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="700" fill="currentColor">
          {label}
        </text>
      )}
    </svg>
  );
}

// Striped bar that stands for a locked (unreadable) value.
export const lockedBar =
  "inline-block h-4 w-full align-middle bg-[repeating-linear-gradient(135deg,var(--color-ink)_0_2px,transparent_2px_6px)]";
