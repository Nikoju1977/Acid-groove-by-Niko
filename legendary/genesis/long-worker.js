/* SPDX-License-Identifier: GPL-3.0-only */
importScripts("./long-core.js");
let ack=null,running=false;
self.onmessage=async({data:d})=>{
 if(d.ack){if(ack){const resolve=ack;ack=null;resolve()}return}
 if(running)return;running=true;
 try{
 const o=NikoGmrLong.validate(d.options),rom=new Uint8Array(d.rom);
 if(!rom.length||rom.length>32*1024**2)throw Error("ROM invalide");
 const base="../gearmulator/engines/"+o.machine+"_engine";
 importScripts(base+".js");const factory=self["create_"+o.machine+"_engine"];if(typeof factory!=="function")throw Error("Chargeur WASM absent");
 const api=await factory({locateFile:()=>new URL(base+".wasm",self.location.href).href,noInitialRun:true,noExitRuntime:true});
 const result=await NikoGmrLong.render(api,rom,o,({chunk,...meta})=>new Promise(resolve=>{ack=resolve;self.postMessage({chunk,...meta},[chunk.buffer])}));
 self.postMessage({done:true,...result});
 }catch(e){self.postMessage({error:String(e.message||e)})}
};
