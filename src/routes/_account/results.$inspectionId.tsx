import { createFileRoute, Link, notFound, useHydrated } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, GitCompareArrows, Trash2 } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { AppShell } from "@/components/bolt/app-shell";
import { ResultView } from "@/components/bolt/result-view";
import { APP_NAME } from "@/lib/app-config";
import { findInspection, previousOf } from "@/lib/history";
import { deleteInspection, inspectionsKey, inspectionsQuery } from "@/lib/inspections-api";
import { DEFAULT_AREA, vehicleTypeLabel } from "@/lib/mock-data";
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_account/results/$inspectionId")({
  loader: async ({ context, params }) => {
    const list = await context.queryClient.ensureQueryData(inspectionsQuery());
    if (!findInspection(list, params.inspectionId)) throw notFound();
    return { id: params.inspectionId };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `Inspection ${loaderData.id.toUpperCase()} — ${APP_NAME}` : `Inspection — ${APP_NAME}`;
    const description = "Original photo, TIGHT, SLACK or LOOSE classification and service recommendation for each fastener.";
    return {
      meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  notFoundComponent: () => (
    <AppShell>
      <div className="p-10 text-center">
        <p className="font-semibold">Inspection not found</p>
        <Link to="/history" className="mt-3 inline-block text-primary">Back to history</Link>
      </div>
    </AppShell>
  ),
  component: ResultPage,
});

function ResultPage() {
  const hydrated = useHydrated();
  const { inspectionId } = Route.useParams();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deletion = useMutation({
    mutationFn: () => deleteInspection(inspectionId),
    onSuccess: async () => {
      // Mark all inspection-backed screens stale without refetching this disappearing result.
      await queryClient.invalidateQueries({ queryKey: inspectionsKey, refetchType: "none" });
      await navigate({ to: "/history" });
    },
  });
  const { data: list } = useSuspenseQuery(inspectionsQuery());
  const inspection = findInspection(list, inspectionId)!;
  const prev = previousOf(list, inspection);
  return (
    <AppShell>
      <header className="flex items-center gap-3 px-5 pt-6 pb-4">
        <Link to="/history" className="flex size-10 items-center justify-center rounded-full border bg-card" aria-label="Back">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <p className="eyebrow">{vehicleTypeLabel(inspection.vehicleType)} · {inspection.inspector}</p>
          <h1 className="font-display text-xl font-extrabold">{inspection.area ?? DEFAULT_AREA}</h1>
        </div>
      </header>
      <p className="mx-5 mb-4 rounded-xl border border-dashed bg-secondary px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Demo result. The detection model is not connected yet. Saved bolt conditions are simulated, not an assessment of this photo.
      </p>
      <ResultView inspection={inspection} inspectionImage={inspection.photoUrl ?? undefined} />
      {prev && (
        <div className="px-5 pt-6">
          <Link
            to="/compare"
            search={{ a: prev.id, b: inspection.id }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-foreground py-4 font-semibold text-background"
          >
            <GitCompareArrows className="size-5" /> Compare with {format(new Date(prev.capturedAt), "d MMM")}
          </Link>
        </div>
      )}
      <div className="px-5 pt-6">
        <AlertDialog open={confirmOpen} onOpenChange={(open) => {
          if (deletion.isPending) return;
          setConfirmOpen(open);
          if (open) deletion.reset();
        }}>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={!hydrated} className="h-12 w-full rounded-2xl text-destructive">
              <Trash2 /> Delete inspection
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this inspection?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes this result from your history and comparisons. It cannot be undone.
                Saved vehicles and photos are kept, so references used by other inspections stay available.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {deletion.isError && (
              <p role="alert" className="text-sm text-destructive">
                Couldn't delete this inspection. It may already be deleted or you may not have permission. Please try again.
              </p>
            )}
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel disabled={deletion.isPending}>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={deletion.isPending} onClick={() => deletion.mutate()}>
                {deletion.isPending ? "Deleting…" : "Delete permanently"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppShell>
  );
}
