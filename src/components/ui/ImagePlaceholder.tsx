/**
 * Calm, typographic stand-in for entries without a photo: a softly tinted
 * surface (stable hue per entry) with the title's initial set large.
 * Works in light and dark through color-mix with the theme surface.
 */

function hueOf(seed: string): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

function initialOf(label: string): string {
  const letter = label.trim().match(/[\p{L}\p{N}]/u)?.[0];
  return letter ? letter.toLocaleUpperCase('de') : '·';
}

export function ImagePlaceholder({ label, seed = label }: { label: string; seed?: string }) {
  const hue = hueOf(seed || '?');
  return (
    <div
      role="img"
      aria-label={label}
      className="absolute inset-0 grid place-items-center"
      style={{ background: `color-mix(in oklab, hsl(${hue} 55% 58%) 16%, var(--surface-2))` }}
    >
      <span
        className="select-none font-semibold leading-none tracking-[-0.05em]"
        style={{ fontSize: 'clamp(1.5rem, 34cqw, 7rem)', color: `color-mix(in oklab, hsl(${hue} 45% 40%) 45%, transparent)` }}
        aria-hidden
      >
        {initialOf(label)}
      </span>
    </div>
  );
}
