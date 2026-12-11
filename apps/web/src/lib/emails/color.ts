/** Contrast helpers for the colour each freelancer chooses. All colours are `#rrggbb`. */
const WHITE = "#FFFFFF";
const BLACK = "#000000";
export const DARK_INK = "#0B1220";

export const isHexColor = (value: string | undefined): value is string => /^#[0-9a-f]{6}$/i.test(value ?? "");

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function mix(from: string, to: string, amount: number): string {
  const target = channels(to);
  return `#${channels(from)
    .map((v, i) =>
      Math.round(v + (target[i] - v) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Moves a colour towards black or white until it reads (4.5:1) on a background. */
function readableOn(color: string, background: string, towards: string): string {
  for (let amount = 0; amount < 1; amount += 0.05) {
    const candidate = mix(color, towards, amount);
    if (contrast(candidate, background) >= 4.5) return candidate;
  }
  return towards;
}

export interface AccentColors {
  background: string;
  /** Text on top of the accent: white, or dark ink when white does not reach 4.5:1 and ink reads better. */
  foreground: string;
  /** Outline that keeps a very light button visible on the white card. */
  border: string;
  link: string;
  linkDark: string;
}

export function accentColors(accent: string, darkCard: string): AccentColors {
  const light = contrast(accent, WHITE) < 4.5;
  return {
    background: accent,
    foreground: light && contrast(accent, DARK_INK) > contrast(accent, WHITE) ? DARK_INK : WHITE,
    border: light ? mix(accent, BLACK, 0.25) : accent,
    link: readableOn(accent, WHITE, BLACK),
    linkDark: readableOn(accent, darkCard, WHITE),
  };
}
