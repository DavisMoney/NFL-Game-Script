import { z } from "zod";

export const TeamInfoSchema = z.object({
  abbrev: z.string(),
  name: z.string(),
  score: z.number(),
  primaryColor: z.string(),
  logoUrl: z.string(),
});
export type TeamInfo = z.infer<typeof TeamInfoSchema>;

export const WinProbPointSchema = z.object({
  playIndex: z.number(),
  homeWinPct: z.number(),
  period: z.number(),
  clock: z.string(),
});
export type WinProbPoint = z.infer<typeof WinProbPointSchema>;

export const ScoringPlaySchema = z.object({
  period: z.number(),
  clock: z.string(),
  text: z.string(),
  scoringTeam: z.string(),
  homeScore: z.number(),
  awayScore: z.number(),
});
export type ScoringPlay = z.infer<typeof ScoringPlaySchema>;

export const KeyPlaySchema = z.object({
  swing: z.number(),
  text: z.string(),
  period: z.number(),
  clock: z.string(),
  team: z.string(),
});
export type KeyPlay = z.infer<typeof KeyPlaySchema>;

export const TeamStatSchema = z.object({
  label: z.string(),
  home: z.string(),
  away: z.string(),
});
export type TeamStat = z.infer<typeof TeamStatSchema>;

export const GameDataSchema = z.object({
  gameId: z.string(),
  date: z.string(),
  home: TeamInfoSchema,
  away: TeamInfoSchema,
  winProb: z.array(WinProbPointSchema),
  scoringPlays: z.array(ScoringPlaySchema),
  keyPlays: z.array(KeyPlaySchema),
  teamStats: z.array(TeamStatSchema),
});
export type GameData = z.infer<typeof GameDataSchema>;
