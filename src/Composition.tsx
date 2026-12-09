import React from "react";
import {Composition} from "remotion";
import {Video} from "./event/Video";
import actions from "../public/auto_generated/event.json";

const fps=30;
const durationInFrames=Math.max(1,...actions.map(action=>action.from+action.duration));

export const MyComposition:React.FC=()=>{
  return <Composition id="MyComp" component={Video} durationInFrames={durationInFrames} fps={fps} width={1280} height={720}/>;
};
