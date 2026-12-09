import {Task} from "../generate_script/Task";
import {Scheduler} from "../generate_script/Scheduler";

export class Camera {
  speak(dialogueId:string, fps=30):Task {
    const seconds= AudioManifestParser.getDuration(dialogueId);
    return Scheduler.schedule("speak",this.className,seconds*fps,dialogueId);
  }
  surprised(seconds:number, fps=30):Task {
    if(!Number.isFinite(seconds)||seconds<=0||!Number.isInteger(fps)||fps<=0) throw new Error("Invalid action duration");
    return Scheduler.schedule("surprised",this.className,seconds*fps);
  }
}
