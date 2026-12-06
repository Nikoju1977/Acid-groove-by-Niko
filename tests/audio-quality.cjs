'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),messages=[];
const context=vm.createContext({Blob,self:{postMessage:m=>messages.push(m)}});
vm.runInContext(fs.readFileSync(path.join(root,'machine-dsp.js'),'utf8'),context,{filename:'machine-dsp.js',timeout:10000});
vm.runInContext(fs.readFileSync(path.join(root,'singularity-elite.js'),'utf8'),context,{filename:'singularity-elite.js'});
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

test('techno kick is short, deterministic and responsive at 44.1 kHz',()=>{
 const m=evaluate(`(()=>{const mk=(seed,tail,click)=>technoKick(44100,145,
 {hz:49,tail,drive:1.75,click,sweep:1,body:1},seed);
 const a=mk(19,.25,1),b=mk(19,.25,1),c=mk(19,.20,.2);
 let peak=0,first=0,last=0;
 for(let i=0;i<a.length;i++){peak=Math.max(peak,Math.abs(a[i]));if(i<2205)first+=a[i]**2;if(i>a.length-2205)last+=a[i]**2;}
 return {identical:a.every((x,i)=>x===b[i]),finite:a.every(Number.isFinite),n:a.length,span:c.length,
 changed:a.some((x,i)=>i<c.length&&x!==c[i]),peak,first,last};
 })()`);
 assert(m.identical&&m.finite&&m.changed);
 assert.equal(m.n,11025);assert.equal(m.span,8820);assert(m.peak>.4&&m.peak<1);
 assert(m.last/m.first<.035);
});

test('techno phrase adds a reply without adding downbeat bass or disturbing the offbeats',()=>{
 const m=evaluate(`(()=>{const steps=Array.from({length:16},(_,i)=>i);
 const seq=(bar,variation,drop)=>steps.filter(s=>technoBassStep(s,bar,variation,drop)).join(',');
 const percs=bar=>steps.filter(s=>technoPercStep(s,bar,.8)).join(',');
 return {normal:seq(6,.8,true),fill:seq(7,.8,true),quiet:seq(7,.2,true),break:seq(7,.8,false),a:percs(0),b:percs(2)};
 })()`);
 assert.equal(m.normal,'2,6,10,14');
 assert.equal(m.fill,'2,6,7,10,14,15');
 assert.equal(m.quiet,m.normal);assert.equal(m.break,m.normal);
 assert.notEqual(m.a,m.b);
});

test('Circuit 909 bank selects the deterministic AfterBirth-derived voice and changes PCM',()=>{
 const r=evaluate(`(()=>{const kit=KITS.techno||KITS.acid, control=lowSettings({});
 const bank=(name,c=control)=>drumBank(44100,199,'techno',kit,name,145,36,c).kick[0];
 const a=bank('Circuit 909 (MIT)'), b=bank('Circuit 909 (MIT)'), base=bank('Studio');
 const short=bank('Circuit 909 (MIT)',lowSettings({kickTail:0}));
 return {n:a.length,max:Math.max(...a.map(Math.abs)),finite:a.every(Number.isFinite),
 deterministic:a.every((x,i)=>x===b[i]),changed:a.some((x,i)=>i<base.length&&x!==base[i]),shorter:short.length<a.length};
 })()`);
 assert(r.finite&&r.deterministic&&r.changed&&r.shorter);
 assert(r.n<44100*.42&&r.max>.4&&r.max<1);
 assert(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('value="Circuit 909 (MIT)"'));
});

test('all 216 styles route to explicit machine profiles across 14 families',()=>{
 const r=evaluate(`(()=>{const catalog=Object.entries(STYLES),fams=new Set, ids=new Set,circuits=new Set;
 for(const [style,p] of catalog){
  const q=plan({style,bpm:p[0],seed:17,masterpiece:true});
  const v=resolveMachineBank(q,{soundBank:'Machines par style'});
  if(!v||v.style!==style||!Number.isFinite(v.tone)||!Number.isFinite(v.decay))throw Error(style);
  fams.add(v.family);ids.add(v.fingerprint);circuits.add(v.circuit);
 }
 return [catalog.length,fams.size,ids.size,[...circuits].sort((a,b)=>a-b).join(',')];})()`);
 assert.deepEqual(Array.from(r),[216,14,216,'606,808,909']);
});

test('Circuit 606/808/909 render actual, distinct voices and the 303 follows notes',()=>{
 const r=evaluate(`(()=>{const lib=globalThis.NikoMachineDSP,c=lowSettings({});
 const banks=['Circuit 606 (MIT)','Circuit 808 (MIT)','Circuit 303 + 909 (MIT)'].map(n=>lib.profile('Acid Techno','acid',n));
 const sounds=banks.map(p=>lib.drum(p,22050,137,'kick',0,c,null));
 const stats=sounds.map(x=>[x.every(Number.isFinite),x.reduce((a,b)=>a+b*b,0)]);
 const hash=pcm=>pcm.reduce((a,v,i)=>((a*33)^Math.round(v*100000+i))|0,1);
 const voice=note=>{const p=banks[2],v=lib.bass303(22050,p),a=new Float32Array(4096);
   lib.note303(v,p,note,true,true,false,.5,null);v.render(a,0,a.length);return a;
 };
 const hi=voice(146.84),lo=voice(73.42);
 const e=makeEngine({style:'Acid Techno',masterpiece:true,soundBank:'Machines par style',seconds:10,seed:17},22050);
 const mixed=e.block(12000,true);
 return {stats,unique:new Set(sounds.map(hash)).size,notes:hash(hi)!==hash(lo),
 finite:hi.every(Number.isFinite)&&lo.every(Number.isFinite)&&mixed[0].every(Number.isFinite),
 rack:e.machineProfile.circuit,nonzero:mixed[0].some(x=>Math.abs(x)>1e-4)};
 })()`);
 assert(r.stats.every(([ok,power])=>ok&&power>1));
 assert.equal(r.unique,3); assert(r.notes&&r.finite&&r.nonzero); assert.equal(r.rack,909);
});

test('export public : plafond de 600 s et durée exacte même à BPM impair',()=>{
 for(const bpm of [90,127,175,300]){
  for (const seconds of [10,420,600,601,1200]){
   context.opts={...opts,bpm,seconds,exactDuration:true};
   const p=evaluate('plan(opts)'), total=evaluate('makeEngine(opts,44100).total');
   const expected=Math.min(600,seconds);
   assert.equal(p.seconds,expected);
   assert.equal(total,expected*44100);
   assert(p.bars*240/bpm>=expected);
   assert.equal(p.sections.at(-1).end,p.bars);
  }
 }
});

