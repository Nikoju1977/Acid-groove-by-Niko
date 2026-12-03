/* SPDX-License-Identifier: MIT */
'use strict';
((root) => {
  const maxBytes=3*1024*1024, lifetime=24*60*60*1000;
  let cache;
  function database(){
    if(!cache)cache=new Promise((resolve,reject)=>{
      const req=root.indexedDB.open('studio-niko-acid-groove-patch',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('audio',{keyPath:'direction'});
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();cache=null;};resolve(req.result);};
      req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Stockage local bloqué.'));
    }).catch(err=>{cache=null;throw err;});
    return cache;
  }
  async function transact(mode,action){
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('audio',mode), req=action(tx.objectStore('audio'));
      tx.oncomplete=()=>resolve(req.result);
      tx.onerror=tx.onabort=()=>reject(tx.error||req.error||Error('Stockage local indisponible.'));
    });
  }
  function valid(r){
    return r&&['toPad','toGroove'].includes(r.direction)&&r.audio instanceof Blob&&r.audio.type==='audio/wav'&&
      r.audio.size>=44&&r.audio.size<=maxBytes&&typeof r.name==='string'&&r.name.length>0&&r.name.length<=45&&
      !/[\u0000-\u001f\u007f]/u.test(r.name)&&Number.isInteger(r.bpm)&&r.bpm>=90&&r.bpm<=300&&
      (r.direction==='toPad'||(r.bpm<=240&&[1,2,4].includes(r.bars)));
  }
  async function send(record){
    if(!valid(record))throw Error('Patch audio invalide.');
    return transact('readwrite',s=>s.put({...record,when:Date.now()}));
  }
  async function get(direction){
    const r=await transact('readonly',s=>s.get(direction));
    return valid(r)&&Number.isFinite(r.when)&&r.when<=Date.now()&&Date.now()-r.when<=lifetime?r:null;
  }
  async function readLoop(record){
    if(!valid(record)||record.direction!=='toGroove')throw Error('Groove local invalide.');
    const bytes=await record.audio.arrayBuffer(),d=new DataView(bytes);
    const sig=(offset,str)=>Array.from(str,(c,i)=>d.getUint8(offset+i)===c.charCodeAt(0)).every(Boolean);
    const n=d.getUint32(40,true), align=4, expected=Math.ceil(44100*240*record.bars/record.bpm);
    if(!sig(0,'RIFF')||!sig(8,'WAVEfmt ')||!sig(36,'data')||d.getUint32(4,true)!==bytes.byteLength-8||
       d.getUint32(16,true)!==16||d.getUint16(20,true)!==1||d.getUint16(22,true)!==2||
       d.getUint32(24,true)!==44100||d.getUint16(32,true)!==align||d.getUint16(34,true)!==16||
       n+44>bytes.byteLength||n%align||Math.abs(n/align-expected)>1)throw Error('WAV du PAD illisible ou durée incohérente.');
    const pcm=new Int16Array(n/2);let peak=0;
    for(let i=0;i<pcm.length;i++){pcm[i]=d.getInt16(44+2*i,true);peak=Math.max(peak,Math.abs(pcm[i]));}
    if(peak<8)throw Error('Le groove du PAD est silencieux.');
    return {bpm:record.bpm,bars:record.bars,pcm};
  }
  const api={valid,send,get,readLoop};
  if(typeof module==='object')module.exports=api;else root.NikoAudioPatch=api;
})(globalThis);
