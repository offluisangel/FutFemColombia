import React from "react"
import { createClient } from "@supabase/supabase-js"
import { expect, it, vi } from "vitest"
import Page from "@/app/page"

vi.mock("@/lib/supabase/server", () => ({ createClient: () => db }))
vi.mock("@/components/liga/home-page-client", () => ({ HomePageClient: () => null }))
vi.mock("@/components/liga/site-footer", () => ({ SiteFooter: () => null }))
vi.mock("@/lib/get-active-season", () => ({ getActiveSeasonName: () => season }))
vi.mock("@/lib/liga/cuadrangulares-data", () => ({
  getFinalStageStatus: () => ({ season, seasonId: season, status: "not_started" }),
}))
vi.mock("@/lib/dimayor-ajax", () => ({ buildPhotoUrl: () => null }))

let season: string | null
const db = createClient("https://fixture.invalid", "fixture", {
  global: {
    fetch: async input => {
      const url = new URL(String(input))
      const table = url.pathname.split("/").pop()
      if (table === "teams") return Response.json([{ id: 1, name: "Cali" }])
      if (url.searchParams.has("season_id") && url.searchParams.get("season_id") !== "eq.2026") {
        return Response.json([])
      }
      if (table === "standings") return Response.json([{ team_id: 1, pts: 39 }])
      if (table === "scorers") return Response.json([{ name: "Ana", goals: 11 }])
      return Response.json([{ phase: "regular", jornada: 1, local_team_id: 1, local_score: 4, away_score: 2 }])
    },
  },
})

async function renderHome(active: string | null) {
  season = active
  vi.stubGlobal("React", React)
  try {
    const page = await Page()
    const [script, client] = page.props.children
    return { ...client.props, jsonLd: script.props.dangerouslySetInnerHTML.__html }
  } finally {
    vi.unstubAllGlobals()
  }
}

it.each(["2027", null])("does not show historical results or rankings for %s", async active => {
  const home = await renderHome(active)
  expect(home).toMatchObject({ seasonName: active, standings: [], matchdays: [], scorers: [], teams: [{ name: "Cali" }] })
  expect(home.jsonLd).not.toContain("Ana")
  expect(home.jsonLd).not.toContain('"points":39')
})

it("retains the official scores and scorers when 2026 is active", async () => {
  const home = await renderHome("2026")
  expect(home.standings).toMatchObject([{ name: "Cali", pts: 39 }])
  expect(home.scorers).toMatchObject([{ name: "Ana", goals: 11 }])
  expect(home.matchdays).toMatchObject([{ jornada: 1, partidos: [{ local_score: 4, away_score: 2 }] }])
  expect(home.jsonLd).toContain("Ana")
})
