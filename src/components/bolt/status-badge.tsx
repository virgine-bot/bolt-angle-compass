import { cva } from "class-variance-authority";
import type { BoltStatus } from "@/lib/inspection";
import { statusMeta } from "@/lib/inspection";
import { cn } from "@/lib/utils";

const badge = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider",
  {
    variants: {
      status: {
        tight: "bg-ok-soft text-ok",
        slack: "bg-monitor-soft text-foreground",
        loose: "bg-loose-soft text-loose",
        retake: "bg-muted text-muted-foreground",
      },
    },
  },
);

const dot = cva("size-1.5 rounded-full", {
  variants: {
    status: { tight: "bg-ok", slack: "bg-monitor", loose: "bg-loose", retake: "bg-muted-foreground" },
  },
});

export function StatusBadge({
  status,
  className,
  label,
}: {
  status: BoltStatus | "retake";
  className?: string;
  label?: string;
}) {
  const text = label ?? (status === "retake" ? "Retake" : statusMeta[status].label);
  return (
    <span className={cn(badge({ status }), className)}>
      <span className={dot({ status })} />
      {text}
    </span>
  );
}

export const statusStroke: Record<BoltStatus, string> = {
  tight: "stroke-ok",
  slack: "stroke-monitor",
  loose: "stroke-loose",
};

export const statusBorder: Record<BoltStatus, string> = {
  tight: "border-ok",
  slack: "border-monitor",
  loose: "border-loose",
};

export const statusBg: Record<BoltStatus, string> = {
  tight: "bg-ok",
  slack: "bg-monitor",
  loose: "bg-loose",
};
