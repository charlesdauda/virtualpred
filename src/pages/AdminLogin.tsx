import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { RiArrowLeftLine, RiShieldUserLine } from "@remixicon/react";
import logo from "../assets/virtualpredlogo.png";
import { adminForgotPassword, adminLogin } from "../lib/adminApi";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [forgotPassword, setForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setMessage("");
    setError("");

    try {
      if (forgotPassword) {
        const result = await adminForgotPassword(email);
        setMessage(result.message);
      } else {
        await adminLogin(email, password);
        navigate("/admin", { replace: true });
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not complete this request.",
      );
    } finally {
      setBusy(false);
    }
  }

  function toggleForgotPassword() {
    setForgotPassword((current) => !current);
    setMessage("");
    setError("");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-5 py-10 text-text">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-text"
        >
          <RiArrowLeftLine size={18} aria-hidden="true" />
          Return to site
        </Link>

        <div className="mb-8 flex flex-col items-center text-center">
          <img src={logo} alt="VirtualPred" className="h-12 w-auto" />

          <span className="mt-7 grid size-12 place-items-center rounded-2xl border border-green/30 bg-green/10 text-green">
            <RiShieldUserLine size={23} aria-hidden="true" />
          </span>

          <h1 className="wide mt-4 text-3xl font-extrabold">
            {forgotPassword ? "Reset admin password" : "Admin sign in"}
          </h1>

          <p className="mt-2 text-sm text-muted">
            {forgotPassword
              ? "If the account exists, we’ll email a reset link."
              : "Sign in to review payments and manage credits."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-bold text-muted">
            Admin email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-[#080b09] px-4 text-text outline-none focus:border-green"
            />
          </label>

          {!forgotPassword && (
            <label className="block text-sm font-bold text-muted">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 min-h-12 w-full rounded-xl border border-line bg-[#080b09] px-4 text-text outline-none focus:border-green"
              />
            </label>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-950/20 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="rounded-xl border border-green/30 bg-green/10 px-4 py-3 text-sm text-green"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-12 w-full rounded-full bg-green px-5 py-3 font-extrabold text-bg transition hover:brightness-110 disabled:opacity-60"
          >
            {busy
              ? "Please wait…"
              : forgotPassword
                ? "Send reset link"
                : "Sign in to admin"}
          </button>

          <button
            type="button"
            onClick={toggleForgotPassword}
            className="w-full py-2 text-sm font-semibold text-muted hover:text-text"
          >
            {forgotPassword
              ? "Back to admin sign in"
              : "Forgot password?"}
          </button>
        </form>
      </div>
    </main>
  );
}