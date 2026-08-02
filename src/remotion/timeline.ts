import type { GameData } from "../data/schema";
import type { Beat, KeyPlayBeatData, ScoringBeatData } from "../script/types";

export type BeatRange = {
  beat: Beat;
  start: number;
  end: number; // exclusive
  localFrame: (frame: number) => number;
  progress: (frame: number) => number; // 0..1 within the beat
};

export function computeBeatRanges(beats: Beat[]): BeatRange[] {
  let cursor = 0;
  return beats.map((beat) => {
    const start = cursor;
    const end = cursor + beat.durationInFrames;
    cursor = end;
    return {
      beat,
      start,
      end,
      localFrame: (frame: number) => frame - start,
      progress: (frame: number) =>
        Math.min(1, Math.max(0, (frame - start) / beat.durationInFrames)),
    };
  });
}

export function getActiveRange(ranges: BeatRange[], frame: number): BeatRange {
  return (
    ranges.find((r) => frame >= r.start && frame < r.end) ?? ranges[ranges.length - 1]
  );
}

function winProbIndexEndOf(beat: Beat): number {
  const data = beat.data as { winProbIndexEnd: number };
  return data.winProbIndexEnd;
}

/** Score shown in the top bar as of a given frame: 0-0 during the intro,
 * the score after the most recent scoring play during scoring beats, and
 * the final score from then on. */
export function computeScoreState(
  gameData: GameData,
  ranges: BeatRange[],
  frame: number,
): { homeScore: number; awayScore: number; changeFrame: number } {
  let homeScore = 0;
  let awayScore = 0;
  let changeFrame = 0;

  for (const range of ranges) {
    if (range.start > frame) break;
    if (range.beat.kind === "scoring") {
      const data = range.beat.data as ScoringBeatData;
      const last = data.plays[data.plays.length - 1];
      homeScore = last.homeScore;
      awayScore = last.awayScore;
      changeFrame = range.start;
    } else if (range.beat.kind === "keyPlay" || range.beat.kind === "stats" || range.beat.kind === "outro") {
      homeScore = gameData.home.score;
      awayScore = gameData.away.score;
    }
  }

  return { homeScore, awayScore, changeFrame };
}

/** How many win-probability points should currently be drawn (can be
 * fractional, for a smooth in-progress line segment), plus the index to
 * pulse for key-play beats. */
export function computeWinProbReveal(
  ranges: BeatRange[],
  frame: number,
): { revealCount: number; pulseIndex: number | null } {
  const active = getActiveRange(ranges, frame);
  const activeIdx = ranges.indexOf(active);
  const prevEnd = activeIdx > 0 ? winProbIndexEndOf(ranges[activeIdx - 1].beat) : 0;
  const thisEnd = winProbIndexEndOf(active.beat);

  const t = active.progress(frame);
  const revealCount = prevEnd + (thisEnd - prevEnd) * t;

  const pulseIndex =
    active.beat.kind === "keyPlay" ? (active.beat.data as KeyPlayBeatData).pulseIndex : null;

  return { revealCount: Math.max(0, revealCount), pulseIndex };
}