test('Singularity grain pool is deterministic, stereo, bounded and non-silent',()=>{
 const calc=(register,seed)=>{context.grainArgs={register,seed};return evaluate(`(()=>{const g=singularityGranular(12000,grainArgs.seed,{register:grainArgs.register,density:30,ms:150,spread:90,mix:80});let energy=0,side=0,peak=0,hash=0;for(let i=0;i<24000;i++){g.run(440,.15);if(!Number.isFinite(g.left)||!Number.isFinite(g.right))throw Error('nonfinite grain');energy+=g.left*g.left+g.right*g.right;side+=Math.abs(g.left-g.right);peak=Math.max(peak,Math.abs(g.left),Math.abs(g.right));hash=(Math.imul(hash,31)+Math.round(g.left*1e7))|0;}return {energy,side,peak,hash};})()`);};
 const a=calc('Wide',42),b=calc('Wide',42),c=calc('Air',42),d=calc('Deep',42);
 assert.deepEqual(a,b);assert(a.energy>0&&a.side>0&&a.peak<1);assert.notEqual(a.hash,c.hash);assert.notEqual(a.hash,d.hash);assert.notEqual(a.hash,calc('Wide',43).hash);
});
test('Granular rendering is opt-in, changes lead PCM and preserves kick PCM',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,granular)=>{context.grainOpts={...base,stem,granular};return evaluate(`(()=>{const e=makeEngine(grainOpts,8000);let hash=0,peak=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return {hash,peak};})()`);};
 const enabled={enabled:true,register:'Wide',density:24,ms:120,spread:90,mix:80};
 assert.deepEqual(calc('lead',undefined),calc('lead',{enabled:false}));
 const a=calc('lead',enabled);assert(a.peak>0&&a.peak<=1);assert.notEqual(a.hash,calc('lead',undefined).hash);
 assert.deepEqual(calc('kick',undefined),calc('kick',enabled));
});

test('Singularity additive-modal morph is seeded, bounded and timbre-dependent',()=>{
 const calc=(material,richness)=>{context.morphArgs={material,richness};return evaluate(`(()=>{const m=singularityMorph(12000,42,{...morphArgs,motion:85,mix:80});let energy=0,side=0,peak=0,hash=0;for(let i=0;i<24000;i++){m.run(i<12000?440:660,(i%3000)<1800?.15:0);if(!Number.isFinite(m.left)||!Number.isFinite(m.right))throw Error('nonfinite morph');energy+=m.left*m.left+m.right*m.right;side+=Math.abs(m.left-m.right);peak=Math.max(peak,Math.abs(m.left),Math.abs(m.right));hash=(Math.imul(hash,31)+Math.round(m.left*1e7))|0;}return {energy,side,peak,hash};})()`);};
 const a=calc(0,20),b=calc(0,90),c=calc(100,90);
 assert.deepEqual(a,calc(0,20));assert(a.energy>0&&c.energy>0&&c.side>0&&c.peak<1);assert.notEqual(a.hash,b.hash);assert.notEqual(b.hash,c.hash);
});
test('hybrid morph changes melodic PCM without changing kick stem',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,morph)=>{context.morphOpts={...base,stem,morph};return evaluate(`(()=>{const e=makeEngine(morphOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return hash;})()`);};
 const enabled={enabled:true,richness:85,material:65,motion:85,mix:80};
 assert.equal(calc('lead',undefined),calc('lead',{enabled:false}));
 assert.notEqual(calc('lead',undefined),calc('lead',enabled));
 assert.equal(calc('kick',undefined),calc('kick',enabled));
});

test('Singularity FFT round trip reconstructs real and complex signals',()=>{
 const err=evaluate(`(()=>{const n=1024,a=Float64Array.from({length:n},(_,i)=>Math.sin(i*.27)+.2*Math.cos(i*.73)),b=Float64Array.from({length:n},(_,i)=>.1*Math.sin(i*.16)),x=a.slice(),y=b.slice();singularityFFT(a,b);singularityFFT(a,b,true);let e=0;for(let i=0;i<n;i++)e=Math.max(e,Math.abs(a[i]-x[i]),Math.abs(b[i]-y[i]));return e;})()`);
 assert(err<1e-10);
});
test('Spectral and granular freeze produce finite deterministic tails from captured PCM',()=>{
 const calc=mode=>{context.freezeMode=mode;return evaluate(`(()=>{const f=singularityFreeze(8000,42,{mode:freezeMode,hold:2,mix:80,brightness:70});let tail=0,peak=0,hash=0,side=0;for(let i=0;i<16000;i++){f.run(i<4000?.12*Math.sin(tau*440*i/8000):0);if(!Number.isFinite(f.left)||!Number.isFinite(f.right))throw Error('invalid freeze PCM');peak=Math.max(peak,Math.abs(f.left),Math.abs(f.right));if(i>6000)tail+=f.left*f.left+f.right*f.right;side+=Math.abs(f.left-f.right);hash=(Math.imul(hash,31)+Math.round(f.left*1e7))|0;}return {tail,peak,hash,side};})()`);};
 const live=calc('Spectral');assert(live.peak>0&&live.tail<1e-8);
 for(const mode of ['Spectral Freeze','Granular Freeze','Hybrid Freeze']){const a=calc(mode);assert(a.tail>1e-5&&a.peak<=.5);assert.deepEqual(a,calc(mode));assert.notEqual(a.hash,live.hash);}
 assert(calc('Granular Freeze').side>0);
});
test('Spectral hybrid mode changes lead PCM but not isolated kick',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,spectral)=>{context.freezeOpts={...base,stem,spectral};return evaluate(`(()=>{const e=makeEngine(freezeOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return hash;})()`);};
 const enabled={enabled:true,mode:'Hybrid Freeze',hold:2,mix:80,brightness:75};
 assert.equal(calc('lead',undefined),calc('lead',{enabled:false}));
 assert.notEqual(calc('lead',undefined),calc('lead',enabled));
 assert.equal(calc('kick',undefined),calc('kick',enabled));
});

