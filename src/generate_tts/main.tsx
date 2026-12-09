import path from "node:path";
import {TTSGenerator} from "./TTSGenerator";

// 输入剧本所在目录
const filePath=path.resolve("public","tts.json");
TTSGenerator.generate(filePath).then(result=>{
  console.log("TTS generation completed:",result);
}).catch(error=>{
  console.error("TTS generation failed:",error);
  process.exit(1);
});
