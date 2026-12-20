import { useQuery } from "@tanstack/react-query";
import { profileQuery } from "./account";
export const DEFAULT_INSPECTOR = "Inspector";
export function useInspectorName() {
  const { data } = useQuery(profileQuery());
  return [data?.displayName ?? ""] as const;
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join("") || "?"
  );
}
