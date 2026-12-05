/* SPDX-License-Identifier: GPL-3.0-only */
importScripts("./render-core.js");
self.onmessage=async({data})=>{
 try{
  const o=NikoGmr.settings(data.options),rom=new Uint8Array(data.rom);
  if(!rom.length||rom.length>32*1024**2)throw Error("ROM invalide");
  const base="./engines/"+o.machine+"_engine";
  self.postMessage({status:"Chargement du moteur compilé…"});
  importScripts(base+".js");
  const factory=self["create_"+o.machine+"_engine"];
  if(typeof factory!=="function")throw Error("Chargeur WASM absent");
  const api=await factory({locateFile:()=>new URL(base+".wasm",self.location.href).href,noInitialRun:true,noExitRuntime:true});
  self.postMessage({status:"Chargement ROM et rendu local…"});
  const result=NikoGmr.render(api,rom,o,p=>self.postMessage({progress:p}));
  const bytes=NikoGmr.wav(result);
  self.postMessage({done:true,bytes,sr:result.sr,peak:result.peak,rms:result.rms},[bytes]);
 }catch(e){self.postMessage({error:String(e.message||e)})}
};
