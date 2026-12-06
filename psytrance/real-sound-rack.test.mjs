import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {planSet} from './director.mjs';
const ctx=vm.createContext({Blob,self:{postMessage(){}}});
for(const p of ['machine-dsp.js','singularity-elite.js','track-worker.js'])vm.runInContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),ctx);
const ev=s=>vm.runInContext(s,ctx,{timeout:60000});
ev("globalThis.sourceHit=Float32Array.from({length:2400},(_,i)=>.65*Math.sin(i*2*Math.PI*62/24000)*Math.exp(-i/600));globalThis.rack={kick:{roots:[{note:60,data:sourceHit}]}};");
test('imported one shot has correct rate, fades, finite signal, deterministic variant and rejects bad data',()=>{
 const x=Array.from(ev("psyImportedHit(rack.kick,48000,0)"));
 assert.equal(x.length,4800);assert.equal(x[0],0);assert.equal(x.at(-1),0);
 assert.ok(x.every(Number.isFinite)&&x.some(v=>Math.abs(v)>.1));
 assert.deepEqual(x,Array.from(ev("psyImportedHit(rack.kick,48000,3)")));
 assert.throws(()=>ev("psyImportedHit({roots:[{data:Float32Array.of(0,NaN)}]},24000,0)"),/invalide/);
});
test('imported kick replaces kick designer but leaves hats unchanged',()=>{
 const get=imported=>{ctx.useImport=imported;return ev("drumBank(16000,1977,'psy',KITS.psy,'Psy Precision',145,41,lowSettings({}),null,null,{preset:'dry'},null,useImport?rack:null)");};
 const a=get(false),b=get(true);
 assert.notDeepEqual(Array.from(a.kick[0]),Array.from(b.kick[0]));
 assert.deepEqual(Array.from(b.kick[0]),Array.from(ev("psyImportedHit(rack.kick,16000,0)")));
 assert.deepEqual(Array.from(a.hat[0]),Array.from(b.hat[0]));
});
test('worker routes real kick only when opted in for psytrance',()=>{
 ctx.opts={...planSet({count:1}).tracks[0].opts,seconds:10,stem:'kick'};
 const run=(style,enabled)=>{ctx.style=style;ctx.enabled=enabled;return Array.from(ev("makeEngine({...opts,style,psySampleOnly:enabled,machineSamples:rack},16000).block(64000,true)[0]"));};
 const a=run('Full On Psy',false),b=run('Full On Psy',true);
 assert.ok(b.every(Number.isFinite)&&b.some(x=>Math.abs(x)>.001));
 assert.notDeepEqual(a,b);assert.deepEqual(b,run('Full On Psy',true));
 assert.deepEqual(run('Acid Techno',false),run('Acid Techno',true));
});
