const results = [
  {
    match: "NAP vs ARS / INT vs MUN",
    stake: "GHS 300",
    returned: "+1,355.95",
  },
  {
    match: "HDH vs SCF / POR vs JUV",
    stake: "GHS 130",
    returned: "+848.11",
  },
  {
    match: "TOT vs ARS / LIV vs MUN",
    stake: "GHS 200",
    returned: "+1,028.79",
  },
  {
    match: "ARS vs MCI / INT vs FCB / PSG vs BMU",
    stake: "GHS 400",
    returned: "+1,052.98",
  },
  {
    match: "BMU vs VCF / PSG vs CHE",
    stake: "GHS 200",
    returned: "+670.78",
  },
  {
    match: "Multiple — 3 Legs",
    stake: "GHS 500",
    returned: "+3,045.17",
  },
];

const summary = [
  { value: "GHS 7,256", label: "Single day" },
  { value: "6 / 6", label: "Win rate" },
  { value: "2x – 5x", label: "Average return" },
];

export default function Leaderboard() {
  return (
    <section
      id="leaderboard"
      className="scroll-mt-28 border-t border-transparent bg-white/1.5"
    >
      <div className="section-wrap py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-green">
            SAMPLE RESULTS
          </p>
          <h2 className="wide mt-4 text-4xl font-extrabold tracking-[-0.04em] sm:text-6xl">
            Prediction history
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-muted">
            Example match records and returns shown for demonstration.
          </p>
        </div>

        <ul className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((result) => (
            <li
              key={result.match}
              className="rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-green/40"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold leading-6 text-text">
                  {result.match}
                </h3>
                <span className="shrink-0 rounded-md bg-red/10 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-red">
                  WON
                </span>
              </div>

              <div className="mt-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">Stake</p>
                  <p className="mt-1 font-bold">{result.stake}</p>
                </div>
                <p className="wide text-2xl font-extrabold tracking-tight text-red sm:text-3xl">
                  +{result.returned}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mx-auto mt-8 grid max-w-6xl gap-5 rounded-2xl border border-red/25 bg-red/4.5 px-5 py-7 sm:grid-cols-3 sm:px-8">
          {summary.map((item) => (
            <div key={item.label} className="text-center">
              <p className="wide text-3xl font-extrabold tracking-tight text-red sm:text-4xl">
                {item.value}
              </p>
              <p className="mt-1 text-xs font-medium tracking-wide text-muted">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}