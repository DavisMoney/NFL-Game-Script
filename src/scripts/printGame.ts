import { fetchGame } from "../data/fetchGame";

const gameId = process.argv[2];
if (!gameId) {
  console.error("usage: tsx src/scripts/printGame.ts <gameId>");
  process.exit(1);
}

const data = await fetchGame(gameId);
console.log(JSON.stringify(data, null, 2));
console.log("---summary---");
console.log("winProb points:", data.winProb.length);
console.log("scoringPlays:", data.scoringPlays.length);
console.log("keyPlays:", data.keyPlays.length);
console.log("teamStats:", data.teamStats.length);
