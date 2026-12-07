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
export function checkWav(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 44) throw new Error("WAV vide");
  const tag = p => String.fromCharCode(...bytes.subarray(p,p+4));
  if (tag(0)!=="RIFF" || tag(8)!=="WAVE") throw new Error("WAV invalide");
  const v = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if (v.getUint32(4,true)+8 !== bytes.length) throw new Error("RIFF tronqué");
  let fmt=false, audio=false;
  for(let p=12;p+8<=bytes.length;) {
    const n=v.getUint32(p+4,true), start=p+8;
    if(start+n>bytes.length) throw new Error("Bloc WAV tronqué");
    if(tag(p)==="fmt " && n>=16) {
      const format=v.getUint16(start,true), channels=v.getUint16(start+2,true);
      fmt=(format===1 || format===65534) && channels===2 && v.getUint16(start+14,true)===24;
    }
    if(tag(p)==="data") audio=n>0 && n%6===0;
    p=start+n+(n%2);
  }
  if(!fmt || !audio) throw new Error("PCM stéréo 24 bits absent");
}
