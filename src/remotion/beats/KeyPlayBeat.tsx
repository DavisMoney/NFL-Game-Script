import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { KeyPlayBeatData } from "../../script/types";
import { theme } from "../theme";

export const KeyPlayBeat: React.FC<{ data: KeyPlayBeatData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  const scale = interpolate(enter, [0, 1], [0.7, 1]);

  const swingPct = Math.round(Math.abs(data.keyPlay.swing) * 1000) / 10;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightRegular,
          fontSize: 28,
          color: theme.textMuted,
        }}
      >
        Key play · {data.keyPlay.team}
      </span>
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightBold,
          fontSize: 38,
          color: theme.textPrimary,
          lineHeight: 1.25,
        }}
      >
        {data.keyPlay.text}
      </span>
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightBold,
          fontSize: 88,
          color: theme.textPrimary,
          transform: `scale(${scale})`,
          transformOrigin: "left center",
        }}
      >
        {swingPct}%
      </span>
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightRegular,
          fontSize: 28,
          color: theme.textMuted,
        }}
      >
        win probability swing
      </span>
    </div>
  );
};
