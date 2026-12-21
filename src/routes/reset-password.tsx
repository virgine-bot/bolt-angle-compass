import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/bolt/app-shell";
import { getPasswordRequirementStates, hasStrongPassword } from "@/lib/password-policy";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [ { title: "Reset password — BoltSense" }, { name: "description", content: "Set a new password using your recovery link." }, { property: "og:title", content: "Reset password — BoltSense" }, { property: "og:description", content: "Set a new password using your recovery link." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: ResetPage,
});
function ResetPage() {
  const [valid, setValid] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const passwordRequirements = getPasswordRequirementStates(password);
  const metPasswordRequirements = passwordRequirements.filter(({ met }) => met).length;
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    void supabase.auth.getSession().then(({ data }) => { setValid(recovery && !!data.session); setChecked(true); });
  }, []);
  const mutation = useMutation({ mutationFn: async (password: string) => {
    if (!valid) throw new Error("Open your recovery link first.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    await supabase.auth.signOut();
  } });
  return <AppShell hideNav><div className="flex flex-1 flex-col justify-center gap-5 p-6">
    <h1 className="font-display text-3xl font-extrabold">Set a new password</h1>
    {mutation.isSuccess ? <p role="status">Password updated. Sign in with your new password.</p> : !checked ? <p>Checking recovery link…</p> : valid ? <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (!hasStrongPassword(password)) { setPasswordError(true); return; } setPasswordError(false); mutation.mutate(password); }}>
      <label>New password<input name="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => { setPassword(e.target.value); if (hasStrongPassword(e.target.value)) setPasswordError(false); }} className="mt-2 block w-full rounded-xl border p-3" /></label>
      <section className="rounded-xl border bg-card p-3" aria-label="Password requirements">
        <p className="text-sm font-semibold">Password requirements</p>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {passwordRequirements.map((requirement) => <li key={requirement.id} className={requirement.met ? "text-primary" : "text-muted-foreground"}>
            <span aria-hidden="true" className="mr-2">{requirement.met ? "✓" : "○"}</span>
            <strong>{requirement.met ? "Met" : "Not met"}</strong> — {requirement.label}
          </li>)}
        </ul>
        <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">{password ? `${metPasswordRequirements} of 4 requirements met.` : "Enter a password to check these requirements."}</p>
        {passwordError && <p role="alert" className="mt-2 text-sm text-destructive">Password does not meet all four requirements. Complete every item above before saving.</p>}
      </section>
      <button disabled={mutation.isPending} className="rounded-xl bg-primary py-3 font-semibold text-primary-foreground">{mutation.isPending ? "Saving…" : "Update password"}</button>
      {mutation.isError && <p role="alert">Couldn't update password. Request a new recovery link.</p>}
    </form> : <p role="alert">Open the password reset link from your email. This link is missing or expired.</p>}
    <Link to="/auth" className="text-sm font-semibold text-primary">Back to sign in</Link>
  </div></AppShell>;
}
