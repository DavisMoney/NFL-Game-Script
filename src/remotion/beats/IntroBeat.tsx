import React from "react";
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { IntroBeatData } from "../../script/types";
import { theme } from "../theme";

export const IntroBeat: React.FC<{ data: IntroBeatData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const scale = interpolate(enter, [0, 1], [0.85, 1]);

  const date = new Date(data.date);
  const dateLabel = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, transform: `scale(${scale})` }}>
      {dateLabel && (
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightRegular, fontSize: 28, color: theme.textMuted }}>
          {dateLabel}
        </span>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <Img src={data.away.logoUrl} style={{ width: 110, height: 110, objectFit: "contain" }} />
          <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 38, color: theme.textPrimary }}>
            {data.away.abbrev}
          </span>
        </div>
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightRegular, fontSize: 32, color: theme.textMuted }}>
          at
        </span>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <Img src={data.home.logoUrl} style={{ width: 110, height: 110, objectFit: "contain" }} />
          <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 38, color: theme.textPrimary }}>
            {data.home.abbrev}
          </span>
        </div>
      </div>
    </div>
  );
};
