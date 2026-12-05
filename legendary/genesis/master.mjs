// SPDX-License-Identifier: GPL-3.0-only
export const RATE=44100;
export function allocateMix(bpm,bars){
 if(!Number.isInteger(bpm)||bpm<60||bpm>220||!Number.isInteger(bars)||bars<1||bars*240/bpm>422)throw Error("Rendu complet limité à 7 minutes");
 return new Float32Array((Math.ceil(RATE*240*bars/bpm)+2*RATE)*2);
}
// Continuous linear interpolation, including the boundary between incoming blocks.
export function mixer(target,{gain=1,pan=0}={}){
 if(!(target instanceof Float32Array)||target.length%2||!Number.isFinite(gain)||gain<0||gain>1||!Number.isFinite(pan)||Math.abs(pan)>1)throw Error("Mixage invalide");
 let expected=0,next=0,rate=0,total=0,lastL=0,lastR=0;
 const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan);
 function add({start,sr,total:count,chunk}){
  if(!(chunk instanceof Float32Array)||!chunk.length||chunk.length%2||start!==expected||!Number.isInteger(sr)||sr<8000||sr>192000||!Number.isInteger(count)||start+chunk.length/2>count||(rate&&rate!==sr)||(total&&total!==count))throw Error("Flux audio discontinu");
  rate=sr;total=count;const end=start+chunk.length/2;
  while(next<target.length/2){
   const p=next*rate/RATE,i=Math.floor(p),f=p-i;
   if(i+1>=end)break;
   if(i<start-1)throw Error("Interpolation hors bloc");
   const a=i-start,b=a+1;
   const x=a<0?lastL:chunk[2*a],y=a<0?lastR:chunk[2*a+1];
   target[next*2]+=l*(x*(1-f)+chunk[2*b]*f);target[next*2+1]+=r*(y*(1-f)+chunk[2*b+1]*f);next++;
  }
  lastL=chunk.at(-2);lastR=chunk.at(-1);expected=end;
 }
 function finish(){
  if(!rate||expected!==total)throw Error("Piste incomplète");
  const missing=target.length/2-next;
  if(missing>Math.ceil(RATE/rate)+2)throw Error("Durée de piste incohérente");
  while(next<target.length/2){target[next*2]+=lastL*l;target[next*2+1]+=lastR*r;next++}
 }
 return {add,finish};
}
export function wav24(pcm){
 if(!(pcm instanceof Float32Array)||!pcm.length||pcm.length%2)throw Error("Signal invalide");
 let peak=0,sum=0;
 for(const x of pcm){if(!Number.isFinite(x))throw Error("Signal non fini");peak=Math.max(peak,Math.abs(x));sum+=x*x}
 if(peak<1e-6)throw Error("Master silencieux");
 const gain=.89/peak,bytes=pcm.length*3,header=new ArrayBuffer(44),v=new DataView(header);
 const s=(i,t)=>{for(let k=0;k<t.length;k++)v.setUint8(i+k,t.charCodeAt(k))};s(0,"RIFF");v.setUint32(4,36+bytes,true);s(8,"WAVE");s(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*6,true);v.setUint16(32,6,true);v.setUint16(34,24,true);s(36,"data");v.setUint32(40,bytes,true);
 const parts=[header],fade=441;
 for(let start=0;start<pcm.length;start+=65536){const n=Math.min(65536,pcm.length-start),b=new Uint8Array(n*3);
 for(let i=0;i<n;i++){const frame=(start+i)>>1,env=Math.min(1,frame/fade,(pcm.length/2-1-frame)/fade),x=Math.round(Math.max(-1,Math.min(1,pcm[start+i]*gain*env))*8388607);b[i*3]=x&255;b[i*3+1]=(x>>8)&255;b[i*3+2]=(x>>16)&255}parts.push(b)}
 return {blob:new Blob(parts,{type:"audio/wav"}),peak,rms:Math.sqrt(sum/pcm.length),gain};
}
