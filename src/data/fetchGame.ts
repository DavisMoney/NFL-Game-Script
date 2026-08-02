/* eslint-disable @typescript-eslint/no-explicit-any -- this file parses
   ESPN's undocumented API responses; shapes are validated post-normalization
   via GameDataSchema rather than typed at the boundary. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  GameDataSchema,
  type GameData,
  type KeyPlay,
  type ScoringPlay,
  type TeamInfo,
  type TeamStat,
  type WinProbPoint,
} from "./schema";

const SCOREBOARD_URL =
  "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard";
const SUMMARY_URL =
  "https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary";

const CACHE_DIR = path.join(process.cwd(), ".cache");

export type ScoreboardGame = {
  id: string;
  name: string;
  shortName: string;
  date: string;
  status: string;
};

export async function listRecentGames(dates?: string): Promise<ScoreboardGame[]> {
  const url = dates ? `${SCOREBOARD_URL}?dates=${dates}` : SCOREBOARD_URL;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`scoreboard request failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as any;
  const events: any[] = json.events ?? [];
  return events.map((e) => ({
    id: String(e.id),
    name: e.name,
    shortName: e.shortName,
    date: e.date,
    status: e.status?.type?.name ?? "unknown",
  }));
}

async function readCache(gameId: string): Promise<any | null> {
  try {
    const raw = await readFile(path.join(CACHE_DIR, `${gameId}.json`), "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeCache(gameId: string, data: unknown): Promise<void> {
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(
    path.join(CACHE_DIR, `${gameId}.json`),
    JSON.stringify(data, null, 2),
    "utf-8",
  );
}

async function fetchSummaryRaw(gameId: string, opts: { noCache?: boolean } = {}): Promise<any> {
  if (!opts.noCache) {
    const cached = await readCache(gameId);
    if (cached) return cached;
  }
  const res = await fetch(`${SUMMARY_URL}?event=${gameId}`);
  if (!res.ok) {
    throw new Error(`summary request failed: ${res.status} ${res.statusText}`);
  }
  const json = await res.json();
  await writeCache(gameId, json);
  return json;
}

type FlatPlay = {
  id: string;
  period: number;
  clock: string;
  text: string;
  homeScore: number;
  awayScore: number;
  teamAbbrev: string | null;
};

function flattenPlays(raw: any): FlatPlay[] {
  const drives: any[] = [
    ...(raw.drives?.previous ?? []),
    ...(raw.drives?.current ? [raw.drives.current] : []),
  ];
  const plays: FlatPlay[] = [];
  for (const drive of drives) {
    const teamAbbrev: string | null = drive.team?.abbreviation ?? null;
    for (const play of drive.plays ?? []) {
      plays.push({
        id: String(play.id),
        period: play.period?.number ?? 0,
        clock: play.clock?.displayValue ?? "",
        text: play.text ?? "",
        homeScore: play.homeScore ?? 0,
        awayScore: play.awayScore ?? 0,
        teamAbbrev,
      });
    }
  }
  return plays;
}

function normalizeTeam(competitor: any): TeamInfo & { alternateColor: string } {
  const team = competitor.team;
  const logoUrl: string =
    team.logo ?? team.logos?.[0]?.href ?? "";
  const primaryColor: string = team.color ? `#${team.color}` : "#1a1a1a";
  const alternateColor: string = team.alternateColor
    ? `#${team.alternateColor}`
    : primaryColor;
  return {
    abbrev: team.abbreviation,
    name: team.displayName,
    score: Number(competitor.score ?? 0),
    primaryColor,
    alternateColor,
    logoUrl,
  };
}

function normalizeScoringPlays(raw: any): ScoringPlay[] {
  const plays: any[] = raw.scoringPlays ?? [];
  return plays.map((p) => ({
    period: p.period?.number ?? 0,
    clock: p.clock?.displayValue ?? "",
    text: p.text ?? "",
    scoringTeam: p.team?.abbreviation ?? "",
    homeScore: p.homeScore ?? 0,
    awayScore: p.awayScore ?? 0,
  }));
}

function normalizeWinProb(raw: any, flatPlays: FlatPlay[]): WinProbPoint[] {
  const entries: any[] = raw.winprobability ?? [];
  const byId = new Map(flatPlays.map((p) => [p.id, p]));
  const points: WinProbPoint[] = [];
  entries.forEach((e, i) => {
    const play = byId.get(String(e.playId));
    points.push({
      playIndex: i,
      homeWinPct: Number(e.homeWinPercentage ?? 0.5),
      period: play?.period ?? 1,
      clock: play?.clock ?? "15:00",
    });
  });
  return points;
}

function deriveKeyPlays(
  winProb: WinProbPoint[],
  raw: any,
  flatPlays: FlatPlay[],
): KeyPlay[] {
  const entries: any[] = raw.winprobability ?? [];
  const swings: { index: number; swing: number }[] = [];
  for (let i = 1; i < winProb.length; i++) {
    const swing = winProb[i].homeWinPct - winProb[i - 1].homeWinPct;
    swings.push({ index: i, swing });
  }
  swings.sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing));
  const top = swings.slice(0, 3).sort((a, b) => a.index - b.index);

  return top.map(({ index, swing }) => {
    const playId = entries[index]?.playId;
    const play = flatPlays.find((p) => p.id === String(playId));
    return {
      swing,
      text: play?.text ?? "Big play",
      period: winProb[index].period,
      clock: winProb[index].clock,
      team: play?.teamAbbrev ?? "",
    };
  });
}

function normalizeTeamStats(raw: any, homeAbbrev: string): TeamStat[] {
  const teams: any[] = raw.boxscore?.teams ?? [];
  const home = teams.find((t) => t.team?.abbreviation === homeAbbrev);
  const away = teams.find((t) => t.team?.abbreviation !== homeAbbrev);
  if (!home || !away) return [];

  const awayStats = new Map<string, any>(
    away.statistics.map((s: any) => [s.name, s]),
  );
  return home.statistics
    .filter((s: any) => awayStats.has(s.name))
    .map((s: any) => ({
      label: s.label,
      home: s.displayValue,
      away: awayStats.get(s.name).displayValue,
    }));
}

export async function fetchGame(
  gameId: string,
  opts: { noCache?: boolean } = {},
): Promise<GameData> {
  const raw = await fetchSummaryRaw(gameId, opts);

  const competitors: any[] = raw.header?.competitions?.[0]?.competitors ?? [];
  const homeCompetitor = competitors.find((c) => c.homeAway === "home");
  const awayCompetitor = competitors.find((c) => c.homeAway === "away");
  if (!homeCompetitor || !awayCompetitor) {
    throw new Error(`could not find home/away competitors for game ${gameId}`);
  }

  const home = normalizeTeam(homeCompetitor);
  const away = normalizeTeam(awayCompetitor);
  // ESPN sometimes reports the same "primary" navy for both teams in a
  // matchup (e.g. two navy-branded franchises); fall back to the away
  // team's alternate color so the chart fill stays visually distinct.
  if (home.primaryColor === away.primaryColor && home.alternateColor !== away.primaryColor) {
    away.primaryColor = away.alternateColor;
  }
  const flatPlays = flattenPlays(raw);
  const winProb = normalizeWinProb(raw, flatPlays);

  const gameData: GameData = {
    gameId,
    date: raw.header?.competitions?.[0]?.date ?? "",
    home,
    away,
    winProb,
    scoringPlays: normalizeScoringPlays(raw),
    keyPlays: deriveKeyPlays(winProb, raw, flatPlays),
    teamStats: normalizeTeamStats(raw, home.abbrev),
  };

  return GameDataSchema.parse(gameData);
}
