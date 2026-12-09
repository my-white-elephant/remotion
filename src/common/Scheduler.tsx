import {Task} from "./Task";
import type {TimelineEvent,CharacterEvent,CameraEvent,StageEvent} from "./Event";

type EventDraft<T=TimelineEvent> = T extends TimelineEvent ? Omit<T,"id"|"from"> : never;

export class Scheduler {
  private static events:TimelineEvent[] = [];
  private static channels = new Map<string,number>();
  private static barrierFrame = 0;
  private static nextId = 1;
  private static fps = 30;

  static setFps(fps:number):void {
    if(!Number.isFinite(fps)||fps<=0) throw new Error(`Invalid fps: ${fps}`);
    if(this.events.length>0) throw new Error("Cannot change fps after scheduling events");
    this.fps = fps;
  }

  private static toFrames(seconds:number):number {
    if(!Number.isFinite(seconds)||seconds<=0) throw new Error(`Invalid duration: ${seconds}`);
    return Math.ceil(seconds*this.fps);
  }

  private static add(event:EventDraft,channel:string):Task {
    const from=Math.max(this.channels.get(channel)??0,this.barrierFrame);
    const scheduled={...event,id:this.nextId++,from} as TimelineEvent;
    this.events.push(scheduled);
    this.channels.set(channel,from+scheduled.duration);
    return new Task(
      scheduled,
      ()=>this.setBarrier(from+scheduled.duration),
      ()=>{
        scheduled.duration=Math.min(
          scheduled.duration,
          Math.max(0,this.barrierFrame-scheduled.from)
        );
      }
    );
  }

  static character<T extends CharacterEvent["type"]>(
    channel:string,
    character:string,
    type:T,
    data:Extract<CharacterEvent,{type:T}>["data"],
    duration:number
  ):Task {
    return this.add(
      {category:"character",character,type,data,duration:this.toFrames(duration)} as EventDraft,
      channel
    );
  }

  static camera<T extends CameraEvent["type"]>(
    channel:string,
    type:T,
    data:Extract<CameraEvent,{type:T}>["data"],
    duration:number
  ):Task {
    return this.add(
      {category:"camera",type,data,duration:this.toFrames(duration)} as EventDraft,
      channel
    );
  }

  static stage<T extends StageEvent["type"]>(
    channel:string,
    type:T,
    data:Extract<StageEvent,{type:T}>["data"],
    duration:number
  ):Task {
    return this.add(
      {category:"stage",type,data,duration:this.toFrames(duration)} as EventDraft,
      channel
    );
  }

  static setBarrier(frame:number):void {
    if(!Number.isFinite(frame)||frame<0) throw new Error(`Invalid barrier frame: ${frame}`);
    this.barrierFrame = Math.max(this.barrierFrame,Math.ceil(frame));
  }

  static getEvents():TimelineEvent[] {
    return [...this.events];
  }
}
