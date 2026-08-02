import type { GameData } from "../data/schema";

const home: GameData["home"] = {
  abbrev: "KC",
  name: "Kansas City Chiefs",
  score: 27,
  primaryColor: "#e31837",
  logoUrl: "https://a.espncdn.com/i/teamlogos/nfl/500/kc.png",
};

const away: GameData["away"] = {
  abbrev: "BUF",
  name: "Buffalo Bills",
  score: 24,
  primaryColor: "#00338d",
  logoUrl: "https://a.espncdn.com/i/teamlogos/nfl/500/buf.png",
};

function winProbPoint(playIndex: number, homeWinPct: number, period: number, clock: string) {
  return { playIndex, homeWinPct, period, clock };
}

export const sampleGameData: GameData = {
  gameId: "sample",
  date: "2026-01-11T23:00Z",
  home,
  away,
  winProb: [
    winProbPoint(0, 0.5, 1, "15:00"),
    winProbPoint(1, 0.46, 1, "9:40"),
    winProbPoint(2, 0.4, 1, "3:12"),
    winProbPoint(3, 0.35, 2, "12:05"),
    winProbPoint(4, 0.3, 2, "7:44"),
    winProbPoint(5, 0.55, 2, "2:18"),
    winProbPoint(6, 0.6, 2, "0:00"),
    winProbPoint(7, 0.52, 3, "10:30"),
    winProbPoint(8, 0.4, 3, "4:02"),
    winProbPoint(9, 0.63, 3, "0:20"),
    winProbPoint(10, 0.58, 4, "11:15"),
    winProbPoint(11, 0.8, 4, "6:40"),
    winProbPoint(12, 0.68, 4, "2:05"),
    winProbPoint(13, 0.9, 4, "0:14"),
    winProbPoint(14, 0.94, 4, "0:00"),
  ],
  scoringPlays: [
    { period: 1, clock: "9:40", text: "J.Allen 3 Yd Run (Touchdown)", scoringTeam: "BUF", homeScore: 0, awayScore: 7 },
    { period: 2, clock: "7:44", text: "T.Bass 41 Yd Field Goal", scoringTeam: "BUF", homeScore: 0, awayScore: 10 },
    { period: 2, clock: "2:18", text: "P.Mahomes 12 Yd Pass to T.Kelce (Touchdown)", scoringTeam: "KC", homeScore: 7, awayScore: 10 },
    { period: 2, clock: "0:00", text: "H.Butker 48 Yd Field Goal", scoringTeam: "KC", homeScore: 10, awayScore: 10 },
    { period: 3, clock: "4:02", text: "J.Allen 9 Yd Run (Touchdown)", scoringTeam: "BUF", homeScore: 10, awayScore: 17 },
    { period: 3, clock: "0:20", text: "P.Mahomes 22 Yd Pass to R.Rice (Touchdown)", scoringTeam: "KC", homeScore: 17, awayScore: 17 },
    { period: 4, clock: "6:40", text: "I.Pacheco 2 Yd Run (Touchdown)", scoringTeam: "KC", homeScore: 24, awayScore: 17 },
    { period: 4, clock: "2:05", text: "T.Bass 38 Yd Field Goal", scoringTeam: "BUF", homeScore: 24, awayScore: 20 },
    { period: 4, clock: "0:14", text: "H.Butker 31 Yd Field Goal", scoringTeam: "KC", homeScore: 27, awayScore: 20 },
  ],
  keyPlays: [
    { swing: 0.25, text: "P.Mahomes 12 Yd Pass to T.Kelce (Touchdown)", period: 2, clock: "2:18", team: "KC" },
    { swing: 0.22, text: "I.Pacheco 2 Yd Run (Touchdown)", period: 4, clock: "6:40", team: "KC" },
    { swing: -0.12, text: "J.Allen 9 Yd Run (Touchdown)", period: 3, clock: "4:02", team: "BUF" },
  ],
  teamStats: [
    { label: "Total Yards", home: "389", away: "352" },
    { label: "1st Downs", home: "23", away: "21" },
    { label: "Turnovers", home: "0", away: "1" },
    { label: "Possession", home: "31:14", away: "28:46" },
  ],
};
