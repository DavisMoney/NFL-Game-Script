import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StatsBeatData } from "../../script/types";
import { theme } from "../theme";

function parseValue(raw: string): number {
  if (raw.includes(":")) {
    const [m, s] = raw.split(":").map(Number);
    return (m || 0) * 60 + (s || 0);
  }
  const n = parseFloat(raw.replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? 0 : n;
}

const StatRow: React.FC<{
  label: string;
  homeValue: string;
  awayValue: string;
  homeColor: string;
  awayColor: string;
  delayFrames: number;
}> = ({ label, homeValue, awayValue, homeColor, awayColor, delayFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - delayFrames);
  const grow = spring({ frame: local, fps, config: { damping: 16, stiffness: 110 } });

  const homeNum = parseValue(homeValue);
  const awayNum = parseValue(awayValue);
  const total = homeNum + awayNum || 1;
  const homeFrac = homeNum / total;
  const awayFrac = 1 - homeFrac;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span
        style={{
          fontFamily: theme.fontFamily,
          fontWeight: theme.weightRegular,
          fontSize: 28,
          color: theme.textMuted,
        }}
      >
        {label}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span
          style={{
            fontFamily: theme.fontFamily,
            fontWeight: theme.weightBold,
            fontSize: 30,
            color: theme.textPrimary,
            width: 90,
            textAlign: "right",
          }}
        >
          {awayValue}
        </span>
        <div style={{ flex: 1, display: "flex", height: 22, backgroundColor: theme.hairline, borderRadius: 4, overflow: "hidden", flexDirection: "row-reverse" }}>
          <div style={{ width: `${awayFrac * grow * 100}%`, backgroundColor: awayColor }} />
        </div>
        <div style={{ flex: 1, display: "flex", height: 22, backgroundColor: theme.hairline, borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${homeFrac * grow * 100}%`, backgroundColor: homeColor }} />
        </div>
        <span
          style={{
            fontFamily: theme.fontFamily,
            fontWeight: theme.weightBold,
            fontSize: 30,
            color: theme.textPrimary,
            width: 90,
          }}
        >
          {homeValue}
        </span>
      </div>
    </div>
  );
};

export const StatsBeat: React.FC<{ data: StatsBeatData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const opacity = interpolate(enter, [0, 1], [0, 1]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, opacity }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 30, color: data.away.primaryColor }}>
          {data.away.abbrev}
        </span>
        <span style={{ fontFamily: theme.fontFamily, fontWeight: theme.weightBold, fontSize: 30, color: data.home.primaryColor }}>
          {data.home.abbrev}
        </span>
      </div>
      {data.stats.map((stat, i) => (
        <StatRow
          key={stat.label}
          label={stat.label}
          homeValue={stat.home}
          awayValue={stat.away}
          homeColor={data.home.primaryColor}
          awayColor={data.away.primaryColor}
          delayFrames={i * 6}
        />
      ))}
    </div>
  );
};
