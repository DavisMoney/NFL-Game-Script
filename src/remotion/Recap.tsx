import React, { useMemo } from "react";
import { AbsoluteFill, Series, useCurrentFrame } from "remotion";
import type { GameData } from "../data/schema";
import type {
  Beat,
  IntroBeatData,
  KeyPlayBeatData,
  OutroBeatData,
  ScoringBeatData,
  StatsBeatData,
} from "../script/types";
import { LowerThird } from "./components/LowerThird";
import { TopBar } from "./components/TopBar";
import { WinProbChart } from "./components/WinProbChart";
import { IntroBeat } from "./beats/IntroBeat";
import { KeyPlayBeat } from "./beats/KeyPlayBeat";
import { OutroBeat } from "./beats/OutroBeat";
import { ScoringBeat } from "./beats/ScoringBeat";
import { StatsBeat } from "./beats/StatsBeat";
import { theme, VIDEO_WIDTH } from "./theme";
import { computeBeatRanges, computeScoreState, computeWinProbReveal } from "./timeline";
import { buildScript } from "../script/buildScript";

export type RecapProps = {
  gameData: GameData;
};

const CHART_HEIGHT = 560;

function BeatContent({ beat }: { beat: Beat }) {
  switch (beat.kind) {
    case "intro":
      return <IntroBeat data={beat.data as IntroBeatData} />;
    case "scoring":
      return <ScoringBeat data={beat.data as ScoringBeatData} />;
    case "keyPlay":
      return <KeyPlayBeat data={beat.data as KeyPlayBeatData} />;
    case "stats":
      return <StatsBeat data={beat.data as StatsBeatData} />;
    case "outro":
      return <OutroBeat data={beat.data as OutroBeatData} />;
    default:
      return null;
  }
}

export const Recap: React.FC<RecapProps> = ({ gameData }) => {
  const frame = useCurrentFrame();
  const beats = useMemo(() => buildScript(gameData), [gameData]);
  const ranges = useMemo(() => computeBeatRanges(beats), [beats]);

  const { homeScore, awayScore, changeFrame } = computeScoreState(gameData, ranges, frame);
  const { revealCount, pulseIndex } = computeWinProbReveal(ranges, frame);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background }}>
      <TopBar
        home={gameData.home}
        away={gameData.away}
        homeScore={homeScore}
        awayScore={awayScore}
        scoreChangeFrame={changeFrame}
      />

      <AbsoluteFill style={{ top: 260, alignItems: "center", justifyContent: "center" }}>
        <WinProbChart
          winProb={gameData.winProb}
          home={gameData.home}
          away={gameData.away}
          revealCount={revealCount}
          pulseIndex={pulseIndex}
          width={VIDEO_WIDTH - 120}
          height={CHART_HEIGHT}
        />
      </AbsoluteFill>

      <Series>
        {beats.map((beat) => (
          <Series.Sequence key={beat.id} durationInFrames={beat.durationInFrames} layout="none">
            <LowerThird>
              <BeatContent beat={beat} />
            </LowerThird>
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
