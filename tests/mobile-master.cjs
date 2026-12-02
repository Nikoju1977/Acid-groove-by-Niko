'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {renderMobile,wavLayout,settings,wavHeader}=require('../mobile-master-worker.js');

function fixture(seconds=14,silent=false){
 const rate=44100,frames=seconds*rate,a=Buffer.alloc(frames*6);
 if(!silent)for(let i=0;i<frames;i++){
  const t=i/rate,l=.62*Math.sin(2*Math.PI*62*t)+.18*Math.sin(2*Math.PI*3300*t);
  const r=.54*Math.sin(2*Math.PI*62*t)+.16*Math.sin(2*Math.PI*2500*t);
  a.writeIntLE(Math.round(l*8388607),i*6,3);a.writeIntLE(Math.round(r*8388607),i*6+3,3);
 }
 return new Blob([wavHeader(rate,frames),a],{type:'audio/wav'});
}
const bytes=async b=>Buffer.from(await b.arrayBuffer());
test('mobile chain preserves the original and uses full mix as mastering input',async()=>{
 const input=fixture(),original=await bytes(input), progress=[];
 const pv=await renderMobile(input,2,'warm mono dub',true,v=>progress.push(v));
 const mix=await renderMobile(input,2,'warm mono dub',false);
 const mid=await renderMobile(mix.blob,3,'club punch',false);
 const wrong=await renderMobile(input,3,'club punch',false);
 assert.equal(pv.qc.candidate.seconds,12);assert.equal(progress.at(-1),100);
 for(const step of [mix,mid])assert.deepEqual(await wavLayout(step.blob),await wavLayout(input));
 assert.deepEqual(await bytes(input),original);
 assert.notDeepEqual(await bytes(mix.blob),original);
 assert.notDeepEqual(await bytes(mid.blob),await bytes(mix.blob));
 assert.notDeepEqual(await bytes(mid.blob),await bytes(wrong.blob));
 assert(mid.qc.candidate.peak_db<=-.9999);
});
test('editable banks affect their own processor instead of just renaming files',async()=>{
 const src=fixture(1),hashes=[];
 const cases=[
  [2,['Warm dub','Bright wide','','Gritty tight mono','bright mono','warm wide']],
  [3,['club punch','dynamic soft','dark warm','dynamic bright','bright','club dark']]
 ];
 for(const [stage,prompts] of cases){
  hashes.length=0;
  for(const prompt of prompts){
   const out=await renderMobile(src,stage,prompt,false);
   const v=require('node:crypto').createHash('sha256').update(await bytes(out.blob)).digest('hex');
   hashes.push(v);
  }
  assert.equal(new Set(hashes).size,prompts.length);
 }
 const source=require('fs').readFileSync(require('path').join(__dirname,'../track-ui.js'),'utf8');
 const start=source.indexOf('const chainPresets='),end=source.indexOf('\nfor(const [id,presets]',start);
 const presets=require('vm').runInNewContext(source.slice(start,end)+';chainPresets');
 for(const [stage,key] of [[2,'acePrompt'],[3,'cppPrompt']]){
  assert.equal(presets[key].length,10);
  const outputs=[];
  for(const [,prompt] of presets[key]){
   const out=await renderMobile(src,stage,prompt,false);
   outputs.push(require('node:crypto').createHash('sha256').update(await bytes(out.blob)).digest('hex'));
  }
  assert.equal(new Set(outputs).size,10,'timbre or dynamics collide in stage '+stage);
 }
 assert.deepEqual(settings(2,'grave centré, brillance').tags,['brillance','grave centré']);
 assert.deepEqual(settings(3,'pas un mot-clé pris en charge').tags,[]);
});
test('invalid, truncated, unsupported or silent input produces no master',async()=>{
 const blob=fixture(1);
 for(const b of [new Blob(['not a wav']),blob.slice(0,blob.size-1),fixture(1,true)])await assert.rejects(renderMobile(b,2,'warm',false));
 await assert.rejects(renderMobile(blob,9,'warm',true));
});
