import { getActiveSeason } from "@/lib/liga/active-season"
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAdminAction } from "@/lib/admin/audit";
import { apiError } from "@/lib/admin/api";
import { requireAdminUser } from "@/lib/admin/auth";

export async function PUT(req: NextRequest) {
  const { user, response } = await requireAdminUser();
  if (response) return response;

  const supabase = createAdminClient();
  const { standings } = await req.json();
  if (!Array.isArray(standings))
    return apiError("standings must be an array", 400, "BAD_REQUEST");

  const season = await getActiveSeason(supabase);
  if (!season) return apiError("No hay temporada activa.", 409, "NO_ACTIVE_SEASON");

  const ids = standings.map((row) => row?.id);
  if (ids.some((id) => typeof id !== "string" || !id))
    return apiError("Identificador de posición inválido.", 400, "BAD_REQUEST");
  const { data: beforeRows, error: readError } = await supabase
    .from("standings")
    .select("*")
    .eq("season_id", season.id)
    .in("id", ids);
  if (readError) return apiError(readError.message);
  const activeIds = new Set(beforeRows?.map((row) => row.id));
  if (ids.some((id) => !activeIds.has(id)))
    return apiError("Las posiciones no corresponden a la temporada activa.", 409, "STALE_STANDINGS");

  for (const row of standings) {
    const { error } = await supabase
      .from("standings")
      .update({
        pos: row.pos,
        pts: row.pts,
        pj: row.pj,
        pg: row.pg,
        pe: row.pe,
        pp: row.pp,
        gf: row.gf,
        gc: row.gc,
        dif: row.dif,
      })
      .eq("season_id", season.id)
      .eq("id", row.id);

    if (error) return apiError(error.message);
  }

  await logAdminAction({
    supabase,
    userId: user.id,
    action: "standings.updated",
    entityType: "standing",
    before: beforeRows ?? [],
    after: standings,
    metadata: { count: standings.length },
  });

  return NextResponse.json({ success: true });
}
