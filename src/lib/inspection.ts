// Model condition classes and safety rules. Never infer these classes from rotation angles.
export type BoltStatus = "tight" | "slack" | "loose";
export const MIN_CONFIDENCE = 0.6;

/** Unknown and legacy angle-only results need a new classification. */
export function measuredStatus(condition: unknown): BoltStatus | null {
  return condition === "tight" || condition === "slack" || condition === "loose" ? condition : null;
}

export const statusRank: Record<BoltStatus, number> = { tight: 0, slack: 1, loose: 2 };

export function needsRetake(confidences: number[]): boolean {
  return confidences.length === 0 || confidences.some((c) => c < MIN_CONFIDENCE);
}

/** Missing detections do not prove that a bolt is missing. */
export function inspectionStatus(bolts: Array<{ condition?: unknown; confidence: number }>): BoltStatus | "retake" | "unclassified" {
  if (needsRetake(bolts.map((b) => b.confidence))) return "retake";
  const statuses = bolts.map((b) => measuredStatus(b.condition));
  if (statuses.includes("loose")) return "loose";
  if (statuses.includes("slack")) return "slack";
  if (statuses.includes(null)) return "unclassified";
  return "tight";
}

export const statusMeta: Record<BoltStatus, { label: string; short: string; description: string; recommendation: string }> = {
  tight: {
    label: "TIGHT", short: "Tight", description: "Tight / secure",
    recommendation: "Bolt classified as tight. Continue routine checks and follow the vehicle manufacturer's service guidance.",
  },
  slack: {
    label: "SLACK", short: "Slack", description: "Slack / not firmly tightened",
    recommendation: "Bolt classified as slack. Have it checked and tightened to the manufacturer's specification before riding.",
  },
  loose: {
    label: "LOOSE", short: "Missing", description: "Detached / missing",
    recommendation: "Bolt classified as detached or missing. Do not ride; have the fastener and mounting point checked and repaired before use.",
  },
};
