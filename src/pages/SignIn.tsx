import { useState, type FormEvent } from "react";
import {
  RiEyeLine,
  RiEyeOffLine,
  RiLockLine,
  RiMailLine,
} from "@remixicon/react";
import { useNavigate } from "react-router-dom";
import { signIn } from "../lib/api";
import logo from "../assets/virtualpredlogo.png";

export default function SignIn() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    setSubmitting(true);

    try {
      await signIn({
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
      });

      navigate("/dashboard");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Sign in failed. Please try again.",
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

        <a href="/" aria-label="VirtualPred home" className="relative self-start">
          <img src={logo} alt="VirtualPred" className="h-10 w-auto" />
        </a>

        <div className="relative">
          <h2 className="wide text-5xl font-extrabold leading-[1.05] tracking-tight xl:text-6xl">
            Welcome back.
            <span className="block text-green">Make your call.</span>
          </h2>
          <p className="mt-4 max-w-sm text-muted">
            Sign in to make predictions and follow your results.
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
          <a
            href="/"
            aria-label="VirtualPred home"
            className="mb-4 flex justify-center lg:hidden"
          >
            <img src={logo} alt="VirtualPred" className="h-auto w-32" />
          </a>

          <h1 className="wide text-2xl font-extrabold tracking-tight sm:text-3xl">
            Sign in to your account
          </h1>

          <form
            onSubmit={handleSubmit}
            className="mt-5 space-y-4 [@media(max-height:640px)]:mt-3 [@media(max-height:640px)]:space-y-3"
          >
            <label htmlFor="email" className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">
                Email address
              </span>
              <span className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/70 px-3 transition focus-within:border-green focus-within:ring-2 focus-within:ring-green/20">
                <RiMailLine size={18} aria-hidden="true" className="shrink-0 text-muted" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  className="h-full w-full min-w-0 bg-transparent text-base text-text outline-none placeholder:text-muted/50 sm:text-sm"
                />
              </span>
            </label>

            <label htmlFor="password" className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">
                Password
              </span>
              <span className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/70 px-3 transition focus-within:border-green focus-within:ring-2 focus-within:ring-green/20">
                <RiLockLine size={18} aria-hidden="true" className="shrink-0 text-muted" />
                <input
                  id="password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Your password"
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

            <div className="flex items-center justify-between gap-3 text-sm">
              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  name="rememberMe"
                  className="size-4 rounded border border-line bg-bg accent-green"
                  style={{ colorScheme: "dark" }}
                />
                Remember me
              </label>
              <a
                href="mailto:hello@virtualpred.com?subject=Password%20reset%20request"
                className="font-semibold text-green transition hover:text-text"
              >
                Forgot password?
              </a>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full rounded-full bg-red text-sm font-extrabold text-white shadow-lg shadow-red/25 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red [@media(max-height:640px)]:h-10"
            >
              {submitting ? "Signing in…" : "Sign in →"}
            </button>

            <p className="text-center text-sm text-muted">
              New to VirtualPred?{" "}
              <a href="/signup" className="font-bold text-green hover:underline">
                Create an account
              </a>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
