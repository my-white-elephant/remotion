import {Img,interpolate,useCurrentFrame,staticFile} from "remotion";
import type {CharacterEvent} from "../../common/Event";

type Props={
  event:Extract<CharacterEvent,{type:"surprised"}>;
};

export const CharacterSurprised=({event}:Props)=>{
  const frame=useCurrentFrame();
  const scale=interpolate(frame,[0,5,10,15],[1,1.25,1.1,1.2],{extrapolateRight:"clamp"});
  return (
    <Img
      src={staticFile(`images/${event.character.toLowerCase()}/player.png`)}
      style={{width:"100%",height:"100%",objectFit:"contain",transform:`scale(${scale})`}}
    />
  );
};
