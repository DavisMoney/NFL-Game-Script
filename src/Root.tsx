import "./index.css";
import { CalculateMetadataFunction, Composition } from "remotion";
import { Recap, type RecapProps } from "./remotion/Recap";
import { sampleGameData } from "./remotion/sampleData";
import { buildScript, totalDuration } from "./script/buildScript";
import { FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from "./remotion/theme";

const calculateMetadata: CalculateMetadataFunction<RecapProps> = ({ props }) => {
  const beats = buildScript(props.gameData);
  return { durationInFrames: totalDuration(beats) };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Recap"
        component={Recap}
        fps={FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        durationInFrames={150}
        defaultProps={{ gameData: sampleGameData }}
        calculateMetadata={calculateMetadata}
      />
    </>
  );
};
