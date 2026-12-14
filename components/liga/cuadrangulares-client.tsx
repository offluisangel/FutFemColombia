"use client";

import { useState } from "react";
import { SiteHeader, type TeamInfo } from "@/components/liga/site-header";
import { TeamShield } from "@/components/liga/team-shield";
import styles from "@/components/liga/cuadrangulares-page.module.css";
import { ChevronDown, Trophy } from "lucide-react";

type Standing = {
  pos: number;
  team: { name: string; slug?: string | null; shield_url?: string | null } | null;
  pts: number;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dif: number;
};

type FinalMatch = {
  id: string;
  leg: number | null;
  local_score: number | null;
  away_score: number | null;
  match_date: string | null;
  match_time: string | null;
  status: string | null;
};

type Tie = {
  home: { team: { name: string; shield_url?: string | null } | null };
  away: { team: { name: string; shield_url?: string | null } | null };
  legs: FinalMatch[];
  aggregate: { home: number; away: number } | null;
} | null;

type GroupMatch = {
  id: string;
  group_name: "A" | "B" | null;
  local_team_id: string;
  away_team_id: string;
  local_score: number | null;
  away_score: number | null;
  status: string | null;
  match_date: string | null;
  match_time: string | null;
  jornada: number | null;
};

type FinalData = {
  groups: { A: Standing[]; B: Standing[] };
  groupMatches: GroupMatch[];
  bracket: { semifinals: Tie[]; final: Tie };
  status: string;
  updatedAt: string | null;
};

function formatTime12h(time: string | null) {
  if (!time) return null;
  const [hours, minutes] = time.slice(0, 5).split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time.slice(0, 5);

  const fakeDate = new Date();
  fakeDate.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(fakeDate);
}

