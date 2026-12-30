import { useState, type FormEvent } from "react";
import {
  RiArrowLeftLine,
  RiEyeLine,
  RiEyeOffLine,
  RiLockLine,
} from "@remixicon/react";
import { Link, useSearchParams } from "react-router-dom";
import { resetPassword } from "../lib/api";
import logo from "../assets/virtualpredlogo.png";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!token) {
      setError("This reset link is missing or invalid. Request a new one.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await resetPassword(token, password);
      setSuccess(result.message);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not reset your password. Request a new link and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid h-dvh overflow-y-auto bg-bg text-text lg:grid-cols-2 lg:overflow-hidden">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 lg:flex">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 size-96 rounded-full bg-red/30 blur-[110px]" />
          <div className="absolute -right-32 -top-32 size-96 rounded-full bg-green/25 blur-[110px]" />
          <div className="absolute inset-6 rounded-3xl border border-green/15" />
          <div className="absolute inset-x-6 top-1/2 h-px bg-green/15" />
          <div className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-green/15" />
        </div>

        <Link to="/" aria-label="VirtualPred home" className="relative self-start">
          <img src={logo} alt="VirtualPred" className="h-10 w-auto" />
        </Link>

        <div className="relative">
          <h2 className="wide text-5xl font-extrabold leading-[1.05] tracking-tight xl:text-6xl">
            A fresh start.
            <span className="block text-green">A new password.</span>
          </h2>
          <p className="mt-4 max-w-sm text-muted">
            Choose a secure password you haven’t used on VirtualPred before.
          </p>
        </div>

        <p className="relative text-sm text-muted">
          Virtual match results are random.
        </p>
      </aside>

      <section className="relative flex min-h-full flex-col px-5 py-4 sm:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute right-0 top-0 size-72 rounded-full bg-red/15 blur-[100px] lg:hidden"
        />

        <div className="relative m-auto w-full max-w-md">
          <Link
            to="/"
            aria-label="VirtualPred home"
            className="mb-4 flex justify-center lg:hidden"
          >
            <img src={logo} alt="VirtualPred" className="h-auto w-32" />
          </Link>

          <Link
            to="/signin"
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-text"
          >
            <RiArrowLeftLine size={18} aria-hidden="true" />
            Back to sign in
          </Link>

          <h1 className="wide text-2xl font-extrabold tracking-tight sm:text-3xl">
            Set a new password
          </h1>
          <p className="mt-2 text-sm text-muted">
            Choose a password with at least 8 characters.
          </p>

          {success ? (
            <div className="mt-5 space-y-4">
              <p
                role="status"
                className="rounded-xl border border-green/20 bg-green/10 px-4 py-3 text-sm"
              >
                {success}
              </p>
              <Link
                to="/signin"
                className="flex h-12 w-full items-center justify-center rounded-full bg-red text-sm font-extrabold text-white shadow-lg shadow-red/25 transition hover:brightness-110"
              >
                Sign in →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <label htmlFor="password" className="block">
                <span className="mb-1 block text-xs font-semibold text-muted">
                  New password
                </span>
                <span className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/70 px-3 transition focus-within:border-green focus-within:ring-2 focus-within:ring-green/20">
                  <RiLockLine
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-muted"
                  />
                  <input
                    id="password"
                    name="password"
                    type={visible ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    placeholder="At least 8 characters"
                    required
                    className="h-full w-full min-w-0 bg-transparent text-base text-text outline-none placeholder:text-muted/50 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="shrink-0 rounded-lg p-1 text-muted transition hover:text-text"
                  >
                    {visible ? (
                      <RiEyeOffLine size={18} aria-hidden="true" />
                    ) : (
                      <RiEyeLine size={18} aria-hidden="true" />
                    )}
                  </button>
                </span>
              </label>

              <label htmlFor="confirmPassword" className="block">
                <span className="mb-1 block text-xs font-semibold text-muted">
                  Confirm new password
                </span>
                <span className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/70 px-3 transition focus-within:border-green focus-within:ring-2 focus-within:ring-green/20">
                  <RiLockLine
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-muted"
                  />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={visible ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    placeholder="Enter the password again"
                    required
                    className="h-full w-full min-w-0 bg-transparent text-base text-text outline-none placeholder:text-muted/50 sm:text-sm"
                  />
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !token}
                className="h-12 w-full rounded-full bg-red text-sm font-extrabold text-white shadow-lg shadow-red/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
              >
                {submitting ? "Saving…" : "Reset password →"}
              </button>

              {!token && (
                <p className="text-center text-sm text-muted">
                  Need another link?{" "}
                  <Link
                    to="/forgot-password"
                    className="font-bold text-green hover:underline"
                  >
                    Request a new one
                  </Link>
                </p>
              )}
            </form>
          )}
        </div>
      </section>
    </main>
  );
}