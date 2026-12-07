import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnalogMotion} from './analog-motion.mjs';
import {patch,synthNote,renderLoop} from './genesis.mjs';
test('organic motion deterministic, bounded and exact bypass',()=>{
 for(const seed of [0,1977,4294967295])for(const amount of [0,.5,1])for(const phrase of [0,1,7]){
  const a=createAnalogMotion({seed,amount,phrase}),b=createAnalogMotion({seed,amount,phrase});
  const base=Float64Array.from([-.99,.99,0,0,0,0,0,0]);
  for(let i=0;i<100;i++){const x=a.at(i*.013,145,base),y=b.at(i*.013,145,base);assert.deepEqual(x,y);assert.ok(x.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));if(!amount)assert.deepEqual(x,base);}
 }
});
test('all eight families: analog mode changes voice, exact bypass',()=>{
 for(const index of [0,16,32,48,64,80,96,112])for(const hz of [55,220,1760])for(const decimation of ['legacy','fir']){
  const p=patch(index),o={sr:16000,hz,seconds:.12,oversample:2,decimation};
  const a=synthNote(p,o),b=synthNote(p,{...o,analogAmount:.8});
  assert.deepEqual(a,synthNote(p,{...o,analogAmount:0}));assert.notDeepEqual(a,b);assert.ok(b.every(Number.isFinite));assert.deepEqual(b,synthNote(p,{...o,analogAmount:.8}));
 }
});
test('organic leads preserve dry rhythm stems',()=>{
 const o={sr:16000,bars:4,index:17,decimation:'fir'},a=renderLoop(o),b=renderLoop({...o,analogAmount:.8});
 for(const k of ['kick','bass','hat'])assert.deepEqual(a.tracks[k],b.tracks[k]);assert.notDeepEqual(a.tracks.lead,b.tracks.lead);assert.ok(b.left.every(Number.isFinite));
});
