import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ from: vi.fn(), remove: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from, storage: { from: mocks.remove } },
}));

import { deleteInspection } from "./inspections-api";

describe("deleteInspection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.from.mockReturnValue({ delete: () => ({ eq: mocks.eq }) });
    mocks.eq.mockReturnValue({ select: mocks.select });
    mocks.select.mockResolvedValue({ data: [{ id: "ins-test" }], error: null });
  });

  it("deletes only the selected inspection and preserves stored photos and vehicles", async () => {
    await deleteInspection("ins-test");
    expect(mocks.from).toHaveBeenCalledExactlyOnceWith("inspections");
    expect(mocks.eq).toHaveBeenCalledExactlyOnceWith("id", "ins-test");
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("rejects an empty ID without sending a deletion request", async () => {
    await expect(deleteInspection(" ")).rejects.toThrow("Choose an inspection");
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("does not report success when no inspection was deleted", async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    await expect(deleteInspection("ins-test")).rejects.toThrow("already deleted");
  });

  it("propagates a failed deletion so the user can retry", async () => {
    mocks.select.mockResolvedValue({ data: null, error: new Error("Access denied") });
    await expect(deleteInspection("ins-test")).rejects.toThrow("Access denied");
  });
});