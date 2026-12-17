import { afterEach, describe, expect, it, vi } from "vitest";
import { simulateInspection } from "./mock-data";

afterEach(() => vi.restoreAllMocks());
describe("simulated classification", () => {
  it.each([[0.1, "tight"], [0.4, "slack"], [0.8, "loose"]] as const)("returns model class %s without a reference", (random, condition) => {
    vi.spyOn(Math, "random").mockReturnValue(random);
    const result = simulateInspection({ hasReference: false });
    expect(result.bolts.length).toBeGreaterThan(0);
    expect(result.bolts.every((b) => b.condition === condition)).toBe(true);
    expect(result.bolts.every((b) => b.angle === undefined)).toBe(true);
  });
});
