/* SPDX-License-Identifier: GPL-3.0-only */
(function(root){
"use strict";
const ids={osirus:0,ostirus:1,vavra:2,xenia:3,je8086:4,nodalred2x:5};
function validate(o){
 if(!Object.hasOwn(ids,o.machine)||!Number.isInteger(o.bpm)||o.bpm<60||o.bpm>220||!Number.isInteger(o.bars)||o.bars<1||o.bars*240/o.bpm>422||!Array.isArray(o.events)||!o.events.length||o.events.length>50000)throw Error("Rendu long invalide (7 minutes maximum)");
 let last=-1,simultaneous=0;
 for(const e of o.events){if(!Number.isInteger(e.tick)||e.tick<last||e.tick>o.bars*1920||e.tick<0||!Array.isArray(e.bytes)||e.bytes.length!==3||![128,144].includes(e.bytes[0])||e.bytes.slice(1).some(b=>!Number.isInteger(b)||b<0||b>127))throw Error("Événement MIDI invalide");simultaneous=e.tick===last?simultaneous+1:1;if(simultaneous>256)throw Error("Trop d’événements simultanés");last=e.tick;}
 return o;
}
async function render(api,rom,o,emit){
 validate(o);if(!(rom instanceof Uint8Array)||!rom.length||rom.length>32*1024**2)throw Error("ROM invalide");
 const ptrs=[];let inst=0;
 const alloc=n=>{const p=api._malloc(n);if(!p)throw Error("Mémoire DSP insuffisante");ptrs.push(p);return p};
 try{
 inst=api._gmr_create(ids[o.machine],44100);if(!inst)throw Error("Création impossible");
 const rp=alloc(rom.length);api.HEAPU8.set(rom,rp);
 if(api._gmr_load_rom(inst,rp,rom.length)!==0||!api._gmr_is_valid(inst))throw Error("ROM refusée");
 const sr=Math.round(api._gmr_get_samplerate(inst));if(!Number.isInteger(sr)||sr<8000||sr>192000)throw Error("Fréquence moteur invalide");
 const total=Math.ceil(o.bars*240*sr/o.bpm)+2*sr,output=alloc(128*8),mp=alloc(1536);
 const events=o.events.map(e=>({frame:Math.round(e.tick*sr*60/(o.bpm*480)),bytes:e.bytes}));let at=0,pos=0,peak=0;
 while(pos<total){
  const start=pos,count=Math.min(16384,total-pos),chunk=new Float32Array(count*2),end=pos+count;
  while(pos<end){
   const bytes=[];while(at<events.length&&events[at].frame===pos)bytes.push(...events[at++].bytes);
   if(bytes.length>1536)throw Error("Bloc MIDI trop dense");
   const n=Math.min(128,end-pos,at<events.length?events[at].frame-pos:end-pos);
   if(n<=0)throw Error("Horloge MIDI invalide");
   api.HEAPU8.set(bytes,mp);
   if(api._gmr_process(inst,0,output,n,mp,bytes.length,0,0,0)!==0)throw Error("Erreur DSP");
   const data=new Float32Array(api.HEAPU8.buffer,output,n*2);
   for(let i=0;i<data.length;i++){const x=data[i];if(!Number.isFinite(x))throw Error("Signal DSP non fini");peak=Math.max(peak,Math.abs(x));chunk[(pos-start)*2+i]=x}
   pos+=n;
  }
  await emit({start,sr,total,chunk});
 }
 if(peak<1e-6)throw Error("Piste silencieuse : vérifier le preset et la ROM");
 return {sr,total,peak};
 }finally{try{if(inst)api._gmr_destroy(inst)}finally{for(const p of ptrs.reverse())api._free(p)}}
}
const api={validate,render};if(typeof module!=="undefined")module.exports=api;else root.NikoGmrLong=api;
})(globalThis);
