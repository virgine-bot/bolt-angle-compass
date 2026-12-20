import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/bolt/app-shell";
import { APP_NAME } from "@/lib/app-config";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: `${APP_NAME} — Your private bolt inspections` },
    { name: "description", content: "Keep your vehicles, reference photos and bolt inspections in your own account." },
    { property: "og:title", content: `${APP_NAME} — Your private bolt inspections` },
    { property: "og:description", content: "Keep your vehicles, reference photos and bolt inspections in your own account." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <AppShell hideNav><div className="flex flex-1 flex-col justify-center gap-5 p-8">
    <p className="eyebrow">Motorbike · Bicycle · Scooter</p>
    <h1 className="font-display text-4xl font-extrabold">{APP_NAME}</h1>
    <p className="text-muted-foreground">Your vehicles. Your photos. Your inspection history — kept in your own account.</p>
    <Link to="/auth" className="rounded-2xl bg-primary px-5 py-4 text-center font-semibold text-primary-foreground">Sign in or create an account</Link>
    <Link to="/dashboard" className="text-center text-sm font-semibold">Open my dashboard</Link>
  </div></AppShell>,
});
