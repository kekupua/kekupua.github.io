export function Seal() {
  return (
    <svg width="52" height="52" viewBox="0 0 54 54" fill="currentColor" aria-hidden="true">
      <clipPath id="seal">
        <circle cx="27" cy="27" r="26" />
      </clipPath>
      <g clipPath="url(#seal)">
        <circle cx="26" cy="14" r="12.5" fill="#e46034" />
        <path
          d="M0 24 11 14 21 25 34 9 54 26V35Q40 36 32 32Q17 24 0 34Z"
          stroke="var(--paper)"
          strokeWidth="1.8"
        />
        <path d="M23 25 34 11 40 18 34 16 34 20 31 19Z" fill="var(--paper)" />
        <path d="M0 36Q14 26 30 34T54 34V40Q44 47 26 39T0 41ZM0 44Q10 35 26 42T54 43V54H0Z" />
      </g>
    </svg>
  );
}

// Depth contours radiate from opposite corners of the plate.
export function Contours() {
  return (
    <svg
      className="contours"
      viewBox="0 0 1200 500"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i}>
          <path
            transform={`translate(${i * 10} ${-i * 9})`}
            d="M880 -175 C944 36 1005 -49 1022 40 S1119 91 1150 155 S1236 201 1352 292"
          />
          <path
            transform={`translate(${-i * 14} ${i * 6})`}
            d="M-87 353 C-58 459 73 382 122 470 S252 488 280 567"
          />
        </g>
      ))}
    </svg>
  );
}
