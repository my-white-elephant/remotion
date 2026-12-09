import {Character} from "../src/character/Character";

const fps = 30;

const egg001=new Character("Egg001");
const egg002=new Character("Egg002");
const egg005=new Character("Egg005");

export async function script() {
  const a = egg002.speak("001");
  const b = egg001.surprised(2);

  await a;
  b.cancel();

  const c = egg005.speak("002");
  egg005.surprised(100).wait_cancel(c);
}
