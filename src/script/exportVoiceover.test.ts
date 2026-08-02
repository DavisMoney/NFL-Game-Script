import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { GameData } from "../data/schema";
import { sampleGameData } from "../remotion/sampleData";
import { buildScript } from "./buildScript";
import { exportVoiceover } from "./exportVoiceover";
import { FPS } from "./types";

describe("exportVoiceover", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "voiceover-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("writes a script file matching the beat timeline", async () => {
    const gameData: GameData = sampleGameData;
    const beats = buildScript(gameData);
    const outPath = await exportVoiceover(gameData, beats, dir);

    expect(outPath).toBe(path.join(dir, "buf-kc-2026-01-11-script.txt"));

    const content = await readFile(outPath, "utf-8");
    expect(content).not.toMatch(/\r/);
    expect(content).not.toMatch(/[ \t]+\n/);

    const lines = content.split("\n");
    expect(lines[0]).toBe("NFL RECAP — Buffalo Bills at Kansas City Chiefs — Jan 11, 2026");
    expect(lines[1]).toMatch(/^Total runtime: \d+:\d{2}$/);
    expect(lines[2]).toBe("");

    let cursor = 0;
    for (const beat of beats) {
      const totalSeconds = Math.floor(cursor / FPS);
      const expected = `[${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}]`;
      expect(content).toContain(`${expected}\n${beat.narration.trim()}`);
      cursor += beat.durationInFrames;
    }
  });
});
