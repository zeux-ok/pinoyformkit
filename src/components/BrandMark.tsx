interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="#0F3D8C" />
      <circle cx="32" cy="27.5" r="8.2" fill="#F5B700" />
      <g stroke="#F5B700" strokeWidth="3" strokeLinecap="round">
        <line x1="32" y1="10.5" x2="32" y2="15" />
        <line x1="32" y1="40" x2="32" y2="44.5" />
        <line x1="15" y1="27.5" x2="19.5" y2="27.5" />
        <line x1="44.5" y1="27.5" x2="49" y2="27.5" />
        <line x1="20" y1="15.5" x2="23.2" y2="18.7" />
        <line x1="40.8" y1="36.3" x2="44" y2="39.5" />
        <line x1="44" y1="15.5" x2="40.8" y2="18.7" />
        <line x1="23.2" y1="36.3" x2="20" y2="39.5" />
      </g>
      <path
        d="M21 48.5l6.5 5.2L43 41"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
