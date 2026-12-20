import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { AppShell, ScreenHeader } from "@/components/bolt/app-shell";
import { profileQuery, updateDisplayName } from "@/lib/account";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_account/account")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()).then(() => undefined),
  head: () => ({ meta: [ { title: "My account — BoltSense" }, { name: "description", content: "Manage your private BoltSense account." }, { property: "og:title", content: "My account — BoltSense" }, { property: "og:description", content: "Manage your private BoltSense account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
  component: AccountPage,
});
function AccountPage() {
  const { data: profile } = useSuspenseQuery(profileQuery());
  const qc = useQueryClient();
  const navigate = Route.useNavigate();
  const save = useMutation({ mutationFn: updateDisplayName, onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }) });
  const logout = useMutation({ mutationFn: async () => {
    await qc.cancelQueries(); qc.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    await navigate({ to: "/auth", replace: true });
  } });
  return <AppShell><ScreenHeader title="My account" eyebrow="Private workspace" /><div className="flex flex-col gap-5 px-5">
    <p className="text-sm text-muted-foreground">Signed in as {profile.email}</p>
    <form className="flex flex-col gap-3 rounded-2xl border bg-card p-4" onSubmit={(e) => { e.preventDefault(); save.mutate(String(new FormData(e.currentTarget).get("name") ?? "")); }}>
      <label className="text-sm font-semibold">Your name<input name="name" defaultValue={profile.displayName} maxLength={40} required className="mt-2 block w-full rounded-xl border p-3" /></label>
      <button disabled={save.isPending} className="rounded-xl bg-primary py-3 font-semibold text-primary-foreground">{save.isPending ? "Saving…" : "Save name"}</button>
      {save.isSuccess && <p role="status" className="text-sm">Name saved.</p>}
      {save.isError && <p role="alert" className="text-sm text-destructive">Couldn't save your name. Try again.</p>}
    </form>
    <p className="text-sm text-muted-foreground">Only you can access your saved vehicles, reference photos and inspection history.</p>
    <button disabled={logout.isPending} onClick={() => logout.mutate()} className="rounded-xl border py-3 font-semibold text-destructive">{logout.isPending ? "Signing out…" : "Sign out"}</button>
    {logout.isError && <p role="alert">Couldn't sign out. Please try again.</p>}
  </div></AppShell>;
}
