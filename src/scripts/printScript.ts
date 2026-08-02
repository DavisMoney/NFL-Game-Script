import { fetchGame } from "../data/fetchGame";
import { buildScript, totalDuration } from "../script/buildScript";
import { FPS } from "../script/types";

const gameId = process.argv[2];
if (!gameId) {
  console.error("usage: tsx src/scripts/printScript.ts <gameId>");
  process.exit(1);
}

const data = await fetchGame(gameId);
const beats = buildScript(data);
for (const beat of beats) {
  console.log(`[${beat.kind}] ${beat.durationInFrames}f (${(beat.durationInFrames / FPS).toFixed(1)}s) — ${beat.narration}`);
}
console.log(`\nTotal: ${(totalDuration(beats) / FPS).toFixed(1)}s across ${beats.length} beats`);
