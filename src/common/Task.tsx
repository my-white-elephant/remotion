import type {TimelineEvent} from "./Event";

export class Task implements PromiseLike<void> {
  private cancelled=false;

  constructor(
    public readonly event:TimelineEvent,
    private readonly onAwait:()=>void,
    private readonly onCancel:()=>void
  ) {}

  get from():number { return this.event.from; }
  get duration():number { return this.event.duration; }
  get end():number { return this.from+this.duration; }

  cancel():void {
    if(this.cancelled) return;
    this.cancelled=true;
    this.onCancel();
  }

  wait_cancel(task:Task):this {
    if(this.cancelled) return this;
    this.cancelled=true;
    this.event.duration=Math.max(0,Math.min(this.duration,task.end-this.from));
    return this;
  }

  then<TResult1=void,TResult2=never>(
    onfulfilled?:((value:void)=>TResult1|PromiseLike<TResult1>)|null,
    onrejected?:((reason:any)=>TResult2|PromiseLike<TResult2>)|null
  ):PromiseLike<TResult1|TResult2> {
    this.onAwait();
    return Promise.resolve()
      .then(()=>onfulfilled?.())
      .then(
        value=>value as TResult1,
        onrejected??undefined
      );
  }
}
