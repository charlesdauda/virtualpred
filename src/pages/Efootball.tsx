import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiDiamondLine,
  RiGamepadLine,
} from "@remixicon/react";
import logo from "../assets/virtualpredlogo.png";
import { getCachedCurrentUser, getCurrentUser } from "../lib/api";
import { formatCredits } from "../lib/formatCredits";
import {
  getMyEfootballRequests,
  requestEfootballBookingCode,
  type EfootballRequest,
} from "../lib/efootballApi";

type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  creditBalance: number;
  unlimitedUntil: string | null;
};

const REQUEST_FEE = 10;

function formatKickoff(value: string) {
  return new Date(value).toLocaleString("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function Efootball() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(() => getCachedCurrentUser());
  const [requests, setRequests] = useState<EfootballRequest[]>([]);
  const [loading, setLoading] = useState(() => !getCachedCurrentUser());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPage() {
      try {
        const [account, customerRequests] = await Promise.all([
          getCurrentUser(),
          getMyEfootballRequests(),
        ]);

        if (active) {
          setUser(account);
          setRequests(customerRequests);
        }
      } catch {
        if (active) navigate("/signin");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPage();

    // Refresh request status so an admin's booking code appears automatically.
    const refreshId = window.setInterval(async () => {
      try {
        const customerRequests = await getMyEfootballRequests();
        if (active) setRequests(customerRequests);
      } catch {
        // Keep the page and current request list visible if a refresh fails.
      }
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(refreshId);
    };
  }, [navigate]);

  async function handleRequest() {
    if (!user || submitting || user.creditBalance < REQUEST_FEE) return;

    setError("");
    setSubmitting(true);

    try {
      const result = await requestEfootballBookingCode();

      setRequests((current) => [result.request, ...current]);
      setUser((current) =>
        current ? { ...current, creditBalance: result.creditBalance } : current,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not submit your request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user) {
    return <main className="min-h-dvh bg-bg" />;
  }

  const hasEnoughCredits = user.creditBalance >= REQUEST_FEE;

  return (
    <main className="min-h-dvh bg-bg text-text">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="grid size-10 place-items-center rounded-full border border-line text-muted transition hover:border-green/50 hover:text-text"
          >
            <RiArrowLeftLine size={19} aria-hidden="true" />
          </Link>

          <Link to="/" aria-label="VirtualPred home">
            <img src={logo} alt="VirtualPred" className="h-9 w-auto" />
          </Link>

          <Link
            to="/packages"
            aria-label="View credits"
            className="flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/5 px-3 py-2 text-cyan-300"
          >
            <RiDiamondLine size={17} aria-hidden="true" />
            <span className="text-sm font-bold">
              {formatCredits(user.creditBalance)}
            </span>
          </Link>
        </nav>
      </header>

      <div className="mx-auto max-w-5xl px-5 pb-12 pt-6 sm:px-8">
        <section className="rounded-3xl border border-fuchsia-500/35 bg-linear-to-br from-fuchsia-950/30 via-[#080b09] to-red-950/20 p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/40 px-3 py-1 text-xs font-bold text-fuchsia-200">
                <RiGamepadLine size={15} aria-hidden="true" />
                EFOOTBALL
              </span>

              <h1 className="wide mt-4 text-3xl font-extrabold sm:text-4xl">
                Request a booking code
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                An admin will review your request and add your booking code with
                its kickoff time here.
              </p>
            </div>

            <div className="rounded-full border border-cyan-400/40 bg-cyan-400/5 px-4 py-2 text-cyan-300">
              <span className="block text-right text-[10px] font-bold tracking-wider text-muted">
                REQUEST FEE
              </span>
              <span className="flex items-center gap-1.5 font-extrabold">
                <RiDiamondLine size={18} aria-hidden="true" />
                {REQUEST_FEE}
              </span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red/30 bg-red/10 px-4 py-3 text-sm text-red"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleRequest}
            disabled={!hasEnoughCredits || submitting}
            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-fuchsia-600 px-5 font-extrabold text-white transition hover:bg-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              "Sending request…"
            ) : (
              <>
                Request now
                <span>·</span>
                {REQUEST_FEE}
                <RiDiamondLine size={18} aria-hidden="true" />
              </>
            )}
          </button>

          {!hasEnoughCredits && (
            <p className="mt-3 text-center text-sm text-muted">
              You need 10 credits to request a code.{" "}
              <Link to="/packages" className="font-bold text-green">
                Get credits
              </Link>
            </p>
          )}
        </section>

        <section className="mt-8" aria-live="polite">
          <h2 className="text-xs font-bold tracking-[0.16em] text-muted">
            YOUR REQUESTS ({requests.length})
          </h2>

          {requests.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-line bg-[#080b09] px-4 py-8 text-center text-sm text-muted">
              No requests yet. Request a booking code to get started.
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {requests.map((bookingRequest) => (
                <article
                  key={bookingRequest.id}
                  className="rounded-2xl border border-line bg-[#080b09] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-bold">
                      Booking code request
                    </p>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        bookingRequest.status === "fulfilled"
                          ? "bg-green/10 text-green"
                          : bookingRequest.status === "rejected"
                            ? "bg-red/10 text-red"
                            : "bg-amber-400/10 text-amber-300"
                      }`}
                    >
                      {bookingRequest.status === "fulfilled"
                        ? "Ready"
                        : bookingRequest.status === "rejected"
                          ? "Declined"
                          : "Pending"}
                    </span>
                  </div>

                  {bookingRequest.status === "fulfilled" &&
                    bookingRequest.bookingCode && (
                      <div className="mt-4 rounded-xl border border-green/30 bg-green/5 p-4">
                        <p className="text-xs font-bold tracking-wider text-muted">
                          YOUR BOOKING CODE
                        </p>
                        <p className="mt-2 break-all font-mono text-xl font-extrabold text-green">
                          {bookingRequest.bookingCode}
                        </p>
                        {bookingRequest.kickoffAt && (
                          <p className="mt-3 text-sm text-muted">
                            Kickoff: {formatKickoff(bookingRequest.kickoffAt)}
                          </p>
                        )}
                      </div>
                    )}

                  {bookingRequest.status === "pending" && (
                    <p className="mt-3 text-sm text-muted">
                      Your request is with the admin. This page checks for an
                      update automatically.
                    </p>
                  )}

                  {bookingRequest.status === "rejected" && (
                    <p className="mt-3 text-sm text-muted">
                      Your 10 credits have been refunded.
                      {bookingRequest.adminNote
                        ? ` ${bookingRequest.adminNote}`
                        : ""}
                    </p>
                  )}

                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                    Requested{" "}
                    {new Date(bookingRequest.createdAt).toLocaleString(
                      "en-GH",
                      { dateStyle: "medium", timeStyle: "short" },
                    )}
                    <RiArrowRightLine size={13} aria-hidden="true" />
                    {bookingRequest.creditsCharged} credits
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}