import type { GameData, ScoringPlay, WinProbPoint } from "../data/schema";
import { cardinalWords } from "./numberWords";
import { parsePlayText, playAction, playSubject } from "./parsePlayText";
import {
  FPS,
  type Beat,
  type IntroBeatData,
  type KeyPlayBeatData,
  type OutroBeatData,
  type ScoringBeatData,
  type StatsBeatData,
} from "./types";
import { pickVariant } from "./variant";

const MAX_SCORING_BEATS = 8;

const INTRO_FRAMES = 105; // 3.5s
const SCORING_MIN_FRAMES = 90; // 3s
const SCORING_MAX_FRAMES = 165; // 5.5s
const KEY_PLAY_FRAMES = 135; // 4.5s
const STATS_FRAMES = 150; // 5s
const OUTRO_FRAMES = 120; // 4s
const TARGET_TOTAL_FRAMES = 42 * FPS; // aim for the middle of the 35-50s range
const MIN_TOTAL_FRAMES = 35 * FPS;
const MAX_TOTAL_FRAMES = 50 * FPS;

function scoreline(play: ScoringPlay, home: GameData["home"], away: GameData["away"]): string {
  return `${away.abbrev} ${cardinalWords(play.awayScore)}, ${home.abbrev} ${cardinalWords(play.homeScore)}`;
}

function pointValue(play: ScoringPlay, prev: ScoringPlay | null): number {
  const prevTotal = prev ? prev.homeScore + prev.awayScore : 0;
  return play.homeScore + play.awayScore - prevTotal;
}

function elapsedSeconds(period: number, clock: string): number {
  const [m, s] = clock.split(":").map(Number);
  const clockSeconds = (m || 0) * 60 + (s || 0);
  return Math.max(0, period - 1) * 900 + (900 - clockSeconds);
}

/** Finds how far into the win-probability series a given point in the game
 * has progressed, so the render layer can sync the chart reveal to each
 * beat. winProb is chronological, so this only ever scans forward. */
function findWinProbIndex(
  winProb: WinProbPoint[],
  period: number,
  clock: string,
  fromIndex: number,
): number {
  const target = elapsedSeconds(period, clock);
  let idx = fromIndex;
  for (let i = fromIndex; i < winProb.length; i++) {
    idx = i;
    if (elapsedSeconds(winProb[i].period, winProb[i].clock) >= target) break;
  }
  return idx;
}

/** Picks which scoring plays get their own beat vs. get folded into one
 * combined beat, capping the total number of scoring beats at 8. */
function selectScoringGroups(plays: ScoringPlay[]): ScoringPlay[][] {
  if (plays.length <= MAX_SCORING_BEATS) {
    return plays.map((p) => [p]);
  }

  const numToMerge = plays.length - (MAX_SCORING_BEATS - 1);
  const withValue = plays.map((play, i) => ({
    play,
    index: i,
    value: pointValue(play, i > 0 ? plays[i - 1] : null),
  }));
  const mergeIndices = new Set(
    [...withValue]
      .sort((a, b) => a.value - b.value || a.index - b.index)
      .slice(0, numToMerge)
      .map((w) => w.index),
  );

  const groups: ScoringPlay[][] = [];
  let mergedGroup: ScoringPlay[] | null = null;
  plays.forEach((play, i) => {
    if (mergeIndices.has(i)) {
      if (!mergedGroup) {
        mergedGroup = [];
        groups.push(mergedGroup);
      }
      mergedGroup.push(play);
    } else {
      groups.push([play]);
    }
  });
  return groups;
}

/**
 * Which "register" a scoring play reads in, derived from the score before
 * vs. after the play and how lopsided the win probability has become. A
 * go-ahead score, a game-tying score, and garbage-time padding all deserve
 * different words even though they're all just "someone scored."
 */
type ScoringRegister = "goAhead" | "tying" | "extending" | "cutting" | "garbage";