test('partitioned convolution impulse produces deterministic delayed stereo tail',()=>{
 const calc=(room,width)=>{context.convArgs={room,width};return evaluate(`(()=>{const v=singularityConvolver(8000,42,{...convArgs,size:60,damping:60,predelay:20,mix:80});let early=0,tail=0,side=0,peak=0,hash=0;for(let i=0;i<24000;i++){v.run(i===0?.5:0);if(!Number.isFinite(v.left)||!Number.isFinite(v.right))throw Error('nonfinite convolution');if(i<512)early+=Math.abs(v.left)+Math.abs(v.right);if(i>1200)tail+=v.left*v.left+v.right*v.right;side+=Math.abs(v.left-v.right);peak=Math.max(peak,Math.abs(v.left),Math.abs(v.right));hash=(Math.imul(hash,31)+Math.round(v.left*1e7))|0;}return {early,tail,side,peak,hash};})()`);};
 const a=calc('Warehouse',70);assert.equal(a.early,0);assert(a.tail>0&&a.side>0&&a.peak<=.6);assert.deepEqual(a,calc('Warehouse',70));assert.notEqual(a.hash,calc('Hall',70).hash);assert.equal(calc('Warehouse',0).side,0);
});
test('acoustic convolution changes FX stem without modifying kick or bass',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,convolution)=>{context.convOpts={...base,stem,convolution};return evaluate(`(()=>{const e=makeEngine(convOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return hash;})()`);};
 const enabled={enabled:true,room:'Studio',size:50,mix:80,width:80};
 assert.equal(calc('fx',undefined),calc('fx',{enabled:false}));
 assert.notEqual(calc('fx',undefined),calc('fx',enabled));
 for(const stem of ['kick','bass'])assert.equal(calc(stem,undefined),calc(stem,enabled));
});

test('imported PCM assets resample and reject invalid size or NaN',()=>{
 const info=evaluate(`(()=>{const a={rate:16000,left:Float32Array.from({length:16000},(_,i)=>.3*Math.sin(tau*440*i/16000)),right:new Float32Array(16000)};const b=singularityAsset(a,8000,2);return {n:b.left.length,energy:b.left.reduce((x,v)=>x+v*v,0),right:b.right.some(Boolean)};})()`);
 assert.equal(info.n,8000);assert(info.energy>0);assert.equal(info.right,false);
 assert.throws(()=>evaluate('singularityAsset({rate:8000,left:new Float32Array(16001),right:new Float32Array(16001)},8000,2)'));
 assert.throws(()=>evaluate('singularityAsset({rate:8000,left:new Float32Array([NaN]),right:new Float32Array([0])},8000,2)'));
});
test('sample grains preserve source identity and generate reproducible stereo PCM',()=>{
 const calc=(freq,pitch)=>{context.sampleArgs={freq,pitch};return evaluate(`(()=>{const n=8000,a={rate:8000,left:Float32Array.from({length:n},(_,i)=>.5*Math.sin(tau*sampleArgs.freq*i/8000)),right:Float32Array.from({length:n},(_,i)=>.4*Math.cos(tau*sampleArgs.freq*i/8000))};const g=singularitySampleGrains(8000,42,{asset:a,pitch:sampleArgs.pitch,mix:80,density:24,ms:120,spread:80});let energy=0,side=0,hash=0;for(let i=0;i<16000;i++){g.run(.15);if(!Number.isFinite(g.left)||!Number.isFinite(g.right))throw Error('invalid grain');energy+=g.left*g.left+g.right*g.right;side+=Math.abs(g.left-g.right);hash=(Math.imul(hash,31)+Math.round(g.left*1e7))|0;}return {energy,side,hash};})()`);};
 const a=calc(440,0);assert(a.energy>0&&a.side>0);assert.deepEqual(a,calc(440,0));assert.notEqual(a.hash,calc(660,0).hash);assert.notEqual(a.hash,calc(440,12).hash);
});
test('imported convolution uses real left/right impulse positions',()=>{
 const a=evaluate(`(()=>{const asset={rate:8000,left:new Float32Array(800),right:new Float32Array(800)};asset.left[20]=1;asset.right[400]=1;const c=singularityConvolver(8000,42,{room:'Imported',asset,width:100,damping:0,predelay:0,mix:100});let firstL=-1,firstR=-1;for(let i=0;i<2400;i++){c.run(i===0?.5:0);if(firstL<0&&Math.abs(c.left)>1e-6)firstL=i;if(firstR<0&&Math.abs(c.right)>1e-6)firstR=i;}return {firstL,firstR};})()`);
 assert.equal(a.firstL,532);assert.equal(a.firstR,912);
});
test('bounded WAV import decodes signed PCM24 and rejects oversize or truncated input',()=>{
 const ui=fs.readFileSync(path.join(root,'track-ui.js'),'utf8');
 const code=ui.slice(ui.indexOf('function readSingularityWav('),ui.indexOf('for(const [id,max]'));
 vm.runInContext(code,context);
 const result=evaluate(`(()=>{const b=new ArrayBuffer(50),v=new DataView(b);for(const [p,s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));v.setUint32(4,42,true);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,24000,true);v.setUint16(32,3,true);v.setUint16(34,24,true);v.setUint32(40,6,true);v.setUint8(46,128);v.setUint8(49,64);const a=readSingularityWav(b,1);let rejects=0;for(const [buf,max] of [[b,0],[b.slice(0,49),1]])try{readSingularityWav(buf,max)}catch{rejects++}return {left:a.left[0],right:a.right[1],rejects};})()`);
 assert.equal(result.left,-1);assert.equal(result.right,.5);assert.equal(result.rejects,2);
});

test('waveguide models create distinct deterministic damped responses',()=>{
 const calc=(model,decay)=>{context.waveArgs={model,decay};return evaluate(`(()=>{const w=singularityWaveguide(12000,42,{...waveArgs,material:85,motion:0,mix:80});w.trigger(440,.8);let early=0,late=0,peak=0,side=0,hash=0;for(let i=0;i<24000;i++){w.run(1);if(!Number.isFinite(w.left)||!Number.isFinite(w.right))throw Error('invalid waveguide');const e=w.left*w.left+w.right*w.right;if(i<6000)early+=e;if(i>18000)late+=e;peak=Math.max(peak,Math.abs(w.left),Math.abs(w.right));side+=Math.abs(w.left-w.right);hash=(Math.imul(hash,31)+Math.round(w.left*1e7))|0;}return {early,late,peak,side,hash};})()`);};
 const a=calc('String',60);assert(a.early>0&&a.late<a.early&&a.peak<=.5&&a.side>0);assert.deepEqual(a,calc('String',60));assert.notEqual(a.hash,calc('Metal',60).hash);assert.notEqual(a.hash,calc('Tube',60).hash);assert.notEqual(a.hash,calc('String',10).hash);
});
test('waveguide modifies lead signal while preserving isolated kick and bass',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,waveguide)=>{context.waveOpts={...base,stem,waveguide};return evaluate(`(()=>{const e=makeEngine(waveOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return hash;})()`);};
 const enabled={enabled:true,model:'String',material:85,decay:60,motion:55,mix:80};
 assert.equal(calc('lead',undefined),calc('lead',{enabled:false}));
 assert.notEqual(calc('lead',undefined),calc('lead',enabled));
 for(const stem of ['kick','bass'])assert.equal(calc(stem,undefined),calc(stem,enabled));
});

