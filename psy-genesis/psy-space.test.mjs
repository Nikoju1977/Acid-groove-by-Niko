import test from 'node:test';
import assert from 'node:assert/strict';
import {createPsySpace} from './psy-space.mjs';
test('spatial processor preserves mono and exact bypass',()=>{
 for(const sr of [16000,44100,48000])for(const amount of [0,.5,1])for(const width of [0,.65,1]){
  const p=createPsySpace(sr,{amount,width});let dry=0,wet=0;
  for(let i=0;i<sr/2;i++){const t=i/sr,m=.15*Math.sin(2*Math.PI*440*t),s=.1*Math.sin(2*Math.PI*65*t),l=m+s,r=m-s;p.run(l,r);assert.ok(Number.isFinite(p.l)&&Number.isFinite(p.r));assert.ok(Math.abs((p.l+p.r)/2-m)<1e-12);if(!amount){assert.equal(p.l,l);assert.equal(p.r,r);}if(i>sr/4){dry+=s*s;wet+=((p.l-p.r)/2)**2;}}
  if(amount===1)assert.ok(wet<dry*.2);
 }
});
