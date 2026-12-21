const passwordRequirements = [
  { id: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { id: "case", label: "Contains uppercase and lowercase letters", test: (value: string) => /[A-Z]/.test(value) && /[a-z]/.test(value) },
  { id: "number", label: "Contains a number", test: (value: string) => /\d/.test(value) },
  { id: "symbol", label: "Contains a symbol", test: (value: string) => /[\p{P}\p{S}]/u.test(value) },
] as const;

export function getPasswordRequirementStates(value: string) {
  return passwordRequirements.map(({ id, label, test }) => ({ id, label, met: test(value) }));
}

export function hasStrongPassword(value: string) {
  return getPasswordRequirementStates(value).every(({ met }) => met);
}