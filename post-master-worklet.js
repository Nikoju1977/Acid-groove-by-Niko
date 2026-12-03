'use strict';
// Pass-through stereo PCM capture at the actual AudioContext rate.
class NikoMasterCapture extends AudioWorkletProcessor {
 constructor(){
  super();this.id=0;this.limit=0;this.frames=0;this.pending=null;this.at=0;
  this.port.onmessage=({data})=>{
   if(data.type==='start' && !this.id){
    this.id=data.id;this.limit=data.limit;this.frames=0;this.at=0;this.pending=new ArrayBuffer(16384);this.view=new DataView(this.pending);
    this.port.postMessage({type:'started',id:this.id});
   }else if(data.type==='stop'&&data.id===this.id)this.finish(false);
  };
 }
 flush(){
  if(!this.at)return;
  const pcm=this.at===4096?this.pending:this.pending.slice(0,this.at*4);
  this.port.postMessage({type:'pcm',id:this.id,pcm},[pcm]);this.at=0;
  this.pending=new ArrayBuffer(16384);this.view=new DataView(this.pending);
 }
 finish(capped){
  this.flush();this.port.postMessage({type:'done',id:this.id,frames:this.frames,capped});
  this.id=0;this.pending=null;this.view=null;
 }
 process(inputs,outputs){
  const [l,r]=inputs[0]??[],o=outputs[0];if(!o?.length)return true;
  for(let i=0;i<o[0].length;i++){
   const L=Number.isFinite(l?.[i])?l[i]:0,R=Number.isFinite(r?.[i])?r[i]:L;
   o[0][i]=L;if(o[1])o[1][i]=R;
   if(!this.id||!l)continue;
   this.view.setInt16(this.at*4,Math.round(Math.max(-1,Math.min(1,L))*32767),true);
   this.view.setInt16(this.at*4+2,Math.round(Math.max(-1,Math.min(1,R))*32767),true);
   this.at++;this.frames++;
   if(this.at===4096)this.flush();
   if(this.frames>=this.limit)this.finish(true);
  }
  return true;
 }
}
registerProcessor('niko-post-master-capture',NikoMasterCapture);
