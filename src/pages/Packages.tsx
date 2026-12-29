import { Link } from "react-router-dom";
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiDiamondLine,
  RiVipCrownLine,
} from "@remixicon/react";
import logo from "../assets/virtualpredlogo.png";

const packages = [
  {
    name: "Starter",
    credits: 3,
    price: "GH₵150",
    badge: "",
  },
  {
    name: "Pro",
    credits: 15,
    price: "GH₵600",
    badge: "Most popular",
  },
  {
    name: "Elite",
    credits: 30,
    price: "GH₵1,200",
    badge: "Best value",
  },
];

export default function Packages() {
  return (
    <main className="min-h-dvh bg-bg text-text">
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <nav className="mx-auto flex h-19 max-w-5xl items-center gap-4 px-5 sm:px-8">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-green/50 hover:text-text"
          >
            <RiArrowLeftLine size={19} aria-hidden="true" />
          </Link>

          <Link to="/dashboard" aria-label="VirtualPred home" className="flex-1">
            <img src={logo} alt="VirtualPred" className="h-9 w-auto" />
          </Link>

        </nav>
      </header>

      <div className="mx-auto max-w-240 px-5 pb-12 pt-7 sm:pt-9">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="wide text-4xl font-extrabold tracking-tight sm:text-5xl">
              Prediction Packages
            </h1>
            <p className="mt-2 max-w-xl leading-6 text-muted">
              Registration is free. Buy a package to get credits—each package
              sets how many games are predicted from your screenshot.
            </p>
          </div>

          <span className="flex shrink-0 items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-400/5 px-3 py-1.5 text-cyan-300">
            <RiDiamondLine size={18} aria-hidden="true" />
            <span className="text-sm font-bold">0</span>
          </span>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-950/20 px-4 py-3 text-sm font-semibold text-amber-200">
          <span aria-hidden="true">⚠️</span>
          You need at least 1 credit to unlock a prediction. Pick a package below.
        </div>

        <div className="mt-7 space-y-5">
          {packages.map((item) => (
            <PackageCard key={item.name} {...item} />
          ))}
        </div>
      </div>
    </main>
  );
}

function PackageCard({
  name,
  credits,
  price,
  badge,
}: {
  name: string;
  credits: number;
  price: string;
  badge: string;
}) {
  const isFeatured = name === "Pro";

  return (
    <article
      className={`relative flex min-h-102.5 w-full flex-col rounded-[1.7rem] border bg-[#080b09] p-5 shadow-2xl sm:p-7 ${
        isFeatured
          ? "border-green/70 shadow-green/10"
          : "border-white/10 shadow-red/5"
      }`}
    >
      {badge && (
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-green px-4 py-1 text-xs font-bold text-bg">
          {badge}
        </span>
      )}

      <div className="flex items-center gap-3">
        <RiVipCrownLine size={24} className="text-amber-400" aria-hidden="true" />
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-muted">
          {name}
        </h2>
        <RiDiamondLine size={28} className="ml-1 text-cyan-300" aria-hidden="true" />
        <span className="text-4xl font-extrabold leading-none text-cyan-300">
          {credits}
        </span>
      </div>

      <p className="mt-4 text-lg text-muted">
        {credits} credits · predicts 2 games
      </p>

      <ul className="mt-5 space-y-2 text-sm leading-6 text-muted">
        <li>• {credits} credits added after payment approval</li>
        <li>
          • Predicts <span className="font-bold text-green">2 games</span> from
          each screenshot you upload
        </li>
        <li>• Mixed markets: GG/NG, overs &amp; unders, 1X2, double chance &amp; more</li>
      </ul>

      <p className="mt-auto pt-5 text-lg font-extrabold">{price}</p>

      <button
        type="button"
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-green px-5 py-3 font-extrabold text-bg transition hover:brightness-110"
      >
        Buy
        <RiDiamondLine size={19} aria-hidden="true" />
        {name}
        <RiArrowRightLine size={18} aria-hidden="true" />
      </button>
    </article>
  );
}