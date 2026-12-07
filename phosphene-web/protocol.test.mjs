import test from "node:test";
import assert from "node:assert/strict";
import {makeArgs,checkWav,styles} from "./protocol.mjs";
const cfg={style:"Full-On",seconds:24,seed:2026,bpm:145};
function fixture(){
  // Upstream WavWriter layout: RIFF/WAVE, JUNK, fmt, data, optional trailing tags.
  const b=new Uint8Array(86),v=new DataView(b.buffer);
  const tag=(i,s)=>b.set(new TextEncoder().encode(s),i);
  tag(0,"RIFF");v.setUint32(4,78,true);tag(8,"WAVE");tag(12,"JUNK");v.setUint32(16,28,true);
  tag(48,"fmt ");v.setUint32(52,16,true);v.setUint16(56,1,true);v.setUint16(58,2,true);
  v.setUint32(60,44100,true);v.setUint32(64,264600,true);v.setUint16(68,6,true);v.setUint16(70,24,true);
  tag(72,"data");v.setUint32(76,6,true);b[80]=128;return b;
}
test("five styles and deterministic arguments",()=>{
  for(const style of styles) assert.deepEqual(makeArgs({...cfg,style}),makeArgs({...cfg,style}));
  assert.ok(makeArgs(cfg).includes("compose.style=Full-On"));
  assert.ok(makeArgs({...cfg,seconds:420}).includes("420"));
});
test("rejects malformed or oversized inputs",()=>{
  for(const change of [{seconds:421},{seed:-1},{bpm:NaN},{style:"other"},{rate:1},{seconds:Infinity}])
    assert.throws(()=>makeArgs({...cfg,...change}));
});
test("accepts upstream WAV chunk layout",()=>assert.deepEqual(checkWav(fixture()),{rate:44100,frames:1,seconds:1/44100}));
test("rejects truncated and invalid WAV",()=>{
  assert.throws(()=>checkWav(new Uint8Array(44)));
  assert.throws(()=>checkWav(fixture().subarray(0,85)));
});
test("rejects incorrect sample rate and duration",()=>{
  assert.throws(()=>checkWav(fixture(),{rate:48000}),/Fréquence/);
  assert.throws(()=>checkWav(fixture(),{seconds:24}),/Durée/);
});
test("rejects silent or malformed PCM",()=>{
  const silent=fixture();silent[80]=0;assert.throws(()=>checkWav(silent),/silencieux/);
  const broken=fixture();new DataView(broken.buffer).setUint16(68,4,true);assert.throws(()=>checkWav(broken),/PCM/);
});
