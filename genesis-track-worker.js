// Classic worker wrapper: preserve importScripts-based legacy engine and load the
// original GENESIS ES modules only for opt-in long-form generation.
importScripts('./track-worker.js');
const original=self.onmessage;
let bridge=null;
self.onmessage=async e=>{try{
 if(e.data?.opts?.psyGenesis?.enabled&&!bridge){
  bridge=await import('./psy-genesis/long-bridge.mjs');
  globalThis.NikoGenesisBridge=bridge.createLongGenesis;
  globalThis.NikoPeakAudit=(await import('./psy-genesis/peak-audit.mjs')).createPeakAudit;
 }
 original(e);
}catch(error){self.postMessage({type:'error',message:String(error.message||error)});}};
