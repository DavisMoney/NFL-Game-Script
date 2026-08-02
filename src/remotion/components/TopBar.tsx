import React from "react";
import { Img, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { GameData } from "../../data/schema";
import { theme } from "../theme";

type Props = {
  home: GameData["home"];
  away: GameData["away"];
  homeScore: number;
  awayScore: number;
  scoreChangeFrame: number;
};

function TeamBlock({
  team,
  score,
  align,
  pop,
}: {
  team: GameData["home"];
  score: number;
  align: "left" | "right";
  pop: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: align === "left" ? "row" : "row-reverse",
        alignItems: "center",
        gap: 18,
      }}
    >
      <Img src={team.logoUrl} style={{ width: 64, height: 64, objectFit: "contain" }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : "flex-end" }}>
        <span
          style={{
            fontFamily: theme.fontFamily,
            fontWeight: theme.weightRegular,
            fontSize: 30,
            color: theme.textMuted,
            letterSpacing: 1,
          }}
        >
          {team.abbrev}
        </span>
        <span
          style={{
            fontFamily: theme.fontFamily,
            fontWeight: theme.weightBold,
            fontSize: 64,
            color: theme.textPrimary,
            lineHeight: 1,
            transform: `scale(${pop})`,
            transformOrigin: align === "left" ? "left center" : "right center",
          }}
        >
          {score}
        </span>
      </div>
    </div>
  );
}

export const TopBar: React.FC<Props> = ({ home, away, homeScore, awayScore, scoreChangeFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - scoreChangeFrame);
  const pop = spring({
    frame: local,
    fps,
    from: 1.35,
    to: 1,
    config: { damping: 12, stiffness: 180 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 56px",
        backgroundColor: theme.surface,
        borderBottom: `2px solid ${theme.hairline}`,
      }}
    >
      <TeamBlock team={away} score={awayScore} align="left" pop={pop} />
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightRegular,
          fontSize: 32,
          color: theme.textMuted,
        }}
      >
        at
      </span>
      <TeamBlock team={home} score={homeScore} align="right" pop={pop} />
    </div>
  );
};
