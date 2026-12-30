import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import logo from "../assets/virtualpredlogo.png";
import { adminResetPassword } from "../lib/adminApi";

export default function AdminResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError("This reset link is missing its token. Request another link.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      await adminResetPassword(token, password);

      navigate("/admin/login", {
        replace: true,
        state: {
          notice: "Password updated. Sign in with your new password.",
        },
      });
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : "Could not reset your password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-5 py-10 text-text">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src={logo} alt="VirtualPred" className="h-12 w-auto" />

          <h1 className="wide mt-8 text-3xl font-extrabold">
            Set a new password
          </h1>

          <p className="mt-2 text-sm text-muted">
            Use at least 12 characters.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-bold text-muted">
            New password
            <input
              type="password"
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-[#080b09] px-4 text-text outline-none focus:border-green"
            />
          </label>

          <label className="block text-sm font-bold text-muted">
            Confirm password
            <input
              type="password"
              required
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-[#080b09] px-4 text-text outline-none focus:border-green"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-950/20 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-12 w-full rounded-full bg-green px-5 py-3 font-extrabold text-bg transition hover:brightness-110 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Update password"}
          </button>
        </form>

        <Link
          to="/admin/login"
          className="mt-5 block text-center text-sm font-semibold text-muted hover:text-text"
        >
          Back to admin sign in
        </Link>
      </div>
    </main>
  );
}