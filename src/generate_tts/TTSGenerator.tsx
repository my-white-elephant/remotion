import "dotenv/config";
import {createHash,randomUUID} from "node:crypto";
import {access,mkdir,readFile,rename,unlink,writeFile} from "node:fs/promises";
import path from "node:path";
import {characters} from "../../public/character/config";

type Dialogue=[id:string,character:string,text:string];
type Subtitle={id:string;dialogueId:string;text:string;start:number;end:number};
type SubtitleSegment={text:string;start:number;end:number};
type Alignment={characters:string[];character_start_times_seconds:number[];character_end_times_seconds:number[]};
type ElevenLabsResponse={audio_base64:string;alignment?:Alignment;normalized_alignment?:Alignment};
type ManifestEntry={character:string;text:string;hash:string;audio:string;duration:number;subtitles:SubtitleSegment[]};
type Manifest={entries:Record<string,ManifestEntry>};
type ProcessResult={generated:number;reused:number;removed:number};

export class TTSGenerator {
  static async generate(filePath:string):Promise<ProcessResult> {
    const apiKey=process.env.ELEVENLABS_API_KEY;
    if(!apiKey) throw new Error("Missing ELEVENLABS_API_KEY");
    const absolutePath=path.resolve(filePath);
    const scriptDir=path.dirname(absolutePath);
    const audioDir = path.join(scriptDir,"auto_generated","audio");
    const manifestPath=path.join(audioDir,"manifest.json");
    const subtitlesPath=path.join(audioDir,"subtitles.json");
    const content=await readFile(absolutePath,"utf8");
    const dialogues=this.parseDialogues(content);
    await mkdir(audioDir,{recursive:true});
    const oldManifest=await this.readManifest(manifestPath);
    const newEntries:Record<string,ManifestEntry>={};
    const subtitles:Subtitle[]=[];
    const usedIds=new Set<string>();
    let generated=0;
    let reused=0;
    for(const [id,character,text] of dialogues) {
      const hash=this.createHash(character,text);
      usedIds.add(id);
      const audioFile=`${id}.mp3`;
      const audioPath=path.join(audioDir,audioFile);
      const oldEntry=oldManifest.entries[id];
      let entry:ManifestEntry;
      if(oldEntry&&oldEntry.hash===hash&&oldEntry.character===character&&oldEntry.text===text&&oldEntry.audio===audioFile&&Number.isFinite(oldEntry.duration)&&oldEntry.duration>0&&Array.isArray(oldEntry.subtitles)&&await this.fileExists(audioPath)) {
        entry=oldEntry;
        reused++;
      } else {
        const voiceId=characters[character].voiceId;
        if(!voiceId) throw new Error(`Voice ID not found for ${character}`);
        const result=await this.generateAudio(apiKey,voiceId,text);
        entry={character,text,hash,audio:audioFile,duration:result.duration,subtitles:result.subtitles};
        await this.writeFileAtomically(audioPath,Buffer.from(result.audioBase64,"base64"));
        generated++;
      }
      newEntries[id]=entry;
      entry.subtitles.forEach((segment,index)=>{
        subtitles.push({
          id:`${id}_${String(index+1).padStart(3,"0")}`,
          dialogueId:id,
          text:segment.text,
          start:segment.start,
          end:segment.end
        });
      });
    }
    await this.writeJsonAtomically(subtitlesPath,subtitles);
    await this.writeJsonAtomically(manifestPath,{entries:newEntries});
    const removedEntries=Object.entries(oldManifest.entries).filter(([id])=>!usedIds.has(id));
    for(const [,entry] of removedEntries) {
      const audioPath=path.join(audioDir,entry.audio);
      if(path.dirname(audioPath)===audioDir&&await this.fileExists(audioPath)) await unlink(audioPath);
    }
    return {generated,reused,removed:removedEntries.length};
  }

