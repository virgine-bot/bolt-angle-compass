import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/bolt/app-shell";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [ { title: "Reset password — BoltSense" }, { name: "description", content: "Set a new password using your recovery link." }, { property: "og:title", content: "Reset password — BoltSense" }, { property: "og:description", content: "Set a new password using your recovery link." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: ResetPage,
});
function ResetPage() {
  const [valid, setValid] = useState(false);
  const [checked, setChecked] = useState(false);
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
    {mutation.isSuccess ? <p role="status">Password updated. Sign in with your new password.</p> : !checked ? <p>Checking recovery link…</p> : valid ? <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); mutation.mutate(String(new FormData(e.currentTarget).get("password") ?? "")); }}>
      <label>New password<input name="password" type="password" autoComplete="new-password" required minLength={8} className="mt-2 block w-full rounded-xl border p-3" /></label>
      <button disabled={mutation.isPending} className="rounded-xl bg-primary py-3 font-semibold text-primary-foreground">{mutation.isPending ? "Saving…" : "Update password"}</button>
      {mutation.isError && <p role="alert">Couldn't update password. Request a new recovery link.</p>}
    </form> : <p role="alert">Open the password reset link from your email. This link is missing or expired.</p>}
    <Link to="/auth" className="text-sm font-semibold text-primary">Back to sign in</Link>
  </div></AppShell>;
}