test('perceptual clarity reduces coincident background energy and controls anti-phase ambience',()=>{
 const calc=(foreground,opposed)=>{context.clarityArgs={foreground,opposed};return evaluate(`(()=>{const c=singularityClarity(12000,{separation:100,depth:100,transients:80});let energy=0,side=0,gain=1;for(let i=0;i<24000;i++){const t=Math.sin(tau*440*i/12000),x=.12*t,f=clarityArgs.foreground?.35*t:0;c.run(f,f,0,0,0,x,clarityArgs.opposed?-x:x,0,0);if(![c.padL,c.padR,c.fxL,c.fxR].every(Number.isFinite))throw Error('invalid clarity PCM');if(i>12000){energy+=c.padL*c.padL+c.padR*c.padR;side+=Math.abs(c.padL-c.padR);}gain=Math.min(gain,c.minGain);}return {energy,side,gain};})()`);};
 const a=calc(false,false),b=calc(true,false),s=calc(false,true);
 assert(b.energy<a.energy&&b.gain<1&&b.gain>=.63);assert(s.energy<a.energy*.5&&s.side>0);
 assert.deepEqual(b,calc(true,false));
});
test('clarity changes pads but not isolated kick, bass or lead',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,clarity)=>{context.clarityOpts={...base,stem,clarity};return evaluate(`(()=>{const e=makeEngine(clarityOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return hash;})()`);};
 const enabled={enabled:true,separation:100,depth:80,transients:90};
 assert.equal(calc('pads',undefined),calc('pads',{enabled:false}));
 assert.notEqual(calc('pads',undefined),calc('pads',enabled));
 for(const stem of ['kick','bass','lead'])assert.equal(calc(stem,undefined),calc(stem,enabled));
});

test('oversampled saturation reduces 18 kHz alias from a 10 kHz sine at 48 kHz',()=>{
 const calc=factor=>{context.osFactorTest=factor;return evaluate(`(()=>{const o=osFactorTest>1?singularityOversample(osFactorTest):null;let ar=0,ai=0,fr=0,fi=0,peak=0;for(let i=0;i<9600;i++){const x=2*Math.sin(tau*10000*i/48000),y=o?o.run(x):Math.tanh(x);if(!Number.isFinite(y))throw Error('invalid oversampling PCM');if(i>=4800){ar+=y*Math.cos(tau*18000*i/48000);ai+=y*Math.sin(tau*18000*i/48000);fr+=y*Math.cos(tau*10000*i/48000);fi+=y*Math.sin(tau*10000*i/48000);peak=Math.max(peak,Math.abs(y)*(o?o.headroom:1));}}return {alias:Math.hypot(ar,ai)/2400,fund:Math.hypot(fr,fi)/2400,peak};})()`);};
 const a=calc(1);for(const factor of [2,4]){const b=calc(factor);assert(b.alias<a.alias*.25);assert(Math.abs(b.fund-a.fund)<.05);assert(b.peak<=1);assert.deepEqual(b,calc(factor));}
});
test('oversampling is optional and keeps isolated stems unchanged',()=>{
 const base={style:'Psytrance',bpm:145,seconds:12,seed:42,masterpiece:true};
 const calc=(stem,factor)=>{context.fidelityOpts={...base,stem,fidelity:{factor}};return evaluate(`(()=>{const e=makeEngine(fidelityOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j])||Math.abs(l[j])>1||Math.abs(r[j])>1)throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return {hash,total:e.total};})()`);};
 const a=calc(null,1),b=calc(null,2);assert.equal(a.total,b.total);assert.notEqual(a.hash,b.hash);assert.deepEqual(calc('kick',1),calc('kick',4));assert.deepEqual(calc('bass',1),calc('bass',4));
});

test('recorded percussion routes by style, changes the audible drum stem, and leaves kicks unchanged',()=>{
 context.atob=atob;
 for(const id of ['conga','shaker','snare','clave']){
  const name='recorded-'+id+'.js';vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
 }
 const data=context.NikoRecordedDrumData;
 for(const id of ['conga','shaker','snare','clave']){
  context.id=id;
  const hits=evaluate('Array.from({length:2},(_,v)=>recordedHit([id,.25],44100,v))');
  assert(hits.every(x=>x.length>2000&&x.every(Number.isFinite)&&x.some(s=>Math.abs(s)>.03)),id);
  assert.notDeepEqual(hits[0],hits[1],id);
 }
 for(const [style,expected] of [
  ['Afro House',{hat:'shaker',perc:'conga'}],['Tribal Techno',{hat:'shaker',perc:'clave'}],
  ['Atmospheric Jungle',{hat:'shaker',snare:'snare'}],['UK Garage',{snare:'snare',perc:'clave'}],
  ['Psytrance',null],['Hard Techno',null]
 ]){
  context.style=style;
  const kit=evaluate('JSON.stringify(recordedKit(style)&&Object.fromEntries(Object.entries(recordedKit(style)).map(([k,v])=>[k,v[0]])))');
  assert.deepEqual(JSON.parse(kit),expected,style);
  context.opts={...opts,style,bpm:undefined,soundBank:'Machines par style',masterpiece:true};
  const pcm=()=>{
   const q=evaluate('plan(opts)');
   context.opts={...context.opts,bpm:q.bpm};
   return evaluate("(()=>{const a=makeEngine({...opts,stem:'drums'},12000),b=makeEngine({...opts,stem:'kick'},12000);return [a.block(48000,true)[0],b.block(48000,true)[0]]})()");
  };
  const enabled=pcm();
  try{
   context.NikoRecordedDrumData=null;
   const modeled=pcm();
   assert.deepEqual(enabled[1],modeled[1],style+' kick');
   if(expected){
    const rms=Math.sqrt(enabled[0].reduce((s,x,i)=>s+(x-modeled[0][i])**2,0)/enabled[0].length);
    assert(rms>.001,style+' audible difference RMS '+rms);
   }else assert.deepEqual(enabled[0],modeled[0],style+' unaffected');
  }finally{context.NikoRecordedDrumData=data;}
 }
});

