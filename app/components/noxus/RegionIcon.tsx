import type { RegionKey } from '../../lib/noxus';

/**
 * Region marks drawn inline (no image request, no third-party asset).
 * Flags are simplified for a 20-28 px badge: the Saudi flag as a green field
 * with a white bar standing in for the shahada and sword (the shahada is not
 * reproduced at icon size, out of respect for the text), the US flag as
 * stripes and a canton. The global mark is a plain globe.
 */
export function RegionIcon({ region, className }: { region: RegionKey; className?: string }) {
  if (region === 'sa') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true" focusable="false">
        <rect width="30" height="20" rx="2" fill="#006C35" />
        <rect x="7" y="7.5" width="16" height="2.2" rx="1.1" fill="#fff" opacity=".92" />
        <rect x="8" y="12.5" width="14" height="1.2" rx=".6" fill="#fff" opacity=".92" />
      </svg>
    );
  }
  if (region === 'us') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true" focusable="false">
        <rect width="30" height="20" rx="2" fill="#fff" />
        {[0, 2, 4, 6, 8, 10, 12].map((i) => (
          <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#B22234" />
        ))}
        <rect width="13" height={(20 / 13) * 7} fill="#3C3B6E" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <circle cx="12" cy="12" r="9.2" />
      <path d="M2.8 12h18.4M12 2.8c2.6 2.6 3.9 5.6 3.9 9.2S14.6 18.6 12 21.2M12 2.8C9.4 5.4 8.1 8.4 8.1 12s1.3 6.6 3.9 9.2" />
    </svg>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 10.5l3.6 3.6 7.4-8.2" />
    </svg>
  );
}
