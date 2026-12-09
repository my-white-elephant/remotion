import {AbsoluteFill} from "remotion";
import {EventParser} from "./EventParser";
import type {TimelineEvent} from "../common/Event";
import events from "../../public/auto_generated/event.json";

// export const Video:React.FC=()=>{
//   return (
//     <AbsoluteFill>
//       {EventParser.parse(events as TimelineEvent[])}
//     </AbsoluteFill>
//   );
// };

export const Video:React.FC=()=>{
  return <>{EventParser.parse(events as TimelineEvent[])}</>;
};
