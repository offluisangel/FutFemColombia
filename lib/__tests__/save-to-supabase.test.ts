import { describe, expect, it, vi } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"
import {
  saveStandingsToSupabase,
  saveScorersToSupabase,
  saveMatchesToSupabase,
  saveUpcomingToSupabase,
  saveCuadrangularFixturesToSupabase,
  mergeFields,
} from "@/lib/save-to-supabase"

it("no importa una vista previa de goleadoras si cambió la temporada", async () => {
  const { supabase, upserts } = buildSupabaseMock({ seasons: [{ id: "2027", is_active: true }] })
  const row = { season_id: "2026", player_id: 5, pos: 1, name: "Ana", team_name: "Cali", goals: 11, photo_uuid: null }
  await expect(saveScorersToSupabase([row], supabase)).rejects.toThrow("temporada activa cambió")
  expect(upserts).toEqual([])
})

type Row = Record<string, unknown>
type AnyFn = (...args: unknown[]) => unknown

function buildSupabaseMock(initial: {
  teams?: Row[]
  seasons?: Row[]
  matches?: Row[]
}) {
  const upserts: Array<{ table: string; rows: Row[]; onConflict: string }> = []
  const tables: Record<string, Row[]> = {
    teams: initial.teams ?? [],
    seasons: (initial.seasons ?? []).map(row => ({ name: "2026", ...row })),
    matches: initial.matches ?? [],
    standings: [],
  }

  const root: any = {}
  let filters: Row = {}
  let upsertArgs: { rows: Row[]; onConflict: string } | null = null
  let currentTable = ""

  const thenable = (v: unknown) => {
    const o: any = {}
    o.then = (res: AnyFn, rej: AnyFn) => Promise.resolve(v).then(res, rej)
    return o
  }

  const q: any = {
    select: () => q,
    eq: (k: string, v: unknown) => {
      filters = { ...filters, [k]: v }
      return q
    },
    upsert: (rows: Row[], { onConflict }: { onConflict: string }) => {
      upsertArgs = { rows, onConflict }
      return q
    },
    single: () =>
      thenable({ data: tables[currentTable]?.[0] ?? null, error: null }),
    maybeSingle: () =>
      thenable({ data: tables[currentTable]?.[0] ?? null, error: null }),
    then: (res: AnyFn, rej: AnyFn) =>
      Promise.resolve(resolveQuery()).then(res, rej),
  }

  function resolveQuery() {
    if (upsertArgs) {
      const table = currentTable
      const rows = upsertArgs.rows.map((r, i) => ({
        id: `id-${table}-${(r as Row).slug ?? i}`,
        ...r,
      }))
      tables[table] = [...(tables[table] ?? []), ...rows]
      upserts.push({ table, rows, onConflict: upsertArgs.onConflict })
      upsertArgs = null
      return { data: rows, error: null }
    }

    let data = tables[currentTable] ?? []
    if (filters.season_id) {
      data = data.filter((r) => r.season_id === filters.season_id)
    }
    filters = {}
    return { data, error: null }
  }

  void q

  return {
    supabase: {
      from: (table: string) => {
        currentTable = table
        upsertArgs = null
        filters = {}
        return q
      },
    } as unknown as SupabaseClient,
    upserts,
  }
}

describe("mergeFields", () => {
  it("conserva valores existentes cuando el incoming es null", () => {
    const merged = mergeFields(
      { local_score: 3, away_score: 1, match_date: "2026-01-01" } as Row,
      { local_score: null, away_score: 1, match_date: null } as Row,
    )
    expect(merged.local_score).toBe(3)
    expect(merged.match_date).toBe("2026-01-01")
    expect(merged.away_score).toBe(1)
  })

  it("devuelve incoming tal cual si no hay existente", () => {
    const incoming = { local_score: 2, away_score: 0 } as Row
    expect(mergeFields(undefined, incoming)).toBe(incoming)
  })
})

describe("saveStandingsToSupabase", () => {
  const standing = { pos: 1, name: "Cali", pts: 15, pj: 8, pg: 5, pe: 2, pp: 1, gf: 20, gc: 8, dif: 12 }

  it("sin temporada activa no escribe equipos ni posiciones", async () => {
    const { supabase, upserts } = buildSupabaseMock({})
    await expect(saveStandingsToSupabase([standing], supabase)).rejects.toThrow("No active season found")
    expect(upserts).toEqual([])
  })

  it("rechaza la vista previa de otra temporada antes de escribir", async () => {
    const { supabase, upserts } = buildSupabaseMock({ seasons: [{ id: "2027", is_active: true }] })
    const stale = { ...standing, season_id: "2026" }
    await expect(saveStandingsToSupabase([stale], supabase)).rejects.toThrow("La temporada activa cambió")
    expect(upserts).toEqual([])
  })

  it("hace upsert de teams y mapea results a team_id", async () => {
    const { supabase, upserts } = buildSupabaseMock({ seasons: [{ id: "2027", is_active: true }] })

    await saveStandingsToSupabase(
      [standing],
      supabase,
    )

    const teamUpsert = upserts.find((u) => u.table === "teams")
    expect(teamUpsert?.rows[0]).toMatchObject({ name: "Cali", slug: "cali" })

    const standingsUpsert = upserts.find((u) => u.table === "standings")
    expect(standingsUpsert?.onConflict).toBe("season_id,team_id")
    expect(standingsUpsert?.rows[0]).toMatchObject({
      season_id: "2027",
      team_id: "id-teams-cali",
      pos: 1,
      dif: 12,
    })
  })
})

