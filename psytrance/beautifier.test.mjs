import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {planSet} from './director.mjs';
const ctx=vm.createContext({Blob,self:{postMessage(){}}});
for(const p of ['machine-dsp.js','singularity-elite.js','track-worker.js'])vm.runInContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),ctx);
const evaluate=s=>vm.runInContext(s,ctx,{timeout:120000});
test('beautifier is deterministic, finite, audible and exactly bypassed at zero',()=>{
 const run=amount=>{ctx.amount=amount;return Array.from(evaluate(`(()=>{const v=psyBeautifier(16000,145,{amount,warmth:75,air:50,space:80,smoothness:75});return Float32Array.from({length:16000},(_,i)=>{const x=.22*Math.sin(2*Math.PI*880*i/16000)+.10*Math.sin(2*Math.PI*4200*i/16000);v.run(x,x,.7);return v.l;});})()`));};
 const dry=run(0),wet=run(80);assert.ok(wet.every(Number.isFinite)&&wet.some(x=>Math.abs(x)>.01));assert.deepEqual(wet,run(80));assert.notDeepEqual(wet,dry);assert.ok(wet.every(x=>Math.abs(x)<1));
});
test('kick and rolling bass stems remain sample identical with beautifier enabled',()=>{
 const base={...planSet({count:1}).tracks[0].opts,seconds:10};
 const sample=(stem,enabled)=>{ctx.opts={...base,stem,psyBeauty:{enabled,amount:80,space:80}};return Array.from(evaluate('makeEngine(opts,16000).block(64000,true)[0]'));};
 for(const stem of ['kick','bass']){const a=sample(stem,false);assert.ok(a.some(x=>Math.abs(x)>1e-6));assert.deepEqual(a,sample(stem,true));}
});
test('melodic signal changes with psy beautification and non-psy is unchanged',()=>{
 const base={...planSet({count:1}).tracks[0].opts,seconds:10,stem:'pads'};
 const sample=(style,enabled)=>{ctx.opts={...base,style,psyBeauty:{enabled,amount:100,space:90,warmth:85}};return Array.from(evaluate('makeEngine(opts,16000).block(64000,true)[0]'));};
 const dry=sample('Full On Psy',false),wet=sample('Full On Psy',true);assert.ok(wet.every(Number.isFinite));assert.notDeepEqual(wet,dry);assert.deepEqual(sample('Acid Techno',false),sample('Acid Techno',true));
});

test('Masterpiece X is deterministic, bounded and transparent at zero',()=>{
 const sample=amount=>{ctx.amount=amount;return Array.from(evaluate(`(()=>{const v=psyMasterpieceX(16000,145,{amount,richness:95,motion:95,depth:90});return Float32Array.from({length:16000},(_,i)=>{const x=.22*Math.sin(2*Math.PI*880*i/16000);v.run(x,x,.7);return v.l;});})()`));};
 const dry=sample(0),wet=sample(90);assert.ok(wet.every(x=>Number.isFinite(x)&&Math.abs(x)<1));assert.deepEqual(wet,sample(90));assert.notDeepEqual(wet,dry);
});
test('Masterpiece X search returns three ranked finite candidates',()=>{
 ctx.opts={...planSet({count:1}).tracks[0].opts,seconds:10,psyBeauty:{enabled:true,masterpiece:true,search:true,amount:65}};
 const r=evaluate('psyBeautySearch(opts)');assert.equal(r.results.length,3);assert.ok(r.results.every(x=>Number.isFinite(x.score)));assert.equal(r.settings.search,false);assert.equal(r.settings.masterpiece,true);assert.ok(r.results[0].score>=r.results[2].score);assert.ok(r.activeWindows.length>0,'Expected active musical windows');assert.ok(r.activeWindows.some(k=>k.endsWith('lead')),'Expected lead audition');assert.ok(r.activeWindows.every(k=>!k.startsWith('Intro')&&!k.startsWith('Outro')));
});
test('Masterpiece X leaves kick and bass stems identical',()=>{
 const base={...planSet({count:1}).tracks[0].opts,seconds:10};
 const sample=(stem,enabled)=>{ctx.opts={...base,stem,psyBeauty:{enabled,masterpiece:true,amount:85}};return Array.from(evaluate('makeEngine(opts,16000).block(64000,true)[0]'));};
 for(const stem of ['kick','bass'])assert.deepEqual(sample(stem,false),sample(stem,true));
});
