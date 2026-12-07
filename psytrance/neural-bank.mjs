// Studio Niko — local note bank adapter; no network or model dependency.
export function midiFromFilename(name){
 const m=/^(?:midi[-_])?(\d{1,3})(?:[-_].*)?\.wav$/i.exec(name);
 if(!m||Number(m[1])>127)throw Error("Nom attendu : 60.wav ou 60-lead.wav (note MIDI).");
 return Number(m[1]);
}

export function decodeNote(buffer){
 const v=new DataView(buffer); const tag=p=>String.fromCharCode(...new Uint8Array(buffer,p,4));
 if(v.byteLength<44||v.byteLength>8*1024*1024||tag(0)!=="RIFF"||tag(8)!=="WAVE")throw Error("WAV PCM invalide.");
 let fmt=null, data=null;
 for(let p=12;p+8<=v.byteLength;){const n=v.getUint32(p+4,true),q=p+8;if(n>v.byteLength-q)throw Error("Bloc WAV tronqué.");if(tag(p)==="fmt "&&n>=16)fmt={format:v.getUint16(q,true),ch:v.getUint16(q+2,true),rate:v.getUint32(q+4,true),align:v.getUint16(q+12,true),bits:v.getUint16(q+14,true)};if(tag(p)==="data"&&!data)data={q,n};p=q+n+(n%2);}
 if(!fmt||!data)throw Error("WAV sans format ou données.");
 const {format,ch,rate,align,bits}=fmt,bytes=bits/8;
 if(![1,2].includes(ch)||rate<8000||rate>96000||!((format===1&&[16,24,32].includes(bits))||(format===3&&bits===32))||align!==ch*bytes||data.n%align)throw Error("WAV PCM 16/24/32 bits ou float32 mono/stéréo requis.");
 const frames=data.n/align;if(frames<rate*.05||frames>rate*5)throw Error("Note de 0,05 à 5 secondes requise.");
 const mono=new Float32Array(frames);let mean=0;
 for(let i=0;i<frames;i++){let x=0;for(let j=0;j<ch;j++){const p=data.q+i*align+j*bytes;let y;if(format===3)y=v.getFloat32(p,true);else if(bits===16)y=v.getInt16(p,true)/32768;else if(bits===24)y=((v.getUint8(p)|v.getUint8(p+1)<<8|v.getUint8(p+2)<<16)<<8>>8)/8388608;else y=v.getInt32(p,true)/2147483648;if(!Number.isFinite(y)||Math.abs(y)>8)throw Error("Signal audio invalide.");x+=y/ch;}mono[i]=x;mean+=x/frames;}
 const n=Math.floor(frames*24000/rate),out=new Float32Array(n),cut=Math.min(1,24000/rate)*.9;let peak=0;
 for(let i=0;i<n;i++){const pos=i*rate/24000,c=Math.floor(pos);let sum=0,w=0;for(let j=c-16;j<=c+16;j++){if(j<0||j>=frames)continue;const d=pos-j;if(Math.abs(d)>=16)continue;const z=Math.PI*d*cut,k=(z===0?1:Math.sin(z)/z)*(.5+.5*Math.cos(Math.PI*d/16))*cut;sum+=(mono[j]-mean)*k;w+=k;}const x=(sum/(w||1))*Math.min(1,i/96,(n-1-i)/480);out[i]=x;peak=Math.max(peak,Math.abs(x));}
 if(peak<.0005)throw Error("Note silencieuse ou annulation stéréo.");const gain=Math.min(4,.85/peak);for(let i=0;i<n;i++)out[i]*=gain;return out;
}

export function makePrompt(role,note,description){
 if(!["lead","stabs"].includes(role)||!Number.isInteger(note)||note<0||note>127)throw Error("Instrument ou note invalide.");
 const names=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],pitch=names[note%12]+(Math.floor(note/12)-1);
 return `Single isolated ${role==="lead"?"psytrance synthesizer lead":"psytrance synthesizer stab"} note, ${pitch} (MIDI ${note}), ${String(description).trim().slice(0,600)}, dry mono-compatible, clean attack and decay, no beat, no drums, no bassline, no vocals, no melody, no chord progression, no delay or reverb, 1.5 seconds.`;
}

export function buildBank(entries){
 if(!Array.isArray(entries)||entries.length<1||entries.length>12)throw Error("1 à 12 notes requises.");
 const roots=entries.map(e=>({note:midiFromFilename(e.name),data:decodeNote(e.buffer)})).sort((a,b)=>a.note-b.note);
 if(new Set(roots.map(r=>r.note)).size!==roots.length)throw Error("Notes MIDI en double.");return {roots};
}
