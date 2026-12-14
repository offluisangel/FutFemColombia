#!/usr/bin/env bash
# Run only in a disposable, network-isolated PostgreSQL cluster.
set -euo pipefail
cd "$(dirname "$0")/.."
image=${POSTGRES_TEST_IMAGE:-public.ecr.aws/supabase/postgres:15.8.1.085}
{
  printf '%s\n' 'CREATE TABLE teams (id uuid PRIMARY KEY);' \
    'CREATE TABLE seasons (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, is_active boolean);'
  awk '/CREATE TABLE standings/,/^\);/' migrations/00002_standings.sql
  printf '%s\n' "INSERT INTO teams VALUES (gen_random_uuid());" \
    "INSERT INTO seasons(name,is_active) VALUES ('2026',false),('2027',true);" \
    'INSERT INTO standings(team_id,pos,pts) SELECT id,1,39 FROM teams;'
  migration=migrations/00008_season_standings.sql
  # With no 2026 or two candidates the transaction must roll back.
  for fixtures in "UPDATE seasons SET name='other' WHERE name='2026';" \
    "UPDATE seasons SET name='2026' WHERE NOT is_active; INSERT INTO seasons(name) VALUES ('2026');"; do
    printf '%s\n' "$fixtures" '\set ON_ERROR_STOP off'
    awk '1' "$migration"
    printf '%s\n' '\set ON_ERROR_STOP on' \
      "DO \$\$ BEGIN ASSERT NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name='standings' AND column_name='season_id'); ASSERT (SELECT pts FROM standings) = 39; END \$\$;"
  done
  printf '%s\n' 'DELETE FROM seasons WHERE is_active IS NULL;'
  awk '1' "$migration"
  printf '%s\n' '
DO $$ BEGIN
  ASSERT (SELECT pts FROM standings JOIN seasons ON seasons.id = season_id WHERE name = $year$2026$year$) = 39;
  ASSERT NOT EXISTS (SELECT FROM standings JOIN seasons ON seasons.id = season_id WHERE is_active);
  INSERT INTO standings(season_id,team_id,pos) SELECT seasons.id,teams.id,2 FROM seasons CROSS JOIN teams WHERE is_active;
  INSERT INTO standings(season_id,team_id,pos,pts) SELECT seasons.id,teams.id,1,3 FROM seasons CROSS JOIN teams WHERE is_active
    ON CONFLICT(season_id, team_id) DO UPDATE SET pts = excluded.pts;
  ASSERT (SELECT count(*) FROM standings) = 2;
  ASSERT (SELECT pts FROM standings JOIN seasons ON seasons.id = season_id WHERE is_active) = 3;
  ASSERT (SELECT pts FROM standings JOIN seasons ON seasons.id = season_id WHERE NOT is_active) = 39;
  BEGIN
    INSERT INTO standings(team_id,pos) SELECT id,1 FROM teams;
    RAISE EXCEPTION $msg$Missing season accepted$msg$;
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
END $$;'
} | docker run --rm -i --network none --user postgres --entrypoint sh "$image" -ec '
  initdb -D /tmp/db --auth-local=peer --auth-host=reject >/dev/null
  pg_ctl -D /tmp/db -l /tmp/db.log -o "-k /tmp -c listen_addresses=" -w start >/dev/null
  psql -X -h /tmp -v ON_ERROR_STOP=1 postgres
'
