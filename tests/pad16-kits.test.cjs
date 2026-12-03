'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const C=require('../sampler/core.js'), K=require('../sampler/kits.js');
const setting=raw=>({tune:Number.isInteger(raw.tune)&&Math.abs(raw.tune)<=24?raw.tune:0});
const project=()=>({m:[C.demo(),C.blank(),C.blank(),C.blank()],bpm:127,swing:32,s:Array.from({length:16},()=>({tune:0}))});
const pad={i:5,name:'Sample',audio:new Blob([Uint8Array.of(1,2,3,4)])}, cap=1024;
test('kit transportable : patterns, réglages et octets audio inchangés',async()=>{
  const before=project();before.s[5].tune=-2;
  const packed=K.pack(before,[pad],setting,cap), {config,records}=await K.open(packed,setting,cap);
  assert.deepEqual(config,before);
  assert.equal(records[0].i,5);assert.equal(records[0].name,'Sample');
  assert.deepEqual(new Uint8Array(await records[0].audio.arrayBuffer()),Uint8Array.of(1,2,3,4));
});
test('kit local : rejet des troncatures, des doublons, de l’en-tête invalide et des réglages hors limites',async()=>{
  const good=K.pack(project(),[pad],setting,cap);
  await assert.rejects(K.open(good.slice(0,good.size-1),setting,cap),/incohérente/);
  await assert.rejects(K.open(new Blob([good,Uint8Array.of(5)]),setting,cap),/incohérente/);
  await assert.rejects(K.open(new Blob(['XXXXXXXX',new Uint8Array(12)]),setting,cap),/nikokit/);
  const wrong=new Uint8Array(await good.arrayBuffer());
  new DataView(wrong.buffer).setUint32(8,65537,true);
  await assert.rejects(K.open(new Blob([wrong]),setting,cap),/nikokit/);
  assert.throws(()=>K.pack(project(),[pad,pad],setting,cap),/sample invalide/);
  assert.throws(()=>K.pack(project(),[pad],setting,3),/sample invalide/);
  const bad=project();bad.s[1].tune=924;
  assert.throws(()=>K.pack(bad,[pad],setting,cap),/pad invalide/);
  const badGrid=project();badGrid.m[0][0][0]=2;
  assert.throws(()=>K.pack(badGrid,[pad],setting,cap),/séquences/);
});
