// 玩家事件
export type CharacterEventBase = {
  id:number;
  from:number;
  duration:number;
  category:"character";
  character:string;
};
export type CharacterEvent =
  | (CharacterEventBase & {type:"speak";data:{audioId:string}})
  | (CharacterEventBase & {type:"think";data:{}})
  | (CharacterEventBase & {type:"surprised";data:{}})
  | (CharacterEventBase & {type:"laugh";data:{}});

// 镜头事件
export type CameraEventBase = {
  id:number;
  from:number;
  duration:number;
  category:"camera";
};
export type CameraEvent =
  | (CameraEventBase & {type:"wide";data:{}})
  | (CameraEventBase & {type:"closeup";data:{character:string}})
  | (CameraEventBase & {type:"move";data:{x:number;y:number}})
  | (CameraEventBase & {type:"zoom";data:{scale:number}});

// 舞台事件
export type StageEventBase = {
  id:number;
  from:number;
  duration:number;
  category:"stage";
};
export type StageEvent =
  | (StageEventBase & {type:"lighting";data:{brightness:number}})
  | (StageEventBase & {type:"background";data:{src:string}});

// 时间轴事件
export type TimelineEvent = CharacterEvent | CameraEvent | StageEvent;
