/** Isometric cube from the danoglez.dev identity. */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 30) / 26} viewBox="-36 -42 72 84" aria-hidden="true">
      <polygon points="0,-40 34.6,-20 0,0 -34.6,-20" fill="#2DD4C4" />
      <polygon points="-34.6,-20 0,0 0,40 -34.6,20" fill="#13A89E" />
      <polygon points="0,0 34.6,-20 34.6,20 0,40" fill="#1677F0" />
    </svg>
  );
}
