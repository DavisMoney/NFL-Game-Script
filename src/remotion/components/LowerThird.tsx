import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";

type Props = {
  children: React.ReactNode;
};

export const LowerThird: React.FC<Props> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const translateY = interpolate(enter, [0, 1], [40, 0]);
  const opacity = interpolate(
    frame,
    [0, 10, durationInFrames - 10, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 140,
        padding: "0 56px",
        display: "flex",
        justifyContent: "center",
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          backgroundColor: theme.surface,
          borderRadius: 20,
          padding: "32px 40px",
          width: "100%",
          border: `2px solid ${theme.hairline}`,
        }}
      >
        {children}
      </div>
    </div>
  );
};
