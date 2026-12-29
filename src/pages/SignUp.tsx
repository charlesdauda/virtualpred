import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import {
  RiEyeLine,
  RiEyeOffLine,
  RiLockLine,
  RiMailLine,
  RiUserLine,
} from "@remixicon/react";
import { useNavigate } from "react-router-dom";
import { createAccount } from "../lib/api";
import logo from "../assets/virtualpredlogo.png";

export default function SignUp() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const mismatch = confirm.length > 0 && password !== confirm;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const formData = new FormData(event.currentTarget);

    setSubmitting(true);

    try {
      await createAccount({
        fullName: String(formData.get("fullName") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        password,
      });

      navigate("/dashboard");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Account creation failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid h-dvh overflow-y-auto bg-bg text-text lg:grid-cols-2 lg:overflow-hidden">
      <BrandPanel />

      <section className="relative flex min-h-full flex-col px-5 py-4 sm:px-10">
        <div aria-hidden className="pointer-events-none absolute right-0 top-0 size-72 rounded-full bg-red/15 blur-[100px] lg:hidden" />

        <div className="relative m-auto w-full max-w-md">
          <a href="/" aria-label="VirtualPred home" className="mb-4 flex justify-center lg:hidden">
            <img src={logo} alt="VirtualPred" className="h-auto w-32" />
          </a>

          <h1 className="wide text-2xl font-extrabold tracking-tight sm:text-3xl">
            Create your account
          </h1>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3 [@media(max-height:640px)]:mt-3 [@media(max-height:640px)]:space-y-2">
            <Field id="fullName" label="Full name" icon={<RiUserLine size={18} />}>
              <Input id="fullName" name="fullName" autoComplete="name" placeholder="Your full name" required />
            </Field>

            <Field id="email" label="Email address" icon={<RiMailLine size={18} />}>
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </Field>

            <Field id="phone" label="Phone number" icon={<span className="text-sm font-bold">+233</span>}>
              <Input id="phone" name="phone" type="tel" autoComplete="tel-national" placeholder="24 123 4567" required />
            </Field>

            <div className="grid gap-3">
              <Field id="password" label="Password" icon={<RiLockLine size={18} />}>
                <Input
                  id="password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="8+ characters"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>

              <Field id="confirmPassword" label="Confirm" icon={<RiLockLine size={18} />}>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repeat it"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  aria-invalid={mismatch}
                  required
                />
              </Field>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span role="alert" className="text-red">
                {mismatch && "Passwords do not match"}
              </span>
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                className="flex items-center gap-1.5 text-muted hover:text-text"
              >
                {visible ? <RiEyeOffLine size={16} /> : <RiEyeLine size={16} />}
                {visible ? "Hide passwords" : "Show passwords"}
              </button>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || mismatch}
              className="h-12 w-full rounded-full bg-red text-sm font-extrabold text-white shadow-lg shadow-red/25 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red [@media(max-height:640px)]:h-10"
            >
              {submitting ? "Creating account…" : "Create account →"}
            </button>
            <p className="text-center text-sm text-muted">
              Free to join. Already a member?{" "}
              <a href="/signin" className="font-bold text-green hover:underline">
                Sign in
              </a>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 lg:flex">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 size-96 rounded-full bg-red/30 blur-[110px]" />
        <div className="absolute -right-32 -top-32 size-96 rounded-full bg-green/25 blur-[110px]" />
        {/* Pitch markings */}
        <div className="absolute inset-6 rounded-3xl border border-green/15" />
        <div className="absolute inset-x-6 top-1/2 h-px bg-green/15" />
        <div className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-green/15" />
      </div>

      <a href="/" aria-label="VirtualPred home" className="relative self-start">
        <img src={logo} alt="VirtualPred" className="h-10 w-auto" />
      </a>

      <div className="relative">
        <h2 className="wide text-5xl font-extrabold leading-[1.05] tracking-tight xl:text-6xl">
          Make your call.
          <span className="block text-green">Climb the table.</span>
        </h2>
        <p className="mt-4 max-w-sm text-muted">
          Guess virtual football scores for points and see how you rank. No stakes, no payouts.
        </p>
      </div>

      <p className="relative text-sm text-muted">Virtual match results are random.</p>
    </aside>
  );
}

function Field({
  id,
  label,
  icon,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-muted">
        {label}
      </label>
      <div className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface/70 px-3 transition focus-within:border-green focus-within:ring-2 focus-within:ring-green/20 [@media(max-height:640px)]:h-9">
        <span aria-hidden className="shrink-0 text-muted">{icon}</span>
        {children}
      </div>
    </div>
  );
}

function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="h-full w-full min-w-0 bg-transparent text-base text-text outline-none placeholder:text-muted/50 sm:text-sm"
    />
  );
}