* 当前总结

** 当前总结
   =配置=
   1. 通过public/tts.json 配置台词,
      通过src/generate_tts/main.tsx 生成音频和字幕,
      生成位置为auto_generated/audio
   2. 通过public/character/config.tsx 配置角色
   3. 通过public/script.tsx 配置剧本,
      通过src/generate_script/main.tsx 生成剧本timeEvent
      生成位置为auto_generated/event.json


   =说明=
   此时已经获得了timeEvent 了, 剩下的就是解析timeEvent -> Sequence.
   然后把Sequence 交给Remotion 进行渲染
** 01 对象与事件
   主要分为三个对象, 角色Character, 舞台Stage, 镜头Camera

   每个对象可以生成一个事件, 比如Egg001.Speak(4).
   但仅仅这样还不够, 我们需要可以控制事件的顺序和打断事件.
   比如Egg002.Speak(3); 应该在Egg001.Speak() 之后, 所以需要有等待.
   再比如Egg003.Speak(3) 说话的时候可以打断Egg002.Speak(), 所以还应该有事件主动截至的功能.

   针对上面的功能, 使Speak() 返回一个task. 我们通过task 来控制事件.
   1) await Task;  等Task 对应的事件完成之后, 再进行该事件
   2) Task cancel(), 取消该事件.
      这里取消是指: 本来这个事件可能持续100s, 但调用cancel(), 事件就只持续到当前帧.


   这样我们就完成了最基本的事件流程控制, 可以控制事件是并行还是串行

** 02 通道
   上面还是有一个问题.

   如果一个角色Egg001.Speak(1), Egg001.Speak(2), Egg001.Speak(3)
   角色进行了三段发言. 如果按上面的逻辑, 就要这么写:
   const a = Egg001.Speak(1);
   await a;
   const b = Egg001.Speak(2);
   await b;
   Egg001.Speak(3);

   但其实完全没必要, 只需要把Speak1, 2,3 放到一个通道channel 中即可.
   在一个channel 中的动作自然等待上一个完成, 再进行.

   Egg001.Speak("speak", 1);
   Egg001.Smile("expresstion");

   这样就可以实现角色说话和动作同时进行了.

   TODO 说明的不好, 后面继续优化
** 03 Task.tsx 语法
   前面已经说了, task 有:
   1) await Task
   2) cancel()


   这次新增如下:
   1) wait_cancel(Task): 直接根据目标 Task 的 end 截断当前 Task
      const a = Egg001.Speak();
      Egg002.Smile().wait_cancel(a)
      Egg003.Smile().wait_cancel(a)
      等价于:
      const a = Egg001.Speak();
      const b = Egg002.Smile();
      const c = Egg003.Smile();
      await a;
      b.cancel();
      c.cancel();
