import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn(), upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: mocks.getUser }, from: mocks.from } }));
import { requireAccount, updateDisplayName } from "./account";
describe("account ownership", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.getUser.mockResolvedValue({ data: { user: { id: "verified-owner", email: "inspector@example.com" } }, error: null }); mocks.from.mockReturnValue({ upsert: mocks.upsert }); mocks.upsert.mockResolvedValue({ error: null }); });
  it("requires a verified account before private actions", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(requireAccount()).rejects.toThrow("Please sign in");
    await expect(updateDisplayName("Seraphim")).rejects.toThrow("Please sign in");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("stores the name for the verified account, not a supplied owner", async () => {
    await updateDisplayName(" Seraphim ");
    expect(mocks.from).toHaveBeenCalledWith("profiles");
    expect(mocks.upsert).toHaveBeenCalledWith({ id: "verified-owner", display_name: "Seraphim" });
  });
  it("does not accept an empty profile name", async () => {
    await expect(updateDisplayName("  ")).rejects.toThrow("Enter your name");
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
