/* eslint-disable @typescript-eslint/no-explicit-any -- parses ESPN's
   undocumented scoreboard response shape directly. */
const SCOREBOARD_URL =
  "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard";

export type WeekGame = {
  id: string;
  date: string;
  completed: boolean;
  home: { abbrev: string; shortName: string; score: number };
  away: { abbrev: string; shortName: string; score: number };
};

/** seasonType: 1 = preseason, 2 = regular season, 3 = postseason. */
export type SeasonWeek = { season: number; week: number; seasonType: number };

export async function fetchWeekScoreboard(
  { season, week, seasonType }: SeasonWeek,
): Promise<WeekGame[]> {
  const url = `${SCOREBOARD_URL}?year=${season}&week=${week}&seasontype=${seasonType}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`scoreboard request failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as any;
  const events: any[] = json.events ?? [];
  return events
    .map((e): WeekGame | null => {
      const competitors: any[] = e.competitions?.[0]?.competitors ?? [];
      const home = competitors.find((c) => c.homeAway === "home");
      const away = competitors.find((c) => c.homeAway === "away");
      if (!home || !away) return null;
      return {
        id: String(e.id),
        date: e.date,
        completed: Boolean(e.status?.type?.completed),
        home: {
          abbrev: home.team?.abbreviation ?? "",
          shortName: home.team?.shortDisplayName ?? home.team?.name ?? "",
          score: Number(home.score ?? 0),
        },
        away: {
          abbrev: away.team?.abbreviation ?? "",
          shortName: away.team?.shortDisplayName ?? away.team?.name ?? "",
          score: Number(away.score ?? 0),
        },
      };
    })
    .filter((g): g is WeekGame => g !== null);
}

/** Rough "current" NFL week guess from ESPN's default (no query params)
 * scoreboard response, used only as a starting point for the backward
 * search below — its precision doesn't matter much since we walk back
 * until we find a week with completed games anyway. */
async function guessCurrentWeek(): Promise<SeasonWeek> {
  const res = await fetch(SCOREBOARD_URL);
  if (!res.ok) {
    throw new Error(`scoreboard request failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as any;
  return {
    season: Number(json.season?.year),
    seasonType: Number(json.season?.type),
    week: Number(json.week?.number ?? 1),
  };
}

/** Steps one NFL week back in time from `current`, crossing season-type
 * and year boundaries as needed (postseason -> regular season -> preseason
 * -> previous year's postseason). */
function stepBack({ season, week, seasonType }: SeasonWeek): SeasonWeek {
  if (week > 1) return { season, week: week - 1, seasonType };
  if (seasonType === 3) return { season, week: 18, seasonType: 2 };
  if (seasonType === 2) return { season, week: 4, seasonType: 1 };
  return { season: season - 1, week: 5, seasonType: 3 };
}

const MAX_STEPS_BACK = 60;

/**
 * Finds the most recent NFL week (walking backward from "now") that has at
 * least one completed game, so the picker can default to it without the
 * caller having to know NFL's schedule calendar.
 */
export async function findMostRecentCompletedWeek(): Promise<{
  seasonWeek: SeasonWeek;
  games: WeekGame[];
}> {
  let cursor = await guessCurrentWeek();
  for (let i = 0; i < MAX_STEPS_BACK; i++) {
    const games = await fetchWeekScoreboard(cursor);
    if (games.some((g) => g.completed)) {
      return { seasonWeek: cursor, games };
    }
    cursor = stepBack(cursor);
  }
  throw new Error("could not find a recent week with completed games");
}
