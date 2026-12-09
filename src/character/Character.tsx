import {Task} from "../common/Task";
import {Scheduler} from "../common/Scheduler";
import {AudioManifestParser} from "../common/AudioManifestParser";
import {characters} from "../../public/character/config";

enum Channel {
  kSpeech="speech",
  kExpression="expression",
  kBody="body"
}

export class Character {
  constructor(private readonly className:string) {
    if(!characters[className]) throw new Error(`Character not found: ${className}`);
  }

  get name():string { return characters[this.className].name; }
  get description():string { return characters[this.className].description; }
  get voiceId():string { return characters[this.className].voiceId; }

  private getChannel(channel:Channel):string { return `${this.className}:${channel}`; }

  speak(dialogueId:string):Task {
    const seconds=AudioManifestParser.getDuration(dialogueId);
    return Scheduler.character(
      this.getChannel(Channel.kSpeech),
      this.className,
      "speak",
      {audioId:dialogueId},
      seconds
    );
  }

  surprised(seconds:number):Task {
    return Scheduler.character(
      this.getChannel(Channel.kExpression),
      this.className,
      "surprised",
      {},
      seconds
    );
  }
}
