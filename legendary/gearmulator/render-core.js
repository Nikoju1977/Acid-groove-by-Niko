/* NIKO offline bridge for the Gearmulator GPL-3.0 C API; SPDX-License-Identifier: GPL-3.0-only */
(function(root){
"use strict";
const ids=Object.freeze({osirus:0,ostirus:1,vavra:2,xenia:3,je8086:4,nodalred2x:5});
function settings(o){
 if(!Object.hasOwn(ids,o.machine)||!Number.isInteger(o.bpm)||o.bpm<60||o.bpm>220||!Number.isInteger(o.bars)||o.bars<1||o.bars>4||!Array.isArray(o.notes)||o.notes.length<1||o.notes.length>32||o.notes.some(n=>!Number.isInteger(n)||n<0||n>127))throw Error("Réglages invalides");
 if(o.events!==undefined){const end=o.bars*1920;if(!Array.isArray(o.events)||!o.events.length||o.events.length>4096||o.events.some(e=>!Number.isInteger(e.tick)||e.tick<0||e.tick>end||!Array.isArray(e.bytes)||e.bytes.length!==3||![128,144].includes(e.bytes[0])||e.bytes.slice(1).some(b=>!Number.isInteger(b)||b<0||b>127)))throw Error("Séquence polyphonique invalide");}
 return o;
}
function render(api,rom,o,progress=()=>{}){
 settings(o);if(!(rom instanceof Uint8Array)||!rom.length||rom.length>32*1024**2)throw Error("ROM invalide");
 const ptrs=[];let inst=0;
 function alloc(n){const p=api._malloc(n);if(!p)throw Error("Mémoire insuffisante");ptrs.push(p);return p}
 try{
 inst=api._gmr_create(ids[o.machine],44100);if(!inst)throw Error("Création impossible");
 const rp=alloc(rom.length);api.HEAPU8.set(rom,rp);
 if(api._gmr_load_rom(inst,rp,rom.length)!==0||!api._gmr_is_valid(inst))throw Error("ROM refusée par le moteur");
 const rate=api._gmr_get_samplerate(inst);if(!Number.isFinite(rate)||rate<8000||rate>192000)throw Error("Fréquence moteur invalide");
 const sr=Math.round(rate),block=128,out=alloc(block*8),mp=alloc(o.events?o.events.length*3:6);
 const step=sr*30/o.bpm,steps=o.bars*8,body=Math.round(steps*step),total=body+sr*2;
 const pcm=new Float32Array(total*2),events=[];
 if(o.events){for(const e of o.events)events.push([Math.round(e.tick*sr*60/(o.bpm*480)),e.bytes]);events.sort((a,b)=>a[0]-b[0]||a[1][0]-b[1][0]);}else for(let i=0;i<steps;i++){const note=o.notes[i%o.notes.length];events.push([Math.round(i*step),[144,note,100]],[Math.round((i+.75)*step),[128,note,0]])}
 let e=0,peak=0,energy=0;
 for(let pos=0;pos<total;){
  let bytes=[];while(e<events.length&&events[e][0]===pos){bytes.push(...events[e++][1])}
  const n=Math.min(block,total-pos,e<events.length?events[e][0]-pos:total-pos);
  if(n<=0)throw Error("Horloge MIDI invalide");
  api.HEAPU8.set(bytes,mp);
  // Raw MIDI is mandatory: the pinned C API clears its queued note events at entry.
  if(api._gmr_process(inst,0,out,n,mp,bytes.length,0,0,0)!==0)throw Error("Erreur DSP");
  const samples=new Float32Array(api.HEAPU8.buffer,out,n*2);
  for(let i=0;i<samples.length;i++){const x=samples[i];if(!Number.isFinite(x))throw Error("Signal non fini");pcm[pos*2+i]=x;peak=Math.max(peak,Math.abs(x));energy+=x*x}
  pos+=n;if(pos%8192<block)progress(pos/total);
 }
 if(peak<1e-6)throw Error("Sortie silencieuse : vérifier la ROM et le preset");
 const rms=Math.sqrt(energy/pcm.length);
 return {pcm,sr,peak,rms};
 }finally{try{if(inst)api._gmr_destroy(inst)}finally{for(const p of ptrs.reverse())api._free(p)}}
}
function wav({pcm,sr,peak}){const b=new ArrayBuffer(44+pcm.length*2),v=new DataView(b);const s=(p,t)=>{for(let i=0;i<t.length;i++)v.setUint8(p+i,t.charCodeAt(i))};s(0,"RIFF");v.setUint32(4,b.byteLength-8,true);s(8,"WAVE");s(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);s(36,"data");v.setUint32(40,pcm.length*2,true);const gain=Math.min(1,.95/peak);for(let i=0;i<pcm.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,pcm[i]*gain))*32767),true);return b}
const bridge={ids,settings,render,wav};if(typeof module!=="undefined")module.exports=bridge;else root.NikoGmr=bridge;
})(globalThis);
