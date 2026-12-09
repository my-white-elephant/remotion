import {Audio,staticFile} from "remotion";
import type {CharacterEvent} from "../../common/Event";
import {Subtitle} from "../../common/Subtitle";

type Props={
  event:Extract<CharacterEvent,{type:"speak"}>;
};

export const CharacterSpeak=({event}:Props)=>{
  return (
    <>
      <Audio src={staticFile(`auto_generated/audio/${event.data.audioId}.mp3`)}/>
      <Subtitle dialogueId={event.data.audioId}/>
    </>
  );
};
