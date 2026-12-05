import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {compose,midi,preview,events,MACHINES,STYLES,BAR} from "./score.mjs";
import {mixStems,decodeWav} from "./mix.mjs";
const require=createRequire(import.meta.url),bridge=require("../gearmulator/render-core.js"),patch=require("../../audio-patch.js");
test("all nine genres, reproducible score, valid complete timeline and MIDI format 1",()=>{
 for(const style of Object.keys(STYLES)){
 const a=compose({style}),b=compose({style});assert.deepEqual(a,b);assert.equal(a.tracks.length,6);assert.ok(Math.abs(a.durationSeconds-420)<=2);assert.equal(a.sections.at(-1).end,a.bars);
 for(const t of a.tracks){const active=new Set();assert.ok(t.notes.length);for(const n of t.notes){assert.ok(n.tick>=0&&n.tick+n.duration<=a.bars*BAR&&n.note>=0&&n.note<=127&&n.velocity>0&&n.velocity<=127)}
 for(const e of events(t.notes,t.channel)){const n=e.bytes[1];if((e.bytes[0]&240)===144){assert.ok(!active.has(n));active.add(n)}else{assert.ok(active.delete(n));}}assert.equal(active.size,0);}
 const bytes=midi(a),v=new DataView(bytes.buffer);assert.equal(v.getUint32(0),0x4d546864);assert.equal(v.getUint16(8),1);assert.equal(v.getUint16(10),7);let at=14;for(let i=0;i<7;i++){assert.equal(v.getUint32(at),0x4d54726b);const size=v.getUint32(at+4);assert.deepEqual([...bytes.slice(at+8+size-3,at+8+size)],[255,47,0]);at+=8+size}assert.equal(at,bytes.length);
 }
});
test("four-bar preview has polyphony and exact event limits; invalid settings rejected",()=>{const p=preview(compose());assert.equal(p.length,6);const chord=p.find(t=>t.role==="pad");assert.ok(chord.notes.filter(n=>n.tick===0).length>=3);for(const t of p)assert.doesNotThrow(()=>bridge.settings({machine:t.machine,bpm:150,bars:4,notes:[60],events:events(t.notes)}));assert.throws(()=>compose({machines:[]}));assert.throws(()=>compose({seed:-1}));assert.throws(()=>compose({machines:[MACHINES[0],MACHINES[0]]}));assert.throws(()=>bridge.settings({machine:"osirus",bpm:150,bars:4,notes:[60],events:[{tick:7681,bytes:[144,60,90]}]}));});
test("mock C ABI receives simultaneous MIDI chords at exact sample offsets, not a real ROM test",()=>{
 const mem=new ArrayBuffer(1048576),heap=new Uint8Array(mem);let next=16,pos=0;const actual=[];const api={HEAPU8:heap,_malloc(n){const p=next;next+=Math.ceil(n/8)*8;return p},_free(){},_gmr_create(){return 1},_gmr_destroy(){},_gmr_load_rom(){return 0},_gmr_is_valid(){return 1},_gmr_get_samplerate(){return 44100},_gmr_process(i,a,out,n,mp,len){if(len)actual.push([pos,[...heap.slice(mp,mp+len)]]);new Float32Array(mem,out,n*2).fill(.1);pos+=n;return 0}};
 const ev=[{tick:0,bytes:[144,60,90]},{tick:0,bytes:[144,64,90]},{tick:480,bytes:[128,60,0]},{tick:480,bytes:[128,64,0]}];bridge.render(api,new Uint8Array([1]),{machine:"osirus",bpm:120,bars:1,notes:[60],events:ev});
 assert.deepEqual(actual,[[0,[144,60,90,144,64,90]],[22050,[128,60,0,128,64,0]]]);
});
test("mix two sample rates, exact 44.1 kHz loop and real existing patch contract",async()=>{
 const stems=[32000,48000].map(sr=>{const pcm=Float32Array.from({length:sr*10*2},(_,i)=>.2*Math.sin(i/17));return {bytes:bridge.wav({pcm,sr,peak:.2}),gain:.8,pan:0}});
 const m=mixStems(stems,120,4),bytes=bridge.wav(m);assert.equal(m.pcm.length,44100*8*2);assert.ok(m.peak<=.95);assert.equal(decodeWav(bytes).rate,44100);const rec={direction:"toGroove",name:"GENESIS",bpm:120,bars:4,audio:new Blob([bytes],{type:"audio/wav"})};assert.ok(patch.valid(rec));assert.equal((await patch.readLoop(rec)).pcm.length,m.pcm.length);assert.throws(()=>mixStems([],120,4));
});

test("ROM preflight rejects audio and malformed JE8086 before native load",()=>{
 const mp3={name:"niko-cinema.mp3",type:"audio/mpeg",size:524288};
 assert.throws(()=>bridge.romFile(mp3,"je8086"),/son, pas une ROM/);
 assert.throws(()=>bridge.romBytes(new Uint8Array([73,68,51,0]),"je8086"),/son, pas une ROM/);
 assert.throws(()=>bridge.romBytes(new Uint8Array(524288),"je8086"),/signature/);
 assert.throws(()=>bridge.romFile({name:"x.bin",size:123},"je8086"),/512 Kio/);
 assert.doesNotThrow(()=>bridge.romFile({name:"firmware.bin",size:524288},"je8086"));
 assert.doesNotThrow(()=>bridge.romFile({name:"firmware.rom",size:917504},"je8086"));
 assert.match(bridge.romError(Error("memory access out of bounds")),/interrompu/);
});
