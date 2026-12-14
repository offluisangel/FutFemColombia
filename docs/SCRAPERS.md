# Scrapers

Todos los scrapers leen credenciales desde `.env.local`. Asegúrate de tenerlo antes de correr cualquiera.

## Requisitos en `.env.local`

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
DIMAYOR_COMPETITION_ID=171697   # solo para scorers
```

---

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm scrape:standings` | Tabla de posiciones (Win Sports) |
| `pnpm scrape:matches` | Calendario completo (Win Sports) |
| `pnpm scrape:results` | Resultados de partidos (Win Sports) |
| `pnpm scrape:upcoming` | Próximos partidos (Win Sports) |
| `pnpm scrape:scorers` | Goleadoras (Dimayor) — **unico que toca correr manualmente** |
| `pnpm scrape:all` | Todos los anteriores en secuencia |
| `pnpm scrape:stage-standings` | Posiciones de la fase final (Win Sports) |
| `pnpm scrape:cuadrangular-matches` | Partidos del cuadrangular (Win Sports) |
---

## Cambio de temporada

Activar una temporada no cambia la competición externa. La escritura comprueba el año de la fuente contra el nombre de la temporada activa antes de actualizar datos. Para Win Sports, actualiza los identificadores de ambas fases en `lib/winsports-api.ts` y `WIN_SPORTS_YEAR` en `lib/save-to-supabase.ts` juntos (actualmente 2026). Confirma también la temporada de las tablas HTML. Regenera las vistas previas de posiciones y goleadoras después de un cambio de temporada.

La competición predeterminada de Dimayor corresponde a 2026. Para una competición diferente, configura ambos valores en el entorno donde se ejecute la importación (en local, `.env.local`):

```env
DIMAYOR_COMPETITION_ID=<nuevo-id>
DIMAYOR_COMPETITION_YEAR=<año-de-cuatro-cifras>
```

---