// Original NIKO DSP; no proprietary ROM or sampled instrument.
export const presets = Object.freeze({
  acid:{wave:"saw",voices:1,cutoff:650,res:13,attack:.006,release:.12,drive:3},
  supersaw:{wave:"saw",voices:7,cutoff:4200,res:2,attack:.035,release:.4,drive:1.1},
  wavetable:{wave:"table",voices:3,cutoff:2800,res:3,attack:.025,release:.3,drive:1.3},
  fm:{wave:"fm",voices:1,cutoff:6500,res:1,attack:.008,release:.35,drive:1},
  industrial:{wave:"square",voices:3,cutoff:1800,res:5,attack:.008,release:.18,drive:4},
  pad:{wave:"table",voices:7,cutoff:2000,res:1,attack:.35,release:.7,drive:1}
});
const tau=2*Math.PI;
function blep(t,dt){if(t<dt){const x=t/dt;return x+x-x*x-1}if(t>1-dt){const x=(t-1)/dt;return x*x+x+x+1}return 0}
function osc(t,dt,w){if(w==="saw")return 2*t-1-blep(t,dt);if(w==="square")return (t<.5?1:-1)+blep(t,dt)-blep((t+.5)%1,dt);if(w==="fm")return Math.sin(tau*t+2*Math.sin(tau*2*t));return .65*Math.sin(tau*t)+.23*Math.sin(tau*2*t)+.12*Math.sin(tau*3*t)}
export function render({preset="acid",notes=[36,36,43,48,36,39,46,43],bpm=128,rate=44100,bars=2,delay=.16}={}){
 const p=presets[preset];if(!Object.hasOwn(presets,preset)||!Array.isArray(notes)||!notes.length||notes.length>64||notes.some(n=>!Number.isInteger(n)||n<0||n>127)||!Number.isFinite(bpm)||bpm<60||bpm>220||![22050,44100,48000].includes(rate)||!Number.isInteger(bars)||bars<1||bars>8||!Number.isFinite(delay)||delay<0||delay>.5)throw new RangeError("Paramètres DSP invalides");
 const step=60/bpm/2,N=Math.round(bars*8*step*rate),out=new Float32Array(N),line=new Float32Array(Math.max(1,Math.round(step*1.5*rate)));
 const dt=1/rate;let low=0,band=0;
 for(let s=0;s<bars*8;s++){
   const start=Math.round(s*step*rate),end=Math.min(N,Math.round((s+1)*step*rate)),freq=440*2**((notes[s%notes.length]-69)/12);
   const phases=new Float64Array(p.voices),incs=Array.from(phases,(_,j)=>Math.min(.2,freq*2**((j-(p.voices-1)/2)*.07/12)*dt));
   for(let i=start;i<end;i++){
    const t=(i-start)*dt,left=(end-i)*dt,env=Math.min(1,t/p.attack)*Math.min(1,left/Math.min(step*.45,p.release)),sweep=p.cutoff*(1+2*Math.exp(-t*12));
    let x=0;for(let j=0;j<p.voices;j++){x+=osc(phases[j],incs[j],p.wave);phases[j]=(phases[j]+incs[j])%1}x/=p.voices;
    const g=1-Math.exp(-tau*Math.min(sweep,rate*.14)*dt);low+=g*band;const high=x-low-band*(1+1/p.res);band+=g*high;
    const dry=Math.tanh(low*p.drive)*env*.55,k=i%line.length,wet=line[k];line[k]=dry+wet*.28;out[i]=dry+wet*delay;
   }
 }
 const fade=Math.min(N,Math.round(rate*.015));for(let i=0;i<fade;i++)out[N-1-i]*=i/fade;
 return {samples:out,rate};
}
export function wav({samples,rate}){
 const buf=new ArrayBuffer(44+samples.length*2),v=new DataView(buf);const str=(i,s)=>[...s].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)));
 str(0,"RIFF");v.setUint32(4,buf.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);return buf;
}

// Single-note multisamples share the six original oscillator/preset definitions.
// Stable trapezoidal state-variable filter, seeded detune and bounded release.
export function renderNote(preset,note,rate=24000){
 if(!Object.hasOwn(presets,preset)||!Number.isInteger(note)||note<0||note>127||rate!==24000)throw RangeError("Note DSP invalide");
 const p=presets[preset],n=Math.round(rate*1.6),out=new Float32Array(n),freq=440*2**((note-69)/12),phase=new Float64Array(p.voices),inc=Array.from(phase,(_,j)=>Math.min(.2,freq*2**((j-(p.voices-1)/2)*.07/12)/rate));
 let z1=0,z2=0,g=0,k=2/Math.sqrt(p.res);
 for(let i=0;i<n;i++){const t=i/rate;let x=0;for(let j=0;j<p.voices;j++){x+=osc(phase[j],inc[j],p.wave);phase[j]=(phase[j]+inc[j])%1}x/=p.voices;
 if((i&15)===0)g=Math.tan(Math.PI*Math.min(rate*.4,p.cutoff*(1+2*Math.exp(-t*12)))/rate);
 const v1=(z1+g*(x-z2))/(1+g*(g+k)),v2=z2+g*v1;z1=2*v1-z1;z2=2*v2-z2;
 const env=Math.min(1,t/p.attack)*Math.exp(-Math.max(0,t-.65)/p.release)*Math.min(1,(n-1-i)/480);
 out[i]=Math.tanh(v2*p.drive)*env*.65;
 }
 return out;
}
export function trackPalette(style,choice="auto"){
 if(choice!=="auto"){if(!Object.hasOwn(presets,choice))throw RangeError("Palette inconnue");return {bass:choice,lead:choice,stabs:choice};}
 if(/psy|trance|hardstyle|eurodance/i.test(style))return {bass:"acid",lead:"supersaw",stabs:"wavetable"};
 if(/industrial|ebm|hardcore|gabber|schranz|acidcore|hard techno/i.test(style))return {bass:"industrial",lead:"fm",stabs:"wavetable"};
 if(/jungle|dnb|drum and bass|neuro|dubstep/i.test(style))return {bass:"wavetable",lead:"industrial",stabs:"fm"};
 if(/house|dub|melodic|ambient|wave/i.test(style)&&!/acid/i.test(style))return {bass:"fm",lead:"wavetable",stabs:"pad"};
 return {bass:"acid",lead:"supersaw",stabs:"fm"};
}
export function originalBank(preset){return {roots:[36,48,60,72,84].map(note=>({note,data:renderNote(preset,note)}))};}
