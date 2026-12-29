const headlines = [
  "A fresh round is ready to play",
  "Make a prediction before kick-off",
  "Climb the table with every correct call",
  "Free to play · Points only",
];

export default function Ticker() {
  return (
    <div
      aria-label="Latest updates"
      className="overflow-hidden border-b border-transparent bg-[#190b0d]"
    >
      <div className="flex w-max animate-ticker hover:[animation-play-state:paused] motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1}
            className="flex shrink-0 items-center"
          >
            {headlines.map((headline) => (
              <li
                key={headline}
                className="flex items-center gap-3 whitespace-nowrap px-6 py-2.5 text-xs font-semibold tracking-wide text-text/85 sm:px-10 sm:text-sm"
              >
                <span className="size-1.5 rounded-full bg-green" />
                {headline}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}