import {writeFileSync} from "node:fs";
import {Scheduler} from "../common/Scheduler";
import {script} from "../../public/script";

async function main() {
  await script();

  const events = Scheduler.getEvents();

  writeFileSync(
    "public/auto_generated/event.json",
    JSON.stringify(events,null,2)
  );

  console.log("Events generated:",events);
}

main().catch(error=>{
  console.error(error);
  process.exitCode = 1;
});
