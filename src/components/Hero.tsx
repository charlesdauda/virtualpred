const fixtures = [
  { match: "NORTH CITY vs RIVER FC", time: "TODAY · 18:00", score: "2 – 1" },
  { match: "UNITED vs ATHLETIC", time: "TODAY · 20:30", score: "1 – 0" },
  { match: "SPORTING vs ROVERS", time: "TOMORROW · 16:00", score: "2 – 2" },
  { match: "EASTSIDE vs WANDERERS", time: "TOMORROW · 18:30", score: "0 – 1" },
];

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-64 -top-56 size-136 rounded-full bg-red/10 blur-[130px]" />
        <div className="absolute -right-56 top-20 size-128 rounded-full bg-green/10 blur-[140px]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-transparent to-transparent" />
      </div>

      <div className="section-wrap grid min-h-162.5 items-center gap-14 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div className="max-w-2xl">
          <p className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-green/25 bg-green/5 px-4 py-2 text-xs font-bold tracking-[0.14em] text-green">
            <span className="size-2 rounded-full bg-green shadow-[0_0_12px_var(--green)]" />
            THE FOOTBALL PREDICTION GAME
          </p>

          <h1 className="wide text-5xl font-extrabold leading-[0.99] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Read the game.
            <br />
            <span className="text-green">Call the score.</span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Make your match predictions, collect points, and see how you stack
            up. A simple game for fans who back their football knowledge.
          </p>

          <div className="mt-9 flex flex-nowrap items-center gap-2">
            <a
              href="/signup"
              className="group inline-flex items-center gap-2 rounded-full bg-red px-3 py-3 text-xs font-bold text-white shadow-xl shadow-red/20 transition hover:-translate-y-0.5 hover:shadow-red/30 sm:gap-3 sm:px-7 sm:py-4 sm:text-sm"
            >
              Create account
              <span
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </a>
            <a
              href="#how"
              className="rounded-full border border-line bg-white/2 px-3 py-3 text-xs font-semibold text-text transition hover:border-green/50 hover:bg-white/4 sm:px-7 sm:py-4 sm:text-sm"
            >
              See how it works
            </a>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-x-3 border-t border-line/80 pt-6 sm:gap-x-8">
            {[
              ["Free", "to play"],
              ["Live", "prediction rounds"],
              ["Points", "and bragging rights"],
            ].map(([title, detail]) => (
              <p key={title} className="min-w-0 text-[11px] leading-5 text-muted sm:text-sm">
                <span className="block font-bold text-text">{title}</span>
                <span className="block">{detail}</span>
              </p>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-104">
          <div className="relative overflow-hidden rounded-[1.6rem] border border-line bg-surface shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-1 sm:px-5">
              <div>
                <p className="text-xs font-bold tracking-[0.15em] text-muted">
                  PREDICTION HISTORY
                </p>
                <h2 className="mt-1 text-lg font-bold">Your match picks</h2>
              </div>
              <span className="shrink-0 rounded-full border border-green/20 bg-green/10 px-3 py-2 text-xs font-bold text-green">
                4 SAMPLE PICKS
              </span>
            </div>

            <ul className="space-y-1 p-4">
              {fixtures.map((fixture, index) => (
                <li
                  key={fixture.match}
                  className="rounded-2xl border border-line bg-bg/70 px-4 py-1.5 sm:px-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold tracking-wide text-muted">
                      {fixture.time}
                    </span>
                    <span className="rounded-md bg-red/10 px-2.5 py-1 text-[10px] font-bold tracking-wide text-red">
                      PICK 0{index + 1}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-4">
                    <span className="min-w-0 text-sm font-bold text-text sm:text-base">
                      {fixture.match}
                    </span>
                    <span className="shrink-0 rounded-xl border border-green/20 bg-green/10 px-3 py-2 text-lg font-extrabold tracking-tight text-red sm:px-4 sm:text-xl">
                      {fixture.score}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-line px-4 py-1.5 text-xs sm:px-5">
              <span className="text-muted">Sample predictions</span>
              <a
                href="/signup"
                className="font-bold text-green transition hover:text-text"
              >
                Make yours <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}