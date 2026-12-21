
import { createFileRoute, useHydrated, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/bolt/app-shell";
import { APP_NAME } from "@/lib/app-config";
import { getPasswordRequirementStates, hasStrongPassword } from "@/lib/password-policy";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: `Sign in — ${APP_NAME}` }, { name: "description", content: "Sign in to your private vehicles and inspection history." },
    { property: "og:title", content: `Sign in — ${APP_NAME}` }, { property: "og:description", content: "Sign in to your private vehicles and inspection history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" strokeLinecap="round" />
      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.1-2.3 3.1M6.2 6.2C4.3 7.5 3 9.3 2.5 12c.9 2.5 4.5 7 9.5 7 1.2 0 2.3-.3 3.3-.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function AuthPage() {
  const hydrated = useHydrated();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [confirmPasswordError, setConfirmPasswordError] = useState(false);

  const passwordRequirements = getPasswordRequirementStates(password);
  const metPasswordRequirements = passwordRequirements.filter(({ met }) => met).length;

  const mutation = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      setMessage("");
      const values = new FormData(form);
      const email = String(values.get("email") ?? "").trim();
      const password = String(values.get("password") ?? "");

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("If an account exists, a password reset link will be sent. Check your email.");
        return;
      }

      if (mode === "signup") {
        const name = String(values.get("name") ?? "").trim().slice(0, 40);
        if (!name) throw new Error("Enter your name.");

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { display_name: name },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage("Check your email to confirm your account, then sign in.");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }

      await qc.cancelQueries();
      qc.clear();
      await navigate({ to: "/dashboard", replace: true });
    },
  });

  function changeMode(next: typeof mode) {
    setMode(next);
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setPasswordError(false);
    setConfirmPasswordError(false);
    mutation.reset();
  }

  return <AppShell hideNav>
    <div className="flex flex-1 flex-col justify-center px-6 py-10">
      <p className="eyebrow">{APP_NAME} · Private workspace</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold">
        {mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back"}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Your vehicles, photos and history are only visible to you.
      </p>

      <form className="mt-7 flex flex-col gap-4" onSubmit={(e) => {
        e.preventDefault();

        if (mode === "signup") {
          if (!hasStrongPassword(password)) {
            setPasswordError(true);
            setConfirmPasswordError(false);
            return;
          }

          if (password !== confirmPassword) {
            setPasswordError(false);
            setConfirmPasswordError(true);
            return;
          }
        }

        setPasswordError(false);
        setConfirmPasswordError(false);
        mutation.mutate(e.currentTarget);
      }}>
        {mode === "signup" && (
          <label className="text-sm font-semibold">
            Your name
            <input name="name" autoComplete="name" required maxLength={40}
              className="mt-1 block w-full rounded-xl border bg-card p-3" />
          </label>
        )}

        <label className="text-sm font-semibold">
          Email
          <input name="email" type="email" autoComplete="email" required
            className="mt-1 block w-full rounded-xl border bg-card p-3" />
        </label>

        {mode !== "forgot" && <>
          <label className="text-sm font-semibold">
            Password
            <div className="relative mt-1">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (hasStrongPassword(e.target.value)) setPasswordError(false);
                }}
                className="block w-full rounded-xl border bg-card p-3 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <EyeIcon visible={showPassword} />
              </button>
            </div>
          </label>

          {mode === "signup" && <>
            <label className="text-sm font-semibold">
              Confirm Password
              <div className="relative mt-1">
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setConfirmPasswordError(false);
                  }}
                  className="block w-full rounded-xl border bg-card p-3 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <EyeIcon visible={showConfirmPassword} />
                </button>
              </div>
            </label>

            {confirmPasswordError && (
              <p role="alert" className="text-sm text-destructive">
                Passwords do not match. Please make sure both passwords are identical.
              </p>
            )}

            <section className="rounded-xl border bg-card p-3" aria-label="Password requirements">
              <p className="text-sm font-semibold">Password requirements</p>
              <ul className="mt-2 flex flex-col gap-2 text-sm">
                {passwordRequirements.map((requirement) => (
                  <li key={requirement.id}
                    className={requirement.met ? "text-primary" : "text-muted-foreground"}>
                    <span aria-hidden="true" className="mr-2">
                      {requirement.met ? "✓" : "○"}
                    </span>
                    <strong>{requirement.met ? "Met" : "Not met"}</strong> — {requirement.label}
                  </li>
                ))}
              </ul>
              <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">
                {password ? `${metPasswordRequirements} of 4 requirements met.` : "Enter a password to check these requirements."}
              </p>
              {passwordError && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  Password does not meet all four requirements. Complete every item above before creating your account.
                </p>
              )}
            </section>
          </>}
        </>}

        {mutation.isError && (
          <p role="alert" className="text-sm text-destructive">
            {mode === "login"
              ? "Couldn't sign in. Check your email and password, and confirm your email if needed."
              : "Couldn't complete this request. Please try again."}
          </p>
        )}

        {message && <p role="status" className="rounded-xl bg-secondary p-3 text-sm">{message}</p>}

        <button disabled={!hydrated || mutation.isPending}
          className="rounded-2xl bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-50">
          {mutation.isPending ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
        </button>
      </form>

      <div className="mt-5 flex flex-col gap-3 text-sm">
        <button disabled={mutation.isPending}
          onClick={() => changeMode(mode === "signup" ? "login" : "signup")}>
          {mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
        <button disabled={mutation.isPending}
          onClick={() => changeMode(mode === "forgot" ? "login" : "forgot")}>
          {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
        </button>
        <Link to="/dashboard" className="text-center text-muted-foreground">
          Already signed in? Open dashboard
        </Link>
      </div>
    </div>
  </AppShell>;
}