test('three Techno Essentials banks use all 24 unique CC0 hits and render distinct PCM',()=>{
 const name='recorded-techno.js';
 context.atob=atob;
 vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
 const data=context.NikoTechnoHits;
 assert.equal(Object.keys(data).length,24);
 assert.equal(new Set(Object.values(data)).size,24);
 assert.deepEqual(JSON.parse(evaluate(`JSON.stringify([...new Set(Object.values(TECHNO_BANKS).flatMap(
  bank=>Object.values(bank).flatMap(([, ...ids])=>ids)))].sort())`)),Object.keys(data).sort());
 for(const key of Object.keys(data)){
  context.key=key;
  const hit=evaluate("pcmHit('techno:'+key,NikoTechnoHits[key],44100,1)");
  assert(hit.length>1000&&hit.every(Number.isFinite)&&hit.some(x=>Math.abs(x)>.2),key);
  assert(Math.abs(hit[0])<.001&&Math.abs(hit.at(-1))<.015,key+' faded');
 }
 const names=JSON.parse(evaluate('JSON.stringify(Object.keys(TECHNO_BANKS))'));
 const pcm=(soundBank,stem)=>{
  context.opts={...opts,style:'Hypnotic Techno',bpm:142,masterpiece:true,soundBank,stem};
  return evaluate('makeEngine(opts,16000).block(64000,true)[0]');
 };
 for(const stem of ['kick','drums']){
  const base=pcm('Studio',stem),previous=[];
  for(const name of names){
   const variant=pcm(name,stem);
   const difference=(ref)=>Math.sqrt(variant.reduce((s,x,i)=>s+(x-ref[i])**2,0)/variant.length);
   assert(variant.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),name);
   assert(difference(base)>.001,name+' vs Studio '+stem);
   assert(previous.every(audio=>difference(audio)>.001),name+' vs other banks '+stem);
   assert.deepEqual(variant,pcm(name,stem),name+' deterministic '+stem);
   previous.push(variant);
  }
 }
 try{
  context.NikoTechnoHits=null;
  assert.throws(()=>pcm(names[0],'drums'),/Banque Niko Techno indisponible/);
  assert(pcm('Studio','drums').some(x=>Math.abs(x)>1e-5));
 }finally{context.NikoTechnoHits=data;}
});

test('Techno kit sidechain gives attacks room without suppressing the acidic return',()=>{
 const sr=24000;
 const trace=(id,depth)=>{
  context.mixId=id;context.testDepth=depth;
  return JSON.parse(evaluate(`JSON.stringify((()=>{
   const sr=24000,mix=TECHNO_MIX['Niko Techno · '+mixId],p=lowEndProcessor(sr,lowSettings({duckDepth:testDepth}),mix);
   let minimum=1,returnGain=0;
   for(let i=0;i<sr/2;i++){
    const t=i/sr;
    const kick=t<.11?.80*Math.sin(tau*52*t)*Math.exp(-t*15):0;
    p.run(kick,.12*Math.sin(tau*56*t),.2);
    minimum=Math.min(minimum,p.duck);
    if(i===Math.round(sr*.17))returnGain=p.duck;
   }
   return {minimum,returnGain,tail:p.duck};
  })())`));
 };
 const hypo=trace('Hypnotic',65), acid=trace('Acid',65), hard=trace('Hard',65);
 assert(hard.minimum<hypo.minimum&&hypo.minimum<acid.minimum,[hard,hypo,acid]);
 assert(acid.returnGain>hypo.returnGain+.04 && acid.returnGain>hard.returnGain+.04);
 assert(hypo.tail>.97 && acid.tail>.97 && hard.tail>.97,JSON.stringify({hypo,acid,hard}));
 assert.deepEqual(trace('Hard',0),{minimum:1,returnGain:1,tail:1});
});

test('melodic instrument banks play pitched notes without changing the drum stems',()=>{
 context.atob=atob;
 for(const id of ['piano','marimba','vibes']){
  const name='instrument-'+id+'.js';
  vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
  context.bankId=id;
  const pitches=JSON.parse(evaluate(`JSON.stringify((()=>{
   const sr=24000,results=[];
   for(const hz of [261.625565,391.995436]){
    const voice=studioVoices(bankId,sr);
    voice.attack(Array(4).fill(hz),.8);
    const signal=Float32Array.from({length:6000},()=>voice.run());
    const period=sr/hz;
    let score=-1,best=0;
    for(let k=Math.floor(period*.94);k<=Math.ceil(period*1.06);k++){
     let cross=0,x2=0,y2=0;
     for(let i=600;i<5000;i++){const x=signal[i],y=signal[i+k];cross+=x*y;x2+=x*x;y2+=y*y;}
     const q=cross/Math.sqrt(x2*y2);
     if(q>score){score=q;best=k;}
    }
    results.push({expected:hz,actual:sr/best,score});
   }
   return results;})())`));
  for(const p of pitches){
   assert(p.score>.6,id);
   assert(Math.abs(1200*Math.log2(p.actual/p.expected))<36,JSON.stringify({id,p}));
  }
 }
 const results=new Set();
 const render=(instrumentBank,stem)=>{
  context.opts={...opts,style:'Hypnotic Techno',masterpiece:true,seed:319,instrumentBank,stem,exactDuration:true,seconds:10};
  return evaluate(`(()=>{const e=makeEngine(opts,8000),end=56000;let hash=0,peak=0;for(let f=0;f<end;f+=4096){const [l]=e.block(Math.min(4096,end-f),true);for(const x of l){hash=(Math.imul(hash,31)+Math.round(x*1e7))|0;peak=Math.max(peak,Math.abs(x));}}return JSON.stringify({hash,peak});})()`);
 };
 const baseline={pads:render('original','pads'),bass:render('original','bass')};
 for(const id of ['original','piano','marimba','vibes','warehouse','acid','psy']){
  const stem=['piano','marimba','vibes'].includes(id)?'pads':['warehouse','acid','psy'].includes(id)?'bass':'pads';
  const base=baseline[stem], actual=id==='original'?base:render(id,stem);
  if(id!=='original')assert.notEqual(actual,base,id);
  results.add(actual);
  assert(JSON.parse(actual).peak>1e-4);
 }
 assert.equal(results.size,7);
 const drums=render('original','drums');
 for(const id of ['piano','acid'])assert.equal(render(id,'drums'),drums,id);
});

