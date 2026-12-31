import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  RiArrowLeftLine,
  RiCameraLine,
  RiCloseLine,
  RiDiamondLine,
  RiFootballLine,
} from "@remixicon/react";
import { Link, useNavigate } from "react-router-dom";
import { getCachedCurrentUser, getCurrentUser } from "../lib/api";
import { formatCredits } from "../lib/formatCredits";
import {
  getMyInstantVirtualPredictions,
  requestInstantVirtualPrediction,
  type SavedInstantVirtualPrediction,
} from "../lib/predictionApi";
import logo from "../assets/virtualpredlogo.png";

type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  creditBalance: number;
  unlimitedUntil: string | null;
};

const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const CREDITS_PER_SCREENSHOT = 50;

export default function InstantVirtual() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<User | null>(() => getCachedCurrentUser());
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [predictions, setPredictions] = useState<
    SavedInstantVirtualPrediction[]
  >([]);
  const [historyError, setHistoryError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(() => !getCachedCurrentUser());

  useEffect(() => {
    let active = true;

    async function loadPage() {
      try {
        const account = await getCurrentUser();
        if (!active) return;

        setUser(account);

        try {
          const savedPredictions = await getMyInstantVirtualPredictions();
          if (active) setPredictions(savedPredictions);
        } catch {
          if (active) {
            setHistoryError("Could not load your saved predictions.");
          }
        }
      } catch {
        if (active) navigate("/signin");
      } finally {
        if (active) setLoading(false);
      }
    }
    
    void loadPage();

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.currentTarget.files?.[0];
    setError("");

    if (!selectedFile) return;

    if (!ACCEPTED_TYPES.includes(selectedFile.type)) {
      setError("Choose a PNG, JPG, or WebP screenshot.");
      event.currentTarget.value = "";
      return;
    }

    if (selectedFile.size > MAX_SCREENSHOT_SIZE) {
      setError("Your screenshot must be 5 MB or smaller.");
      event.currentTarget.value = "";
      return;
    }

    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
  }

  function removeFile() {
    setFile(null);
    setPreviewUrl("");
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handlePrediction() {
    if (!file || submitting) return;

    setError("");
    setSubmitting(true);

    try {
      const result = await requestInstantVirtualPrediction(file);

      setPredictions((current) =>
        [
          result.prediction,
          ...current.filter((item) => item.id !== result.prediction.id),
        ].slice(0, 25),
      );
      setUser((currentUser) =>
        currentUser
          ? {
              ...currentUser,
              creditBalance: result.creditBalance,
              unlimitedUntil: result.unlimitedUntil,
            }
          : currentUser,
      );

      setFile(null);
      setPreviewUrl("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not create a prediction. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user) {
    return <main className="min-h-dvh bg-bg" />;
  }

  const hasUnlimited = Boolean(
    user.unlimitedUntil && new Date(user.unlimitedUntil).getTime() > Date.now(),
  );

  const canPredict =
    hasUnlimited || user.creditBalance >= CREDITS_PER_SCREENSHOT;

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
            aria-label="View prediction packages"
            className="flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/5 px-3 py-2 text-cyan-300 transition hover:bg-cyan-400/10"
          >
            <RiDiamondLine size={17} aria-hidden="true" />
            <span className="text-sm font-bold">
              {formatCredits(user.creditBalance)}
            </span>
          </Link>
        </nav>
      </header>

      <div className="mx-auto max-w-5xl px-5 pb-12 pt-6 sm:px-8">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-green">
            INSTANT VIRTUAL FOOTBALL
          </p>
          <h1 className="wide mt-2 text-3xl font-extrabold sm:text-4xl">
            Get your match picks
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            Upload a clear screenshot of the fixtures and odds. Each successful
            screenshot returns four match picks.
          </p>
        </div>

        <section className="mt-6 rounded-3xl border border-line bg-[#080b09] p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-bold">
              <span className="grid size-7 place-items-center rounded-full bg-surface-raised text-xs">
                1
              </span>
              Upload match screenshot
            </span>

            <span className="text-xs text-muted">
              {hasUnlimited
                ? "Unlimited access"
                : `${CREDITS_PER_SCREENSHOT} credits per prediction`}
            </span>
          </div>

          <label
            className={`relative flex min-h-56 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-5 text-center transition sm:min-h-64 ${
              canPredict
                ? "cursor-pointer border-line bg-bg hover:border-green/50"
                : "cursor-not-allowed border-line/60 bg-bg/60 opacity-70"
            }`}
          >
            {previewUrl ? (
              <>
                <img
                  src={previewUrl}
                  alt="Selected match screenshot preview"
                  className="absolute inset-0 size-full object-contain p-3"
                />
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-bg/90 px-3 py-1 text-xs font-semibold text-text">
                  {file?.name}
                </span>
              </>
            ) : (
              <>
                <RiCameraLine
                  size={42}
                  aria-hidden="true"
                  className="mb-3 text-muted"
                />
                <span className="font-bold">
                  {canPredict ? "Choose a screenshot" : "Uploads locked"}
                </span>
                <span className="mt-1 max-w-sm text-sm text-muted">
                  {canPredict
                    ? "Select a PNG, JPG, or WebP image up to 5 MB."
                    : "Buy credits to unlock screenshot predictions."}
                </span>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={!canPredict || submitting}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {previewUrl && (
            <button
              type="button"
              onClick={removeFile}
              disabled={submitting}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-text disabled:opacity-50"
            >
              <RiCloseLine size={17} aria-hidden="true" />
              Remove screenshot
            </button>
          )}

          {!canPredict && (
            <div className="mt-4 rounded-2xl border border-red/30 bg-red/10 p-4 text-center">
              <p className="text-sm font-bold text-red">
                You need {CREDITS_PER_SCREENSHOT} credits for one screenshot
                prediction.
              </p>
              <Link
                to="/packages"
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-green px-4 py-2 text-sm font-bold text-bg transition hover:brightness-110"
              >
                <RiDiamondLine size={16} aria-hidden="true" />
                Buy credits
              </Link>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-red/10 px-3 py-2 text-sm text-red"
            >
              {error}
            </p>
          )}

          <div className="mb-3 mt-6 flex items-center gap-2 text-sm font-bold">
            <span className="grid size-7 place-items-center rounded-full bg-surface-raised text-xs">
              2
            </span>
            Get your prediction
          </div>

          <button
            type="button"
            onClick={handlePrediction}
            disabled={!file || !canPredict || submitting}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-green text-sm font-extrabold text-bg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              "Reading screenshot and scoring matches…"
            ) : (
              <>
                <RiFootballLine size={19} aria-hidden="true" />
                Get 2 picks
                {!hasUnlimited && (
                  <>
                    <span>·</span>
                    <RiDiamondLine size={17} aria-hidden="true" />
                    {CREDITS_PER_SCREENSHOT}
                  </>
                )}
              </>
            )}
          </button>

          <p className="mt-3 text-center text-xs text-muted">
            Two randomized picks. Odds influence the selection; outcomes aren’t guaranteed.
          </p>
        </section>

        <section className="mt-8" aria-live="polite">
          <h2 className="text-xs font-bold tracking-[0.16em] text-muted">
            YOUR PREDICTIONS ({predictions.length})
          </h2>

          {historyError ? (
            <p role="alert" className="mt-3 rounded-xl bg-red/10 px-4 py-3 text-sm text-red">
              {historyError}
            </p>
          ) : predictions.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-line bg-[#080b09] px-4 py-8 text-center text-sm text-muted">
              No predictions yet. Upload a screenshot to get started.
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              {predictions.map((prediction) => (
                <article
                  key={prediction.id}
                  className="rounded-2xl border border-line bg-[#080b09] p-4 sm:p-5"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">
                      Two match picks
                    </h3>
                    <time className="text-xs text-muted">
                      {new Date(prediction.createdAt).toLocaleString("en-GH", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {prediction.matches.map((pick, index) => (
                      <div
                        key={`${prediction.id}-${index}`}
                        className="rounded-xl border border-line bg-bg p-3"
                      >
                        <p className="text-[10px] font-bold tracking-[0.14em] text-muted">
                          MATCH {String(index + 1).padStart(2, "0")}
                        </p>

                        <div className="mt-3 flex items-center gap-2">
                          <RiFootballLine
                            size={19}
                            aria-hidden="true"
                            className="shrink-0 text-green"
                          />
                          <p className="text-sm font-bold">
                            {pick.homeTeam}
                            <span className="mx-2 font-normal text-muted">
                              vs
                            </span>
                            {pick.awayTeam}
                          </p>
                        </div>

                        <p className="mt-3 font-extrabold text-green">
                          {pick.pickLabel}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          Odds-implied chance:{" "}
                          {pick.estimatedProbabilityPercent}%
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}