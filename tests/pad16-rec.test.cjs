'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const {captureWavParts}=require('../sampler/core.js');
function recorder(rate,seconds,handle){
  let Processor;
  const boot=vm.compileFunction(fs.readFileSync(require.resolve('../sampler/recorder-worklet.js'),'utf8'),
    ['sampleRate','AudioWorkletProcessor','registerProcessor']);
  boot(rate,class{constructor(){this.port={postMessage:handle};}},(_,klass)=>{Processor=klass;});
  return new Processor({processorOptions:{seconds}});
}
test('capture de dix minutes : plafond exact à 48 kHz et notification unique',()=>{
  let bytes=0, done=0;
  const rec=recorder(48000,600,m=>{
    if(m.pcm){assert(m.pcm.byteLength<=65536);bytes+=m.pcm.byteLength;}
    if(m.done){assert.equal(m.limited,true);done++;}
  });
  const channel=new Float32Array(128).fill(.35), output=[[channel]];
  for(let i=0;i<225000;i++)assert.equal(rec.process([[channel]],output),i!==224999);
  rec.port.onmessage({data:'stop'});
  assert.equal(bytes,115200000);assert.equal(done,1);
});
test('arrêt manuel, WAV à la fréquence de capture, stéréo et fondu entre blocs',()=>{
  const chunks=[];let done;
  const rec=recorder(1000,600,m=>{if(m.pcm)chunks.push(m.pcm);if(m.done)done=m;});
  const left=new Float32Array(128).fill(.5), right=new Float32Array(128).fill(-.5);
  rec.process([[left,right]],[]);
  rec.process([],[[left]]); // No active input still counts as elapsed audio.
  rec.port.onmessage({data:'stop'});
  assert.equal(done.limited,false);
  const wav=Buffer.concat(captureWavParts(chunks,1000).map(b=>Buffer.from(b)));
  assert.equal(wav.readUInt32LE(4),wav.length-8);
  assert.equal(wav.readUInt32LE(24),1000);
  assert.equal(wav.readUInt32LE(40),256*4);
  assert.equal(wav.readInt16LE(44),0);
  assert.equal(wav.readInt16LE(44+24),16384);
  assert.equal(wav.readInt16LE(44+26),-16384);
  assert.equal(wav.readInt16LE(44+128*4),0);
  assert(wav.includes(Buffer.from('Niko Studio Design\0')));
  const edge=()=>{const b=new ArrayBuffer(4),v=new DataView(b);v.setInt16(0,1000,true);v.setInt16(2,-1000,true);return b;};
  const small=Buffer.concat(captureWavParts(Array.from({length:8},edge),1000).map(b=>Buffer.from(b)));
  assert.deepEqual([0,1,3,4,6,7].map(i=>small.readInt16LE(44+i*4)),[0,250,750,750,250,0]);
});