test('Elite archive is bounded, deterministic and driven by measured PCM',()=>{
 const elite=require('../singularity-elite.js'),a=elite.search(42,24,.5);
 assert.equal(a.evaluations,24);assert(a.archive.length>=2&&a.archive.length<=24);assert.deepEqual(a,elite.search(42,24,.5));
 assert.equal(new Set(a.archive.map(x=>x.key)).size,a.archive.length);
 for(const x of a.archive){assert(x.m.valid);assert.deepEqual(x.m,elite.measure(x.g));}
 const v=elite.voice(12000,a.best.g);let peak=0;for(let i=0;i<12000;i++){const y=v.run(440,.15);assert(Number.isFinite(y));peak=Math.max(peak,Math.abs(y));}assert(peak>0&&peak<=.2);
});
test('Elite mode changes melodic output but keeps kick and bass stems',()=>{
 const base={style:'Psytrance',bpm:145,seconds:10,seed:42,masterpiece:true};
 const calc=(stem,elite)=>{context.eliteOpts={...base,stem,elite};return evaluate(`(()=>{const e=makeEngine(eliteOpts,8000);let hash=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('invalid PCM');hash=(Math.imul(hash,31)+Math.round(l[j]*1e7))|0;}}return hash;})()`);};
 const enabled={enabled:true,budget:12,target:.5,mix:80};
 assert.notEqual(calc('lead',undefined),calc('lead',enabled));
 for(const stem of ['kick','bass'])assert.equal(calc(stem,undefined),calc(stem,enabled));
});

test('Elite V2 evaluates the same voice in three registers and targets sustain',()=>{
 const elite=require('../singularity-elite.js'),a=elite.search(42,48,.5,0),b=elite.search(42,48,.5,1);
 assert.equal(a.best.g.length,8);assert.deepEqual(a.best.m.registers.map(x=>x.hz),[220,440,880]);assert(b.best.m.persistence>a.best.m.persistence);
 assert(a.archive.length>=2&&a.archive.length<=36);assert(a.archive.every(x=>x.m.balance>0&&x.m.balance<=1));
 assert.deepEqual(b,elite.search(42,48,.5,1));assert.deepEqual(a.best.m,elite.measure(a.best.g));
});

test('SINGULARITY X rejects unsafe or insignificant adaptive corrections',()=>{
 const result=evaluate(`(()=>{
  const correction=Object.fromEntries(MIX_CHANNELS.map(k=>[k,{gainDb:2,lowDb:-2}]));
  const signal=(score,mono=-.5,valid=true)=>({valid,technicalScore:score,crestDb:10,monoLossDb:mono,bassRatio:.3,quiet:0,peakDbfs:-4,rmsDbfs:-14});
  const run=(signals)=>{let i=0;return adaptiveMixSearch({style:'Acidcore'},()=>{},{analyze:()=>({correction,rows:[],conflict:.2}),screen:()=>signals[i++]});};
  return {safe:run([signal(80),signal(82),signal(95,-3)]),
          unchanged:run([signal(80),signal(80.1),signal(80.2)]),
          invalid:run([signal(80),signal(99,-.5,false),signal(79)])};
 })()`);
 assert.equal(result.safe.selectedStrength,.5);
 assert.equal(result.safe.correction.bass.gainDb,1);
 assert.equal(result.unchanged.selectedStrength,0);
 assert.equal(result.unchanged.correction,null);
 assert.equal(result.invalid.selectedStrength,0);
});

test('SONIC DNA inherits valid genomes deterministically and recalls a fixed voice',()=>{
 const r=evaluate(`(()=>{
  const lib=globalThis.NikoElite,parent=Array(8).fill(.5);
  const a=lib.search(77,12,.5,.5,[parent]),b=lib.search(77,12,.5,.5,[parent]);
  const fixed=resolveSonicDNA({elite:{genome:parent}},42),fixed2=resolveSonicDNA({elite:{genome:parent}},99);
  return {a:a.best.g,b:b.best.g,valid:a.best.m.valid,recall:fixed.g,recall2:fixed2.g,invalid:lib.validGenome([NaN]),parent};
 })()`);
 assert.deepEqual(r.a,r.b);assert(r.valid);assert.deepEqual(r.recall,r.recall2);assert.deepEqual(r.recall,r.parent);assert(!r.invalid);
});

test('Techno library exposes 48 distinct synthesis patches with finite sound',()=>{
 const r=evaluate(`(()=>{const ids=Object.keys(TECHNO_INSTRUMENTS),hashes=new Set();for(const id of ids){const p=noteBank({instrumentBank:id}),samples=Array.from({length:256},(_,i)=>synthHook(i/256,(i/256*1.003)%1,(i/256*.997)%1,220,44100,.003,p.hook,.07,.8));if(!samples.every(Number.isFinite)||!samples.some(x=>Math.abs(x)>.01))throw Error(id);hashes.add(samples.map(x=>x.toFixed(5)).join(','));}return {count:ids.length,distinct:hashes.size};})()`);
 assert.equal(r.count,48);assert.equal(r.distinct,48);
});
test('Imported techno PCM triggers pitched chord playback',()=>{
 const r=evaluate(`(()=>{const data=Float32Array.from({length:2400},(_,i)=>.3*Math.sin(i/24000*440*2*Math.PI));const v=studioVoices('external',24000,{roots:[{note:69,data}]});v.attack([220,440,660,880],.8);const a=Array.from({length:800},()=>v.run());return a.every(Number.isFinite)&&a.some(x=>Math.abs(x)>.01);})()`);assert(r);
});

test('Techno multisample assets produce finite nonzero chord and bass playback',()=>{
 context.atob=s=>Buffer.from(s,'base64').toString('binary');
 for(const [id,count] of [['txclavi',4],['txpiano',3],['latelybass',5]]){
  vm.runInContext(fs.readFileSync(path.join(root,'instrument-'+id+'.js'),'utf8'),context);
  context.id=id;
  const r=evaluate(`(()=>{const roots=globalThis.NikoInstrumentPCM[id],bass=id==='latelybass',v=studioVoices(id,24000,null,bass);v.attack(bass?[65.406]:[220,261.63,329.63,440],.8);const pcm=Array.from({length:2000},()=>v.run());return {count:roots.length,valid:pcm.every(Number.isFinite)&&pcm.some(x=>Math.abs(x)>.0001)}})()`);
  assert.equal(r.count,count);assert(r.valid,id);
 }
});

