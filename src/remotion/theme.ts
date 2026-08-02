import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily } = loadFont("normal", { weights: ["500", "800"] });

export const theme = {
  fontFamily,
  weightRegular: 500,
  weightBold: 800,
  background: "#0a0a0c",
  surface: "#16161a",
  textPrimary: "#f5f5f7",
  textMuted: "#9a9aa2",
  hairline: "#2a2a30",
};

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const FPS = 30;
