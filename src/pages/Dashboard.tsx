import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  RiArrowRightLine,
  RiDiamondLine,
  RiFootballLine,
  RiGamepadLine,
  RiLogoutBoxRLine,
} from "@remixicon/react";
import logo from "../assets/virtualpredlogo.png";
import aviatorImage from "../assets/aviator.png";
import spinBottleImage from "../assets/spin-bottle.png";
import Footer from "../components/Footer";
import { formatCredits } from "../lib/formatCredits";
import { getCachedCurrentUser, getCurrentUser, logout } from "../lib/api";

type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  creditBalance: number;
  unlimitedUntil: string | null;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(() => getCachedCurrentUser());
  const [loading, setLoading] = useState(() => !getCachedCurrentUser());

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((account) => {
        if (active) setUser(account);
      })
      .catch(() => {
        if (active) navigate("/signin");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleLogout() {
    await logout();
    navigate("/signin");
  }

  if (loading || !user) {
    return (
      <main className="min-h-dvh bg-bg" />
    );
  }

  const nameParts = user.fullName.trim().split(/\s+/);
  const firstName = nameParts[0] || "there";
  const hasUnlimited = Boolean(
    user.unlimitedUntil && new Date(user.unlimitedUntil).getTime() > Date.now(),
  );
  const initials = nameParts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <main className="min-h-dvh overflow-x-hidden bg-bg text-text">
      <header className="sticky top-0 z-30 h-19 border-b border-line bg-bg">
        <nav className="mx-auto flex h-full max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="/" aria-label="VirtualPred home">
            <img src={logo} alt="VirtualPred" className="h-10 w-auto" />
          </a>

          <div className="flex items-center gap-2.5">
            <span
              title={user.fullName}
              className="grid size-9 place-items-center rounded-full bg-red text-xs font-extrabold text-white"
            >
              {initials}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="grid size-9 place-items-center rounded-full border border-line text-muted transition hover:border-red/40 hover:text-text"
            >
              <RiLogoutBoxRLine size={18} aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      <div className="mx-auto w-full max-w-310 pb-12 pt-7 sm:px-8">
        <section className="flex items-end justify-between gap-4 pb-1">
          <div className="min-w-0">
            <h1 className="wide text-4xl font-extrabold uppercase tracking-tight sm:text-5xl">
              Hey, {firstName}{" "}
              <span aria-hidden="true" className="normal-case">
                👋
              </span>
            </h1>
            <p className="mt-2 text-base text-muted">
              Choose a game and let AI predict for you.
            </p>
          </div>

          <Link
            to="/packages"
            aria-label="View prediction packages"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-400/5 px-3 py-1.5 text-cyan-300 transition hover:bg-cyan-400/10"
          >
            <RiDiamondLine size={17} aria-hidden="true" />
            <span className="text-sm font-bold">
              {formatCredits(user.creditBalance)}
            </span>
          </Link>
        </section>

        <section className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-950/20 px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <RiDiamondLine
              size={22}
              className="shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-bold text-amber-200">
                {hasUnlimited
                  ? "Unlimited access active"
                  : user.creditBalance > 0
                    ? "Credits available"
                    : "Low balance"}
              </h2>
              <p className="text-[11px] text-amber-100/70 sm:text-xs">
                {hasUnlimited
                  ? `Available until ${new Date(user.unlimitedUntil!).toLocaleDateString("en-GH")}.`
                  : user.creditBalance > 0
                    ? `${user.creditBalance} credits ready for predictions.`
                    : "Top up to unlock predictions."}
              </p>
            </div>
          </div>

          <Link
            to="/packages"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-green px-4 py-2 text-sm font-bold text-bg transition hover:brightness-110"
          >
            Buy
            <RiArrowRightLine size={17} aria-hidden="true" />
          </Link>
        </section>

        <section id="games" className="mt-7">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="size-2 rounded-full bg-green shadow-[0_0_12px_var(--green)]" />
            <h2 className="text-[11px] font-semibold tracking-[0.2em] text-muted">
              LIVE GAMES
            </h2>
          </div>

          <div className="space-y-2">
            <FeaturedGame
              color="green"
              icon={<RiFootballLine size={23} aria-hidden="true" />}
              title="INSTANT VIRTUAL"
              subtitle="Football · AI Prediction"
              badges={["LIVE", "🔥 POPULAR"]}
              details={["Live", "7 Markets", "Up to 50x"]}
              footer="Upload → Predict"
              action="Play"
              href="/games/instant-virtual"
            />

            <FeaturedGame
              color="red"
              icon={<RiGamepadLine size={23} aria-hidden="true" />}
              title="EFOOTBALL"
              subtitle="Booking Code · Verified"
              badges={["LIVE", "🎯 CODE DROP"]}
              details={["Manual", "Verified", "Kickoff time"]}
              footer="Request → Stake"
              action="Get"
              href="/games/efootball"
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ImageGame
              image={aviatorImage}
              title="AVIATOR"
              subtitle="Cash-out signals"
              color="red"
              href="/games/aviator"
            />
            <ImageGame
              image={spinBottleImage}
              title="SPIN DA’ BOTTLE"
              subtitle="UP / DOWN signals"
              color="amber"
              href="/games/spin-bottle"
            />
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}

function FeaturedGame({
  color,
  icon,
  title,
  subtitle,
  badges,
  details,
  footer,
  action,
  href,
}: {
  color: "green" | "red";
  icon: ReactNode;
  title: string;
  subtitle: string;
  badges: string[];
  details: string[];
  footer: string;
  action: string;
  href: string;
}) {
  const theme =
    color === "green"
      ? {
          panel: "from-green to-emerald-700",
          icon: "border-green-200/30 bg-black/20 text-white",
          tag: "border-green/40 text-green",
          button: "border-green/50 text-green hover:bg-green hover:text-bg",
        }
      : {
          panel: "from-red to-red-800",
          icon: "border-red-200/30 bg-black/20 text-white",
          tag: "border-red/40 text-red",
          button: "border-red/50 text-red hover:bg-red hover:text-white",
        };

  return (
    <article className="overflow-hidden rounded-xl border border-line bg-[#080b09]">
      <div
        className={`relative flex min-h-29.5 items-center justify-between gap-4 overflow-hidden bg-linear-to-r ${theme.panel} px-4 py-4 sm:px-5`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -top-12 size-32 rounded-full bg-white/10"
        />

        <div className="relative flex min-w-0 items-center gap-2.5">
          <span
            className={`grid size-14.5 shrink-0 place-items-center rounded-2xl ${theme.icon}`}
          >
            {icon}
          </span>

          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap gap-1">
              {badges.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full bg-black/25 px-2 py-0.5 text-[9px] font-bold text-white"
                >
                  {badge}
                </span>
              ))}
            </div>
            <h3 className="wide truncate text-base font-extrabold leading-tight text-white sm:text-lg">
              {title}
            </h3>
            <p className="truncate text-[11px] text-white/85 sm:text-xs">
              {subtitle}
            </p>
          </div>
        </div>

        <a
          href={href}
          className={`relative inline-flex shrink-0 items-center gap-1 rounded-full border bg-black/90 px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 ${theme.button}`}
        >
          <RiDiamondLine size={14} aria-hidden="true" />
          {action}
          <RiArrowRightLine size={14} aria-hidden="true" />
        </a>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap gap-1.5">
          {details.map((detail) => (
            <span
              key={detail}
              className={`rounded-full border px-2.5 py-0.5 text-[9px] font-semibold sm:text-[10px] ${theme.tag}`}
            >
              {detail}
            </span>
          ))}
        </div>
        <span className="text-[9px] font-semibold text-muted sm:text-[10px]">
          {footer}
        </span>
      </div>
    </article>
  );
}

