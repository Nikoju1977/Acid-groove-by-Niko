// SPDX-License-Identifier: GPL-3.0-only
import {events} from "./score.mjs";
import {allocateMix,mixer,wav24} from "./master.mjs";
export async function fullRender(score,files,signal,onProgress=()=>{}){
 if(score.config.minutes>7)throw Error("Le WAV complet est limité à 7 minutes ; MIDI jusqu’à 15 minutes.");
 if(files.length!==score.tracks.length||files.some(f=>!f))throw Error("Charge une ROM autorisée par machine.");for(let i=0;i<files.length;i++)window.NikoGmr.romFile(files[i],score.tracks[i].machine);
 const pcm=allocateMix(score.bpm,score.bars);
 for(let i=0;i<score.tracks.length;i++){
  if(signal.aborted)throw Error("Annulé");
  const track=score.tracks[i],rom=await files[i].arrayBuffer();
  if(signal.aborted)throw Error("Annulé");
  const mix=mixer(pcm,{gain:track.role==="bass"?.8:.55,pan:i===0?0:i%2?-.18:.18});
  await new Promise((resolve,reject)=>{
   const w=new Worker("./long-worker.js");let timer,settled=false;
   const stop=e=>{if(settled)return;settled=true;clearTimeout(timer);signal.removeEventListener("abort",cancel);w.terminate();e?reject(e):resolve()};
   const cancel=()=>stop(Error("Annulé"));signal.addEventListener("abort",cancel,{once:true});
   const watchdog=()=>{clearTimeout(timer);timer=setTimeout(()=>stop(Error("Moteur sans réponse : "+track.machine)),180000)};watchdog();
   w.onerror=e=>stop(Error(e.message));
   w.onmessage=({data:d})=>{try{watchdog();if(d.error)throw Error(track.machine+" : "+d.error);if(d.done){mix.finish();stop();return}if(!d.chunk)throw Error("Bloc DSP absent");mix.add(d);onProgress((i+(d.start+d.chunk.length/2)/d.total)/score.tracks.length,track.machine);w.postMessage({ack:true})}catch(e){stop(e)}};
   try{w.postMessage({options:{machine:track.machine,bpm:score.bpm,bars:score.bars,events:events(track.notes)},rom},[rom])}catch(e){stop(e)}
  });
 }
 if(signal.aborted)throw Error("Annulé");
 return wav24(pcm);
}
