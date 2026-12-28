interface JomiLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 24, text: "text-base" },
  md: { icon: 30, text: "text-lg" },
  lg: { icon: 40, text: "text-2xl" },
};

/**
 * Custom Jomi360 brand mark inspired by two trees rising from a sweeping land horizon.
 * Rendered in Jomi360's deep forest (#0b1714) and electric lime (#d4f36a) palette.
 */
export function JomiLogo({
  variant = "dark",
  size = "md",
  showWordmark = true,
  showTagline = false,
  className = "",
}: JomiLogoProps) {
  const { icon, text } = SIZE_MAP[size];
  const isDark = variant === "dark";

  const markPrimary = isDark ? "#d4f36a" : "#0b1714";
  const markSecondary = isDark ? "#e8f1e9" : "#70853f";
  const wordPrimary = isDark ? "text-white" : "text-[#0b1714]";
  const wordAccent = isDark ? "text-[#d4f36a]" : "text-[#70853f]";
  const taglineColor = isDark ? "text-[#808681]" : "text-[#7a847f]";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Smaller left tree (pin-leaf silhouette) */}
        <path
          d="M21 18C16.2 22.8 14 27 14 30.8C14 34.7 16.9 37.6 20.5 37.9V44.2H22V37.9C25.5 37.5 28 34.6 28 30.8C28 27 25.8 22.8 21 18Z"
          fill={markSecondary}
        />
        {/* Taller right tree (pin-leaf silhouette) */}
        <path
          d="M36 9C29.4 15.6 26.5 21.8 26.5 27.3C26.5 32.8 30.5 36.8 35.1 37.2V43.8H37.2V37.2C41.8 36.7 45.5 32.7 45.5 27.3C45.5 21.8 42.6 15.6 36 9Z"
          fill={markPrimary}
        />
        {/* Sweeping land horizon arc */}
        <path
          d="M6 52C14.5 41.2 29.5 36.8 45.8 40.4C50.6 41.5 54.8 43.3 58 45.6C51.8 44.3 44.7 43.8 37.2 44.5C25.6 45.6 14.4 48.2 6 52Z"
          fill={markPrimary}
        />
      </svg>

      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className={`font-display font-bold tracking-tight ${text} ${wordPrimary}`}>
            Jomi<span className={wordAccent}>360</span>
          </span>
          {showTagline ? (
            <span
              className={`mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] ${taglineColor}`}
            >
              Find Land. Invest Wisely.
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
