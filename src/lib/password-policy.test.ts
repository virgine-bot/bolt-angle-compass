import { describe, expect, it } from "vitest";
import { getPasswordRequirementStates, hasStrongPassword } from "./password-policy";

describe("password policy", () => {
  it("accepts passwords that meet all four requirements", () => {
    expect(hasStrongPassword("BoltSecure8!")).toBe(true);
    expect(getPasswordRequirementStates("BoltSecure8!").every(({ met }) => met)).toBe(true);
  });

  it.each([
    ["eight characters", "aA1!xyz"],
    ["uppercase and lowercase letters", "boltsecure8!"],
    ["a number", "BoltSecure!"],
    ["a symbol", "BoltSecure8"],
  ])("rejects passwords missing %s", (_requirement, password) => {
    expect(hasStrongPassword(password)).toBe(false);
  });

  it("does not treat a space as a symbol", () => {
    expect(getPasswordRequirementStates("BoltSecure8 ").at(-1)?.met).toBe(false);
  });
});