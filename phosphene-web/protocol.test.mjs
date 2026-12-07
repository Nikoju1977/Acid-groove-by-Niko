import test from "node:test";
import assert from "node:assert/strict";
import {makeArgs,checkWav,styles} from "./protocol.mjs";
const cfg={style:"Full-On",seconds:24,seed:2026,bpm:145};
test("five styles; same settings, same arguments",()=>{
  for(const style of styles) assert.deepEqual(makeArgs({...cfg,style}),makeArgs({...cfg,style}));
  assert.ok(makeArgs(cfg).includes("compose.style=Full-On"));
  assert.ok(makeArgs({...cfg,seconds:420}).includes("420"));
});
test("rejects malformed or oversized inputs",()=>{
  for(const change of [{seconds:421},{seed:-1},{bpm:NaN},{style:"other"},{rate:1},{seconds:Infinity}])
    assert.throws(()=>makeArgs({...cfg,...change}));
});
test("rejects invalid WAV",()=>{
  assert.throws(()=>checkWav(new Uint8Array(44)));
});
test("accepts minimal PCM24 stereo and rejects truncation",()=>{
  const b=new Uint8Array(50),v=new DataView(b.buffer);
  const tag=(i,s)=>b.set(new TextEncoder().encode(s),i);
  tag(0,"RIFF");v.setUint32(4,42,true);tag(8,"WAVE");tag(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,44100,true);
  v.setUint32(28,264600,true);v.setUint16(32,6,true);v.setUint16(34,24,true);
  tag(36,"data");v.setUint32(40,6,true);
  checkWav(b);assert.throws(()=>checkWav(b.subarray(0,49)));
});
