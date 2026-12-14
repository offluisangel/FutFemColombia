import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { ScorersTable } from "@/app/admin/(dashboard)/scorers/scorers-table"

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))

it("opens the admin scorer list on the active season and keeps the history option", () => {
  vi.stubGlobal("React", React)
  try {
    const html = renderToStaticMarkup(React.createElement(ScorersTable, {
      seasons: [{ id: "old", name: "2026" }, { id: "new", name: "2027", is_active: true }],
      teams: [],
      scorers: [{
        id: "1", player_id: 1, name: "Ana", team_id: null, team_name: "Cali",
        pos: 1, goals: 11, season_id: "old", photo_uuid: null,
      }],
    }))
    expect(html).toContain("Todas las temporadas")
    expect(html).toContain("Sin goleadoras")
    expect(html).not.toContain("Ana")
  } finally {
    vi.unstubAllGlobals()
  }
})
