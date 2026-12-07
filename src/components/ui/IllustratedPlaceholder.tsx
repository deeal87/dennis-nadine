/**
 * Hand-drawn placeholder scene for entries without a photo: pastel sky in a
 * per-entry hue, rolling hills, sakura petals and a little mochi mascot that
 * holds up the category emoji as a sticker. Pure SVG – no network, follows
 * light/dark through CSS variables, deterministic per entry.
 */

interface IllustratedPlaceholderProps {
  emoji: string;
  label: string;
  seed?: string;
}

/** Small deterministic PRNG so every entry gets its own, stable scene. */
function random(seed: string): () => number {
  let state = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 10_000) / 10_000;
  };
}

const PETAL = 'M0 -6 C4 -6 6 -2 4 2 C3 4 1 5 0 6 C-1 5 -3 4 -4 2 C-6 -2 -4 -6 0 -6Z';

export function IllustratedPlaceholder({ emoji, label, seed = label }: IllustratedPlaceholderProps) {
  const rand = random(seed || emoji);
  const hue = Math.floor(rand() * 360);
  const mirror = rand() > 0.5;
  const petals = Array.from({ length: 6 }, () => ({ x: 20 + rand() * 360, y: 15 + rand() * 150, r: rand() * 360, s: 0.7 + rand() * 0.8 }));
  const sparkles = Array.from({ length: 3 }, () => ({ x: 30 + rand() * 340, y: 20 + rand() * 90, s: 0.6 + rand() * 0.6 }));

  return (
    <div
      role="img"
      aria-label={label}
      className="absolute inset-0"
      style={{
        backgroundColor: `hsl(${hue} 75% 88% / 0.55)`,
        backgroundImage: `linear-gradient(180deg, hsl(${hue} 85% 90% / .7), hsl(${(hue + 40) % 360} 80% 86% / .55))`,
      }}
    >
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
        {/* sun */}
        <circle cx={mirror ? 110 : 290} cy="70" r="34" fill={`hsl(${(hue + 30) % 360} 95% 92%)`} opacity=".9" />
        {sparkles.map((s, i) => (
          <path
            key={i}
            transform={`translate(${s.x} ${s.y}) scale(${s.s})`}
            d="M0 -9 C1 -3 3 -1 9 0 C3 1 1 3 0 9 C-1 3 -3 1 -9 0 C-3 -1 -1 -3 0 -9Z"
            fill="#fff"
            opacity=".85"
          />
        ))}
        {/* hills */}
        <path d="M0 225 C70 190 140 200 210 222 C280 244 340 210 400 200 V300 H0Z" fill="var(--surface)" opacity=".45" />
        <path d="M0 255 C90 230 170 238 250 252 C320 264 360 248 400 240 V300 H0Z" fill="var(--surface)" opacity=".75" />
        {petals.map((p, i) => (
          <path key={i} d={PETAL} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`} fill="#ffb7cf" opacity=".8" />
        ))}
      </svg>

      {/* mochi mascot cheering with the category sticker */}
      <div className="absolute bottom-[7%] left-1/2 flex w-[min(52%,11rem)] -translate-x-1/2 flex-col items-center" aria-hidden>
        <span
          className="grid aspect-square w-[58%] place-items-center rounded-full border-4 border-white bg-white/85 shadow-[0_6px_18px_-6px_rgb(60_30_90/.35)] motion-safe:animate-float"
          style={{ rotate: `${mirror ? 8 : -8}deg`, fontSize: 'clamp(1.1rem, 13cqw, 2.6rem)' }}
        >
          {emoji}
        </span>
        <svg viewBox="-60 -46 120 62" className="-mt-[6%] w-full drop-shadow-[0_4px_6px_rgb(60_30_90/.12)]">
          <g transform={mirror ? 'scale(-1 1)' : undefined}>
            <ellipse cx="0" cy="12" rx="40" ry="4.5" fill="#000" opacity=".07" />
            <ellipse cx="-40" cy="-26" rx="7" ry="9" transform="rotate(-30 -40 -26)" fill="#fff" />
            <ellipse cx="40" cy="-26" rx="7" ry="9" transform="rotate(30 40 -26)" fill="#fff" />
            <path d="M-40 10 C-42 -24 -21 -40 0 -40 C21 -40 42 -24 40 10 C31 14 -31 14 -40 10Z" fill="#fff" />
            <path d="M-30 -16 C-26 -31 -11 -35 2 -34" stroke={`hsl(${hue} 70% 90%)`} strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="-12" cy="-8" rx="3.3" ry="4.3" fill="#3a2d52" />
            <ellipse cx="12" cy="-8" rx="3.3" ry="4.3" fill="#3a2d52" />
            <circle cx="-11" cy="-9.6" r="1.1" fill="#fff" />
            <circle cx="13" cy="-9.6" r="1.1" fill="#fff" />
            <ellipse cx="-23" cy="0" rx="6" ry="3.5" fill="#ff9dbd" opacity=".75" />
            <ellipse cx="23" cy="0" rx="6" ry="3.5" fill="#ff9dbd" opacity=".75" />
            <path d="M-5 0 Q0 5.5 5 0" stroke="#3a2d52" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}
