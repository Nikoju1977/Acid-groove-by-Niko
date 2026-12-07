import {rollingBass} from './rolling-bass.mjs';
// Original, dependency-free GENESIS factory sound designs.
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const factoryRoles=['kick','bass','laser','squelch','goa','forest','atmosphere','riser'];
export const factoryProfiles=['fullon','goa','forest','dark'];
const labels={kick:'Tuned kick',bass:'Rolling bass',laser:'Psy laser',squelch:'Liquid squelch',goa:'Goa lead',forest:'Forest texture',atmosphere:'Atmosphere',riser:'Transition riser'};
export const factoryCatalog=factoryRoles.flatMap(role=>factoryProfiles.map((profile,variant)=>({id:role+'-'+profile,role,profile,variant,label:labels[role]+' · '+profile,referenceHz:role==='kick'||role==='bass'?55:220})));
function rng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
export function factorySound(id,{sr=44100,hz=null,bpm=145,seed=1977,bassEngine='legacy'}={}){
 const item=factoryCatalog.find(x=>x.id===id);if(!item)throw Error('Unknown factory sound');if(!Number.isFinite(sr)||sr<8000||sr>96000||!Number.isFinite(bpm)||bpm<100||bpm>220)throw Error('Invalid render settings');
 const {role,variant:v}=item,f=hz??item.referenceHz;if(!Number.isFinite(f)||f<30||f>1500)throw Error('Invalid tuning');
 const beat=60/bpm,seconds=role==='kick'||role==='bass'?beat*.2275:role==='laser'?beat*.55:role==='atmosphere'||role==='riser'?beat*2:beat*.78;
 if(role==='bass'&&bassEngine==='rolling-v2')return {pcm:rollingBass({sr,hz:f,bpm,variant:v}),sr,hz:f,id,role,profile:item.profile};
 const n=Math.max(16,Math.round(seconds*sr)),pcm=new Float32Array(n),random=rng(seed^Math.imul(v+1,0x45d9f3b)^factoryRoles.indexOf(role)),phase=random()*TAU;
 let ph=0,mod=0,low=0,high=0,prevNoise=0,noiseState=0,max=0;
 const weights=[.78,.61,.46,.86],harmonic=weights[v],maxH=Math.min(24,Math.floor(sr*.39/f));
 for(let i=0;i<n;i++){
  const t=i/sr,u=i/(n-1),fade=clamp(Math.min(t/.002,(seconds-t)/.008),0,1);let x=0;
  if(role==='kick'){
   const pitch=f+(170+45*v)*Math.exp(-t*(95+v*12))+(34+8*v)*Math.exp(-t*320);ph+=TAU*pitch/sr;
   const body=Math.sin(ph)+.12*Math.sin(2*ph)*Math.exp(-t*35),click=(random()*2-1)*Math.exp(-t*2400)*.055;
   x=(body*Math.exp(-t/(beat*(.115-v*.006)))+click)*fade;
  }else if(role==='bass'){
   ph+=TAU*f/sr;const cutoff=clamp(f*(3+11*Math.exp(-t*(20+v*5))),f*2,sr*.35);
   for(let h=1;h<=maxH;h++){const gain=(v===2&&h%2===0?.34:1)*harmonic**(h-1)/h; x+=Math.sin(ph*h)*gain/(1+(h*f/cutoff)**4);}
   x=Math.tanh(x*1.35)*Math.exp(-t/(beat*.36))*fade;
  }else if(role==='laser'){
   const pitch=f*(1+(3+v)*Math.exp(-t*(14+v*4)));ph+=TAU*Math.min(pitch,sr*.28)/sr;mod+=TAU*f*(1+v)/sr;
   x=Math.sin(ph+(1.3+.25*v)*Math.sin(mod)*Math.exp(-t*5))*Math.exp(-t*7)*fade;
  }else if(role==='squelch'){
   ph+=TAU*f/sr;mod+=TAU*f*(v+1)/sr;
   const raw=Math.sin(ph+(1.4+.3*v+Math.sin(TAU*u*2))*Math.sin(mod));const cut=250+(2600+v*350)*Math.sin(Math.PI*u)**2;
   low+=(raw-low)*(1-Math.exp(-TAU*Math.min(cut,sr*.35)/sr));high+=(low-high)*(1-Math.exp(-TAU*180/sr));x=(low-high)*fade;
  }else if(role==='goa'){
   ph+=TAU*f/sr;
   for(let h=1;h<=maxH;h++){const a=(1+.3*Math.sin(TAU*u*(1+v*.5)+h*.45))/(h**(1.05+v*.12));x+=Math.sin(ph*h+Math.sin(TAU*u)*.08*h)*a;}
   x=Math.tanh(x*.7)*fade;
  }else if(role==='forest'){
   ph+=TAU*f/sr;mod+=TAU*f*(1.5+v*.5)/sr;const noise=random()*2-1;noiseState+=(noise-noiseState)*.15;
   x=(Math.sin(ph+(2+.3*v)*Math.sin(mod+phase))*.6+noiseState*.5)*(.5+.5*Math.sin(TAU*u*(4+v)+phase))*fade;
  }else if(role==='atmosphere'){
   for(let j=0;j<4;j++){const hzj=f*[1,1.5,2,3][j]*(1+(j-1.5)*.0015*(v+1));if(hzj<sr*.4)x+=Math.sin(TAU*hzj*t+Math.sin(TAU*t*(.3+j*.17)+phase)*.2)/(j+2);}
   x*=Math.sin(Math.PI*u)**1.5;
  }else{
   const noise=random()*2-1;prevNoise+=(noise-prevNoise)*(1-Math.exp(-TAU*(300+6000*u*u)/sr));
   ph+=TAU*Math.min(f*(1+5*u*u),sr*.32)/sr;x=(.7*(noise-prevNoise)+.3*Math.sin(ph))*u*u*fade;
  }
  pcm[i]=x;max=Math.max(max,Math.abs(x));
 }
 const peak=role==='kick'?.82:role==='bass'?.64:.7,gain=peak/Math.max(max,1e-8);for(let i=0;i<n;i++)pcm[i]*=gain;
 pcm[0]=0;pcm[n-1]=0;return {pcm,sr,hz:f,id,role,profile:item.profile};
}
