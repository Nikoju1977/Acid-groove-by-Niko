import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBank,decodeNote,makePrompt,midiFromFilename} from './neural-bank.mjs';
function wave(rate=44100,silent=false){
 const n=Math.floor(rate*.2),b=new ArrayBuffer(44+n*2),v=new DataView(b);
 for(const [p,s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<4;i++)v.setUint8(p+i,s.charCodeAt(i));
 v.setUint32(4,b.byteLength-8,true);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)v.setInt16(44+2*i,silent?0:Math.round(16000*Math.sin(i*2*Math.PI*261.63/rate)),true);
 return b;
}
test('PCM bank is finite, resampled, bounded, faded and sorted',()=>{
 const b=buildBank([{name:'72.wav',buffer:wave()},{name:'60-lead.wav',buffer:wave(48000)}]);
 assert.deepEqual(b.roots.map(r=>r.note),[60,72]);
 for(const r of b.roots){assert.equal(r.data.length,4800);assert.ok(r.data.every(x=>Number.isFinite(x)&&Math.abs(x)<=.851));assert.equal(Math.abs(r.data.at(-1)),0);assert.ok(r.data.some(x=>Math.abs(x)>.1));}
});
test('reject invalid, silent or duplicate notes',()=>{
 assert.throws(()=>decodeNote(new ArrayBuffer(12)));
 assert.throws(()=>decodeNote(wave(24000,true)));
 assert.throws(()=>buildBank([]));
 assert.throws(()=>buildBank([{name:'60.wav',buffer:wave()},{name:'60-duplicate.wav',buffer:wave()}]));
 assert.throws(()=>midiFromFilename('128.wav'));
});
test('prompt is explicit about pitch and isolation',()=>{assert.match(makePrompt('lead',60,'liquid FM'),/C4 \(MIDI 60\)/);assert.throws(()=>makePrompt('bass',60,'test'));});