  private static parseDialogues(content:string):Dialogue[] {
    let data:unknown;
    try {
      data=JSON.parse(content);
    } catch(error) {
      throw new Error(`Invalid JSON: ${error instanceof Error?error.message:String(error)}`);
    }
    if(!Array.isArray(data)) throw new Error("Invalid dialogue format: expected an array");
    const dialogues:Dialogue[]=[];
    const ids=new Set<string>();
    for(let i=0;i<data.length;i++) {
      const item=data[i];
      if(!Array.isArray(item)||item.length!==3) {
        throw new Error(`Invalid dialogue at index ${i}: expected [id, character, text]`);
      }
      const [id,character,text]=item;
      if(typeof id!=="string"||!id.trim()) throw new Error(`Invalid dialogue ID at index ${i}`);
      if(!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error(`Invalid dialogue ID "${id}": only letters, numbers, "_" and "-" are allowed`);
      if(ids.has(id)) throw new Error(`Duplicate dialogue ID: ${id}`);
      if(typeof character!=="string"||!character.trim()) throw new Error(`Invalid character at dialogue ${id}`);
      if(typeof text!=="string"||!text.trim()) throw new Error(`Invalid text at dialogue ${id}`);
      try {
        const voiceId=characters[character].voiceId;
        if(!voiceId) throw new Error("Missing voice ID");
      } catch(error) {
        throw new Error(`Invalid character "${character}" in dialogue ${id}: ${error instanceof Error?error.message:String(error)}`);
      }
      ids.add(id);
      dialogues.push([id,character,text]);
    }
    return dialogues;
  }

  private static createHash(character:string,text:string):string {
    return createHash("sha256").update(JSON.stringify([character,text])).digest("hex");
  }

  private static async readManifest(filePath:string):Promise<Manifest> {
    try {
      const content=await readFile(filePath,"utf8");
      const data=JSON.parse(content) as Manifest;
      if(!data.entries||typeof data.entries!=="object"||Array.isArray(data.entries)) {
        throw new Error("Invalid manifest format");
      }
      return data;
    } catch(error) {
      if((error as NodeJS.ErrnoException).code==="ENOENT") return {entries:{}};
      throw error;
    }
  }

  private static async generateAudio(apiKey:string,voiceId:string,text:string):Promise<{audioBase64:string;duration:number;subtitles:SubtitleSegment[]}> {
    const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps`,{
      method:"POST",
      headers:{"xi-api-key":apiKey,"Content-Type":"application/json"},
      body:JSON.stringify({text,model_id:"eleven_multilingual_v2"})
    });
    if(!response.ok) throw new Error(`ElevenLabs API error ${response.status}: ${await response.text()}`);
    const data=await response.json() as ElevenLabsResponse;
    if(!data.audio_base64) throw new Error("ElevenLabs response has no audio data");
    const alignment=data.alignment??data.normalized_alignment;
    if(!alignment) throw new Error("ElevenLabs response has no alignment data");
    const endTimes=alignment.character_end_times_seconds;
    const duration=endTimes[endTimes.length-1];
    if(!Number.isFinite(duration)||duration<=0) throw new Error("Invalid audio duration");
    return {
      audioBase64:data.audio_base64,
      duration,
      subtitles:this.buildSubtitles(alignment)
    };
  }

  private static buildSubtitles(alignment:Alignment):SubtitleSegment[] {
    const {characters,character_start_times_seconds,character_end_times_seconds}=alignment;
    if(characters.length!==character_start_times_seconds.length||characters.length!==character_end_times_seconds.length||characters.length===0) {
      throw new Error("Invalid alignment data");
    }
    const result:SubtitleSegment[]=[];
    const punctuation=/[，。！？；：、,.!?;:]/;
    let text="";
    let start=0;
    let end=0;
    for(let i=0;i<characters.length;i++) {
      const char=characters[i];
      if(!text&&!char.trim()) continue;
      if(!text) start=character_start_times_seconds[i];
      text+=char;
      end=character_end_times_seconds[i];
      if(punctuation.test(char)||text.trim().length>=14) {
        const value=text.trim();
        if(value) result.push({text:value,start,end});
        text="";
      }
    }
    if(text.trim()) result.push({text:text.trim(),start,end});
    return result;
  }

  private static async fileExists(filePath:string):Promise<boolean> {
    try {
      await access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private static async writeFileAtomically(filePath:string,data:Buffer):Promise<void> {
    const tempPath=`${filePath}.${randomUUID()}.tmp`;
    await writeFile(tempPath,data);
    await rename(tempPath,filePath);
  }

  private static async writeJsonAtomically(filePath:string,data:unknown):Promise<void> {
    const tempPath=`${filePath}.${randomUUID()}.tmp`;
    await writeFile(tempPath,JSON.stringify(data,null,2),"utf8");
    await rename(tempPath,filePath);
  }
}
