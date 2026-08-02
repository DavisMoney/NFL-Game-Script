import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ScoringBeatData } from "../../script/types";
import { theme } from "../theme";

const ORDINALS = ["", "1st", "2nd", "3rd", "4th", "OT"];
const ordinal = (period: number) => ORDINALS[period] ?? `${period}th`;

export const ScoringBeat: React.FC<{ data: ScoringBeatData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 130 } });
  const translateX = interpolate(enter, [0, 1], [-30, 0]);

  const last = data.plays[data.plays.length - 1];

  return (
    <div style={{ transform: `translateX(${translateX}px)`, display: "flex", flexDirection: "column", gap: 14 }}>
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightRegular,
          fontSize: 28,
          color: theme.textMuted,
        }}
      >
        {ordinal(last.period)} quarter · {last.clock}
      </span>
      {data.merged ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {data.plays.map((p, i) => (
            <span
              key={i}
              style={{
                fontFamily: theme.fontFamily,
                fontWeight: theme.weightBold,
                fontSize: 32,
                color: theme.textPrimary,
              }}
            >
              {p.text}
            </span>
          ))}
        </div>
      ) : (
        <span
          style={{
            fontFamily: theme.fontFamily,
            fontWeight: theme.weightBold,
            fontSize: 40,
            color: theme.textPrimary,
            lineHeight: 1.25,
          }}
        >
          {last.text}
        </span>
      )}
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightBold,
          fontSize: 32,
          color: theme.textPrimary,
        }}
      >
        {last.awayScore} – {last.homeScore}
      </span>
    </div>
  );
};
