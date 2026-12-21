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

function AuthPage() {
  const hydrated = useHydrated();
  const navigate = Route.useNavigate();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const passwordRequirements = getPasswordRequirementStates(password);
  const metPasswordRequirements = passwordRequirements.filter(({ met }) => met).length;
  const mutation = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      setMessage("");
      const values = new FormData(form);
      const email = String(values.get("email") ?? "").trim();
      const password = String(values.get("password") ?? "");
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setMessage("If an account exists, a password reset link will be sent. Check your email.");
        return;
      }
      if (mode === "signup") {
        const name = String(values.get("name") ?? "").trim().slice(0, 40);
        if (!name) throw new Error("Enter your name.");
        const { data, error } = await supabase.auth.signUp({ email, password, options: {
          emailRedirectTo: `${window.location.origin}/auth`, data: { display_name: name },
        } });
        if (error) throw error;
        if (!data.session) { setMessage("Check your email to confirm your account, then sign in."); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      await qc.cancelQueries(); qc.clear();
      await navigate({ to: "/dashboard", replace: true });
    },
  });
  function changeMode(next: typeof mode) { setMode(next); setMessage(""); setPassword(""); setPasswordError(false); mutation.reset(); }
  return <AppShell hideNav><div className="flex flex-1 flex-col justify-center px-6 py-10">
    <p className="eyebrow">{APP_NAME} · Private workspace</p>
    <h1 className="mt-2 font-display text-3xl font-extrabold">{mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back"}</h1>
    <p className="mt-3 text-sm text-muted-foreground">Your vehicles, photos and history are only visible to you.</p>
    <form className="mt-7 flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      if (mode === "signup" && !hasStrongPassword(password)) { setPasswordError(true); return; }
      setPasswordError(false);
      mutation.mutate(e.currentTarget);
    }}>
      {mode === "signup" && <label className="text-sm font-semibold">Your name<input name="name" autoComplete="name" required maxLength={40} className="mt-1 block w-full rounded-xl border bg-card p-3" /></label>}
      <label className="text-sm font-semibold">Email<input name="email" type="email" autoComplete="email" required className="mt-1 block w-full rounded-xl border bg-card p-3" /></label>
      {mode !== "forgot" && <>
        <label className="text-sm font-semibold">Password<input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required value={password} onChange={(e) => { setPassword(e.target.value); if (hasStrongPassword(e.target.value)) setPasswordError(false); }} className="mt-1 block w-full rounded-xl border bg-card p-3" /></label>
        {mode === "signup" && <section className="rounded-xl border bg-card p-3" aria-label="Password requirements">
          <p className="text-sm font-semibold">Password requirements</p>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {passwordRequirements.map((requirement) => <li key={requirement.id} className={requirement.met ? "text-primary" : "text-muted-foreground"}>
              <span aria-hidden="true" className="mr-2">{requirement.met ? "✓" : "○"}</span>
              <strong>{requirement.met ? "Met" : "Not met"}</strong> — {requirement.label}
            </li>)}
          </ul>
          <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">{password ? `${metPasswordRequirements} of 4 requirements met.` : "Enter a password to check these requirements."}</p>
          {passwordError && <p role="alert" className="mt-2 text-sm text-destructive">Password does not meet all four requirements. Complete every item above before creating your account.</p>}
        </section>}
      </>}
      {mutation.isError && <p role="alert" className="text-sm text-destructive">{mode === "login" ? "Couldn't sign in. Check your email and password, and confirm your email if needed." : "Couldn't complete this request. Please try again."}</p>}
      {message && <p role="status" className="rounded-xl bg-secondary p-3 text-sm">{message}</p>}
      <button disabled={!hydrated || mutation.isPending} className="rounded-2xl bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-50">{mutation.isPending ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</button>
    </form>
    <div className="mt-5 flex flex-col gap-3 text-sm">
      <button disabled={mutation.isPending} onClick={() => changeMode(mode === "signup" ? "login" : "signup")}>{mode === "signup" ? "Already have an account? Sign in" : "New here? Create an account"}</button>
      <button disabled={mutation.isPending} onClick={() => changeMode(mode === "forgot" ? "login" : "forgot")}>{mode === "forgot" ? "Back to sign in" : "Forgot password?"}</button>
      <Link to="/dashboard" className="text-center text-muted-foreground">Already signed in? Open dashboard</Link>
    </div>
  </div></AppShell>;
}
