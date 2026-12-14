"use client";

import { TeamShield } from "@/components/liga/team-shield";
import { TeamStats } from "@/components/liga/team-stats";
import { SiteHeader, type TeamInfo } from "@/components/liga/site-header";
import { ChampionConfetti } from "@/components/liga/champion-confetti";
import { CalendarDays, ExternalLink, MapPin } from "lucide-react";
import { formatMatchDate } from "@/lib/format-date";
import { CalendarSubscription } from "@/components/liga/calendar-actions";
import { buildMatchYoutubeSearchUrl } from "@/lib/youtube-search";
import styles from "./team-page.module.css";

interface TeamStanding {
  pos: number;
  name: string;
  pts: number;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dif: number;
}

interface ResultMatch {
  local: string;
  shield_local: string;
  visitante: string;
  shield_away: string;
  golesLocal: number;
  golesVisitante: number;
  hora: string;
  fecha: string;
  jornada: number;
  phase: string;
  leg: number | null;
}

interface UpcomingMatch {
  local: string;
  shield_local: string;
  visitante: string;
  shield_away: string;
  fecha: string;
  hora: string;
  jornada: number;
  phase: string;
  leg: number | null;
}

function phaseLabel(phase: string, leg: number | null, jornada: number): string {
  if (phase === "final") {
    return `Gran Final — ${leg === 2 || jornada === 2 ? "Vuelta" : "Ida"}`;
  }
  if (phase === "semifinal") {
    return `Semifinal — ${leg === 2 || jornada === 2 ? "Vuelta" : "Ida"}`;
  }
  return `Jornada ${jornada}`;
}

interface TeamPageClientProps {
  info: { nombreCompleto: string; slug: string; ciudad: string };
  team: TeamStanding;
  standings: TeamStanding[];
  description: string;
  recentResults: ResultMatch[];
  upcomingMatches: UpcomingMatch[];
  competitionStatus: "active" | "eliminated" | "champion";
  shieldUrl: string;
  teams: TeamInfo[];
  seasonYear?: number;
  calendarUrl?: string;
  children?: React.ReactNode;
}

