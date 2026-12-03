'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sandbox=vm.createContext({Blob,self:{}});
vm.runInContext(fs.readFileSync(require.resolve('../machine-dsp.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(require.resolve('../track-worker.js'),'utf8'),sandbox);
const run=source=>vm.runInContext(source,sandbox,{timeout:40000});
test('le groove n’entre que dans les deux drops ou le break, avec un nouveau départ de boucle',()=>{
 const y=run(`(()=>{
  const sr=8000,opts={style:'Acidcore',bpm:175,seconds:10,seed:123,exactDuration:true,masterpiece:false};
  const pcm=new Int16Array(2*Math.ceil(44100*240/opts.bpm)).fill(15000), preset={bpm:175,bars:1,pcm,level:45};
  const dry=makeEngine(opts,sr), q=dry.q, ref=dry.block(dry.total,true)[0], result={};
  for(const placement of ['all','drops','breaks']){
   const e=makeEngine({...opts,padLoop:{...preset,placement}},sr), data=e.block(e.total,true)[0];
   const windows=patchWindows(placement,q,sr,e.total);
   let inside=0,outside=0,rim=0;
   for(let j=0;j<data.length;j++){
    const d=Math.abs(data[j]-ref[j]);const w=windows?.find(w=>j>=w.first&&j<w.last);
    if(!windows||w)inside+=d;else outside+=d;
    if(w&&(j===w.first||j===w.last-1))rim+=d;
   }
   result[placement]={inside,outside,rim,names:windows?.map(w=>w.name).join(',')??'all'};
  }
  return result;
 })()`);
 assert.equal(y.drops.names,'Drop I,Drop II');assert.equal(y.breaks.names,'Break');
 for(const k of ['all','drops','breaks']){assert(y[k].inside>100);assert.equal(y[k].outside,0);assert.equal(y[k].rim,0);}
});
test('la préécoute A/B rend exactement la même portion du Break',async()=>{
 const p=run(`(()=>{
  const bpm=175,pcm=new Int16Array(2*Math.ceil(44100*240/bpm)).fill(10000);
  return approvalPreview({style:'Acidcore',bpm,seconds:10,seed:7,exactDuration:true,masterpiece:false,
    padLoop:{bpm,bars:1,pcm,level:45,placement:'breaks'}},8000);
 })()`);
 assert.equal(p.section,'Break');assert(p.offset>0);assert(p.seconds>0&&p.seconds<10);
 const wet=Buffer.from(await p.blob.arrayBuffer()), dry=Buffer.from(await p.dryBlob.arrayBuffer());
 assert.equal(wet.readUInt32LE(40),dry.readUInt32LE(40));assert(!dry.equals(wet));
});
