// Standard MIDI File format 0. No dependencies or network access.
const PPQ=480;
function vlq(n){const a=[n&127];while((n>>=7)>0)a.unshift((n&127)|128);return a}
export function midi({notes,bpm,bars,channel=1}){
 if(!Array.isArray(notes)||!notes.length||notes.length>64||notes.some(n=>!Number.isInteger(n)||n<0||n>127)||!Number.isFinite(bpm)||bpm<60||bpm>220||!Number.isInteger(bars)||bars<1||bars>8||!Number.isInteger(channel)||channel<1||channel>16)throw new RangeError("Paramètres MIDI invalides");
 const tempo=Math.round(60000000/bpm),ch=channel-1;
 const track=[0,255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255,0,255,88,4,4,2,24,8];
 for(let i=0;i<bars*8;i++){const n=notes[i%notes.length];track.push(...vlq(i?48:0),144|ch,n,100,...vlq(192),128|ch,n,0)}
 track.push(...vlq(48),255,47,0);
 const bytes=new Uint8Array(22+track.length),v=new DataView(bytes.buffer);
 bytes.set([77,84,104,100],0);v.setUint32(4,6);v.setUint16(8,0);v.setUint16(10,1);v.setUint16(12,PPQ);
 bytes.set([77,84,114,107],14);v.setUint32(18,track.length);bytes.set(track,22);return bytes;
}
export function nativeArgs({notes,bpm,bars}){
 midi({notes,bpm,bars});return ["--notes",notes.join(","),"--bpm",String(bpm),"--bars",String(bars)];
}
