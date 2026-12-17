import { describe, expect, it } from "vitest";
import { compareInspections, latestPerArea, previousOf } from "./history";
import type { Inspection } from "./mock-data";
import type { BoltStatus } from "./inspection";

const ins = (id: string, seriesId: string, capturedAt: string, conditions: Array<BoltStatus | null>): Inspection => ({
  id, vehicleType: "scooter", area: null, seriesId, capturedAt, processingMs: 3000, inspector: "Test",
  bolts: conditions.map((condition, i) => ({ id: `b${i + 1}`, boltId: `b${i + 1}`, label: `B${i + 1}`, x: 50, y: 50, size: 10, condition, confidence: 0.9 })),
});
const oct = ins("a", "r1", "2026-10-20T08:00:00Z", ["tight", "tight", "tight"]);
const nov4 = ins("b", "r1", "2026-11-04T08:00:00Z", ["tight", "slack", "slack"]);
const nov18 = ins("c", "r1", "2026-11-18T08:00:00Z", ["slack", "slack", "loose"]);
const other = ins("d", "r2", "2026-11-19T08:00:00Z", ["tight"]);
const all = [oct, nov18, other, nov4];

describe("inspection history", () => {
  it("finds the previous inspection of the same spot", () => {
    expect(previousOf(all, nov18)?.id).toBe("b");
    expect(previousOf(all, oct)).toBeUndefined();
    expect(previousOf(all, other)).toBeUndefined();
  });
  it("keeps only the latest inspection per spot", () => {
    expect(latestPerArea(all).map((i) => i.id)).toEqual(["d", "c"]);
  });
  it("TIGHT to SLACK and SLACK to LOOSE are worse; SLACK to SLACK is unchanged", () => {
    expect(compareInspections(nov4, nov18).map((c) => c.worsened)).toEqual([true, false, true]);
  });
  it("LOOSE to SLACK and SLACK to TIGHT are improvements", () => {
    expect(compareInspections(nov18, nov4).map((c) => c.worsened)).toEqual([false, false, false]);
  });
  it("cannot compare old angle-only rows as conditions", () => {
    const legacy = ins("e", "r1", "2026-11-20T08:00:00Z", [null, null, null]);
    legacy.bolts.forEach((b) => { b.angle = 30; });
    expect(compareInspections(nov18, legacy).map((c) => c.afterStatus)).toEqual([undefined, undefined, undefined]);
    expect(compareInspections(nov18, legacy).map((c) => c.worsened)).toEqual([false, false, false]);
  });
});
