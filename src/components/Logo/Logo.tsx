/** The mark: a solid block with a ring and a dot cut out. Decorative; the name sits beside it. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M0 0H120V120H0Z M20 60a40 40 0 1 0 80 0a40 40 0 1 0 -80 0Z M32 60a28 28 0 1 0 56 0a28 28 0 1 0 -56 0Z M48 60a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z"
      />
    </svg>
  );
}
