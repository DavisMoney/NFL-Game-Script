import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { OutroBeatData } from "../../script/types";
import { theme } from "../theme";

export const OutroBeat: React.FC<{ data: OutroBeatData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const scale = interpolate(enter, [0, 1], [0.85, 1]);

  const winner = data.home.score > data.away.score ? data.home : data.away;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, transform: `scale(${scale})` }}>
      <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightRegular, fontSize: 28, color: theme.textMuted }}>
        Final
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 60, color: data.away.primaryColor }}>
          {data.away.abbrev} {data.away.score}
        </span>
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightRegular, fontSize: 36, color: theme.textMuted }}>
          –
        </span>
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 60, color: data.home.primaryColor }}>
          {data.home.abbrev} {data.home.score}
        </span>
      </div>
      <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 32, color: theme.textPrimary }}>
        {winner.name} win
      </span>
    </div>
  );
};