test('Independent techno layers combine bass, lead and stabs without mutating presets',()=>{
 const r=evaluate(`(()=>{const base=noteBank({instrumentBank:'tech-industrial-0'}),mix=resolveInstrumentLayers({instrumentBank:'tech-industrial-0',bassLayer:'latelybass',stabLayer:'txclavi'}),synth=resolveInstrumentLayers({instrumentBank:'txpiano',bassLayer:'pulse',stabLayer:'synth'}),ext=resolveInstrumentLayers({instrumentBank:'original',stabLayer:'tech-import'});return {sameHook:mix.hook===base.hook,bass:mix.bass,bassSample:mix.bassSample,stab:mix.sample,unchanged:!base.bassSample&&!base.sample,synth:!synth.sample&&synth.chord.length===3,external:ext.externalStab,auto:resolveInstrumentLayers({instrumentBank:'tech-industrial-0'})===base};})()`);
 assert(r.sameHook&&r.unchanged&&r.synth&&r.external&&r.auto);
 assert.equal(r.bass,'fm');assert.equal(r.bassSample,'latelybass');assert.equal(r.stab,'txclavi');
});

test('Modular X voices are finite, deterministic and distinct at 8 and 44.1 kHz',()=>{
 const r=evaluate(`(()=>{const ids=Object.keys(MODULAR_PRESETS);let distinct=0;for(const sr of [8000,44100]){const hashes=new Set();for(const id of ids){const make=()=>{const v=modularVoice(sr,{preset:id});return Array.from({length:4096},(_,i)=>v.run(220,i<3000?.2:0,145));};const a=make(),b=make();if(!a.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=.4&&x===b[i])||!a.some(x=>Math.abs(x)>.001))throw Error(id);hashes.add(a.map(x=>x.toFixed(5)).join(','));}if(hashes.size!==ids.length)throw Error('duplicate');distinct=hashes.size;}return {distinct,off:modularVoice(44100,{preset:'off'})===null};})()`);assert.equal(r.distinct,12);assert(r.off);
});

test('Kick Designer X and Rumble Factory are deterministic and bounded',()=>{
 const r=evaluate(`(()=>{const results=[];for(const sr of [8000,44100]){const hashes=new Set();for(const preset of Object.keys(KICK_X_PRESETS)){const a=kickDesignerX(sr,145,36,42,{preset,tune:true}),b=kickDesignerX(sr,145,36,42,{preset,tune:true});if(!a.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=.861&&x===b[i])||!a.some(x=>Math.abs(x)>.1)||a.at(-1)!==0)throw Error(preset);hashes.add(a.map(x=>x.toFixed(5)).join(','));}const rumbles=new Set();for(const preset of Object.keys(RUMBLE_X_PRESETS)){const v=rumbleFactory(sr,145,36,{preset}),a=Array.from({length:sr*2},(_,i)=>v(i<sr*.05?Math.sin(i/sr*2*Math.PI*54)*.6:0));if(!a.every(x=>Number.isFinite(x)&&Math.abs(x)<=.261)||!a.some(x=>Math.abs(x)>.0001))throw Error(preset);rumbles.add(a.map(x=>x.toFixed(5)).join(','));}results.push([hashes.size,rumbles.size]);}return results;})()`);
 for(const [k,rn] of r){assert.equal(k,8);assert.equal(rn,6);}
});

test('Industrial Texture X has 16 distinct modal percussion voices, deterministic and bounded',()=>{
 const r=evaluate(`(()=>{const results=[];for(const sr of [8000,44100]){const hashes=new Set();for(const preset of Object.keys(INDUSTRIAL_X)){const a=industrialHit(sr,145,42,{preset},0),b=industrialHit(sr,145,42,{preset},0);if(!a.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=.321&&x===b[i])||!a.some(x=>Math.abs(x)>.001)||a.at(-1)!==0)throw Error(preset);hashes.add(a.map(x=>x.toFixed(5)).join(','));}results.push(hashes.size);}const a=new Float32Array([.1,.2]),b=industrialHit(8000,145,42,{preset:'ix-0'});return {results,bypass:blendIndustrialHit(a,b,0)===a,off:industrialHit(8000,145,42,{preset:'off'})===null};})()`);assert.deepEqual(Array.from(r.results),[16,16]);assert(r.bypass&&r.off);
});

test('Fusion X consumes real PCM, emits no sound for silence, and is bounded',()=>{
 const r=evaluate(`(()=>{const result=[];for(const sr of [8000,44100]){const hashes=new Set();for(const preset of Object.keys(FUSION_X)){const make=(silent=false)=>{const v=neuroGranularFusion(sr,145,42,{preset});let hash=0,peak=0;for(let i=0;i<sr*3;i++){v.run(silent?0:.18*Math.sin(tau*220*i/sr)+.06*Math.sin(tau*331*i/sr),.8,.9);if(!Number.isFinite(v.left)||!Number.isFinite(v.right))throw Error('nonfinite');peak=Math.max(peak,Math.abs(v.left),Math.abs(v.right));hash=(Math.imul(hash,31)+Math.round(v.left*1e7))|0;}return {hash,peak};};const a=make(),b=make();if(a.hash!==b.hash||a.peak!==b.peak||a.peak<=.0001||a.peak>.221||make(true).peak!==0)throw Error(preset);hashes.add(a.hash);}result.push(hashes.size);}return result;})()`);assert.deepEqual(Array.from(r),[8,8]);
});
test('Fusion X changes the actual FX stem without changing the dry kick stem',()=>{
 const r=evaluate(`(()=>{const base={style:'Hypnotic Techno',bpm:145,seed:42,seconds:10,masterpiece:true,exactDuration:true};function hash(stem,preset){const e=makeEngine({...base,stem,fusionX:{preset,source:'perc',mix:75}},8000);let h=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('nonfinite');h=(Math.imul(h,31)+Math.round(l[j]*1e7))|0;}}return h;}return {kick:hash('kick','off')===hash('kick','fx-0'),fx:hash('fx','off')!==hash('fx','fx-0')};})()`);assert(r.kick&&r.fx);
});

