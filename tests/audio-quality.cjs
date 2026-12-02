'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),messages=[];
const context=vm.createContext({Blob,self:{postMessage:m=>messages.push(m)}});
vm.runInContext(fs.readFileSync(path.join(root,'track-worker.js'),'utf8'),context,{filename:'track-worker.js',timeout:10000});
const evaluate=source=>vm.runInContext(source,context,{timeout:60000});
const opts={style:'Acidcore',bpm:175,seconds:10,seed:12345,masterpiece:false};
test('worker advertises a nonempty style catalog and contiguous plans',()=>{
 context.self.onmessage({data:{type:'styles'}});
 const styles=messages.pop().styles;assert(styles.length>=28);
 for(const {name,bpm} of styles){
  context.opts={...opts,style:name,bpm};
  const p=evaluate('plan(opts)');
  assert(p.bars>=4);assert(Number.isFinite(p.seconds));
  assert.equal(p.sections[0].start,0);assert.equal(p.sections.at(-1).end,p.bars);
  for(let i=0;i<p.sections.length;i++){assert(p.sections[i].end>p.sections[i].start);if(i)assert.equal(p.sections[i-1].end,p.sections[i].start);}
 }
});
test('representative styles yield finite deterministic non-silent stereo PCM',()=>{
 for(const style of ['Acidcore','Hard Techno','Psytrance','Drum and Bass','EBM']){
  context.opts={...opts,style,masterpiece:true};
  const sample=()=>evaluate('makeEngine(opts, 22050).block(4096,true)');
  const a=sample(),b=sample();assert.equal(a.length,2);
  for(let ch=0;ch<2;ch++){assert.equal(a[ch].length,4096);assert(a[ch].every(Number.isFinite));assert(a[ch].some(v=>Math.abs(v)>1e-6));assert.deepEqual(Array.from(a[ch]),Array.from(b[ch]));}
 }
});
test('short WAV renders have matching RIFF size, channels and bit depth',async()=>{
 context.opts=opts;const frames=evaluate('makeEngine(opts,22050).total');
 for(const [format,bits] of [['wav',16],['wav24',24]]){
  context.format=format;
  const blob=evaluate('render(opts,format,()=>{},22050)');
  const wav=Buffer.from(await blob.arrayBuffer());assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');assert.equal(wav.readUInt32LE(4),wav.length-8);assert.equal(wav.readUInt16LE(22),2);assert.equal(wav.readUInt32LE(24),22050);assert.equal(wav.readUInt16LE(34),bits);assert.equal(wav.readUInt32LE(40),frames*2*bits/8);assert.equal(wav.length,44+frames*2*bits/8);assert(wav.subarray(44).some(x=>x!==0));
 }
});
