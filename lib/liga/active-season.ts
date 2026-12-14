import type { SupabaseClient } from "@supabase/supabase-js"

export async function getActiveSeason(supabase: SupabaseClient): Promise<{ id: string; name: string } | null> {
  const { data, error } = await supabase
    .from("seasons")
    .select("id, name")
    .eq("is_active", true)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data
}
