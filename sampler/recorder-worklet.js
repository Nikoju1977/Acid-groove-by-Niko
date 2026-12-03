/* SPDX-License-Identifier: MIT */
'use strict';
const BLOCK=16384;
class NikoPadRecorder extends AudioWorkletProcessor {
  constructor({processorOptions={}}={}){
    super();
    const seconds=Number(processorOptions.seconds);
    this.remaining=Math.max(1,Math.floor(sampleRate*(seconds>0?Math.min(seconds,600):600)));
    this.active=true;
    this.allocate();
    this.port.onmessage=e=>{if(e.data==='stop')this.finish(false);};
  }
  allocate(){this.bytes=new ArrayBuffer(BLOCK*4);this.view=new DataView(this.bytes);this.count=0;}
  flush(){
    if(!this.count)return;
    const pcm=this.count===BLOCK?this.bytes:this.bytes.slice(0,this.count*4);
    this.port.postMessage({pcm},[pcm]);this.allocate();
  }
  finish(limited){
    if(!this.active)return;
    this.active=false;this.flush();
    this.port.postMessage({done:true,limited});
  }
  process(inputs,outputs){
    if(!this.active)return false;
    const [left,right=left]=inputs[0]||[];
    const length=Math.min(this.remaining,left?.length??outputs[0]?.[0]?.length??128);
    for(let i=0;i<length;i++){
      const l=Math.max(-1,Math.min(1,left?.[i]??0)),r=Math.max(-1,Math.min(1,right?.[i]??0));
      this.view.setInt16(this.count*4,Math.round(l*(l<0?32768:32767)),true);
      this.view.setInt16(this.count*4+2,Math.round(r*(r<0?32768:32767)),true);
      if(++this.count===BLOCK)this.flush();
    }
    this.remaining-=length;
    if(this.remaining===0)this.finish(true);
    return this.active;
  }
}
registerProcessor('niko-pad-recorder',NikoPadRecorder);