function scoringRegister(
  prev: { home: number; away: number },
  play: ScoringPlay,
  scoringSide: "home" | "away",
  homeWinPctAfter: number,
): ScoringRegister {
  if (homeWinPctAfter >= 0.95 || homeWinPctAfter <= 0.05) return "garbage";
  if (play.homeScore === play.awayScore) return "tying";
  const afterLeader: "home" | "away" = play.homeScore > play.awayScore ? "home" : "away";
  if (afterLeader !== scoringSide) return "cutting";
  const prevLeader: "home" | "away" | "tie" =
    prev.home === prev.away ? "tie" : prev.home > prev.away ? "home" : "away";
  return prevLeader === scoringSide ? "extending" : "goAhead";
}

const REGISTER_CLAUSE: Record<ScoringRegister, (team: string, line: string) => string> = {
  goAhead: (team, line) => `${team} takes the lead, ${line}.`,
  tying: (team, line) => `${team} ties it up, ${line}.`,
  extending: (team, line) => `${team} stretches the lead, ${line}.`,
  cutting: (team, line) => `${team} answers back, but it's still ${line}.`,
  garbage: (team, line) => `${team} tacks on more, ${line}.`,
};

const REGISTER_CLAUSE_SHORT: Record<ScoringRegister, (line: string) => string> = {
  goAhead: (line) => `the lead changes hands, ${line}`,
  tying: (line) => `we're all square, ${line}`,
  extending: (line) => `the margin grows, ${line}`,
  cutting: (line) => `it's not enough yet, ${line}`,
  garbage: (line) => `the score keeps climbing, ${line}`,
};

const scoringShapes: ((subject: string, action: string, register: ScoringRegister, team: string, line: string) => string)[] = [
  (subject, action, register, team, line) =>
    `${subject} ${action}. ${REGISTER_CLAUSE[register](team, line)}`,
  (subject, action, register, _team, line) =>
    `${subject} ${action} — ${REGISTER_CLAUSE_SHORT[register](line)}.`,
  (subject, action, register, team, line) =>
    `${subject} comes through, ${action}. ${REGISTER_CLAUSE[register](team, line)}`,
  (subject, action, register, team, line) =>
    `${subject} makes it count — ${action}. ${REGISTER_CLAUSE[register](team, line)}`,
];

function buildScoringBeat(
  group: ScoringPlay[],
  index: number,
  home: GameData["home"],
  away: GameData["away"],
  winProbIndexEnd: number,
  prev: { home: number; away: number },
  homeWinPctAfter: number,
): Beat {
  const merged = group.length > 1;
  const last = group[group.length - 1];
  const scoringSide: "home" | "away" = last.scoringTeam === away.abbrev ? "away" : "home";
  const team = scoringSide === "away" ? away.name : home.name;
  const register = scoringRegister(prev, last, scoringSide, homeWinPctAfter);
  const line = scoreline(last, home, away);

  let narration: string;
  if (merged) {
    const actions = group
      .map((p) => `${playSubject(parsePlayText(p.text), p.scoringTeam)} ${playAction(parsePlayText(p.text))}`)
      .join("; ");
    narration = `${team} tack on ${cardinalWords(group.length)} more scores — ${actions}. ${REGISTER_CLAUSE[register](team, line)}`;
  } else {
    const parsed = parsePlayText(last.text);
    const subject = playSubject(parsed, team);
    const action = playAction(parsed);
    const shape = scoringShapes[index % scoringShapes.length];
    narration = shape(subject, action, register, team, line);
  }

  const data: ScoringBeatData = { plays: group, merged, winProbIndexEnd };

  return {
    id: `scoring-${index}`,
    kind: "scoring",
    durationInFrames: merged
      ? Math.min(SCORING_MAX_FRAMES + 30, SCORING_MAX_FRAMES + group.length * 15)
      : SCORING_MIN_FRAMES,
    narration,
    data,
  };
}