function formatMatchDate(date: string | null, time: string | null) {
  if (!date) return "Por definir";
  const formatted = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00`));
  return time ? `${formatted} ${formatTime12h(time)}` : formatted;
}

function StandingsTable({ rows, group }: { rows: Standing[]; group: string }) {
  const entries: (Standing | null)[] = rows.length ? rows : Array(4).fill(null);

  return (
    <table className={styles.standings}>
      <caption className="sr-only">Posiciones del Grupo {group}</caption>
      <thead>
        <tr>
          {["#", "Equipo", "PTS", "PJ", "PG", "PE", "PP", "GF", "GC", "DIF"].map(label => (
            <th key={label} scope="col">{label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {entries.map((row, index) => (
          <tr key={row?.pos ?? index + 1} className={row && row.pos <= 2 ? styles.qualified : undefined}>
            <td>{row?.pos ?? index + 1}</td>
            <th scope="row">
              <div className={styles.club}>
                {row && (
                  <TeamShield
                    teamName={row.team?.name ?? "Por definir"}
                    shieldUrl={row.team?.shield_url ?? undefined}
                    sizeClassName="h-7 w-7 shrink-0"
                  />
                )}
                {row?.team?.slug ? (
                  <a href={`/equipos/${row.team.slug}`}>{row.team.name}</a>
                ) : "Por definir"}
              </div>
            </th>
            <td>{row?.pts ?? "—"}</td>
            <td>{row?.pj ?? "—"}</td>
            <td>{row?.pg ?? "—"}</td>
            <td>{row?.pe ?? "—"}</td>
            <td>{row?.pp ?? "—"}</td>
            <td>{row?.gf ?? "—"}</td>
            <td>{row?.gc ?? "—"}</td>
            <td>{row && row.dif > 0 ? `+${row.dif}` : row?.dif ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RealBracketMatchup({ tie }: { tie: Tie }) {
  const home = tie?.home.team?.name ?? "Por definir";
  const away = tie?.away.team?.name ?? "Por definir";
  const legLabel = (match: FinalMatch, index: number, total: number) =>
    match.leg === 2 ? "Vuelta" : match.leg === 1 ? "Ida" : total > 1 ? (index === 0 ? "Ida" : "Vuelta") : "Ida";
  return (
    <div className={styles.matchup}>
      <div className={styles.duel}>
        <div className={styles.club}>
          <TeamShield teamName={home} shieldUrl={tie?.home.team?.shield_url ?? undefined} sizeClassName="h-9 w-9 shrink-0" />
          {home}
        </div>
        <span>vs</span>
        <div className={styles.club}>
          <TeamShield teamName={away} shieldUrl={tie?.away.team?.shield_url ?? undefined} sizeClassName="h-9 w-9 shrink-0" />
          {away}
        </div>
      </div>
      <div className={styles.finalLegs}>
        {tie?.legs.length ? tie.legs.map((match, index) => (
          <div key={match.id} className={styles.finalLeg}>
            <span>{legLabel(match, index, tie.legs.length)}</span>
            <strong>{match.local_score ?? "—"} - {match.away_score ?? "—"}</strong>
          </div>
        )) : <span>Partidos por definir</span>}
        {tie?.aggregate && <strong className={styles.aggregate}>Global {tie.aggregate.home} - {tie.aggregate.away}</strong>}
      </div>
    </div>
  );
}

function FinalMatchup({ tie }: { tie: Tie }) {
  const home = tie?.home.team?.name ?? "Por definir";
  const away = tie?.away.team?.name ?? "Por definir";

  return (
    <div className={styles.finalMatchup}>
      <div className={styles.finalScoreboard}>
        <div className={styles.finalTeam}>
          <TeamShield teamName={home} shieldUrl={tie?.home.team?.shield_url ?? undefined} sizeClassName="h-12 w-12 md:h-16 md:w-16 shrink-0" />
          <span>{home}</span>
        </div>
        <div className={styles.finalAggregate}>
          <span className={styles.finalScore}>
            {tie?.aggregate ? `${tie.aggregate.home} - ${tie.aggregate.away}` : "vs"}
          </span>
          {tie?.aggregate && <span className={styles.finalScoreLabel}>Global</span>}
        </div>
        <div className={styles.finalTeam}>
          <TeamShield teamName={away} shieldUrl={tie?.away.team?.shield_url ?? undefined} sizeClassName="h-12 w-12 md:h-16 md:w-16 shrink-0" />
          <span>{away}</span>
        </div>
      </div>
      <div className={styles.finalLegs}>
        {tie?.legs.length ? tie.legs.map((match, index) => (
          <div key={match.id} className={styles.finalLeg}>
            <span>{match.leg === 2 ? "Vuelta" : match.leg === 1 ? "Ida" : index === 0 ? "Ida" : "Vuelta"}</span>
            <strong>{match.local_score ?? "—"} - {match.away_score ?? "—"}</strong>
          </div>
        )) : <span>Partidos por definir</span>}
      </div>
    </div>
  );
}

function MatchBall() {
  return (
    <svg className={styles.ball} viewBox="0 0 300 180" aria-hidden="true">
      <g transform="rotate(-12 185 90)">
        <path fill="currentColor" d="M0 42h182v20H64l42-10zm48 33h130v31H0l92-17zm28 44h114v22H18l81-12z" />
        <circle cx="185" cy="90" r="80" fill="var(--ink)" />
        <circle cx="185" cy="90" r="73" fill="var(--paper)" />
        <g fill="var(--ink)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round">
          <path d="M185 58l30 22-12 35h-36l-12-35zM164 19l21 14 21-14zm-53 71 20-18-7-24zm148 0-20-18 7-24zM128 136l24-1 9 24zm114 0-24-1-9 24z" />
          <path fill="none" d="M185 33v25M131 72l24 8m60 0 24-8m-87 63 15-20m36 0 15 20" />
        </g>
      </g>
      <path fill="var(--lime)" d="M260 0q0 32 36 32-36 0-36 32 0-32-36-32 36 0 36-32M91 133q0 19 22 19-22 0-22 19 0-19-22-19 22 0 22-19" />
    </svg>
  );
}

function formatUpdatedAt(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function CuadrangularesClient({
  teams,
  data,
  children,
}: {
  teams: TeamInfo[];
  data: FinalData | null;
  children?: React.ReactNode;
}) {
  const [expandedGroups, setExpandedGroups] = useState<Record<"A" | "B", boolean>>({ A: false, B: false });

  const groupMatches = data?.groupMatches ?? [];

  const toggleGroup = (group: "A" | "B") => {
    setExpandedGroups((current) => ({
      ...current,
      [group]: !current[group],
    }));
  };

  return (
    <main className={styles.page}>
      <SiteHeader teams={teams} />

      <div className={styles.edition}>
        <header className={styles.hero}>
          <div>
            <p className={styles.kicker}>Liga femenina / Fase final</p>
            <h1>Cuadrangulares</h1>
            <p>Tabla, resultados y próximos partidos.</p>
            {data?.updatedAt && <p className={styles.updated}>Última actualización: {formatUpdatedAt(data.updatedAt)}</p>}
          </div>
          <MatchBall />
        </header>

        <section>
          <h2><span>01</span> Posiciones</h2>
          <div className={styles.grid}>
            {(["A", "B"] as const).map((group) => {
              const rows = data?.groups[group] ?? [];
              const matches = groupMatches.filter((match) => match.group_name === group);
              return (
                <section key={group} id={`grupo-${group.toLowerCase()}`} className={styles.group}>
                  <h3>Grupo {group}</h3>
                  <StandingsTable rows={rows} group={group} />
                  <p className={styles.legend}>
                    {rows.length ? "Los dos primeros clasifican a semifinales" : "Aún no hay datos disponibles"}
                  </p>
                  <div className={styles.schedule}>
                    {matches.length ? (
                      <>
                        <h4>
                          <button
                            type="button"
                            onClick={() => toggleGroup(group)}
                            aria-expanded={expandedGroups[group]}
                            aria-controls={`group-matches-${group}`}
                          >
                            {expandedGroups[group] ? "Ocultar" : "Ver"} {matches.length} partidos del Grupo {group}
                            <ChevronDown size={20} aria-hidden="true" />
                          </button>
                        </h4>
                        <div id={`group-matches-${group}`} hidden={!expandedGroups[group]}>
                          {expandedGroups[group] && matches.map((match) => {
                              const localTeam = teams.find((team) => String(team.id) === match.local_team_id);
                              const awayTeam = teams.find((team) => String(team.id) === match.away_team_id);
                              const local = localTeam?.name ?? "Por definir";
                              const away = awayTeam?.name ?? "Por definir";
                              const resultText = match.local_score !== null && match.away_score !== null ? `${match.local_score}–${match.away_score}` : formatMatchDate(match.match_date, match.match_time);

                              return (
                                <div key={match.id} className={styles.duel}>
                                  <div className={styles.club}>
                                    <TeamShield teamName={local} shieldUrl={localTeam?.shield_url ?? undefined} sizeClassName="h-7 w-7 shrink-0" />
                                    {local}
                                  </div>
                                  <strong>{resultText}</strong>
                                  <div className={styles.club}>
                                    <TeamShield teamName={away} shieldUrl={awayTeam?.shield_url ?? undefined} sizeClassName="h-7 w-7 shrink-0" />
                                    {away}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </>
                    ) : (
                      <p>No hay partidos registrados para este grupo.</p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </section>

        <section>
          <h2><span>02</span> Eliminatorias</h2>
          <h3 className={styles.round}>Semifinales <span>Ida / Vuelta</span></h3>
          <div className={styles.grid}>
            <RealBracketMatchup tie={data?.bracket.semifinals[0] ?? null} />
            <RealBracketMatchup tie={data?.bracket.semifinals[1] ?? null} />
          </div>
          <div className={styles.connector} aria-hidden="true" />
          <div className={styles.final}>
            <h3 className={styles.round}>
              <Trophy size={24} aria-hidden="true" /> Gran Final <span>Ida / Vuelta</span>
            </h3>
            <FinalMatchup tie={data?.bracket.final ?? null} />
          </div>
        </section>
      </div>

      {children}
    </main>
  );
}
