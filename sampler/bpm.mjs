/* SPDX-License-Identifier: MIT */
import stretch from './vendor/SignalsmithStretch.mjs';

const MIN_BPM=45, MAX_BPM=240, MAX_SECONDS=15;
stretch.moduleUrl=new URL('./vendor/SignalsmithStretch.mjs',import.meta.url).href;

export function stretchPlan(length,sampleRate,sourceBpm,targetBpm){
  if(![sourceBpm,targetBpm].every(n=>Number.isFinite(n)&&n>=MIN_BPM&&n<=MAX_BPM)){
    throw Error('Renseigne un tempo source entre 45 et 240 BPM.');
  }
  const speed=targetBpm/sourceBpm;
  if(speed<.5||speed>2)throw Error('Écart de tempo trop important : limite le rapport entre 0,5× et 2×.');
  if(!Number.isSafeInteger(length)||!Number.isFinite(sampleRate)||sampleRate<8000||length<Math.round(sampleRate*.2)){
    throw Error('Choisis une boucle d’au moins 0,2 s.');
  }
  const frames=Math.round(length/speed);
  if(frames>sampleRate*MAX_SECONDS)throw Error('La boucle calée dépasserait 15 secondes.');
  return {speed,frames};
}

export async function alignSample(buffer,sourceBpm,targetBpm){
  const {sampleRate,numberOfChannels:channels}=buffer;
  const {speed,frames}=stretchPlan(buffer.length,sampleRate,sourceBpm,targetBpm);
  if(speed===1)return buffer;
  const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
  if(!Offline||!globalThis.AudioWorkletNode)throw Error('Calage indisponible dans ce navigateur.');
  if(channels!==1&&channels!==2)throw Error('Seules les boucles mono et stéréo sont prises en charge.');
  // Warm up the processor before copying the exact, tempo-aligned target window.
  const lead=Math.ceil(sampleRate*.25), start=lead/sampleRate;
  const context=new Offline(channels,lead+frames,sampleRate);
  if(!context.audioWorklet)throw Error('Ouvre le sampler en HTTPS ou sur localhost.');
  let node,timeout,aborted=false;
  const render=async()=>{
    node=await stretch(context,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[channels]});
    if(aborted){node.port.close();return;}
    const latency=await node.latency();
    if(latency>=start)throw Error('Le navigateur ne peut pas préparer cette boucle.');
    const input=Array.from({length:channels},(_,i)=>buffer.getChannelData(i).slice());
    await node.addBuffers(input,input.map(ch=>ch.buffer));
    // This pinned release explicitly reads outputTime in addition to output.
    await node.start({active:true,input:0,output:start,outputTime:start,rate:speed,semitones:0});
    if(aborted)return;
    node.connect(context.destination);
    const rendered=await context.startRendering();
    const clip=context.createBuffer(channels,frames,sampleRate);
    let peak=0;
    for(let i=0;i<channels;i++){
      const data=rendered.getChannelData(i).subarray(lead,lead+frames);
      for(const value of data){
        if(!Number.isFinite(value))throw Error('La boucle calée contient des échantillons invalides.');
        peak=Math.max(peak,Math.abs(value));
      }
      clip.copyToChannel(data,i);
    }
    if(peak<1e-7&&input.some((_,i)=>buffer.getChannelData(i).some(v=>Math.abs(v)>1e-6))){
      throw Error('Aucun son n’a été rendu ; le pad est inchangé.');
    }
    return clip;
  };
  try{
    return await Promise.race([render(),new Promise((_,reject)=>{
      timeout=setTimeout(()=>{aborted=true;reject(Error('Le calage a pris trop de temps. Réessaie avec une boucle plus courte.'));},15000);
    })]);
  }finally{
    clearTimeout(timeout);
    if(node){node.disconnect();node.port.close();}
  }
}