function ImageGame({
  image,
  title,
  subtitle,
  color,
  href,
}: {
  image: string;
  title: string;
  subtitle: string;
  color: "red" | "amber";
  href: string;
}) {
  const buttonColor =
    color === "red"
      ? "border-red/60 text-red hover:bg-red hover:text-white"
      : "border-amber-400/60 text-amber-300 hover:bg-amber-400 hover:text-bg";

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-[#080b09]">
      <a href={href} className="group block">
        <div className="aspect-5/4 overflow-hidden bg-black">
          <img
            src={image}
            alt={title}
            className="size-full object-cover object-center transition duration-300 group-hover:scale-[1.02]"
          />
        </div>

        <div className="p-3 sm:p-4">
          <p className="flex items-center gap-2 text-[10px] font-bold tracking-wide text-muted">
            <span className="size-2 rounded-full bg-green" />
            LIVE
          </p>
          <h3 className="wide mt-1 text-lg font-extrabold">{title}</h3>
          <p className="text-sm text-muted">{subtitle}</p>

          <span
            className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${buttonColor}`}
          >
            <RiDiamondLine size={15} aria-hidden="true" />
            Play
            <RiArrowRightLine size={15} aria-hidden="true" />
          </span>
        </div>
      </a>
    </article>
  );
}