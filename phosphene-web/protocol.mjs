// SPDX-License-Identifier: AGPL-3.0-or-later
export const styles = ["Goa","Full-On","Progressive","Dark Forest","Hi-Tech"];
export function makeArgs(input) {
  const {style, seconds, seed, bpm, rate = 44100} = input || {};
  if (!styles.includes(style)) throw new Error("Style invalide");
  if (!Number.isInteger(seconds) || seconds < 10 || seconds > 420) throw new Error("Durée: 10 à 420 secondes");
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 4294967295) throw new Error("Seed invalide");
  if (!Number.isInteger(bpm) || bpm < 100 || bpm > 190) throw new Error("Tempo invalide");
  if (![44100,48000].includes(rate)) throw new Error("Fréquence invalide");
  return ["--seconds",String(seconds),"--sr",String(rate),"--seed",String(seed),
    "--set","compose.style="+style,"--set","compose.style_mix=Off",
    "--set","compose.bpm="+bpm,"--quality","quest","--pcm24","--out","/output.wav","--report"];
}
export function checkWav(bytes, expected = {}) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 44) throw new Error("WAV vide");
  const tag = p => String.fromCharCode(...bytes.subarray(p,p+4));
  if (tag(0)!=="RIFF" || tag(8)!=="WAVE") throw new Error("WAV invalide");
  const v = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if (v.getUint32(4,true)+8 !== bytes.length) throw new Error("RIFF tronqué");
  let rate=0, frames=0, dataStart=-1, p=12;
  for(;p+8<=bytes.length;) {
    const n=v.getUint32(p+4,true), start=p+8, end=start+n+(n%2);
    if(end>bytes.length) throw new Error("Bloc WAV tronqué");
    if(tag(p)==="fmt ") {
      if(rate || n<16) throw new Error("Bloc fmt invalide");
      const format=v.getUint16(start,true), channels=v.getUint16(start+2,true);
      rate=v.getUint32(start+4,true);
      if(format!==1 || channels!==2 || v.getUint16(start+14,true)!==24 ||
         ![44100,48000].includes(rate) || v.getUint16(start+12,true)!==6 ||
         v.getUint32(start+8,true)!==rate*6) throw new Error("PCM stéréo 24 bits absent");
    }
    if(tag(p)==="data") {
      if(dataStart!==-1 || !n || n%6) throw new Error("Bloc audio invalide");
      dataStart=start;frames=n/6;
    }
    p=end;
  }
  if(p!==bytes.length || !rate || dataStart<0) throw new Error("WAV incomplet");
  if(expected.rate && rate!==expected.rate) throw new Error("Fréquence de sortie incorrecte");
  if(expected.seconds && Math.abs(frames-expected.seconds*rate)>1) throw new Error("Durée de sortie incorrecte");
  if(!bytes.subarray(dataStart,dataStart+frames*6).some(x=>x!==0)) throw new Error("Audio silencieux");
  return {rate,frames,seconds:frames/rate};
}
