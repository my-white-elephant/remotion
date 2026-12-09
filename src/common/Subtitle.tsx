import React from "react";
import {useCurrentFrame,useVideoConfig} from "remotion";
import subtitles from "../../public/auto_generated/audio/subtitles.json";

export type SubtitleItem={
  id:string;
  dialogueId:string;
  text:string;
  start:number;
  end:number;
};

type Props={dialogueId:string};

export const Subtitle:React.FC<Props>=({dialogueId})=>{
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  const time=frame/fps;

  const items=(subtitles as SubtitleItem[]).filter(item=>item.dialogueId===dialogueId);
  const current=items.find(item=>time>=item.start&&time<item.end);

  if(!current)return null;

  return (
    <div style={{
      position:"absolute",
      bottom:80,
      width:"100%",
      textAlign:"center",
      fontSize:42,
      fontWeight:"bold",
      color:"white",
      textShadow:"2px 2px 5px black",
      zIndex:9999,
      pointerEvents:"none"
    }}>
      {current.text}
    </div>
  );
};
