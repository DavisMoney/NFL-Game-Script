import { describe, expect, it } from "vitest";
import type { GameData, ScoringPlay } from "../data/schema";
import { buildScript, totalDuration } from "./buildScript";
import { FPS } from "./types";

function team(abbrev: string, score: number) {
  return {
    abbrev,
    name: `${abbrev} Team`,
    score,
    primaryColor: "#111111",
    logoUrl: `https://example.com/${abbrev}.png`,
  };
}

function makeScoringPlays(count: number): ScoringPlay[] {
  let home = 0;
  let away = 0;
  const plays: ScoringPlay[] = [];
  for (let i = 0; i < count; i++) {
    const scoringHome = i % 2 === 0;
    if (scoringHome) home += 7;
    else away += 3;
    plays.push({
      period: Math.min(4, Math.floor(i / 3) + 1),
      clock: `${12 - (i % 12)}:00`,
      text: `Play number ${i} happens`,
      scoringTeam: scoringHome ? "HOM" : "AWY",
      homeScore: home,
      awayScore: away,
    });
  }
  return plays;
}

function makeGameData(scoringCount: number): GameData {
  const scoringPlays = makeScoringPlays(scoringCount);
  const last = scoringPlays[scoringPlays.length - 1];
  const winProb = scoringPlays.map((_, i) => ({
    playIndex: i,
    homeWinPct: 0.5 + (i % 2 === 0 ? 0.1 : -0.1),
    period: scoringPlays[i].period,
    clock: scoringPlays[i].clock,
  }));

  return {
    gameId: "test-game",
    date: "2026-01-01T18:00Z",
    home: team("HOM", last?.homeScore ?? 0),
    away: team("AWY", last?.awayScore ?? 0),
    winProb,
    scoringPlays,
    keyPlays: [
      { swing: 0.22, text: "A huge play", period: 3, clock: "5:00", team: "HOM" },
      { swing: -0.15, text: "Another swing", period: 2, clock: "9:00", team: "AWY" },
    ],
    teamStats: [
      { label: "Total Yards", home: "350", away: "300" },
      { label: "1st Downs", home: "20", away: "18" },
      { label: "Turnovers", home: "1", away: "2" },
      { label: "Possession", home: "31:00", away: "29:00" },
    ],
  };
}

describe("buildScript", () => {
  it("orders beats intro -> scoring -> keyPlay -> stats -> outro", () => {
    const beats = buildScript(makeGameData(5));
    expect(beats[0].kind).toBe("intro");
    expect(beats[beats.length - 1].kind).toBe("outro");
    expect(beats[beats.length - 2].kind).toBe("stats");

    const kinds = beats.map((b) => b.kind);
    const keyPlayIndex = kinds.indexOf("keyPlay");
    const lastScoringIndex = kinds.lastIndexOf("scoring");
    expect(keyPlayIndex).toBeGreaterThan(lastScoringIndex);
    expect(keyPlayIndex).toBeLessThan(kinds.indexOf("stats"));
  });

  it("keeps scoring beats in chronological order", () => {
    const beats = buildScript(makeGameData(6));
    const scoringBeats = beats.filter((b) => b.kind === "scoring");
    const firstPlayIndexes = scoringBeats.map((b) => {
      const plays = (b.data as { plays: ScoringPlay[] }).plays;
      return makeScoringPlays(6).findIndex((p) => p.text === plays[0].text);
    });
    const sorted = [...firstPlayIndexes].sort((a, b) => a - b);
    expect(firstPlayIndexes).toEqual(sorted);
  });

  it("caps scoring beats at 8 and merges the least significant plays when there are more", () => {
    const beats = buildScript(makeGameData(14));
    const scoringBeats = beats.filter((b) => b.kind === "scoring");
    expect(scoringBeats.length).toBeLessThanOrEqual(8);

    const merged = scoringBeats.filter((b) => (b.data as { merged: boolean }).merged);
    expect(merged.length).toBe(1);
    expect((merged[0].data as { plays: ScoringPlay[] }).plays.length).toBeGreaterThan(1);
  });

  it("does not merge when there are 8 or fewer scoring plays", () => {
    const beats = buildScript(makeGameData(8));
    const scoringBeats = beats.filter((b) => b.kind === "scoring");
    expect(scoringBeats.length).toBe(8);
    expect(scoringBeats.every((b) => !(b.data as { merged: boolean }).merged)).toBe(true);
  });

  it("lands total duration in the 35-50 second range at 30fps", () => {
    for (const count of [2, 5, 8, 14]) {
      const beats = buildScript(makeGameData(count));
      const seconds = totalDuration(beats) / FPS;
      expect(seconds).toBeGreaterThanOrEqual(35);
      expect(seconds).toBeLessThanOrEqual(50);
    }
  });

  it("never reads a raw digit aloud in narration", () => {
    for (const count of [2, 5, 8, 14]) {
      const beats = buildScript(makeGameData(count));
      for (const beat of beats) {
        expect(beat.narration).not.toMatch(/\d/);
      }
    }
  });

  it("never uses the same scoring phrasing shape twice in a row", () => {
    const beats = buildScript(makeGameData(8));
    const scoringNarrations = beats.filter((b) => b.kind === "scoring").map((b) => b.narration);
    for (let i = 1; i < scoringNarrations.length; i++) {
      expect(scoringNarrations[i]).not.toBe(scoringNarrations[i - 1]);
    }
  });

  it("produces identical narration across repeated runs for the same game", () => {
    const gameData = makeGameData(9);
    const a = buildScript(gameData).map((b) => b.narration);
    const b = buildScript(gameData).map((b) => b.narration);
    expect(a).toEqual(b);
  });
});
