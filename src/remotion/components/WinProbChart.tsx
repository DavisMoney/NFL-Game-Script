import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { GameData } from "../../data/schema";
import { theme } from "../theme";

type Props = {
  winProb: GameData["winProb"];
  home: GameData["home"];
  away: GameData["away"];
  revealCount: number;
  pulseIndex: number | null;
  width: number;
  height: number;
};

export const WinProbChart: React.FC<Props> = ({
  winProb,
  home,
  away,
  revealCount,
  pulseIndex,
  width,
  height,
}) => {
  const frame = useCurrentFrame();
  if (winProb.length === 0) return null;

  const midY = height / 2;
  const xAt = (i: number) => (i / Math.max(1, winProb.length - 1)) * width;
  const yAt = (i: number) => {
    const pct = winProb[Math.max(0, Math.min(winProb.length - 1, Math.round(i)))].homeWinPct;
    return (1 - pct) * height;
  };
  const yAtSmooth = (i: number) => {
    const lo = Math.floor(i);
    const hi = Math.min(winProb.length - 1, Math.ceil(i));
    const loPct = winProb[lo].homeWinPct;
    const hiPct = winProb[hi].homeWinPct;
    const t = i - lo;
    const pct = loPct + (hiPct - loPct) * t;
    return (1 - pct) * height;
  };

  const shown = Math.max(0, Math.min(winProb.length - 1, revealCount));
  const fullIndices = Math.floor(shown);
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= fullIndices; i++) {
    points.push({ x: xAt(i), y: yAt(i) });
  }
  if (shown > fullIndices) {
    points.push({ x: xAt(shown), y: yAtSmooth(shown) });
  }
  if (points.length < 2) {
    points.push({ x: 0, y: midY });
  }

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  const homeAreaPath = [
    `M ${points[0].x} ${midY}`,
    ...points.map((p) => `L ${p.x} ${Math.min(p.y, midY)}`),
    `L ${points[points.length - 1].x} ${midY}`,
    "Z",
  ].join(" ");

  const awayAreaPath = [
    `M ${points[0].x} ${midY}`,
    ...points.map((p) => `L ${p.x} ${Math.max(p.y, midY)}`),
    `L ${points[points.length - 1].x} ${midY}`,
    "Z",
  ].join(" ");

  const last = points[points.length - 1];

  const pulseRadius =
    pulseIndex !== null
      ? interpolate(frame % 45, [0, 45], [10, 34], { extrapolateRight: "clamp" })
      : 0;
  const pulseOpacity =
    pulseIndex !== null
      ? interpolate(frame % 45, [0, 45], [0.6, 0], { extrapolateRight: "clamp" })
      : 0;

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <line x1={0} y1={midY} x2={width} y2={midY} stroke={theme.hairline} strokeWidth={2} />
      <path d={homeAreaPath} fill={home.primaryColor} opacity={0.35} />
      <path d={awayAreaPath} fill={away.primaryColor} opacity={0.35} />
      <path d={linePath} fill="none" stroke={theme.textPrimary} strokeWidth={5} />
      {pulseIndex !== null && (
        <circle
          cx={xAt(pulseIndex)}
          cy={yAt(pulseIndex)}
          r={pulseRadius}
          fill="none"
          stroke={theme.textPrimary}
          strokeWidth={3}
          opacity={pulseOpacity}
        />
      )}
      <circle
        cx={last.x}
        cy={last.y}
        r={12}
        fill={last.y < midY ? home.primaryColor : away.primaryColor}
        stroke={theme.textPrimary}
        strokeWidth={3}
      />
    </svg>
  );
};
