// SPDX-License-Identifier: AGPL-3.0-or-later
// Studio Niko Design: isolated frontend for the original Phosphene CLI.
import {makeArgs, checkWav} from "./protocol.mjs";
self.onmessage = async ({data}) => {
  try {
    const args = makeArgs(data);
    self.postMessage({type:"status", message:"Chargement du moteur Phosphene…"});
    const {default: createModule} = await import("./generated/phos-render.mjs");
    const logs = [];
    const module = await createModule({
      noInitialRun: true,
      locateFile: name => new URL("./generated/" + name, import.meta.url).href,
      print: s => logs.push(String(s)),
      printErr: s => logs.push(String(s))
    });
    self.postMessage({type:"status", message:"Rendu audio local en cours…"});
    let exit;
    try { exit = module.callMain(args); }
    catch (e) { if (typeof e?.status !== "number" || e.status !== 0) throw e; }
    if (typeof exit === "number" && exit !== 0) throw new Error("Renderer: " + exit);
    const bytes = module.FS.readFile("/output.wav");
    checkWav(bytes, {rate: data.rate ?? 44100, seconds: data.seconds});
    const copy = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : bytes.slice().buffer;
    self.postMessage({type:"done", wav:copy, log:logs.slice(-20).join("\n")}, [copy]);
  } catch(e) {
    self.postMessage({type:"error", message:String(e?.message || e)});
  }
};
