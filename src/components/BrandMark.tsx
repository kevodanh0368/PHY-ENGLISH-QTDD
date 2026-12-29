interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 34, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#101827" />
      <ellipse
        cx="20"
        cy="20"
        rx="13.5"
        ry="5.8"
        transform="rotate(-32 20 20)"
        stroke="#38BDF8"
        strokeWidth="1.6"
        strokeOpacity="0.9"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="13.5"
        ry="5.8"
        transform="rotate(32 20 20)"
        stroke="#94A3B8"
        strokeWidth="1.3"
        strokeOpacity="0.55"
      />
      {/* Acoustic soundwave bars integrated inside the atomic core */}
      <line x1="14.5" y1="18" x2="14.5" y2="22" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="17.25" y1="15" x2="17.25" y2="25" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="20" y1="13" x2="20" y2="27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <line x1="22.75" y1="15.5" x2="22.75" y2="24.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="25.5" y1="18" x2="25.5" y2="22" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
