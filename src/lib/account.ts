import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export async function requireAccount() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Please sign in to continue.");
  return data.user;
}

export const profileQuery = () => queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const user = await requireAccount();
    const { data, error } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
    if (error) throw error;
    return { id: user.id, email: user.email ?? "", displayName: data?.display_name || "Inspector" };
  },
});

export async function updateDisplayName(name: string) {
  const clean = name.trim().slice(0, 40);
  if (!clean) throw new Error("Enter your name.");
  const user = await requireAccount();
  const { error } = await supabase.from("profiles").upsert({ id: user.id, display_name: clean });
  if (error) throw error;
}
