export function EditionLoading({ club = false }: { club?: boolean }) {
  return (
    <main role="status" aria-busy="true" className="min-h-screen bg-[#190f20] text-[#fff9ef]">
      <div className="h-28 bg-[color:var(--background)] md:h-16" aria-hidden="true" />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="font-mono text-xs uppercase tracking-wider text-[#d6ff53]">
          {club ? "Cargando equipo…" : "Cargando liga…"}
        </p>
        <div aria-hidden="true" className="mt-5 space-y-6 motion-safe:animate-pulse">
          <div className="flex items-center gap-6">
            {club && <div className="size-24 shrink-0 rounded-lg bg-[#ff80cd]/40 md:size-48" />}
            <div className="flex-1 space-y-3">
              <div className="h-10 w-4/5 rounded bg-white/20 md:h-16" />
              <div className="h-10 w-3/5 rounded bg-[#ff80cd]/40 md:h-16" />
            </div>
          </div>
          <div className="grid gap-6 border-t border-white/20 pt-6 md:grid-cols-2">
            <div className="h-64 rounded-lg bg-[#2a1931]" />
            <div className="h-64 rounded-lg bg-[#2a1931]" />
          </div>
        </div>
      </div>
    </main>
  )
}
