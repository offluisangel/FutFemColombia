import { createClient } from "@supabase/supabase-js"
import { NextRequest } from "next/server"
import { beforeEach, expect, it, vi } from "vitest"
import { GET } from "@/app/api/standings/route"
import { PUT } from "@/app/api/admin/standings/route"

vi.mock("@/lib/supabase/server", () => ({ createClient: () => db }))
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => db }))
vi.mock("@/lib/admin/auth", () => ({ requireAdminUser: () => ({ user: { id: "admin" } }) }))
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: () => audits++ }))

let audits = 0
let patches: string[] = []
const db = createClient("https://fixture.invalid", "fixture", {
  global: {
    fetch: async (input, init) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith("/seasons")) return Response.json({ id: "active", name: "2027" })
      if (url.pathname.endsWith("/teams")) return Response.json([{ id: 1, name: "Cali" }])
      const rows = [
        { id: "old", season_id: "old", team_id: 1, pts: 39 },
        { id: "new", season_id: "active", team_id: 1, pts: 3 },
      ].filter(row => !url.searchParams.has("season_id") || url.searchParams.get("season_id") === `eq.${row.season_id}`)
      if (init?.method === "PATCH") patches.push(url.search)
      return Response.json(rows)
    },
  },
})

beforeEach(() => { audits = 0; patches = [] })

function update(id: string) {
  return PUT(new NextRequest("https://fixture.invalid/api/admin/standings", {
    method: "PUT", body: JSON.stringify({ standings: [{ id, pts: 4 }] }),
  }))
}

it("returns only active official standings without exposing season IDs", async () => {
  const response = await GET()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual([{ name: "Cali", pts: 3 }])
})

it("rejects an edit from the old season before writing or logging", async () => {
  expect((await update("old")).status).toBe(409)
  expect(patches).toEqual([])
  expect(audits).toBe(0)
})

it("still accepts and logs edits of active rows", async () => {
  const response = await update("new")
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ success: true })
  expect(patches).toHaveLength(1)
  expect(new URLSearchParams(patches[0]).get("season_id")).toBe("eq.active")
  expect(audits).toBe(1)
})
