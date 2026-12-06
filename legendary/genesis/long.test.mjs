import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {allocateMix,mixer,wav24,RATE} from "./master.mjs";
import {compose,events} from "./score.mjs";
const require=createRequire(import.meta.url),long=require("./long-core.js");
test("continuous DSP has one instance, exact MIDI timing across chunks, bounded blocks, cleanup",async()=>{
 const mem=new ArrayBuffer(1048576),heap=new Uint8Array(mem);let next=16,pos=0,creates=0,destroys=0,frees=0;const actual=[],chunks=[];
 const api={HEAPU8:heap,_malloc(n){const p=next;next+=Math.ceil(n/8)*8;return p},_free(){frees++},_gmr_create(){creates++;return 1},_gmr_destroy(){destroys++},_gmr_load_rom(){return 0},_gmr_is_valid(){return 1},_gmr_get_samplerate(){return 32000},_gmr_process(i,a,out,n,mp,len){if(len)actual.push([pos,[...heap.slice(mp,mp+len)]]);new Float32Array(mem,out,n*2).fill(.25);pos+=n;return 0}};
 const ev=[{tick:0,bytes:[144,60,90]},{tick:480,bytes:[128,60,0]},{tick:960,bytes:[144,64,80]},{tick:1440,bytes:[128,64,0]}];
 const r=await long.render(api,new Uint8Array([1]),{machine:"osirus",bpm:120,bars:1,events:ev},async d=>{assert.equal(d.start,chunks.reduce((s,n)=>s+n,0));assert.ok(d.chunk.length<=32768);chunks.push(d.chunk.length/2)});
 assert.equal(r.total,128000);assert.equal(pos,r.total);assert.equal(creates,1);assert.equal(destroys,1);assert.equal(frees,3);assert.deepEqual(actual.map(e=>e[0]),[0,16000,32000,48000]);
});
test("streaming resampling matches continuous interpolation at chunk boundaries",()=>{
 for(const sr of [32000,44100,48000,96000]){
  const n=sr*4+1,target=allocateMix(120,1),m=mixer(target,{gain:.5});let pos=0;
  while(pos<n){const frames=Math.min(1377,n-pos),chunk=new Float32Array(frames*2);for(let i=0;i<frames;i++){chunk[2*i]=Math.sin((pos+i)*.001);chunk[2*i+1]=Math.cos((pos+i)*.001)}m.add({start:pos,sr,total:n,chunk});pos+=frames}m.finish();
  for(let i=0;i<target.length/2;i+=173){const p=i*sr/RATE,k=Math.floor(p),f=p-k;assert.ok(Math.abs(target[i*2]-.5*(Math.sin(k*.001)*(1-f)+Math.sin((k+1)*.001)*f))<1e-6)}
 }
});
test("24-bit WAV stereo header, payload, headroom and rejection",async()=>{
 const pcm=Float32Array.from({length:4000},(_,i)=>.2*Math.sin(i/17)),r=wav24(pcm),bytes=await r.blob.arrayBuffer(),v=new DataView(bytes);
 assert.equal(v.getUint32(0),0x52494646);assert.equal(v.getUint32(4,true),bytes.byteLength-8);assert.equal(v.getUint16(22,true),2);assert.equal(v.getUint16(34,true),24);assert.equal(v.getUint32(24,true),44100);assert.equal(v.getUint32(40,true),pcm.length*3);assert.equal(bytes.byteLength,44+pcm.length*3);
 let peak=0;for(let i=44;i<bytes.byteLength;i+=3){let x=v.getUint8(i)|(v.getUint8(i+1)<<8)|(v.getUint8(i+2)<<16);if(x&0x800000)x-=0x1000000;peak=Math.max(peak,Math.abs(x)/8388607)}assert.ok(peak>.88&&peak<=.891);
 assert.throws(()=>wav24(new Float32Array(2)));assert.throws(()=>allocateMix(150,300));
});
test("all nine genres fit seven-minute render bounds and reject corrupt schedules",()=>{
 for(const style of ["acidcore","industrial","psytrance","ebm","afro","melodic","dnb","ambient","hardtechno"]){const s=compose({style});for(const t of s.tracks)assert.doesNotThrow(()=>long.validate({machine:t.machine,bpm:s.bpm,bars:s.bars,events:events(t.notes)}))}
 assert.throws(()=>long.validate({machine:"osirus",bpm:120,bars:300,events:[{tick:0,bytes:[144,60,90]}]}));
 assert.throws(()=>long.validate({machine:"osirus",bpm:120,bars:1,events:[{tick:480,bytes:[144,60,90]},{tick:0,bytes:[128,60,0]}]}));
});
test("incomplete or out-of-order audio stream is rejected",()=>{const m=mixer(allocateMix(120,1));assert.throws(()=>m.add({start:1,sr:44100,total:4,chunk:new Float32Array(4)}));m.add({start:0,sr:44100,total:4,chunk:new Float32Array(4)});assert.throws(()=>m.finish());});
