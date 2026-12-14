import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"
import {
  scrapeWithFallback,
  applyScraperData,
  buildScraperPreview,
  isScraperId,
} from "@/lib/admin/scrapers"

vi.mock("@/lib/winsports-html", () => ({
  scrapeStandingsHTML: vi.fn(),
  scrapeResultsHTML: vi.fn(),
  scrapeUpcomingHTML: vi.fn(),
  scrapeAllMatchdaysHTML: vi.fn(),
}))

vi.mock("@/lib/winsports-api", () => ({
  fetchStandings: vi.fn(),
  fetchAllMatchdays: vi.fn(),
  fetchUpcomingWeeks: vi.fn(),
}))

vi.mock("@/lib/save-to-supabase", () => ({
  saveMatchesToSupabase: vi.fn(),
  saveResultsToSupabase: vi.fn(),
  saveStandingsToSupabase: vi.fn(),
  saveScorersToSupabase: vi.fn(),
  saveUpcomingToSupabase: vi.fn(),
}))

import * as html from "@/lib/winsports-html"
import * as api from "@/lib/winsports-api"
import * as save from "@/lib/save-to-supabase"

type Row = Record<string, unknown>

function buildSupabaseMock(tables: Record<string, Row[]>) {
  const root: any = {}
  root.from = vi.fn((t: string) => {
    let rows = tables[t] ?? []
    const q: any = {
      select: () => q,
      eq: (key: string, value: unknown) => {
        rows = rows.filter(row => row[key] === value)
        return q
      },
      maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
      then: (res: any) =>
        Promise.resolve({ data: rows, error: null }).then(res),
    }
    return q
  })
  return { supabase: root as unknown as SupabaseClient, tables }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("isScraperId", () => {
  it("valida nombres de scrapers", () => {
    expect(isScraperId("standings")).toBe(true)
    expect(isScraperId("standings-html")).toBe(true)
    expect(isScraperId("results-html")).toBe(true)
    expect(isScraperId("bogus")).toBe(false)
  })
})

describe("scrapeWithFallback", () => {
  it("usa el variante HTML si tiene datos completos", async () => {
    vi.mocked(html.scrapeStandingsHTML).mockResolvedValue([
      { pos: 1, name: "Cali", pts: 3, pj: 1, pg: 1, pe: 0, pp: 0, gf: 2, gc: 0, dif: 2 },
    ])
    const result = await scrapeWithFallback("standings")
    expect(result.source).toBe("html")
    expect(html.scrapeStandingsHTML).toHaveBeenCalled()
    expect(api.fetchStandings).not.toHaveBeenCalled()
  })

  it("cae a la API si el HTML viene vacío", async () => {
    vi.mocked(html.scrapeStandingsHTML).mockResolvedValue([])
    vi.mocked(api.fetchStandings).mockResolvedValue([
      { pos: 1, name: "Cali", pts: 3, pj: 1, pg: 1, pe: 0, pp: 0, gf: 2, gc: 0, dif: 2 },
    ])
    const result = await scrapeWithFallback("standings")
    expect(result.source).toBe("api")
    expect(api.fetchStandings).toHaveBeenCalled()
  })

  it("cae a la API si el HTML falla", async () => {
    vi.mocked(html.scrapeStandingsHTML).mockRejectedValue(new Error("boom"))
    vi.mocked(api.fetchStandings).mockResolvedValue([])
    const result = await scrapeWithFallback("standings")
    expect(result.source).toBe("api")
    expect(api.fetchStandings).toHaveBeenCalled()
  })

  it("usa la API cuando el HTML trae partidos sin hora (degradado)", async () => {
    vi.mocked(html.scrapeUpcomingHTML).mockResolvedValue([
      { local: "Cali", visitante: "Pasto", fecha: "2026-08-20", hora: "", jornada: 16 },
    ])
    vi.mocked(api.fetchUpcomingWeeks).mockResolvedValue([
      { local: "Cali", visitante: "Pasto", fecha: "2026-08-20", hora: "15:00", jornada: 16 },
    ])
    const result = await scrapeWithFallback("upcoming")
    expect(result.source).toBe("api")
    expect(result.data).toEqual([
      { local: "Cali", visitante: "Pasto", fecha: "2026-08-20", hora: "15:00", jornada: 16 },
    ])
    expect(result.warnings).toBeDefined()
  })

  it("usa el HTML degradado como último recurso si la API está vacía", async () => {
    vi.mocked(html.scrapeUpcomingHTML).mockResolvedValue([
      { local: "Cali", visitante: "Pasto", fecha: "2026-08-20", hora: "", jornada: 16 },
    ])
    vi.mocked(api.fetchUpcomingWeeks).mockResolvedValue([])
    const result = await scrapeWithFallback("upcoming")
    expect(result.source).toBe("html")
    expect(result.warnings).toBeDefined()
  })

  it("trata como degradado el HTML de matchdays sin fecha/hora", async () => {
    vi.mocked(html.scrapeAllMatchdaysHTML).mockResolvedValue([
      {
        jornada: 1,
        fecha: "2026-02-18",
        partidos: [
          { local: "Cali", visitante: "Pasto", fecha: "2026-02-18", hora: "" },
        ],
      },
    ])
    vi.mocked(api.fetchAllMatchdays).mockResolvedValue([
      {
        jornada: 1,
        fecha: "2026-02-18",
        partidos: [
          { local: "Cali", visitante: "Pasto", fecha: "2026-02-18", hora: "17:00" },
        ],
      },
    ])
    const result = await scrapeWithFallback("matches")
    expect(result.source).toBe("api")
  })
})

describe("applyScraperData", () => {
  it("enruta cada scraper al guardador correcto", async () => {
    const { supabase } = buildSupabaseMock({})

    await applyScraperData("standings", [], supabase)
    expect(save.saveStandingsToSupabase).toHaveBeenCalledWith([], supabase)

    await applyScraperData("results-html", [], supabase)
    expect(save.saveResultsToSupabase).toHaveBeenCalledWith([], supabase)

    await applyScraperData("matches", [], supabase)
    expect(save.saveMatchesToSupabase).toHaveBeenCalledWith([], supabase, "regular")

    await applyScraperData("upcoming", [], supabase)
    expect(save.saveUpcomingToSupabase).toHaveBeenCalledWith([], supabase)
  })
})

it("no compara goleadoras contra otra temporada", async () => {
  const { supabase } = buildSupabaseMock({
    seasons: [{ id: "2027", is_active: true }],
    scorers: [{ season_id: "2026", player_id: 5, goals: 12 }],
  })
  const raw = [{ player_id: 5, name: "Ana", goals: 1 }]
  await expect(applyScraperData("scorers", raw, supabase)).rejects.toThrow("sin temporada")
  const preview = await buildScraperPreview("scorers", raw, supabase)
  await applyScraperData("scorers", JSON.parse(JSON.stringify(raw)), supabase)
  expect(save.saveScorersToSupabase).toHaveBeenCalledWith([{ ...raw[0], season_id: "2027" }], supabase)
  expect(preview.diff[0]).toMatchObject({ type: "create", after: { goals: 1, season_id: "2027" } })
})

describe("buildScraperPreview standings", () => {
  const row = { pos: 1, name: "Cali", pts: 3, pj: 1, pg: 1, pe: 0, pp: 0, gf: 2, gc: 0, dif: 2 }

  it("sin temporada activa no consulta posiciones ni permite aplicar", async () => {
    const { supabase } = buildSupabaseMock({})
    const raw = [{ ...row }]
    const preview = await buildScraperPreview("standings", raw, supabase)
    expect(preview).toMatchObject({ normalized: [], diff: [], warnings: ["No hay temporada activa."] })
    expect(supabase.from).not.toHaveBeenCalledWith("standings")
    await expect(applyScraperData("standings", raw, supabase)).rejects.toThrow("sin temporada")
    expect(save.saveStandingsToSupabase).not.toHaveBeenCalled()
  })

  it("ignora la tabla anterior y conserva la temporada al aplicar el HTML guardado", async () => {
    const { supabase } = buildSupabaseMock({
      seasons: [{ id: "2027", is_active: true }],
      teams: [{ id: "t1", name: "Cali" }],
      standings: [{ season_id: "2026", team_id: "t1" }],
    })
    const raw = [{ ...row }]
    const preview = await buildScraperPreview("standings-html", raw, supabase)
    expect(preview.diff[0]).toMatchObject({ type: "create", after: { season_id: "2027" } })
    expect(preview.normalized[0]).toMatchObject({ season_id: "2027" })
    await applyScraperData("standings-html", JSON.parse(JSON.stringify(raw)), supabase)
    expect(save.saveStandingsToSupabase).toHaveBeenCalledWith([{ ...row, season_id: "2027" }], supabase)
  })

  it("genera diff update para equectores existentes y create para nuevos", async () => {
    const { supabase } = buildSupabaseMock({
      seasons: [{ id: "2027", is_active: true }],
      teams: [
        { id: "t1", name: "Cali", full_name: "Deportivo Cali", slug: "cali", city: null, shield_url: null },
      ],
      standings: [
        { season_id: "2027", team_id: "t1", pos: 1, pts: 10, pj: 5, pg: 5, pe: 0, pp: 0, gf: 9, gc: 1, dif: 8 },
      ],
    })

    const preview = await buildScraperPreview("standings", [
      { pos: 1, name: "Cali", pts: 30, pj: 8, pg: 7, pe: 1, pp: 0, gf: 14, gc: 2, dif: 12 },
      { pos: 2, name: "Nuevo", pts: 10, pj: 8, pg: 3, pe: 1, pp: 4, gf: 5, gc: 9, dif: -4 },
    ], supabase)

    const [first, second] = preview.diff
    expect(first.type).toBe("update")
    expect(second.type).toBe("create")
    expect(preview.summary.updates).toBe(1)
    expect(preview.summary.creates).toBe(1)
    expect(preview.warnings).toContainEqual(
      expect.stringContaining("Nuevo"),
    )
  })
})