export function TeamPageClient({
  info,
  team,
  standings,
  description,
  recentResults,
  upcomingMatches,
  competitionStatus,
  shieldUrl,
  teams,
  seasonYear,
  calendarUrl,
  children,
}: TeamPageClientProps) {
  const year = seasonYear ?? new Date().getFullYear();
  const isActive = competitionStatus === "active";
  const isChampion = competitionStatus === "champion";
  const statusLabel = isChampion
    ? `Campeón ${year}`
    : isActive
      ? "En competencia"
      : "Participación finalizada";
  return (
    <main className={styles.root}>
      <SiteHeader teams={teams} />
      {isChampion && <ChampionConfetti />}
      <div className={styles.page}>
        <section className={styles.hero} aria-labelledby="team-title">
          <div className={styles.identity}>
            <svg className={styles.pitch} viewBox="0 0 300 360" fill="none" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="2">
                <path d="M16 16H284V344H16Z M16 180H284 M65 16V76H235V16 M110 16V40H190V16 M65 344V284H235V344 M110 344V320H190V344" />
                <path d="M119 76Q150 111 181 76 M119 284Q150 249 181 284" />
                <circle cx="150" cy="180" r="73" />
              </g>
              <g stroke="currentColor" strokeWidth="5">
                <path d="M35 90l18 18m0-18-18 18 M214 297l18 18m0-18-18 18" />
                <circle cx="252" cy="111" r="9" />
                <path strokeDasharray="8 7" d="M230 206Q314 68 177 53 M53 208Q7 311 129 306" />
                <path d="M191 41l-16 12 14 15 M116 293l16 13-14 14" />
              </g>
            </svg>
            <div className={styles.crest}>
              <TeamShield teamName={team.name} shieldUrl={shieldUrl} sizeClassName="size-3/4" tone="primary" />
            </div>
          </div>
          <div className={styles.profile}>
            <div className={styles.byline}>
              <span>Liga Femenina {year}</span>
              <span><MapPin size={14} aria-hidden="true" /> {info.ciudad}</span>
              <span data-status={competitionStatus}>{statusLabel}</span>
            </div>
            <h1 id="team-title">{info.nombreCompleto}</h1>
            <p>{description}</p>
            <dl className={styles.highlights}>
              <div><dt>Posición</dt><dd>{team.pos}°</dd></div>
              <div><dt>Puntos</dt><dd>{team.pts}</dd></div>
              <div><dt>Partidos</dt><dd>{team.pj}</dd></div>
            </dl>
          </div>
        </section>

        <div className={styles.stats}>
          <TeamStats team={team} />
        </div>

        <section className={styles.matchSections} aria-label="Calendario y resultados del equipo">
          <section className={styles.results} aria-labelledby="recent-results-title">
            <div className={styles.sectionHeading}>
              <div>
                <p>Últimas jornadas</p>
                <h2 id="recent-results-title">Resultados recientes</h2>
              </div>
              <span>{recentResults.length} partidos</span>
            </div>
            {recentResults.length === 0 ? (
              <div className="p-8 text-center font-mono text-sm leading-6 text-[color:var(--color-foreground-muted)]">
                Aún no hay resultados registrados para este equipo.
              </div>
            ) : (
              <div className="divide-y divide-[color:var(--color-border)]/10">
                {recentResults.map((match, i) => {
                  const isLocal = match.local === team.name;
                  const teamScore = isLocal
                    ? match.golesLocal
                    : match.golesVisitante;
                  const opponentScore = isLocal
                    ? match.golesVisitante
                    : match.golesLocal;
                  const won = teamScore > opponentScore;
                  const lost = teamScore < opponentScore;

                  return (
                    <div key={`${match.fecha}-${match.local}-${i}`} className={styles.matchRow}>
                      <span className={styles.matchMeta}>
                        <CalendarDays size={13} aria-hidden="true" /> {phaseLabel(match.phase, match.leg, match.jornada)}
                          {match.fecha && <span>{formatMatchDate(match.fecha, match.hora)}</span>}
                      </span>
                      <div className={styles.matchup} aria-label={`${match.local} ${match.golesLocal}, ${match.visitante} ${match.golesVisitante}`}>
                        <div className="flex items-center gap-1.5 md:gap-2 min-w-0 justify-end">
                          <span
                            className={`text-xs md:text-sm wrap-anywhere ${
                              isLocal
                                ? "font-bold text-[color:var(--color-foreground)]"
                                : "text-[color:var(--color-foreground-muted)]"
                            }`}
                          >
                            {match.local}
                          </span>
                          <TeamShield
                            teamName={match.local}
                            shieldUrl={match.shield_local}
                            sizeClassName="h-6 w-6 md:h-7 md:w-7 shrink-0"
                            tone={
                              isLocal ? (won ? "primary" : "primary") : "muted"
                            }
                          />
                        </div>
                        <div className={`flex items-center gap-1.5 md:gap-2 ${styles.score}`}>
                          <span
                            className={`font-mono text-base md:text-lg font-bold ${
                              isLocal
                                ? won
                                  ? "text-[color:var(--color-success)]"
                                  : lost
                                    ? "text-[color:var(--color-danger)]"
                                    : "text-[color:var(--color-foreground)]"
                                : won
                                  ? "text-[color:var(--color-danger)]"
                                  : lost
                                    ? "text-[color:var(--color-success)]"
                                    : "text-[color:var(--color-foreground)]"
                            }`}
                          >
                            {match.golesLocal}
                          </span>
                          <span className="font-mono text-[color:var(--color-foreground)]/30">
                            -
                          </span>
                          <span
                            className={`font-mono text-base md:text-lg font-bold ${
                              isLocal
                                ? lost
                                  ? "text-[color:var(--color-success)]"
                                  : won
                                    ? "text-[color:var(--color-danger)]"
                                    : "text-[color:var(--color-foreground)]"
                                : won
                                  ? "text-[color:var(--color-success)]"
                                  : lost
                                    ? "text-[color:var(--color-danger)]"
                                    : "text-[color:var(--color-foreground)]"
                            }`}
                          >
                            {match.golesVisitante}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
                          <TeamShield
                            teamName={match.visitante}
                            shieldUrl={match.shield_away}
                            sizeClassName="h-6 w-6 md:h-7 md:w-7 shrink-0"
                            tone={
                              !isLocal ? (won ? "primary" : "muted") : "muted"
                            }
                          />
                          <span
                            className={`text-xs md:text-sm wrap-anywhere ${
                              !isLocal
                                ? "font-bold text-[color:var(--color-foreground)]"
                                : "text-[color:var(--color-foreground-muted)]"
                            }`}
                          >
                            {match.visitante}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className={styles.upcoming} aria-labelledby="upcoming-matches-title">
            <div className={styles.sectionHeading}>
              <div>
                <p>Agenda</p>
                <h2 id="upcoming-matches-title">Próximos partidos</h2>
              </div>
              <span>{upcomingMatches.length} programados</span>
              <CalendarSubscription href={calendarUrl ?? `/api/calendar/team/${encodeURIComponent(info.slug)}`} />
            </div>
            {upcomingMatches.length === 0 ? (
              <div className="p-8 text-center font-mono text-sm leading-6 text-[color:var(--color-foreground-muted)]">
                El calendario de próximos partidos aún está por confirmar.
              </div>
            ) : (
              <div className="divide-y divide-[color:var(--color-border)]/10">
                {upcomingMatches.map((match, i) => {
                  const isLocal = match.local === team.name;

                  return (
                    <div key={`${match.fecha}-${match.local}-${i}`} className={styles.matchRow}>
                      <div className={styles.matchup}>
                        <div className="flex items-center gap-1.5 md:gap-2 min-w-0 justify-end">
                          <span
                            className={`text-xs md:text-sm wrap-anywhere ${
                              isLocal
                                ? "font-bold text-[color:var(--color-foreground)]"
                                : "text-[color:var(--color-foreground-muted)]"
                            }`}
                          >
                            {match.local}
                          </span>
                          <TeamShield
                            teamName={match.local}
                            shieldUrl={match.shield_local}
                            sizeClassName="h-6 w-6 md:h-7 md:w-7 shrink-0"
                            tone={isLocal ? "primary" : "muted"}
                          />
                        </div>

                        <span className={styles.versus}>
                          VS
                        </span>

                        <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
                          <TeamShield
                            teamName={match.visitante}
                            shieldUrl={match.shield_away}
                            sizeClassName="h-6 w-6 md:h-7 md:w-7 shrink-0"
                            tone={!isLocal ? "primary" : "muted"}
                          />
                          <span
                            className={`text-xs md:text-sm wrap-anywhere ${
                              !isLocal
                                ? "font-bold text-[color:var(--color-foreground)]"
                                : "text-[color:var(--color-foreground-muted)]"
                            }`}
                          >
                            {match.visitante}
                          </span>
                        </div>
                      </div>
                      <div className={`flex items-center justify-between ${styles.fixtureMeta}`}>
                        <span className={styles.matchMeta}>
                          <CalendarDays size={13} aria-hidden="true" /> {phaseLabel(match.phase, match.leg, match.jornada)}
                          {match.fecha && <span>{formatMatchDate(match.fecha, match.hora)}</span>}
                        </span>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(match.local)}+vs+${encodeURIComponent(match.visitante)}+Liga+Femenina+${year}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buscar transmisión: ${match.local} vs ${match.visitante}`}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          Buscar transmisión
                        </a>
                        <a
                          href={buildMatchYoutubeSearchUrl(match.local, match.visitante, year)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver en YouTube: ${match.local} vs ${match.visitante}`}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          Ver en YouTube
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </section>
      </div>
      {children}
    </main>
  );
}
