/* SPDX-License-Identifier: MIT */
'use strict';
class NikoPadRecorder extends AudioWorkletProcessor {
  constructor({processorOptions:{seconds}}){
    super();
    this.left=new Float32Array(4096);
    this.right=new Float32Array(4096);
    this.count=0;
    this.remaining=Math.floor(sampleRate*seconds);
    this.active=true;
    this.port.onmessage=e=>{if(e.data==='stop')this.finish();};
  }
  flush(){
    if(!this.count)return;
    const left=this.left.slice(0,this.count),right=this.right.slice(0,this.count);
    this.port.postMessage({left,right},[left.buffer,right.buffer]);
    this.count=0;
  }
  finish(){
    if(!this.active)return;
    this.active=false;
    this.flush();
    this.port.postMessage({done:true});
  }
  process(inputs){
    if(!this.active)return false;
    const [left,right=left]=inputs[0]||[];
    if(!left)return true;
    const length=Math.min(this.remaining,left.length);
    for(let i=0;i<length;i++){
      this.left[this.count]=left[i];this.right[this.count++]=right[i];
      if(this.count===4096)this.flush();
    }
    this.remaining-=length;
    if(this.remaining===0)this.finish();
    return this.active;
  }
}
registerProcessor('niko-pad-recorder',NikoPadRecorder);
