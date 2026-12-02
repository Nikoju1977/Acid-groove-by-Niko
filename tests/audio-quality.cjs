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

test('Sound Lab is opt-in; all seven stems respond to customized design',()=>{
 const base={style:'Acidcore',bpm:175,seconds:12,seed:42,masterpiece:true};
 const custom={acidPatch:{wave:'square',cutoff:1200,res:12,env:4000,decay:100,drive:85,level:80},soundDesign:{kickBody:85,kickClick:20,kickSweep:85,drumTone:80,drumDecay:80,leadTone:10,padTone:10,fxTone:10,motion:90}};
 const sample=o=>{context.opts=o;return evaluate(`(()=>{const e=makeEngine(opts,8000);let peak=0,hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('nonfinite PCM');peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return {peak,hash};})()`);};
 for(const stem of ['kick','bass','acid','drums','lead','pads','fx','premaster']){
  const a=sample({...base,stem}),b=sample({...base,stem,acidPatch:null,soundDesign:null}),c=sample({...base,stem,...custom});
  assert.deepEqual(a,b);assert(c.peak>0&&c.peak<=1);assert.notEqual(c.hash,a.hash,stem);
 }
});
test('Sound Lab custom WAV24 renders at 44.1 kHz',async()=>{
 context.opts={style:'Acidcore',bpm:175,seconds:10,seed:42,masterpiece:true,stem:'acid',acidPatch:{wave:'square',cutoff:950,res:12,env:4000,decay:140,drive:75,level:70}};
 const blob=evaluate('render(opts,"wav24",()=>{},44100)');const wav=Buffer.from(await blob.arrayBuffer());assert.equal(wav.readUInt32LE(24),44100);assert.equal(wav.readUInt16LE(34),24);assert.equal(wav.readUInt32LE(40),wav.length-44);assert(wav.subarray(44).some(x=>x!==0));
});

test('three new drum banks are distinct, deterministic and preserve the original default',()=>{
 const sample=soundBank=>{
  context.opts={...opts,masterpiece:true,stem:'kick',soundBank};
  return Array.from(evaluate('makeEngine(opts,8000).block(4096,true)[0]'));
 };
 const studio=sample('Studio');assert.deepEqual(sample(undefined),studio);
 assert.deepEqual(sample('__proto__'),studio);
 const newBanks=['Deep Dub','Warehouse Raw','Tribal Organic'];
 const samples=newBanks.map(sample);
 samples.forEach((pcm,i)=>{
  assert(pcm.every(Number.isFinite)&&pcm.some(v=>Math.abs(v)>1e-6));
  assert.deepEqual(pcm,sample(newBanks[i]));assert.notDeepEqual(pcm,studio);
  for(let j=0;j<i;j++)assert.notDeepEqual(pcm,samples[j]);
 });
});
