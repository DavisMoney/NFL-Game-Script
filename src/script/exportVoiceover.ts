import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { GameData } from "../data/schema";
import { computeBeatRanges } from "../remotion/timeline";
import { totalDuration } from "./buildScript";
import { FPS, type Beat } from "./types";

function formatTimestamp(frames: number): string {
  const totalSeconds = Math.floor(frames / FPS);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatHeaderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function slugDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : d.toISOString().slice(0, 10);
}

/**
 * Writes a plain-text voiceover script alongside the rendered video, with
 * [m:ss] timestamps computed from the same cumulative frame counts (at
 * FPS) that drive the video, so a narrator recording against the export
 * stays in sync with what's on screen.
 */
export async function exportVoiceover(
  gameData: GameData,
  beats: Beat[],
  outDir = "out",
): Promise<string> {
  const ranges = computeBeatRanges(beats);
  const runtime = formatTimestamp(totalDuration(beats));
  const header = `NFL RECAP — ${gameData.away.name} at ${gameData.home.name} — ${formatHeaderDate(gameData.date)}`;

  const body = ranges
    .map((r) => `[${formatTimestamp(r.start)}]\n${r.beat.narration.trim()}`)
    .join("\n\n");

  const content = `${header}\nTotal runtime: ${runtime}\n\n${body}\n`
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "");

  const away = gameData.away.abbrev.toLowerCase();
  const home = gameData.home.abbrev.toLowerCase();
  const filename = `${away}-${home}-${slugDate(gameData.date)}-script.txt`;
  const outPath = path.join(outDir, filename);

  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, content, "utf-8");
  return outPath;
}
