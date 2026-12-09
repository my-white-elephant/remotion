import {Sequence} from "remotion";
import type {TimelineEvent,CharacterEvent} from "../common/Event";
import {CharacterSpeak} from "./character/CharacterSpeak";
import {CharacterSurprised} from "./character/CharacterSurprised";

export class EventParser {
  static parse(events:TimelineEvent[]) {
    return events.map(event=>this.parseEvent(event));
  }

  private static parseEvent(event:TimelineEvent) {
    switch(event.category) {
      case "character":
        return this.parseCharacterEvent(event);
      case "camera":
        return null;
      case "stage":
        return null;
    }
  }

  private static parseCharacterEvent(event:CharacterEvent) {
    let component:React.ReactNode;

    switch(event.type) {
      case "speak":
        component=<CharacterSpeak event={event}/>;
        break;
      case "surprised":
        component=<CharacterSurprised event={event}/>;
        break;
      default:
        return null;
    }

    return (
      <Sequence key={event.id} from={event.from} durationInFrames={event.duration}>
        {component}
      </Sequence>
    );
  }
}