const keyPlayShapes = [
  (team: string, action: string, swingWords: string) =>
    `${team} delivers the turning point — ${action}, a ${swingWords} percent swing in win probability.`,
  (team: string, action: string, swingWords: string) =>
    `${team} flips the game right here — ${action}. That's ${swingWords} points of win probability in one snap.`,
  (team: string, action: string, swingWords: string) =>
    `${team} owns the biggest moment of the night — ${action}, worth ${swingWords} points of win probability.`,
  (team: string, action: string, swingWords: string) =>
    `${team} changes everything on this play — ${action}, a swing of ${swingWords} percentage points.`,
];

function buildKeyPlayBeat(gameData: GameData, winProbIndexEnd: number): Beat | null {
  const top = [...gameData.keyPlays].sort(
    (a, b) => Math.abs(b.swing) - Math.abs(a.swing),
  )[0];
  if (!top) return null;

  const swingPct = Math.round(Math.abs(top.swing) * 100);
  const team = top.team || "the offense";
  const parsed = parsePlayText(top.text);
  const action = playAction(parsed);
  const shape = pickVariant(keyPlayShapes, `${gameData.gameId}:keyPlay`);
  const narration = shape(team, action, cardinalWords(swingPct));

  const pulseIndex = findWinProbIndex(gameData.winProb, top.period, top.clock, 0);
  const data: KeyPlayBeatData = { keyPlay: top, winProbIndexEnd, pulseIndex };

  return {
    id: "key-play",
    kind: "keyPlay",
    durationInFrames: KEY_PLAY_FRAMES,
    narration,
    data,
  };
}

const statsShapes = [
  (away: string, home: string) => `${away} and ${home} tell two different stories on the stat sheet.`,
  (away: string, home: string) => `${away} against ${home} — here's what the box score says.`,
  (away: string, home: string) => `${away} versus ${home}, and the numbers back up what happened on the field.`,
  (away: string, home: string) => `${away} and ${home} both left their mark on the stat line.`,
];

function buildStatsBeat(gameData: GameData, winProbIndexEnd: number): Beat {
  const stats = gameData.teamStats.filter((s) =>
    ["Total Yards", "1st Downs", "Turnovers", "Possession"].includes(s.label),
  );
  const chosen = stats.length > 0 ? stats.slice(0, 4) : gameData.teamStats.slice(0, 4);

  const data: StatsBeatData = {
    stats: chosen,
    home: gameData.home,
    away: gameData.away,
    winProbIndexEnd,
  };

  const shape = pickVariant(statsShapes, `${gameData.gameId}:stats`);

  return {
    id: "stats",
    kind: "stats",
    durationInFrames: STATS_FRAMES,
    narration: shape(gameData.away.name, gameData.home.name),
    data,
  };
}

const introShapes = [
  (away: string, home: string) => `${away} and ${home} face off, and this one delivers from the opening whistle.`,
  (away: string, home: string) => `${away} roll into ${home}'s building looking for a statement — here's how it played out.`,
  (away: string, home: string) => `${away} at ${home}: a game that swings possession by possession. Here's the breakdown.`,
  (away: string, home: string) => `${away} and ${home} both come in with plenty on the line, and it shows early.`,
];

function buildIntroBeat(gameData: GameData): Beat {
  const data: IntroBeatData = {
    home: gameData.home,
    away: gameData.away,
    date: gameData.date,
    winProbIndexEnd: 0,
  };
  const shape = pickVariant(introShapes, `${gameData.gameId}:intro`);
  return {
    id: "intro",
    kind: "intro",
    durationInFrames: INTRO_FRAMES,
    narration: shape(gameData.away.name, gameData.home.name),
    data,
  };
}

const outroShapes = [
  (winner: string, away: string, awayScore: string, home: string, homeScore: string) =>
    `${winner} close it out, ${away} ${awayScore}, ${home} ${homeScore}.`,
  (winner: string, away: string, awayScore: string, home: string, homeScore: string) =>
    `${winner} hang on for the win, final score ${away} ${awayScore}, ${home} ${homeScore}.`,
  (winner: string, away: string, awayScore: string, home: string, homeScore: string) =>
    `${winner} finish it off — ${away} ${awayScore}, ${home} ${homeScore}, final.`,
  (winner: string, away: string, awayScore: string, home: string, homeScore: string) =>
    `${winner} take the win, ${away} ${awayScore} to ${home}'s ${homeScore}.`,
];

