import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  RiArrowLeftLine,
  RiCheckLine,
  RiClipboardLine,
  RiImageAddLine,
  RiShieldCheckLine,
} from "@remixicon/react";
import logo from "../assets/virtualpredlogo.png";
import { getCurrentUser } from "../lib/api";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const PAYMENT_NUMBER = "0507903500";
const PAYMENT_NAME = "ADJEI FOSTER";

type Payment = {
  id: string;
  packageName: string;
  amountPesewas: number;
  credits: number;
  accessDays: number;
  paymentReference: string;
  status: string;
  reviewNote: string | null;
};

async function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the screenshot."));

    reader.readAsDataURL(file);
  });
}

export default function Checkout() {
  const { paymentId } = useParams();
  const navigate = useNavigate();

  const [payment, setPayment] = useState<Payment | null>(null);
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPayment() {
      if (!paymentId) {
        navigate("/packages", { replace: true });
        return;
      }

      try {
        const [paymentResponse, user] = await Promise.all([
          fetch(`${API_URL}/api/payments/${paymentId}`, {
            credentials: "include",
          }),
          getCurrentUser(),
        ]);

        const data = await paymentResponse.json().catch(() => ({}));

        if (!paymentResponse.ok) {
          throw new Error(data.error ?? "Could not load this payment.");
        }

        if (!active) return;

        setPayment(data.payment as Payment);
        setSenderName(user.fullName);
        setSenderPhone(user.phone);
      } catch {
        if (active) {
          setError("Could not load this payment. Sign in and try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPayment();

    return () => {
      active = false;
    };
  }, [navigate, paymentId]);

  async function copyPaymentNumber() {
    try {
      await navigator.clipboard.writeText(PAYMENT_NUMBER);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Copy failed. Select the number and copy it manually.");
    }
  }

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!paymentId) return;

    setError("");
    setSubmitting(true);

    try {
      let proofDataUrl: string | undefined;

      if (proof) {
        const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

        if (!allowedTypes.includes(proof.type) || proof.size > 5 * 1024 * 1024) {
          throw new Error("Choose a PNG, JPG, or WebP screenshot under 5 MB.");
        }

        proofDataUrl = await readFileAsDataUrl(proof);
      }

      const response = await fetch(
        `${API_URL}/api/payments/${paymentId}/submit`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            senderName,
            senderPhone,
            confirmationMessage,
            proofDataUrl,
          }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error ?? "Could not submit payment details.");
      }

      setPayment(data.payment as Payment);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit payment details.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-dvh place-items-center bg-bg text-muted">
        Loading payment…
      </main>
    );
  }

  if (!payment) {
    return (
      <main className="min-h-dvh bg-bg px-5 pt-12 text-center text-text">
        <p>{error || "Payment not found."}</p>
        <Link to="/packages" className="mt-5 inline-block font-bold text-green">
          Back to packages
        </Link>
      </main>
    );
  }

  const amount = (payment.amountPesewas / 100).toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const isAwaitingPayment = payment.status === "awaiting_payment";

  return (
    <main className="min-h-dvh bg-bg text-text">
      <header className="border-b border-line bg-bg">
        <nav className="mx-auto flex h-19 max-w-5xl items-center gap-4 px-5 sm:px-8">
          <Link
            to="/packages"
            aria-label="Back to packages"
            className="grid size-10 place-items-center rounded-full border border-line text-muted hover:text-text"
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

      <div className="mx-auto grid max-w-5xl gap-8 px-5 pb-14 pt-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-12 lg:pt-12">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-green">
            Secure checkout
          </p>

          <h1 className="wide mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Complete your payment
          </h1>

          <p className="mt-3 max-w-lg leading-7 text-muted">
            Pay with Telecel, then paste the confirmation message so an admin
            can verify your payment.
          </p>

          <div className="mt-7 rounded-3xl border border-green/35 bg-[#07100a] p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
              Package selected
            </p>

            <div className="mt-3 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold">
                  {payment.packageName}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {payment.accessDays > 0
                    ? `Unlimited predictions for ${payment.accessDays} days`
                    : `${payment.credits} credits`}
                </p>
              </div>

              <p className="text-xl font-extrabold text-green">
                GH₵{amount}
              </p>
            </div>

            <div className="mt-5 border-t border-line pt-4 text-sm">
              <span className="text-muted">Payment reference</span>
              <p className="mt-1 font-mono font-bold tracking-wide">
                {payment.paymentReference}
              </p>
              <p className="mt-2 text-xs leading-5 text-muted">
                Include this reference in the payment note if Telecel asks for
                one.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-3xl border border-white/10 bg-[#080b09] p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
              Send Mobile Money to
            </p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted">Telecel Money</p>
                <p className="mt-1 text-2xl font-extrabold tracking-wide">
                  {PAYMENT_NUMBER}
                </p>
                <p className="mt-1 text-sm font-semibold text-green">
                  {PAYMENT_NAME}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void copyPaymentNumber()}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-bold hover:border-green/60"
              >
                {copied ? (
                  <RiCheckLine size={17} aria-hidden="true" />
                ) : (
                  <RiClipboardLine size={17} aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy number"}
              </button>
            </div>

            <p className="mt-5 rounded-xl bg-white/[0.035] px-4 py-3 text-sm leading-6 text-muted">
              Pay the exact amount shown above. Credits are released only after
              an admin verifies the transaction.
            </p>
          </div>
        </section>

        <section className="lg:pt-2">
          {payment.status === "pending_review" ? (
            <StatusPanel
              title="Payment submitted"
              detail="Your payment details are waiting for admin review. We’ll email you when there’s an update."
            />
          ) : payment.status === "approved" ? (
            <StatusPanel
              title="Payment approved"
              detail="Your package is active and your account has been updated."
            />
          ) : payment.status === "rejected" ? (
            <StatusPanel
              title="Payment needs attention"
              detail={
                payment.reviewNote ||
                "The admin could not verify this payment. Contact support if you need help."
              }
            />
          ) : (
            <form
              onSubmit={submitPayment}
              className="rounded-3xl border border-white/10 bg-[#080b09] p-5 sm:p-7"
            >
              <h2 className="text-xl font-extrabold">
                Submit payment details
              </h2>

              <p className="mt-2 text-sm leading-6 text-muted">
                Fill this out after sending your Telecel payment. Screenshot
                proof is optional.
              </p>

              <label className="mt-6 block text-sm font-bold text-muted">
                Name used for payment
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={senderName}
                  onChange={(event) => setSenderName(event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-xl border border-line bg-bg px-4 text-text outline-none focus:border-green"
                />
              </label>

              <label className="mt-4 block text-sm font-bold text-muted">
                Sender phone number
                <input
                  required
                  minLength={7}
                  maxLength={24}
                  value={senderPhone}
                  onChange={(event) => setSenderPhone(event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-xl border border-line bg-bg px-4 text-text outline-none focus:border-green"
                />
              </label>

              <label className="mt-4 block text-sm font-bold text-muted">
                Telecel confirmation message
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  value={confirmationMessage}
                  onChange={(event) => setConfirmationMessage(event.target.value)}
                  placeholder="Paste the Telecel confirmation message"
                  className="mt-2 w-full rounded-xl border border-line bg-bg px-4 py-3 text-text outline-none placeholder:text-muted/60 focus:border-green"
                />
              </label>

              <label className="mt-4 block text-sm font-bold text-muted">
                Screenshot proof{" "}
                <span className="font-normal">(optional, max 5 MB)</span>
                <span className="mt-2 flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line bg-bg px-4 text-sm text-muted hover:border-green/60">
                  <RiImageAddLine size={18} aria-hidden="true" />
                  {proof ? proof.name : "Choose PNG, JPG, or WebP"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(event) =>
                      setProof(event.target.files?.[0] ?? null)
                    }
                  />
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-500/30 bg-red-950/20 px-4 py-3 text-sm text-red-200"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !isAwaitingPayment}
                className="mt-6 min-h-12 w-full rounded-full bg-green px-5 py-3 font-extrabold text-bg transition hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? "Submitting…" : "I’ve paid — submit for review"}
              </button>

              <p className="mt-3 text-center text-xs leading-5 text-muted">
                Credits aren’t added automatically. An admin verifies the
                payment first.
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

function StatusPanel({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#080b09] p-6 sm:p-8">
      <span className="grid size-12 place-items-center rounded-full bg-green/15 text-green">
        <RiShieldCheckLine size={23} aria-hidden="true" />
      </span>

      <h2 className="mt-5 text-2xl font-extrabold">{title}</h2>
      <p className="mt-2 leading-7 text-muted">{detail}</p>

      <Link
        to="/dashboard"
        className="mt-6 inline-flex rounded-full border border-line px-5 py-3 text-sm font-bold hover:border-green/60"
      >
        Back to dashboard
      </Link>
    </div>
  );
}