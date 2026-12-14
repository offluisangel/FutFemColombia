import { getActiveSeason } from "@/lib/liga/active-season"
import { createClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { SyncStatusPanel } from "@/components/admin/sync-status-panel";
import { getSyncArea } from "@/lib/admin/sync-areas";
import { StandingsTable as StandingsCRUD } from "./standings-crud";

export const dynamic = "force-dynamic";

export default async function AdminStandings() {
  const supabase = await createClient();

  const season = await getActiveSeason(supabase);
  const [standingsRes, teamsRes] = await Promise.all([
    season
      ? supabase.from("standings").select("*").eq("season_id", season.id).order("pos")
      : { data: [], error: null },
    supabase.from("teams").select("id, name"),
  ]);

  return (
    <div>
      <AdminPageHeader
        title="Posiciones"
        description="Vista deportiva en solo lectura."
      />
      <SyncStatusPanel area={getSyncArea("standings")} />
      <StandingsCRUD
        standings={standingsRes.data ?? []}
        teams={teamsRes.data ?? []}
      />
    </div>
  );
}
