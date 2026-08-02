import { confirm, number, select } from "@inquirer/prompts";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fetchGame, listRecentGames } from "./data/fetchGame";
import { fetchWeekScoreboard, findMostRecentCompletedWeek, type SeasonWeek, type WeekGame } from "./data/weekPicker";
import { buildScript } from "./script/buildScript";
import { exportVoiceover } from "./script/exportVoiceover";

type Args = {
  game?: string;
  out: string;
  list: boolean;
  preview: boolean;
  week?: number;
  season?: number;
};

function parseArgs(argv: string[]): Args {
  const args: Args = { out: "recap.mp4", list: false, preview: false };
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case "--game":
        args.game = argv[++i];
        break;
      case "--out":
        args.out = argv[++i];
        break;
      case "--list":
        args.list = true;
        break;
      case "--preview":
        args.preview = true;
        break;
      case "--week":
        args.week = Number(argv[++i]);
        break;
      case "--season":
        args.season = Number(argv[++i]);
        break;
      default:
        console.error(`unknown argument: ${argv[i]}`);
        process.exit(1);
    }
  }
  return args;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US");
}

async function runList(): Promise<void> {
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 21);
  const fmt = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;

  const games = await listRecentGames(`${fmt(start)}-${fmt(today)}`);
  if (games.length === 0) {
    console.log("No recent games found in the last 21 days.");
    return;
  }
  for (const g of games) {
    console.log(`${g.id}  ${formatDate(g.date)}  ${g.status.padEnd(20)}  ${g.shortName ?? g.name}`);
  }
}

const SEASON_TYPE_LABELS: Record<number, string> = {
  1: "Preseason",
  2: "Regular season",
  3: "Postseason",
};

function formatWeekLabel({ season, week, seasonType }: SeasonWeek): string {
  return `${SEASON_TYPE_LABELS[seasonType] ?? `Season type ${seasonType}`} week ${week}, ${season}`;
}

function formatGameChoice(game: WeekGame): string {
  const d = new Date(game.date);
  const dateLabel = Number.isNaN(d.getTime())
    ? game.date
    : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return `${game.away.shortName} ${game.away.score} - ${game.home.score} ${game.home.shortName}   (${dateLabel})`;
}

/** Walks the user through picking a week and then a completed game from
 * that week, re-asking whenever a chosen week has nothing completed yet. */
async function pickGameInteractively(prefill?: { week: number; season: number }): Promise<string> {
  let pendingPrefill = prefill;

  for (;;) {
    let seasonWeek: SeasonWeek;

    if (pendingPrefill) {
      seasonWeek = { season: pendingPrefill.season, week: pendingPrefill.week, seasonType: 2 };
      pendingPrefill = undefined;
    } else {
      const which = await select({
        message: "Which week?",
        choices: [
          { name: "Most recent completed week", value: "recent" as const },
          { name: "Choose a different week", value: "custom" as const },
        ],
      });

      if (which === "recent") {
        console.log("Looking up the most recent completed week...");
        const { seasonWeek: found } = await findMostRecentCompletedWeek();
        seasonWeek = found;
      } else {
        const seasonType = await select({
          message: "Season type",
          default: 2,
          choices: [
            { name: "Preseason", value: 1 },
            { name: "Regular season", value: 2 },
            { name: "Postseason", value: 3 },
          ],
        });
        const season = await number({
          message: "Season year",
          default: new Date().getFullYear(),
          required: true,
        });
        const week = await number({ message: "Week number", default: 1, required: true });
        seasonWeek = { season: season!, week: week!, seasonType };
      }
    }

    console.log(`Fetching scoreboard for ${formatWeekLabel(seasonWeek)}...`);
    const games = await fetchWeekScoreboard(seasonWeek);
    const completed = games.filter((g) => g.completed);

    if (completed.length === 0) {
      console.log(`No completed games found for ${formatWeekLabel(seasonWeek)}. Try another week.`);
      continue;
    }

    const gameId = await select({
      message: "Pick a game",
      choices: completed.map((g) => ({ name: formatGameChoice(g), value: g.id })),
    });
    const picked = completed.find((g) => g.id === gameId)!;

    const proceed = await confirm({
      message: `Render the recap for ${picked.away.shortName} at ${picked.home.shortName}?`,
      default: true,
    });
    if (!proceed) continue;

    return gameId;
  }
}

async function runPreview(gameId: string): Promise<void> {
  const gameData = await fetchGame(gameId);
  await mkdir(".cache", { recursive: true });
  const propsPath = path.join(".cache", `${gameId}.props.json`);
  await writeFile(propsPath, JSON.stringify({ gameData }, null, 2));

  console.log(`Opening Remotion studio with game ${gameId}...`);
  const child = spawn(
    "npx",
    ["remotion", "studio", "src/index.ts", `--props=${propsPath}`],
    { stdio: "inherit" },
  );
  await new Promise<void>((resolve, reject) => {
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`exit ${code}`))));
    child.on("error", reject);
  });
}

async function runRender(gameId: string, out: string): Promise<void> {
  console.log("Fetching game data...");
  const gameData = await fetchGame(gameId);

  console.log("Building narration script...");
  const beats = buildScript(gameData);

  console.log("Bundling Remotion project...");
  const bundleLocation = await bundle({
    entryPoint: path.join(process.cwd(), "src", "index.ts"),
  });

  console.log("Resolving composition...");
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "Recap",
    inputProps: { gameData },
  });

  console.log(`Rendering ${composition.durationInFrames} frames to ${out}...`);
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: out,
    inputProps: { gameData },
    onProgress: ({ renderedFrames }) => {
      if (renderedFrames % 50 === 0 || renderedFrames === composition.durationInFrames) {
        console.log(`Rendered ${renderedFrames}/${composition.durationInFrames} frames`);
      }
    },
  });
  console.log(`Wrote ${out}`);

  console.log("Writing voiceover script...");
  const scriptPath = await exportVoiceover(gameData, beats);
  console.log(`Wrote ${scriptPath}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.list) {
    await runList();
    return;
  }

  let gameId = args.game;
  if (!gameId) {
    const prefill = args.week && args.season ? { week: args.week, season: args.season } : undefined;
    gameId = await pickGameInteractively(prefill);
  }

  if (args.preview) {
    await runPreview(gameId);
    return;
  }

  await runRender(gameId, args.out);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
