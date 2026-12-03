const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../sampler/core.js');
test('16 voix originales distinctes, finies, non silencieuses et déterministes',()=>{
  const sizes=new Set(), signs=new Set();
  for(let i=0;i<16;i++){
    const a=core.synth(i,8000), b=core.synth(i,8000);
    assert.deepEqual(a,b);assert(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert(a.some(x=>Math.abs(x)>.08));sizes.add(a.length);
    signs.add(Array.from(a.slice(48,72)).join(','));
  }
  assert.equal(signs.size,16);assert(sizes.size>10);
});
test('recettes A–D : une grille isolée et swing monotone sans décaler la mesure',()=>{
  const a=core.blank(), b=core.blank();
  a[1][3]=.8;assert.equal(b[1][3],0);
  assert.equal(core.timeFor(16,120,40),2);
  assert(core.timeFor(1,120,40)>core.timeFor(1,120,0));
  const n=core.schedule(a,120,40,2);
  assert.equal(n.length,2);assert.equal(n[0][1],1);assert.equal(n[0][2],.8);
  assert(Math.abs(n[1][0]-n[0][0]-2)<1e-10);
  assert(core.schedule(core.demo(),128,12,4).length>60);
});
test('WAV PCM16 stéréo valide, crédit unique, atténuation des pics et rejet des NaN',()=>{
  const w=Buffer.from(core.pcmWav([[2,NaN],[1,-.5]],44100));
  assert.equal(w.toString('ascii',0,4),'RIFF');assert.equal(w.readUInt32LE(4),w.length-8);
  assert.equal(w.toString('ascii',8,12),'WAVE');assert.equal(w.readUInt16LE(22),2);
  assert.equal(w.readUInt32LE(24),44100);assert.equal(w.readUInt16LE(34),16);assert.equal(w.readUInt32LE(40),8);
  assert.equal(w.readInt16LE(48),0);assert(w.readInt16LE(44)<32767);
  assert.equal(w.toString('ascii',52,56),'LIST');assert(w.includes(Buffer.from('IART')));assert(w.includes(Buffer.from('Niko Studio Design\0')));
});

test('FX : réglages rétrocompatibles, fréquence logarithmique et feedback borné',()=>{
  const F=require('../sampler/fx.js');
  const d=F.normalize({level:75});
  assert.equal(d.filterType,'off');
  for(const k of ['drive','crush','delayMix','verbMix','tremDepth','eqGain'])assert.equal(d[k],0);
  assert.equal(d.cutoff,75);
  assert.equal(d.delayTime,250);
  assert.equal(F.normalize({filterType:'lowshelf',eqGain:99,verbType:'hall'}).eqGain,18);
  assert.equal(F.normalize({verbType:'invented'}).verbType,'room');
  assert.equal(F.bits(100),4);
  assert.equal(F.normalize({filterType:'allpass',feedback:100}).filterType,'off');
  assert.equal(F.normalize({feedback:100}).feedback,65);
  assert.equal(F.normalize({cutoff:NaN,delayTime:-2}).delayTime,40);
  assert.equal(F.cutoffHz(0),30);
  assert.equal(F.cutoffHz(100),18000);
});

test('découpe non destructive : limites, inversion stéréo et fondu',()=>{
  const S=require('../sampler/samples.js');
  const ctx={createBuffer(numberOfChannels,length,sampleRate){
    const data=Array.from({length:numberOfChannels},()=>new Float32Array(length));
    return {length,sampleRate,numberOfChannels,getChannelData:i=>data[i]};
  }};
  const original=ctx.createBuffer(2,100,1000);
  for(let i=0;i<100;i++){original.getChannelData(0)[i]=i;original.getChannelData(1)[i]=-i;}
  assert.equal(S.slice(ctx,original,{}),original);
  assert.deepEqual(S.normalize({trimStart:1300,trimEnd:-1,reverse:true}),{trimStart:995,trimEnd:1000,reverse:true});
  const clipped=S.slice(ctx,original,{trimStart:200,trimEnd:600,reverse:true});
  assert.equal(clipped.length,40);
  assert.equal(clipped.getChannelData(0)[7],52);assert.equal(clipped.getChannelData(1)[7],-52);
  assert.equal(clipped.getChannelData(0)[0],0);assert.equal(clipped.getChannelData(0)[39],0);
  assert.equal(original.getChannelData(0)[59],59);
});

test('répartition de la zone sélectionnée : tranches stéréo égales, inversion et source intacte',()=>{
  const S=require('../sampler/samples.js');
  const context={createBuffer:(channels,length,rate)=>{
    const data=Array.from({length:channels},()=>new Float32Array(length));
    return {numberOfChannels:channels,length,sampleRate:rate,getChannelData:i=>data[i]};
  }};
  const source=context.createBuffer(2,100,1000);
  source.getChannelData(0).set(Array.from({length:100},(_,i)=>i/100));
  source.getChannelData(1).set(Array.from({length:100},(_,i)=>-i/100));
  const clips=S.split(context,source,{trimStart:200,trimEnd:800,reverse:true},4);
  assert.deepEqual(clips.map(x=>x.length),[15,15,15,15]);
  assert(Math.abs(clips[0].getChannelData(0)[7]-.72)<1e-6);
  assert(Math.abs(clips[3].getChannelData(1)[7]+.27)<1e-6);
  assert.equal(clips[0].getChannelData(0)[0],0);
  assert(Math.abs(source.getChannelData(0)[79]-.79)<1e-6);
  assert.throws(()=>S.split(context,source,{trimStart:0,trimEnd:10},8),/trop courte/);
});
