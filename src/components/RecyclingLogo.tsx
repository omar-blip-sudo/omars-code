export function RecyclingLogo() {
  return (
    <div
      className="flex flex-col items-center justify-center py-4 select-none"
      aria-label="LoopStreak Recycling Emblem"
    >
      <div className="flex items-center gap-3">
        <svg
          width="44"
          height="44"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-[#041812] shrink-0"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeOpacity="0.22"
          />
          <path
            d="M23.5 18.5L31.5 11.5L39.5 18.5"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M31.5 12.5V22.5"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M44.5 23.5L51 34.5C52.4 36.9 50.7 40 47.9 40H39"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M43 35.5L38.5 40L43 44.5"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M28 45.5H16.1C13.3 45.5 11.6 42.4 13 40L18.8 30"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.2 31.8L19.2 29.3L21.7 34.3"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className="text-left">
          <p className="font-display text-lg font-extrabold tracking-tight text-[#041812] leading-none">
            Recycle Loop
          </p>
          <p className="mt-1 text-xs font-semibold text-[#041812]/75 tracking-wide">
            Plastic · Paper · Other
          </p>
        </div>
      </div>
    </div>
  );
}
