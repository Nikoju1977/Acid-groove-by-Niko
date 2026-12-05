/* SPDX-License-Identifier: GPL-3.0-only */
// Convert a real stereo render to an exact 44.1kHz musical loop for the existing local audio inbox.
(function(root){
function loop(bytes,{bpm,bars}){
 if(!Number.isInteger(bpm)||bpm<90||bpm>220||![1,2,4].includes(bars))throw Error("Patch : 1, 2 ou 4 mesures, 90–220 BPM.");
 const d=new DataView(bytes),sig=(i,s)=>[...s].every((c,j)=>d.getUint8(i+j)===c.charCodeAt(0));
 if(bytes.byteLength<44||!sig(0,"RIFF")||!sig(8,"WAVEfmt ")||!sig(36,"data")||d.getUint32(16,true)!==16||d.getUint16(20,true)!==1||d.getUint16(22,true)!==2||d.getUint16(34,true)!==16||d.getUint16(32,true)!==4)throw Error("WAV stéréo PCM invalide.");
 const rate=d.getUint32(24,true),frames=d.getUint32(40,true)/4,n=Math.ceil(44100*240*bars/bpm),body=Math.round(rate*240*bars/bpm);
 if(rate<8000||rate>192000||!Number.isInteger(frames)||44+frames*4>bytes.byteLength||frames<body||body<2)throw Error("Durée WAV incohérente.");
 const b=new ArrayBuffer(44+n*4),v=new DataView(b);new Uint8Array(b,0,44).set(new Uint8Array(bytes,0,44));
 v.setUint32(4,b.byteLength-8,true);v.setUint32(24,44100,true);v.setUint32(28,176400,true);v.setUint32(40,n*4,true);
 let peak=0;const fade=220;
 for(let i=0;i<n;i++){const p=Math.min(body-1,i*rate/44100),j=Math.floor(p),k=Math.min(body-1,j+1),t=p-j,g=Math.min(1,i/fade,(n-1-i)/fade);for(let c=0;c<2;c++){const a=d.getInt16(44+j*4+c*2,true),z=d.getInt16(44+k*4+c*2,true),x=Math.round((a+(z-a)*t)*g);v.setInt16(44+i*4+c*2,x,true);peak=Math.max(peak,Math.abs(x));}}
 if(peak<8)throw Error("Boucle silencieuse.");
 return new Blob([b],{type:"audio/wav"});
}
const api={loop};if(typeof module==="object")module.exports=api;else root.NikoGmrPatch=api;
})(globalThis);
