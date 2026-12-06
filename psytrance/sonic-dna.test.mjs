import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {planSet,styles,sonicDNA} from './director.mjs';
const ctx=vm.createContext({Blob,self:{postMessage(){}}});
for(const p of ['machine-dsp.js','singularity-elite.js','track-worker.js'])vm.runInContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),ctx);
const ev=s=>vm.runInContext(s,ctx,{timeout:120000});
test('all ten DNA families produce distinct deterministic bounded audio',()=>{
 const names=Array.from(ev('PSY_DNA_FAMILIES'));
 const sample=(family,offset=0,hz=330)=>{Object.assign(ctx,{dnaFamily:family,offset,hz});return Array.from(ev(`(()=>{const v=psyDNAVoice(16000,145,1977,{lead:dnaFamily,motion:85,color:65});return Float32Array.from({length:4096},(_,i)=>v.run(hz,i/16000,offset+i/16000,.8));})()`));};
 assert.equal(names.length,10);
 const signatures=names.map(n=>{const a=sample(n);assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.ok(a.some(x=>Math.abs(x)>.05));assert.deepEqual(a,sample(n));assert.notDeepEqual(a,sample(n,3));assert.ok(sample(n,0,5000).every(Number.isFinite));return JSON.stringify(a);});
 assert.equal(new Set(signatures).size,10);
});
test('all seven genres choose original DNA families',()=>{
 for(const style of Object.keys(styles)){const opts=planSet({style,count:1}).tracks[0].opts;assert.equal(opts.psyDNA.enabled,true);assert.equal(opts.psyDNA.lead,sonicDNA[style][0]);assert.notEqual(opts.psyDNA.lead,opts.psyDNA.counter);}
});
test('Sonic DNA does not alter kick and bass stems',()=>{
 const base={...planSet({count:1}).tracks[0].opts,seconds:10};
 const sample=(stem,enabled)=>{ctx.opts={...base,stem,psyDNA:{...base.psyDNA,enabled}};return Array.from(ev('makeEngine(opts,16000).block(64000,true)[0]'));};
 for(const stem of ['kick','bass']){const a=sample(stem,false);assert.ok(a.some(x=>Math.abs(x)>1e-6));assert.deepEqual(a,sample(stem,true));}
});
