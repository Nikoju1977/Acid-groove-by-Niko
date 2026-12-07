// SPDX-License-Identifier: AGPL-3.0-or-later
// Real original C++ renderer, not a mock. Run after a successful local build.
import {fileURLToPath} from "node:url";
import {writeFileSync} from "node:fs";
import {makeArgs, checkWav} from "./protocol.mjs";
const {default:createModule}=await import("./generated/phos-render.mjs");
const module=await createModule({
  noInitialRun:true,
  locateFile:name=>fileURLToPath(new URL("./generated/"+name,import.meta.url)),
  print:console.log, printErr:console.error
});
const config={style:"Full-On",seconds:10,seed:2026,bpm:145,rate:44100};
let exit;
try {exit=module.callMain(makeArgs(config));}
catch(e){if(e?.status!==0)throw e;}
if(typeof exit==="number"&&exit!==0)throw Error("Renderer exit "+exit);
const bytes=module.FS.readFile("/output.wav");
const info=checkWav(bytes,config);
writeFileSync(new URL("./generated/smoke-fullon.wav",import.meta.url),bytes);
console.log("REAL PHOSPHENE WASM AUDIO: PASS",info);
