/* SPDX-License-Identifier: MIT */
'use strict';
((root) => {
  const maxBytes=12*1024*1024,maxDuration=15;
  const bound=(x,min,max,otherwise)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):otherwise;
  function normalize(raw={}){
    const trimStart=bound(raw?.trimStart,0,995,0);
    return {trimStart,trimEnd:bound(raw?.trimEnd,trimStart+5,1000,1000),reverse:raw?.reverse===true};
  }
  function slice(c,original,raw){
    const {trimStart,trimEnd,reverse}=normalize(raw);
    if(trimStart===0&&trimEnd===1000&&!reverse)return original;
    const start=Math.min(original.length-1,Math.floor(original.length*trimStart/1000));
    const end=Math.max(start+1,Math.ceil(original.length*trimEnd/1000)),len=end-start,rate=original.sampleRate;
    const clip=c.createBuffer(original.numberOfChannels,len,rate);
    const fade=Math.min(Math.round(rate*.003),Math.floor(len/3));
    for(let i=0;i<original.numberOfChannels;i++){
      const src=original.getChannelData(i),dst=clip.getChannelData(i);
      for(let j=0;j<len;j++){
        const gain=fade?Math.min(1,j/fade,(len-1-j)/fade):1;
        dst[j]=src[reverse?end-1-j:start+j]*gain;
      }
    }
    return clip;
  }
  let dbPromise;
  function db(){
    if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
      const req=root.indexedDB.open('niko-pad16-sounds',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('pads',{keyPath:'i'});
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();dbPromise=null;};resolve(req.result);};
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('Stockage local bloqué.'));
    }).catch(e=>{dbPromise=null;throw e;});
    return dbPromise;
  }
  async function run(mode,operate){
    const conn=await db();
    return new Promise((resolve,reject)=>{
      const tx=conn.transaction('pads',mode), req=operate(tx.objectStore('pads'));
      tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error||Error('Stockage indisponible.'));
    });
  }
  function valid(r){
    return Number.isInteger(r?.i)&&r.i>=0&&r.i<16&&typeof r.name==='string'&&r.name.length<=45&&
      r.audio instanceof Blob&&r.audio.size>0&&r.audio.size<=maxBytes;
  }
  const api={normalize,slice,valid,maxBytes,maxDuration,all:()=>run('readonly',s=>s.getAll()),
    save:r=>run('readwrite',s=>s.put(r)),remove:i=>run('readwrite',s=>s.delete(i))};
  if(typeof module==='object')module.exports=api;else root.NikoPadSamples=api;
})(globalThis);
