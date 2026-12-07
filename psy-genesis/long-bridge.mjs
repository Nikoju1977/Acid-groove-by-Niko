import {createPsySpace} from './psy-space.mjs';
import {evolutionState} from './sound-evolution.mjs';
// GENESIS timbres in the existing long-form arrangement, not a repeated loop.
import {patch,genomePatch,validateGenome,synthNote,textureNote,sampleVoice} from './genesis.mjs';
import {factorySound,factoryProfiles} from './factory-bank.mjs';
import {prepareSample,matchPolarity} from './sample-analysis.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createLongGenesis(sr,bpm,seed,rootHz,options={}){
 const pct=(v,def)=>clamp(Number.isFinite(v)?v:def,0,100)/100;
 const mix=pct(options.mix,65),lowMix=pct(options.lowMix,45),profile=factoryProfiles.includes(options.profile)?options.profile:'fullon';
 const idx=Number.isInteger(options.index)?clamp(options.index,0,127):17,p=options.genome?genomePatch(validateGenome(options.genome)):patch(idx,seed),counter=patch((idx+49)%128,seed^0x51ad92);
 const caches=[new Map(),new Map(),new Map()],slot=15/bpm;
 const root=clamp(rootHz,30,1500),kick=factorySound('kick-'+profile,{sr,hz:root,bpm,seed}).pcm;
 const personal=options.personalKit||{},sampleMix=pct(options.sampleMix,70),prepared={};
 for(const role of ['kick','bass','hat','clap'])if(personal[role]){const x=personal[role];if(!(x.pcm instanceof Float32Array)||x.pcm.length>2*x.sr)throw Error('Sample GENESIS invalide : '+role);prepared[role]=prepareSample(x,{role});}
 const reference=(sample,manual)=>Number.isFinite(manual)&&manual>0?manual:sample.report.confidence>=.8?sample.report.hz:null;
 function blend(target,alt,amount){const phase=matchPolarity(target,alt,sr).sign;for(let i=0;i<target.length;i++)target[i]=target[i]*(1-amount)+(alt[i]||0)*amount*phase;}
 if(prepared.kick&&sampleMix){const ref=reference(prepared.kick,options.kickHz);if(options.kickMode==='full'){const alt=sampleVoice(prepared.kick,{sr,seconds:kick.length/sr,pitch:ref?clamp(root/ref,.5,2):1,peak:.82});blend(kick,alt,sampleMix);}else{const click=sampleVoice(prepared.kick,{sr,seconds:Math.min(.055,kick.length/sr),highpass:650,peak:.24});for(let i=0;i<click.length;i++)kick[i]=clamp(kick[i]+click[i]*sampleMix,-.95,.95);}}
 const hat=prepared.hat?sampleVoice(prepared.hat,{sr,seconds:Math.min(.18,slot*1.6),highpass:2500,peak:.22}):null,clap=prepared.clap?sampleVoice(prepared.clap,{sr,seconds:Math.min(.25,slot*2.5),highpass:220,peak:.28}):null;
 const decimation=options.decimation==='fir'?'fir':'legacy';
 const evolutionAmount=clamp(Number.isFinite(options.evolutionAmount)?options.evolutionAmount:0,0,1);
 const mode=['off','grain','resonator','hybrid','spectral','spectralHybrid'].includes(options.texture)?options.texture:'spectral';
 const modulation={profile:['off','liquid','organic','cosmic','alien'].includes(options.motion)?options.motion:'cosmic',amount:.6};
 function key(hz){return Math.round(69+12*Math.log2(clamp(hz,30,1500)/440));}
 function note(role,hz,evo=null){
  const k=key(hz),cache=caches[role],cacheKey=evo?`${k}:${evo.stage}`:k;let a=cache.get(cacheKey);if(a)return a;
  const f=clamp(440*2**((k-69)/12),30,1500);
  if(role===2){a=factorySound('bass-'+profile,{sr,hz:f,bpm,seed,bassEngine:options.bassEngine}).pcm;if(prepared.bass&&sampleMix){const ref=reference(prepared.bass,options.bassHz)||55,alt=sampleVoice(prepared.bass,{sr,seconds:a.length/sr,pitch:clamp(f/ref,.5,2),peak:.64});blend(a,alt,sampleMix);}}
  else{const base=role===0?p:counter,q=evo?{...base,cut:clamp(base.cut*evo.cut,100,8500),morph:clamp(base.morph+evo.morph,0,1),indices:base.indices.map(x=>clamp(x*evo.pm,0,3))}:base,seconds=.6;const dry=synthNote(q,{sr,hz:f,seconds,bpm,oversample:2,modulation,decimation,phrase:evo?.stage??0,analogAmount:evo?clamp((options.analogAmount||0)+evo.motion,0,1):options.analogAmount});
   const donor=mode.startsWith('spectral')?synthNote(patch((q.index+48)%128,seed),{sr,hz:f,seconds,bpm,oversample:2,decimation}):null;
   a=textureNote(dry,{mode,amount:evo?.texture??.45,sr,hz:f,bpm,seed,donor});
   let peak=0;for(const x of a)peak=Math.max(peak,Math.abs(x));const gain=Math.min(3,.8/Math.max(1e-8,peak));for(let i=0;i<a.length;i++)a[i]*=gain;
  }
  if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(cacheKey,a);return a;
 }
 // Fast path: voice lookup changes only when its note changes.
 const previous=[NaN,NaN,NaN],current=[null,null,null],lastAge=[Infinity,Infinity,Infinity];
 function read(role,hz,age,time=0){if(!Number.isFinite(hz)||!Number.isFinite(age)||age<0||age>(role===2?slot:.6)){lastAge[role]=Infinity;return 0;}const evolves=role!==2&&evolutionAmount>0;if(previous[role]!==hz||(evolves&&age<lastAge[role])){previous[role]=hz;const evo=evolves?evolutionState({seconds:Math.max(0,time-age),bpm,amount:evolutionAmount,seed,role}):null;current[role]=note(role,hz,evo);}lastAge[role]=age;return current[role]?.[Math.floor(age*sr)]||0;}
 const space=createPsySpace(sr,{amount:options.spaceAmount,width:options.spaceWidth});
 return {space,mix,lowMix,sampleMix,hasHat:!!hat,hasClap:!!clap,hat(age){return hat?.[Math.floor(age*sr)]||0;},clap(age){return clap?.[Math.floor(age*sr)]||0;},kick(age){return kick[Math.floor(age*sr)]||0;},bass(hz,age){return read(2,hz,age);},lead(hz,age,time){return read(0,hz,age,time);},counter(hz,age,time){return read(1,hz,age,time);}};
}