function buildOutroBeat(gameData: GameData, winProbIndexEnd: number): Beat {
  const data: OutroBeatData = { home: gameData.home, away: gameData.away, winProbIndexEnd };
  const { home, away } = gameData;

  let narration: string;
  if (home.score === away.score) {
    narration = `${away.abbrev} and ${home.abbrev} finish tied, ${cardinalWords(away.score)} to ${cardinalWords(home.score)}.`;
  } else {
    const winner = home.score > away.score ? home : away;
    const shape = pickVariant(outroShapes, `${gameData.gameId}:outro`);
    narration = shape(
      winner.name,
      away.abbrev,
      cardinalWords(away.score),
      home.abbrev,
      cardinalWords(home.score),
    );
  }

  return {
    id: "outro",
    kind: "outro",
    durationInFrames: OUTRO_FRAMES,
    narration,
    data,
  };
}

export function buildScript(gameData: GameData): Beat[] {
  const beats: Beat[] = [];
  const lastWinProbIndex = Math.max(0, gameData.winProb.length - 1);
  let winProbPointer = 0;
  let prevScore = { home: 0, away: 0 };

  beats.push(buildIntroBeat(gameData));

  const groups = selectScoringGroups(gameData.scoringPlays);
  groups.forEach((group, i) => {
    const last = group[group.length - 1];
    winProbPointer = findWinProbIndex(
      gameData.winProb,
      last.period,
      last.clock,
      winProbPointer,
    );
    const homeWinPctAfter = gameData.winProb[winProbPointer]?.homeWinPct ?? 0.5;
    beats.push(
      buildScoringBeat(group, i, gameData.home, gameData.away, winProbPointer, prevScore, homeWinPctAfter),
    );
    prevScore = { home: last.homeScore, away: last.awayScore };
  });

  const keyPlayBeat = buildKeyPlayBeat(gameData, winProbPointer);
  if (keyPlayBeat) beats.push(keyPlayBeat);

  beats.push(buildStatsBeat(gameData, lastWinProbIndex));
  beats.push(buildOutroBeat(gameData, lastWinProbIndex));

  return fitToTargetDuration(beats);
}

/** Nudges scoring-beat durations up or down so the total lands close to
 * TARGET_TOTAL_FRAMES, without ever leaving the min/max per-beat bounds.
 * Whatever gap remains after clamping (e.g. very few or very many scoring
 * plays) gets absorbed by the stats beat, which tolerates being longer or
 * shorter without looking broken. */
function fitToTargetDuration(beats: Beat[]): Beat[] {
  const scoringBeats = beats.filter((b) => b.kind === "scoring");
  if (scoringBeats.length > 0) {
    const fixedFrames = beats
      .filter((b) => b.kind !== "scoring")
      .reduce((sum, b) => sum + b.durationInFrames, 0);

    const remainingBudget = TARGET_TOTAL_FRAMES - fixedFrames;
    const perBeatTarget = Math.round(remainingBudget / scoringBeats.length);
    const clamped = Math.max(SCORING_MIN_FRAMES, Math.min(SCORING_MAX_FRAMES, perBeatTarget));

    beats = beats.map((b) =>
      b.kind === "scoring" && !(b.data as ScoringBeatData).merged
        ? { ...b, durationInFrames: clamped }
        : b,
    );
  }

  const total = totalDuration(beats);
  let deficit = 0;
  if (total < MIN_TOTAL_FRAMES) deficit = MIN_TOTAL_FRAMES - total;
  else if (total > MAX_TOTAL_FRAMES) deficit = MAX_TOTAL_FRAMES - total;
  if (deficit === 0) return beats;

  return beats.map((b) =>
    b.kind === "stats"
      ? { ...b, durationInFrames: Math.max(SCORING_MIN_FRAMES, b.durationInFrames + deficit) }
      : b,
  );
}

export function totalDuration(beats: Beat[]): number {
  return beats.reduce((sum, b) => sum + b.durationInFrames, 0);
}
