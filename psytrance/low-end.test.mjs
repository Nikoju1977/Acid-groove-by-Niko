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

test('psy motion voice is finite, reproducible, time-varying and sensitive to controls',()=>{
 const run=(motion,color,offset)=>{ctx.motion=motion;ctx.color=color;ctx.offset=offset;return Array.from(evalCode(`(()=>{const sr=16000,v=psyMotionVoice(sr,145,1977,{motion,color,mix:40});return Float32Array.from({length:3200},(_,i)=>v.run((i*440/sr)%1,440,i/sr,offset+i/sr,.8));})()`));};
 const a=run(85,75,0);assert.ok(a.every(Number.isFinite)&&a.some(x=>Math.abs(x)>.01)&&a.every(x=>Math.abs(x)<=1));assert.deepEqual(a,run(85,75,0));assert.notDeepEqual(a,run(15,20,0));assert.notDeepEqual(a,run(85,75,3));
});
test('director enables distinct sound and form profiles',()=>{
 const profiles=['Goa Trance','Full On Psy','Progressive Psy','Forest Psy','Dark Psy','Hi-Tech Psy','Psycore'].map(style=>planSet({style,count:1}).tracks[0].opts);
 assert.equal(new Set(profiles.map(o=>JSON.stringify(o.psyMotion))).size,7);
 for(const opts of profiles){assert.ok(opts.psyMotion.enabled&&opts.granular.enabled&&opts.clarity.enabled);ctx.opts=opts;assert.equal(evalCode('plan(opts).form'),opts.form);}
});

test('FM is deterministic, bounded and responds to amount and musical time',()=>{
 const run=(amount,offset,hz)=>{Object.assign(ctx,{amount,offset,hz});return Array.from(evalCode(`(()=>{const v=psyFMVoice(16000,145,1977,{amount,motion:90,mix:35});return Float32Array.from({length:3200},(_,i)=>v.run(hz,i/16000,offset+i/16000,.9));})()`));};
 const a=run(75,0,440);assert.ok(a.every(Number.isFinite)&&a.every(x=>Math.abs(x)<=1)&&a.some(x=>Math.abs(x)>.5));assert.deepEqual(a,run(75,0,440));assert.notDeepEqual(a,run(0,0,440));assert.notDeepEqual(a,run(75,3,440));assert.ok(run(100,0,6000).every(Number.isFinite));
});
test('lead replies stay in scale and vary with the phrase',()=>{
 const r=evalCode(`(()=>{const scale=[0,1,4,5,7,8,10],root=36;const notes=Array.from({length:8},(_,bar)=>scale.map(n=>psyReplyNote(root+24+n,root,scale,bar,15))).flat();return {valid:notes.every(n=>scale.includes(((n-root)%12+12)%12)),different:psyReplyNote(60,root,scale,0,7)!==psyReplyNote(60,root,scale,2,7)};})()`);
 assert.equal(r.valid,true);assert.equal(r.different,true);
 for(const opts of planSet().tracks.map(t=>t.opts)){assert.equal(opts.psyDialogue,true);assert.equal(opts.psyFM.enabled,true);}
});