describe("saveUpcomingToSupabase", () => {
  it("crear upcoming con status scheduled y conserva marcador existente", async () => {
    const { supabase, upserts } = buildSupabaseMock({
      teams: [
        { id: "c", name: "Cali" },
        { id: "p", name: "Pasto" },
      ],
      seasons: [{ id: "s1", is_active: true }],
      matches: [
        {
          id: "existing",
          season_id: "s1",
          jornada: 2,
          local_team_id: "c",
          away_team_id: "p",
          local_score: 3,
          away_score: 1,
        },
      ],
    })

    await saveUpcomingToSupabase(
      [
        {
          local: "Cali",
          visitante: "Pasto",
          fecha: "2026-03-01",
          hora: "20:00",
          jornada: 2,
        },
      ],
      supabase,
    )

    const matchUpsert = upserts.find((u) => u.table === "matches")
    expect(matchUpsert?.rows).toHaveLength(1)
    expect(matchUpsert?.rows[0]).toMatchObject({
      season_id: "s1",
      status: "scheduled",
      local_score: 3, // preservado del existente
      away_score: 1,
    })
  })
})

describe("saveMatchesToSupabase", () => {
  it("marca como played cuando hay goles", async () => {
    const { supabase, upserts } = buildSupabaseMock({
      teams: [
        { id: "c", name: "Cali" },
        { id: "l", name: "Llaneros" },
      ],
      seasons: [{ id: "s1", is_active: true }],
      matches: [],
    })

    await saveMatchesToSupabase(
      [
        {
          jornada: 1,
          fecha: "2026-02-18",
          partidos: [
            { local: "Cali", visitante: "Llaneros", hora: "17:00", golesLocal: 2, golesVisitante: 1 },
          ],
        },
      ],
      supabase,
      "regular",
    )

    const matchUpsert = upserts.find((u) => u.table === "matches")
    expect(matchUpsert?.rows[0]).toMatchObject({
      jornada: 1,
      phase: "regular",
      local_score: 2,
      away_score: 1,
      status: "played",
    })
  })
})

describe("saveCuadrangularFixturesToSupabase", () => {
  it("guarda un finalizado y no cuenta un partido en vivo como jugado", async () => {
    const { supabase, upserts } = buildSupabaseMock({
      teams: [
        { id: "m", name: "Millonarios" },
        { id: "i", name: "Inter de Bogotá" },
        { id: "p", name: "Inter Palmira" },
        { id: "n", name: "Atl. Nacional" },
      ],
      seasons: [{ id: "s1", is_active: true }],
      matches: [],
    })

    await saveCuadrangularFixturesToSupabase([
      { local: "Millonarios", visitante: "Inter de Bogotá", fecha: "2026-08-24", hora: "15:00", jornada: 1, group_name: "A", golesLocal: 0, golesVisitante: 1, matchStatus: "Finalizado" },
      { local: "Inter Palmira", visitante: "Atl. Nacional", fecha: "2026-08-24", hora: "17:00", jornada: 1, group_name: "A", golesLocal: 1, golesVisitante: 0, matchStatus: "En Vivo" },
    ], supabase)

    const rows = upserts.find((u) => u.table === "matches")?.rows
    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ local_score: 0, away_score: 1, status: "played" }),
      expect.objectContaining({ local_score: 1, away_score: 0, status: "live" }),
    ]))
  })
})
describe("temporada de las fuentes externas", () => {
  const seasons = [{ id: "new", name: "2027", is_active: true }]

  it("rechaza la tabla de Win Sports 2026 antes de escribir equipos o posiciones", async () => {
    const { fetchStandings } = await import("@/lib/winsports-api")
    const { supabase, upserts } = buildSupabaseMock({ seasons })
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      expect(new URL(url).searchParams.get("stageId")).toBe("85b4l7dazn8mc4fivur3lkb2s")
      return Response.json({ standings: [{ ranking: [{
        rank: 1, contestantShortName: "Cali", points: 39, matchesPlayed: 13,
        matchesWon: 13, matchesDrawn: 0, matchesLost: 0,
        goalsFor: 26, goalsAgainst: 0, goalDifference: 26,
      }] }] })
    }))
    try {
      const rows = await fetchStandings()
      await expect(saveStandingsToSupabase(rows, supabase)).rejects.toThrow("2026")
      expect(upserts).toEqual([])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("no guarda partidos de la fuente de 2026 para 2027", async () => {
    const { supabase, upserts } = buildSupabaseMock({ seasons })
    await expect(saveMatchesToSupabase([{ jornada: 1, fecha: "2026-01-01", partidos: [] }], supabase, "regular")).rejects.toThrow("2026")
    expect(upserts).toEqual([])
  })

  it("no guarda goleadoras de la competición por defecto para 2027", async () => {
    const { supabase, upserts } = buildSupabaseMock({ seasons })
    vi.stubEnv("DIMAYOR_COMPETITION_ID", "171697")
    try {
      const row = { player_id: 5, pos: 1, name: "Ana", team_name: "Cali", goals: 11, photo_uuid: null }
      await expect(saveScorersToSupabase([row], supabase)).rejects.toThrow("2026")
      expect(upserts).toEqual([])
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
