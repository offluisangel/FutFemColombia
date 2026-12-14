-- The unscoped standings snapshot belongs to 2026, not the active season.
BEGIN;

ALTER TABLE public.standings ADD COLUMN season_id uuid REFERENCES public.seasons(id);

DO $$
DECLARE
  legacy_season uuid;
BEGIN
  IF EXISTS (SELECT FROM public.standings) THEN
    -- Fail and roll back on a missing or ambiguous historical season.
    SELECT id INTO STRICT legacy_season FROM public.seasons WHERE name = '2026';
    UPDATE public.standings SET season_id = legacy_season WHERE season_id IS NULL;
  END IF;
END $$;

ALTER TABLE public.standings
  ALTER COLUMN season_id SET NOT NULL,
  DROP CONSTRAINT standings_team_id_key,
  ADD CONSTRAINT standings_season_team_key UNIQUE (season_id, team_id);

COMMIT;
