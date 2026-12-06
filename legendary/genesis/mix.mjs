// SPDX-License-Identifier: GPL-3.0-only
export function decodeWav(buffer){
 const v=new DataView(buffer);if(v.byteLength<44||v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645||v.getUint32(36)!==0x64617461||v.getUint16(20,true)!==1||v.getUint16(22,true)!==2||v.getUint16(34,true)!==16)throw Error("WAV PCM stéréo invalide");
 const rate=v.getUint32(24,true),bytes=v.getUint32(40,true);if(rate<8000||rate>192000||bytes%4||bytes!==v.byteLength-44)throw Error("WAV incomplet");
 return {rate,frames:bytes/4,at:(i,ch)=>v.getInt16(44+4*i+2*ch,true)/32768};
}
export function mixStems(stems,bpm,bars){
 if(!stems.length||stems.length>6||!Number.isInteger(bars)||bars<1||bars>4||!Number.isFinite(bpm)||bpm<60||bpm>220)throw Error("Mix invalide");
 const sr=44100,frames=Math.ceil(sr*240*bars/bpm),pcm=new Float32Array(frames*2);
 for(const stem of stems){const s=decodeWav(stem.bytes),ratio=s.rate/sr,pan=stem.pan??0,gain=stem.gain??1;if(!Number.isFinite(pan)||Math.abs(pan)>1||!Number.isFinite(gain)||gain<0||gain>1)throw Error("Mixage invalide");
  if(s.frames<Math.floor((frames-1)*ratio))throw Error("Stem trop court");
  const l=Math.sqrt(1-pan),r=Math.sqrt(1+pan);
  for(let i=0;i<frames;i++){const p=i*ratio,a=Math.min(s.frames-1,Math.floor(p)),b=Math.min(s.frames-1,a+1),f=p-Math.floor(p);pcm[2*i]+=gain*l*(s.at(a,0)*(1-f)+s.at(b,0)*f);pcm[2*i+1]+=gain*r*(s.at(a,1)*(1-f)+s.at(b,1)*f);}
 }
 let peak=0;const fade=Math.round(sr*.005);for(let i=0;i<frames;i++){const env=Math.min(1,i/fade,(frames-1-i)/fade);for(let ch=0;ch<2;ch++){const j=i*2+ch;pcm[j]*=env;peak=Math.max(peak,Math.abs(pcm[j]));}}
 if(peak<1e-6)throw Error("Mix silencieux");
 const gain=Math.min(1,.95/peak);for(let i=0;i<pcm.length;i++)pcm[i]*=gain;
 return {pcm,sr,peak:peak*gain};
}