test('Acoustic 4D six scenes preserve mono mid and reject silence',()=>{
 const r=evaluate(`(()=>{const results=[];for(const sr of [8000,44100]){const hashes=new Set();let err=0;for(const preset of Object.keys(ACOUSTIC_4D)){const v=acoustic4D(sr,145,{preset,mix:80}),silent=acoustic4D(sr,145,{preset}),v2=acoustic4D(sr,145,{preset,mix:80});let hash=0,side=0;for(let i=0;i<sr*3;i++){const m=.15*Math.sin(tau*440*i/sr)+.06*Math.sin(tau*880*i/sr);v.run(m,m,.8,1);v2.run(m,m,.8,1);silent.run(0,0);if(!Number.isFinite(v.left)||v.left!==v2.left||silent.left!==0||silent.right!==0)throw Error(preset);err=Math.max(err,Math.abs((v.left+v.right)*.5-m));side+=Math.abs(v.left-v.right);hash=(Math.imul(hash,31)+Math.round(v.left*1e7))|0;}if(side<.001)throw Error('no motion');hashes.add(hash);}results.push({count:hashes.size,err});}return results;})()`);for(const x of r){assert.equal(x.count,6);assert(x.err<1e-10);}
});
test('Acoustic 4D preserves kick and bass stems and changes pads',()=>{
 const r=evaluate(`(()=>{const base={style:'Hypnotic Techno',bpm:145,seed:42,seconds:10,masterpiece:true,exactDuration:true};function hash(stem,preset){const e=makeEngine({...base,stem,acoustic4D:{preset,mix:80}},8000);let h=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('nonfinite');h=(Math.imul(h,31)+Math.round(l[j]*1e7))|0;}}return h;}return {kick:hash('kick','off')===hash('kick','orbit'),bass:hash('bass','off')===hash('bass','orbit'),pads:hash('pads','off')!==hash('pads','orbit')};})()`);assert(r.kick&&r.bass&&r.pads);
});

test('Master X spectral meter identifies presence excess and bounded cut reduces it',()=>{
 const r=evaluate(`(()=>{const sr=16000,original=masterXSpectrum(sr),after=masterXSpectrum(sr),eq=masterXEQ(sr,{presence:-3});for(let i=0;i<sr*2;i++){const x=.08*Math.sin(tau*80*i/sr)+.3*Math.sin(tau*3500*i/sr);original.add(x,x);const y=eq(x);after.add(y,y);}const a=original.value(),b=after.value();return {valid:a.valid&&b.valid,before:a.bands[4],after:b.bands[4],penalty:masterXScore(b)<masterXScore(a),proposal:masterXProposal(a,1).presence,bypass:masterXEQ(sr,null)===null};})()`);assert(r.valid&&r.penalty&&r.bypass);assert(r.after<r.before);assert(r.proposal<0&&r.proposal>=-3);
});
test('Master X search renders a real proxy and preserves stem signals',()=>{
 const r=evaluate(`(()=>{const base={style:'Hypnotic Techno',bpm:145,seed:42,seconds:10,masterpiece:true,exactDuration:true},report=masterXSearch(base);const a=makeEngine({...base,stem:'kick'},8000).block(4096,true)[0],b=makeEngine({...base,stem:'kick',masterXCorrection:{sub:-3,mud:-3,presence:-3}},8000).block(4096,true)[0];return {valid:report.trials.every(t=>t.signal.valid),selected:[0,.5,1].includes(report.selectedStrength),kick:a.every((x,i)=>x===b[i])};})()`);assert(r.valid&&r.selected&&r.kick);
});

test('Bundled FM banks and all new synthesis layers render a complete WAV24 master',async()=>{
 context.atob=s=>Buffer.from(s,'base64').toString('binary');
 for(const id of ['txclavi','txpiano','latelybass'])vm.runInContext(fs.readFileSync(path.join(root,'instrument-'+id+'.js'),'utf8'),context);
 for(const stabLayer of ['txclavi','txpiano']){
  context.opts={style:'Industrial Techno',bpm:150,key:5,seconds:10,seed:1977,masterpiece:true,exactDuration:true,energy:85,complexity:80,emotion:70,analog:90,variations:75,master:'Club',soundBank:'Studio',instrumentBank:'tech-industrial-0',bassLayer:'latelybass',stabLayer,sampleBassMix:62,sampleStabMix:70,modular:{preset:'mod-5',mix:45},kickX:{preset:'hard',tune:true},rumbleX:{preset:'warehouse',mix:40},industrialX:{preset:'ix-0',target:'perc',mix:50},fusionX:{preset:'fx-0',source:'hybrid',mix:35},acoustic4D:{preset:'warehouse',mix:50},elite:{enabled:true,budget:12,target:.5,sustain:.5,mix:35}};
  const r=evaluate(`(()=>{const o={...opts,elite:{...opts.elite,genome:resolveSonicDNA(opts,plan(opts).seed).g}};let quality=null;const blob=render(o,'wav24',m=>{if(m.type==='quality')quality=m.quality;},16000);return {blob,quality};})()`);
  const bytes=Buffer.from(await r.blob.arrayBuffer()),q=r.quality;
  assert.equal(bytes.readUInt32LE(40),16000*10*6);assert.equal(bytes.readUInt16LE(34),24);assert(bytes.subarray(44).some(x=>x!==0));assert.equal(q.nonfinite,0);assert.equal(q.clippedFrames,0);assert(q.monoLossDb>-2);assert(q.samplePeakDbfs<=0);assert(Number.isFinite(q.lufsEstimate));
 }
});

// Synthetic multisamples verify routing, not hardware fidelity or ROM playback.
test('Legendary rack changes bass, lead and pads independently and preserves drums',()=>{
 const result=evaluate(`(()=>{const base={style:'Psytrance',bpm:148,seconds:10,seed:12345,masterpiece:true,exactDuration:true};const bank={roots:[36,48,60,72,84].map(note=>({note,data:Float32Array.from({length:24000},(_,i)=>.3*Math.sin(i*.05)*Math.min(1,i/120,(23999-i)/240))}))};const rack={bass:bank,lead:bank,stabs:bank};const sig=(stem,machineSamples)=>{const e=makeEngine({...base,stem,machineSamples},8000);let hash=0,peak=0;for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++){if(!Number.isFinite(l[j])||!Number.isFinite(r[j]))throw Error('Nonfinite rack');peak=Math.max(peak,Math.abs(l[j]),Math.abs(r[j]));hash=(Math.imul(hash,31)+Math.round(l[j]*1e6))|0}}return {hash,peak}};return ['bass','lead','pads','kick','drums'].map(s=>({stem:s,a:sig(s),b:sig(s,rack)}));})()`);for(const {stem,a,b} of result){assert.ok(b.peak>0&&b.peak<=1);if(stem==='kick'||stem==='drums')assert.equal(a.hash,b.hash,stem);else assert.notEqual(a.hash,b.hash,stem);}
});
