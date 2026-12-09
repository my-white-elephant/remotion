import {readFileSync} from "node:fs";

export class AudioManifestParser {
  private static entries:Record<string,{duration:number}>={};
  static {
    const data=JSON.parse(readFileSync("public/auto_generated/audio/manifest.json","utf8"));
    if(!data.entries||typeof data.entries!=="object") throw new Error("Invalid audio manifest");
    this.entries=data.entries;
  }
  static getDuration(id:string):number {
    const entry=this.entries[id];
    if(!entry) throw new Error(`Audio not found: ${id}`);
    return entry.duration;
  }
}
