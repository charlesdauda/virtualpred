import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiDiamondLine,
  RiVipCrownLine,
} from "@remixicon/react";
import logo from "../assets/virtualpredlogo.png";
import { getCurrentUser } from "../lib/api";
import { formatCredits } from "../lib/formatCredits";
import {
  createPaymentOrder,
  getPackages,
  type PackageOption,
} from "../lib/paymentApi";

export default function Packages() {
  const navigate = useNavigate();

  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [creditBalance, setCreditBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [buyingCode, setBuyingCode] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    Promise.allSettled([getPackages(), getCurrentUser()]).then(
      ([packageResult, userResult]) => {
        if (!active) return;

        if (packageResult.status === "fulfilled") {
          setPackages(packageResult.value);
        } else {
          setError("Could not load packages. Make sure the backend is running.");
        }

        if (userResult.status === "fulfilled") {
          setCreditBalance(userResult.value.creditBalance ?? 0);
        }

        setLoading(false);
      },
    );

    return () => {
      active = false;
    };
  }, []);

  async function buyPackage(packageCode: string) {
    setError("");
    setBuyingCode(packageCode);

    try {
      const payment = await createPaymentOrder(packageCode);
      navigate(`/checkout/${payment.id}`);
    } catch (buyError) {
      const message =
        buyError instanceof Error
          ? buyError.message
          : "Could not start checkout.";

      if (/sign in|session/i.test(message)) {
        navigate("/signin", { state: { from: "/packages" } });
      } else {
        setError(message);
      }
    } finally {
      setBuyingCode(null);
    }
  }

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

          <Link
            to="/dashboard"
            aria-label="VirtualPred home"
            className="flex-1"
          >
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
              Choose a package to add credits or unlock unlimited predictions.
            </p>
          </div>

          <span className="flex shrink-0 items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-400/5 px-3 py-1.5 text-cyan-300">
            <RiDiamondLine size={18} aria-hidden="true" />
            <span className="text-sm font-bold">
              {formatCredits(creditBalance)}
            </span>
          </span>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-950/20 px-4 py-3 text-sm font-semibold text-amber-200">
          <span aria-hidden="true">⚠️</span>
          Credits are added after an admin verifies your Telecel payment.
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-500/30 bg-red-950/20 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-center text-muted">Loading packages…</p>
        ) : (
          <div className="mt-7 space-y-5">
            {packages.map((item) => (
              <PackageCard
                key={item.code}
                item={item}
                pending={buyingCode === item.code}
                disabled={buyingCode !== null}
                onBuy={() => void buyPackage(item.code)}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function PackageCard({
  item,
  pending,
  disabled,
  onBuy,
}: {
  item: PackageOption;
  pending: boolean;
  disabled: boolean;
  onBuy: () => void;
}) {
  const isFeatured = item.code === "premium";
  const quantity = item.accessDays > 0 ? "Unlimited" : String(item.credits);

  return (
    <article
      className={`relative flex min-h-102.5 w-full flex-col rounded-[1.7rem] border bg-[#080b09] p-5 shadow-2xl sm:p-7 ${
        isFeatured
          ? "border-green/70 shadow-green/10"
          : "border-white/10 shadow-red/5"
      }`}
    >
      {item.badge && (
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-green px-4 py-1 text-xs font-bold text-bg">
          {item.badge}
        </span>
      )}

      <div className="flex items-center gap-3">
        <RiVipCrownLine
          size={24}
          className="text-amber-400"
          aria-hidden="true"
        />
        <h2 className="text-lg font-extrabold uppercase tracking-wide text-muted">
          {item.name}
        </h2>
        <RiDiamondLine
          size={28}
          className="ml-1 text-cyan-300"
          aria-hidden="true"
        />
        <span className="text-3xl font-extrabold leading-none text-cyan-300">
          {quantity}
        </span>
      </div>

      <p className="mt-4 text-lg text-muted">
        {item.accessDays > 0
          ? `Unlimited predictions · ${item.accessDays} days`
          : `${item.credits} credits · ${item.usage}`}
      </p>

      <ul className="mt-5 space-y-2 text-sm leading-6 text-muted">
        <li>
          •{" "}
          {item.accessDays > 0
            ? `Unlimited predictions for ${item.accessDays} days after approval`
            : `${item.credits} credits added after payment approval`}
        </li>
        <li>
          •{" "}
          {item.accessDays > 0
            ? "No screenshot prediction limit during your active period"
            : item.usage}
        </li>
        <li>
          • Mixed markets: GG/NG, overs &amp; unders, 1X2, double chance &amp;
          more
        </li>
      </ul>

      <p className="mt-auto pt-5 text-lg font-extrabold">
        GH₵{item.amountGhs.toLocaleString("en-GH")}
      </p>

      <button
        type="button"
        disabled={disabled}
        onClick={onBuy}
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-green px-5 py-3 font-extrabold text-bg transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Preparing payment…" : "Buy"}
        <RiDiamondLine size={19} aria-hidden="true" />
        {item.name}
        <RiArrowRightLine size={18} aria-hidden="true" />
      </button>
    </article>
  );
}