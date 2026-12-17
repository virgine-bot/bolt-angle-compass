import { describe, expect, it } from "vitest";
import { inspectionStatus, measuredStatus, needsRetake, statusMeta } from "./inspection";

describe("team condition definitions", () => {
  it("TIGHT is tight", () => {
    expect(measuredStatus("tight")).toBe("tight");
    expect(inspectionStatus([{ condition: "tight", confidence: 0.9 }])).toBe("tight");
    expect(statusMeta.tight.description).toBe("Tight / secure");
  });
  it("SLACK is slack, worse than TIGHT", () => {
    expect(inspectionStatus([{ condition: "tight", confidence: 0.9 }, { condition: "slack", confidence: 0.9 }])).toBe("slack");
    expect(statusMeta.slack.description).toBe("Slack / not firmly tightened");
  });
  it("LOOSE is detached or missing, the most severe class", () => {
    expect(inspectionStatus([{ condition: "slack", confidence: 0.9 }, { condition: "loose", confidence: 0.9 }])).toBe("loose");
    expect(statusMeta.loose.description).toBe("Detached / missing");
  });
  it("never converts degrees or old labels into condition classes", () => {
    for (const value of [0, 5, 15, 90, null, undefined, "ok", "monitor"]) expect(measuredStatus(value)).toBeNull();
    expect(inspectionStatus([{ confidence: 0.9 }])).toBe("unclassified");
  });
  it("does not call a partially classified inspection entirely TIGHT", () => {
    expect(inspectionStatus([{ condition: "tight", confidence: 0.9 }, { confidence: 0.9 }])).toBe("unclassified");
  });
});

describe("retake prompt", () => {
  it("asks for a retake below 0.6 confidence", () => {
    expect(needsRetake([0.9, 0.55])).toBe(true);
    expect(inspectionStatus([{ condition: "loose", confidence: 0.55 }])).toBe("retake");
  });
  it("no detections mean retake, not a missing bolt", () => {
    expect(needsRetake([])).toBe(true);
    expect(inspectionStatus([])).toBe("retake");
  });
  it("accepts confidence of 0.6 or higher", () => {
    expect(needsRetake([0.6, 0.92])).toBe(false);
  });
});
