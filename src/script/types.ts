import type { GameData, KeyPlay, ScoringPlay, TeamStat } from "../data/schema";

export type BeatKind = "intro" | "scoring" | "keyPlay" | "stats" | "outro";

export type IntroBeatData = {
  home: GameData["home"];
  away: GameData["away"];
  date: string;
  winProbIndexEnd: number;
};

export type ScoringBeatData = {
  plays: ScoringPlay[];
  merged: boolean;
  winProbIndexEnd: number;
};

export type KeyPlayBeatData = {
  keyPlay: KeyPlay;
  winProbIndexEnd: number;
  pulseIndex: number;
};

export type StatsBeatData = {
  stats: TeamStat[];
  home: GameData["home"];
  away: GameData["away"];
  winProbIndexEnd: number;
};

export type OutroBeatData = {
  home: GameData["home"];
  away: GameData["away"];
  winProbIndexEnd: number;
};

export type Beat = {
  id: string;
  kind: BeatKind;
  durationInFrames: number;
  narration: string;
  data: unknown;
};

export const FPS = 30;
