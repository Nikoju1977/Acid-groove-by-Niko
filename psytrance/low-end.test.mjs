import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {planSet} from './director.mjs';
const ctx=vm.createContext({Blob,self:{postMessage(){}}});
for(const p of ['machine-dsp.js','singularity-elite.js','track-worker.js'])vm.runInContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),ctx);
const evalCode=s=>vm.runInContext(s,ctx,{timeout:60000});
test('slot envelopes stop smoothly before the next sixteenth',()=>{
 for(const bpm of [137,145,152,160,185,195,220]){
 ctx.bpm=bpm;const result=evalCode('(()=>{const w=psySlotWindows(bpm);return [w.kickEnd<w.slot,w.bassEnd<w.slot,psySlotEnvelope(w.kickStart,w.kickStart,w.kickEnd),psySlotEnvelope(w.kickEnd,w.kickStart,w.kickEnd),psySlotEnvelope((w.kickStart+w.kickEnd)/2,w.kickStart,w.kickEnd)]})()');
 assert.equal(result[0],true);assert.equal(result[1],true);assert.equal(result[2],1);assert.equal(result[3],0);assert.ok(Math.abs(result[4]-.5)<1e-12);
 }
});
test('director maps modes and 420-second duration to existing worker',()=>{
 for(const style of ['Goa Trance','Full On Psy','Progressive Psy','Forest Psy','Dark Psy','Hi-Tech Psy','Psycore']){
 ctx.opts=planSet({style,count:1}).tracks[0].opts;
 const p=evalCode('plan(opts)');assert.equal(p.style,style);assert.equal(p.seconds,420);assert.equal(p.scaleName,ctx.opts.scale);assert.equal(ctx.opts.psyLowEnd,true);
 }
});
test('opt-in guard produces reproducible finite non-silent stereo and leaves non-psy style alone',()=>{
 const sample=opts=>{ctx.opts=opts;return Array.from(evalCode('makeEngine(opts,16000).block(32000,true)[0]'));};
 const o={...planSet({count:1}).tracks[0].opts,seconds:10,stem:'kick'};
 const a=sample(o);assert.ok(a.every(Number.isFinite));assert.ok(a.some(x=>Math.abs(x)>.001));assert.deepEqual(a,sample(o));assert.notDeepEqual(a,sample({...o,psyLowEnd:false}));
 const techno={...o,style:'Acid Techno'};assert.deepEqual(sample(techno),sample({...techno,psyLowEnd:false}));
});
