import {createAnalogMotion} from './analog-motion.mjs';
import {createFIR} from './fir-decimator.mjs';
// NIKO PSY GENESIS — original experimental instrument laboratory.
import {factorySound,factoryProfiles} from './factory-bank.mjs';
import {prepareSample,matchPolarity} from './sample-analysis.mjs';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const families=['Liquid','Formant','Cosmic','Metallic','Laser','Organic','Shamanic','Acid'];
export const topologies=['Parallel PM','Formant bank','Vector morph','Serial PM','Pitch sweep','Ring modulation','Additive ensemble','Phase distortion'];
const configs=[
 [1,2,3,1.4,.7,1.9,1000,4300,.62],
 [1,3,5,1.1,1.7,.6,600,3500,.8],
 [1,2,4,.65,.45,.8,1700,6000,.45],
 [2,3,7,1.2,1.8,.85,1200,5300,.7],
 [1,4,6,2.1,.8,1.1,800,5500,.8],
 [1,3,4,.7,1.2,.9,500,3100,.7],
 [1,2,3,.35,.55,.3,550,2900,.35],
 [1,2,5,1.15,.85,1.5,450,4600,.85]
];
function random(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
export function patch(index=0,seed=1977){
 if(!Number.isInteger(index)||index<0||index>=128)throw Error('Preset invalide');
 const family=index>>4,v=index&15,c=configs[family],r=random(seed^Math.imul(index+1,0x9e3779b1));
 return {index,name:families[family]+' '+String(v+1).padStart(2,'0'),family,topology:topologies[family],ratios:c.slice(0,3),indices:c.slice(3,6).map(x=>x*(.65+.7*r())),cut:c[6]*(.85+.3*r()),sweep:c[7]*(.8+.4*r()),res:c[8]*(.65+.3*r()),morph:.25+.65*r(),motion:.3+.65*r(),attack:family===6?.025:.003+.008*r(),release:.08+.22*r(),detune:2+10*r(),seed:seed>>>0};
}
// V9 genetic sound design. Only bounded parameters consumed by the DSP are mutated.
const geneBounds={cut:[150,8500],sweep:[100,10000],res:[.02,.92],morph:[0,1],attack:[.002,.08],release:[.035,.35],detune:[0,24]};
export function validateGenome(g){
 if(!g||g.version!==1||!Number.isInteger(g.index)||g.index<0||g.index>127)throw Error('Genome invalide');
 const p=patch(g.index,Number.isInteger(g.seed)?g.seed:1977),out={version:1,index:g.index,seed:p.seed};
 for(const [k,[a,b]] of Object.entries(geneBounds)){if(!Number.isFinite(g[k]))throw Error('Gene invalide : '+k);out[k]=clamp(g[k],a,b);}
 for(const key of ['ratios','indices']){if(!Array.isArray(g[key])||g[key].length!==3||!g[key].every(Number.isFinite))throw Error('Operateurs invalides');out[key]=g[key].map(v=>clamp(v,key==='ratios'?.5:0,key==='ratios'?8:3));}
 return out;
}
export function genomeFromPatch(index,seed=1977){const p=patch(index,seed);return validateGenome({...p,version:1});}
export function genomePatch(g){const v=validateGenome(g);return {...patch(v.index,v.seed),...v,name:families[v.index>>4]+' · evolved'};}
export const evolutionTargets=['balanced','liquid','bright','dark'];
export function evolveTimbres({index=0,seed=1977,bpm=145,target='balanced',generations=4,population=8,mutation=.55}={}){
 if(!evolutionTargets.includes(target)||!Number.isFinite(bpm)||bpm<125||bpm>195)throw Error('Evolution invalide');
 const initial=genomeFromPatch(index,seed),r=random(seed^0x6a09e667^index),depth=clamp(Number.isFinite(mutation)?mutation:.55,0,1),rounds=clamp(Math.round(generations)||4,1,6),count=clamp(Math.round(population)||8,4,12);
 const desired={balanced:[.055,.15],liquid:[.035,.24],bright:[.12,.18],dark:[.018,.12]}[target],seen=new Map();
 function measure(g){
  const key=JSON.stringify(g);if(seen.has(key))return seen.get(key);
  let e=0,diff=0,lowE=0,first=0,last=0,peak=0,total=0;
  for(const [note,seconds] of [[220,.24],[329.63,.32],[440,.19]]){
   const a=synthNote(genomePatch(g),{hz:note,sr:16000,seconds,bpm,oversample:2});let low=0,prev=0;for(let i=0;i<a.length;i++){const x=a[i];e+=x*x;diff+=(x-prev)**2;prev=x;low+=(x-low)*.0682;lowE+=low*low;peak=Math.max(peak,Math.abs(x));if(i<a.length/2)first+=x*x;else last+=x*x;}total+=a.length;
  }
  const rms=Math.sqrt(e/total),brightness=diff/Math.max(e,1e-12),lowRatio=lowE/Math.max(e,1e-12),movement=Math.abs(first-last)/Math.max(e,1e-12),crest=peak/Math.max(rms,1e-9);
  const score=100-13*Math.abs(Math.log((rms+1e-7)/.16))-9*Math.abs(Math.log((brightness+1e-7)/desired[0]))-22*lowRatio-16*Math.abs(movement-desired[1])-3*Math.max(0,crest-6);
  const item={genome:g,score,metrics:{rms,brightness,lowRatio,movement,crest}};seen.set(key,item);return item;
 }
 function breed(a,b){
  const g={...a,index:r()<.25?b.index:a.index};
  for(const [k,[lo,hi]] of Object.entries(geneBounds)){const x=r()<.5?a[k]:b[k];g[k]=clamp(x+(r()*2-1)*(hi-lo)*depth*.18,lo,hi);}
  for(const k of ['ratios','indices'])g[k]=a[k].map((x,i)=>clamp((r()<.5?x:b[k][i])+(r()*2-1)*depth*(k==='ratios'?.6:.45),k==='ratios'?.5:0,k==='ratios'?8:3));
  return validateGenome(g);
 }
 const baseline=measure(initial),history=[];let pool=[baseline];
 for(let i=1;i<count;i++)pool.push(measure(breed(initial,genomeFromPatch((index+i*17)%128,seed))));
 for(let gen=0;gen<rounds;gen++){pool.sort((a,b)=>b.score-a.score);history.push(pool[0].score);if(gen===rounds-1)break;const elite=pool.slice(0,Math.max(2,Math.ceil(count/3)));pool=[...elite];while(pool.length<count){const a=elite[Math.floor(r()*elite.length)].genome,b=elite[Math.floor(r()*elite.length)].genome;pool.push(measure(breed(a,b)));}}
 const ranked=[...seen.values()].sort((a,b)=>b.score-a.score),unique=ranked.filter(x=>JSON.stringify(x.genome)!==JSON.stringify(initial));
 return {version:1,target,baseline,history,evaluated:seen.size,candidates:unique.slice(0,3)};
}
export const modulationSources=['slow','pulse','envelope','decay','phrase','velocity','random','tension'];
export const modulationDestinations=['cutoff','resonance','pm','morph','pitch','drive','balance','amplitude'];
export const modulationProfiles={
 off:[],
 liquid:[['pulse','cutoff',.65],['decay','resonance',.35],['slow','pm',.35],['phrase','morph',.3],['envelope','drive',.2]],
 organic:[['random','morph',.4],['slow','balance',.5],['decay','cutoff',.4],['phrase','pm',.45],['pulse','amplitude',.18]],
 cosmic:[['slow','morph',.6],['phrase','cutoff',.45],['tension','pm',.3],['slow','pitch',.13],['velocity','drive',.35]],
 alien:[['pulse','pm',.55],['random','cutoff',.4],['decay','pitch',.2],['phrase','resonance',.5],['slow','balance',.55]]
};
export function compileModulation({profile='off',amount=.6,routes=null,seed=1977}={}){
 const chosen=routes??modulationProfiles[profile];if(!Array.isArray(chosen)||chosen.length>32)throw Error('Matrice de modulation invalide');
 const depth=clamp(Number.isFinite(amount)?amount:0,0,1),matrix=chosen.map(row=>{
  if(!Array.isArray(row)||!modulationSources.includes(row[0])||!modulationDestinations.includes(row[1])||!Number.isFinite(row[2]))throw Error('Route de modulation invalide');
  return [modulationSources.indexOf(row[0]),modulationDestinations.indexOf(row[1]),clamp(row[2],-1,1)*depth];
 });
 const output=new Float64Array(8),src=new Float64Array(8),randomPhase=random(seed)()*TAU;
 return {active:depth>0&&matrix.length>0,at(t,bpm,phrase,env,velocity,age){
  const beat=t*bpm/60;
  src[0]=Math.sin(TAU*beat/4+randomPhase);src[1]=Math.sin(TAU*beat*2+randomPhase);
  src[2]=env;src[3]=Math.exp(-age*9);src[4]=Math.sin(phrase*Math.PI/4+randomPhase);
  src[5]=clamp(velocity,0,1);src[6]=.6*Math.sin(TAU*beat*.37+randomPhase)+.4*Math.cos(TAU*beat*.83+randomPhase*2);
  src[7]=clamp(phrase/3,0,1);
  output.fill(0);for(const [a,b,g] of matrix)output[b]+=src[a]*g;
  for(let i=0;i<8;i++)output[i]=clamp(output[i],-1,1);return output;
 }};
}
export function synthNote(p,{hz=220,seconds=.6,sr=44100,oversample=2,velocity=.8,bpm=145,phrase=0,modulation={},decimation='legacy',analogAmount=0}={}){
 if(![1,2,4,8].includes(oversample)||!Number.isFinite(hz)||hz<20||hz>5000||!Number.isFinite(seconds)||seconds<=0||seconds>4||!Number.isFinite(sr)||sr<8000||sr>96000)throw Error('Paramètres de note invalides');
 if(!['legacy','fir'].includes(decimation))throw Error('Invalid decimation mode');
 const os=oversample,rate=sr*os,n=Math.round(sr*seconds),out=new Float32Array(n),hold=Math.max(.02,seconds-p.release);
 const fir=decimation==='fir'&&os>1?createFIR(os):null;
 const analog=createAnalogMotion({seed:p.seed^Math.round(hz)^Math.imul(p.index+1,0x45d9f3b),amount:analogAmount,phrase});
 function capture(j,x){const i=Math.floor((j-(fir?.delay||0))/os);if(i<0||i>=n)return;const fade=Math.min(1,i/(sr*.003),(n-1-i)/(sr*.015));out[i]=x*Math.max(0,fade);}
 const carrier=[0,0,0],mod=[0,0,0],r=random(p.seed^Math.round(hz)),phase=r()*TAU;
 let ic1=0,ic2=0,lp1=0,lp2=0,lp3=0,lp4=0,form1=0,form2=0;
 const aa=1-Math.exp(-TAU*Math.min(sr*.38,rate*.4)/rate);
 const k=2-1.6*clamp(p.res,0,.95);const matrix=compileModulation({...modulation,seed:p.seed^Math.round(hz)}),zero=new Float64Array(8);let m=zero;
 const fc1=1-Math.exp(-TAU*Math.min(sr*.35,900)/rate),fc2=1-Math.exp(-TAU*Math.min(sr*.35,2200)/rate);
 const cfreq=[0,1,2].map(op=>hz*(op===0?1:op===1?2:1.5)*2**((op-1)*p.detune/1200)),mfreq=p.ratios.map(v=>hz*v),voice=[0,0,0],ix=[0,0,0];
 let g=0,a1=0,a2=0,a3=0,env=0,lfo=0;
 const harmonics=Math.min(12,Math.max(1,Math.floor(sr*.35/hz)));
 const N=512,tables=[new Float32Array(N),new Float32Array(N)];
 for(let b=0;b<2;b++){let norm=0;for(let h=1;h<=harmonics;h++){const w=b?(h%2?1/h:.12/h):1/h**(p.family===6?1.8:1.15);norm+=w;for(let i=0;i<N;i++)tables[b][i]+=w*Math.sin(TAU*h*i/N);}for(let i=0;i<N;i++)tables[b][i]/=norm;}
 const read=(tab,ph)=>{const a=(ph-Math.floor(ph))*N,i=Math.floor(a);return tab[i]+(tab[(i+1)%N]-tab[i])*(a-i);};
 for(let j=0;j<n*os;j++){
  const t=j/rate;
  if((j&31)===0){
   env=Math.min(1,t/Math.max(.001,p.attack))*Math.exp(-Math.max(0,t-hold)/Math.max(.01,p.release*.24));
   lfo=.72*Math.sin(TAU*(bpm/60)*t*(p.family===4?2:.5)+phase)+.28*Math.sin(TAU*(bpm/60)*t/4+phase+phrase*Math.PI/4);
   m=matrix.active?matrix.at(t,bpm,phrase,env,velocity,t):zero;
   if(analog.active)m=analog.at(t,bpm,m);
   const cut=clamp((p.cut+p.sweep*Math.exp(-t*(p.family===4?15:4))*(.8+.2*lfo)+p.cut*.25*lfo)*2**(m[0]*1.3),100,sr*.37);
   g=Math.tan(Math.PI*cut/rate);const damp=(matrix.active||analog.active)?2-1.6*clamp(p.res+m[1]*.35,0,.95):k;a1=1/(1+g*(g+damp));a2=g*a1;a3=g*a2;
  }
  let x=0;
  for(let op=0;op<3;op++){
   const cf=cfreq[op]*(p.family===4?1+.045*Math.exp(-t*18):1)*(1+m[4]*.012);
   const mf=mfreq[op],max=Math.max(0,(sr*.38-cf)/Math.max(1,mf)-1);
   const index=clamp(p.indices[op]*(.45+.55*Math.exp(-t*3))*(1+.25*lfo)*velocity*(1+m[2]*.8),0,Math.min(3,max));
   carrier[op]=(carrier[op]+cf/rate)%1;mod[op]=(mod[op]+Math.min(mf,rate*.4)/rate)%1;
   ix[op]=index;voice[op]=cf<sr*.43?Math.sin(TAU*carrier[op]+index*Math.sin(TAU*mod[op])):0;x+=voice[op]*[.6,.24,.16][op]*(1+m[6]*(op===0?-.3:.5));
  }
  const morph=clamp(p.morph+.2*lfo+m[3]*.4,0,1),w=read(tables[0],carrier[0])*(1-morph)+read(tables[1],carrier[0])*morph;
  switch(p.family){
 case 0:x=.80*x+.20*w;break;
 case 1:form1+=(w-form1)*fc1;form2+=(w-form2)*fc2;x=.4*x+.6*(form2-form1)*2.1;break;
 case 2:x=(.2+.65*morph)*w+(.8-.65*morph)*x;break;
 case 3:x=.75*Math.sin(TAU*carrier[0]+Math.min(ix[0],1.2)*voice[1])+.25*voice[2];break;
 case 4:x=.9*voice[0]+.10*w;break;
 case 5:x=.60*x+.40*voice[0]*voice[1];break;
 case 6:x=.32*x+.68*w;break;
 case 7:{const ph=carrier[0],pivot=.25+.22*morph,warped=ph<pivot?.5*ph/pivot:.5+.5*(ph-pivot)/(1-pivot);x=.65*Math.sin(TAU*warped)+.35*w;break;}
 }x*=env*velocity*(1+m[7]*.45);
  const v3=x-ic2,v1=a1*ic1+a2*v3,v2=ic2+a2*ic1+a3*v3;ic1=2*v1-ic1;ic2=2*v2-ic2;
  const drive=1.6+m[5]*.85,shaped=Math.tanh((v2*.84+v1*.16)*drive)/Math.tanh(drive);
  // Four-pole anti-alias low-pass before decimation. Not a brick-wall filter.
  lp1+=(shaped-lp1)*aa;lp2+=(lp1-lp2)*aa;lp3+=(lp2-lp3)*aa;lp4+=(lp3-lp4)*aa;
  if(fir)fir.push(shaped);
  if(j%os===os-1)capture(j,fir?fir.read():lp4);
 }
 if(fir)for(let j=n*os;j<n*os+fir.delay;j++){fir.push(0);if(j%os===os-1)capture(j,fir.read());}
 return out;
}
// GENESIS V4: windowed granular resampling and damped, tuned delay resonators.
// Applies only to synthesized melodic notes; no external samples or dependencies.
export const textureModes=['off','grain','resonator','hybrid','spectral','spectralHybrid'];
// Radix-2 complex FFT, shared by analysis and inverse reconstruction.
export function fft(re,im,inverse=false){
 const n=re.length;if(n<2||(n&(n-1))!==0||im.length!==n)throw Error('FFT size');
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
 for(let size=2;size<=n;size*=2){
  const a=(inverse?1:-1)*TAU/size,cr=Math.cos(a),ci=Math.sin(a);
  for(let i=0;i<n;i+=size){let wr=1,wi=0;for(let k=0;k<size/2;k++){const u=i+k,v=u+size/2,r=re[v]*wr-im[v]*wi,s=re[v]*wi+im[v]*wr;re[v]=re[u]-r;im[v]=im[u]-s;re[u]+=r;im[u]+=s;const nw=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=nw;}}
 }
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
}
// Windowed overlap-add. Transfer a smoothed spectral envelope, not the
// donor phase, preserving the original note's temporal structure and pitch.
export function spectralMorph(input,donor,{sr=44100,bpm=145,amount=.5,seed=1977}={}){
 const mix=clamp(Number.isFinite(amount)?amount:0,0,1),len=input.length;
 if(!mix||len<32)return new Float32Array(input);
 const n=sr<24000?512:1024,hop=n/4,half=n/2,win=Float64Array.from({length:n},(_,i)=>Math.sin(Math.PI*(i+.5)/n)),out=new Float64Array(len),norm=new Float64Array(len);
 const re=new Float64Array(n),im=new Float64Array(n),dr=new Float64Array(n),di=new Float64Array(n),mag=new Float64Array(half+1),dm=new Float64Array(half+1);
 const src=donor?.length===len?donor:input,offset=(seed>>>0)/4294967296*TAU;
 for(let at=-n+hop;at<len;at+=hop){
  for(let i=0;i<n;i++){const j=at+i;re[i]=(input[j]||0)*win[i];dr[i]=(src[j]||0)*win[i];im[i]=0;di[i]=0;}
  fft(re,im);fft(dr,di);let a=0,b=0;
  for(let k=0;k<=half;k++){mag[k]=Math.hypot(re[k],im[k]);dm[k]=Math.hypot(dr[k],di[k]);a+=mag[k]**2;b+=dm[k]**2;}
  const scale=Math.sqrt(a/Math.max(1e-12,b)),floor=Math.sqrt(a/(half+1))*.025+1e-9,phase=TAU*Math.max(0,at)/sr*bpm/60/2+offset;
  for(let k=0;k<=half;k++){
   let x=0,y=0;const radius=Math.max(2,Math.min(12,Math.round(k*.08)));
   for(let j=Math.max(0,k-radius);j<=Math.min(half,k+radius);j++){x+=mag[j];y+=dm[j]*scale;}
   const hz=k*sr/n,ratio=clamp((y+floor)/(x+floor),.35,2.4);
   const moving=Math.exp(.28*Math.sin(phase+Math.log2(1+hz/400)*2));
   const g=1+mix*(clamp(ratio**.65*moving,.4,2.2)-1)*Math.min(1,hz/180);
   re[k]*=g;im[k]*=g;if(k>0&&k<half){re[n-k]*=g;im[n-k]*=g;}
  }
  fft(re,im,true);for(let i=0;i<n;i++){const j=at+i;if(j>=0&&j<len){out[j]+=re[i]*win[i];norm[j]+=win[i]**2;}}
 }
 return Float32Array.from(out,(v,i)=>v/Math.max(norm[i],1e-12));
}
export function textureNote(input,{mode='off',amount=.45,sr=44100,hz=220,bpm=145,seed=1977,donor=null}={}){
 if(!textureModes.includes(mode))throw Error('Texture inconnue');
 const mix=clamp(Number.isFinite(amount)?amount:0,0,.8),n=input.length;
 if(mode==='off'||mix===0||n<32)return new Float32Array(input);
 const spectral=mode==='spectral'||mode==='spectralHybrid',granular=mode==='grain'||mode==='hybrid'||mode==='spectralHybrid',resonant=mode==='resonator'||mode==='hybrid'||mode==='spectralHybrid';
 const rand=random(seed),source=new Float32Array(n),grain=new Float32Array(n),weight=new Float32Array(n);
 const coef=1-Math.exp(-TAU*Math.min(sr*.18,6500)/sr);let z=0;
 for(let i=0;i<n;i++){z+=(input[i]-z)*coef;source[i]=z;}
 if(granular){
  const beat=60/bpm;
  for(let layer=0;layer<2;layer++){
   const size=Math.max(16,Math.min(n,Math.round(sr*beat*(layer?.105:.16)))),hop=Math.max(4,Math.floor(size/4));
   for(let at=-size+hop;at<n;at+=hop){
    // Downward / unity ratios avoid aggressive upward resampling aliasing.
    const ratio=layer?[.5,.75,1][Math.floor(rand()*3)]:[.75,1][Math.floor(rand()*2)];
    const origin=clamp(at+(rand()-.5)*size*.75,0,Math.max(0,n-size*ratio-2)),rev=layer&&rand()<.25;
    for(let j=0;j<size;j++){
     const i=at+j;if(i<0||i>=n)continue;
     const pos=clamp(origin+(rev?size-1-j:j)*ratio,0,n-1),k=Math.floor(pos),f=pos-k;
     const win=.5-.5*Math.cos(TAU*j/(size-1)),g=win*(layer?.38:.62);
     grain[i]+=(source[k]+(source[Math.min(n-1,k+1)]-source[k])*f)*g;weight[i]+=g;
    }
   }
  }
  for(let i=0;i<n;i++)grain[i]/=Math.max(.5,weight[i]);
 }
 const reson=new Float32Array(n);
 if(resonant){
  const delays=[1,1.5,2].map(r=>new Float32Array(Math.max(2,Math.round(sr/Math.max(40,hz*r))))),ix=[0,0,0],lp=[0,0,0];
  const damp=1-Math.exp(-TAU*Math.min(sr*.35,4200)/sr);
  for(let i=0;i<n;i++){
   let y=0;const drive=granular?.55*source[i]+.45*grain[i]:source[i];
   for(let j=0;j<3;j++){const b=delays[j],tap=b[ix[j]];lp[j]+=(tap-lp[j])*damp;b[ix[j]]=drive*.32+lp[j]*[.74,.65,.56][j];ix[j]=(ix[j]+1)%b.length;y+=tap*[.5,.3,.2][j];}
   reson[i]=y;
  }
 }
 let wet=mode==='spectral'?source:mode==='grain'?grain:mode==='resonator'?reson:Float32Array.from(grain,(v,i)=>.55*v+.45*reson[i]);
 if(spectral)wet=spectralMorph(mode==='spectral'?input:wet,donor,{sr,bpm,amount:.85,seed});
 let dryE=0,wetE=0;for(let i=0;i<n;i++){dryE+=input[i]**2;wetE+=wet[i]**2;}
 const gain=Math.min(2,Math.sqrt(dryE/Math.max(1e-12,wetE))),out=new Float32Array(n);
 for(let i=0;i<n;i++){const fade=Math.max(0,Math.min(1,i/(sr*.004),(n-1-i)/(sr*.018)));out[i]=clamp(input[i]*(1-mix)+wet[i]*gain*mix*fade,-1,1);}
 return out;
}
export function matchLevel(a,b,target=.11){
 const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/Math.max(1,x.length));
 const scale=x=>{let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v));const gain=Math.min(target/Math.max(rms(x),1e-8),.9/Math.max(peak,1e-8));return Float32Array.from(x,v=>v*gain);};
 const x=scale(a),y=scale(b),common=Math.min(rms(x),rms(y));return [Float32Array.from(x,v=>v*common/Math.max(rms(x),1e-8)),Float32Array.from(y,v=>v*common/Math.max(rms(y),1e-8))];
}
function add(dst,src,offset,gain=1){for(let i=0;i<src.length&&i+offset<dst.length;i++)dst[i+offset]+=src[i]*gain;}
function kick(sr,beat,hz){const n=Math.round(sr*beat*.2275),a=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=TAU*(hz+125*Math.exp(-t*105)+55*Math.exp(-t*390))/sr;a[i]=Math.sin(ph)*Math.exp(-t/(beat*.105))*Math.max(0,Math.min(1,t*1700,(n-i-1)/(sr*.014)))*.82;}return a;}
function bass(sr,beat,hz){const n=Math.round(sr*beat*.2275),a=new Float32Array(n);for(let i=0;i<n;i++){const t=i/sr,ph=TAU*hz*t;a[i]=(.8*Math.sin(ph)+.28*Math.sin(ph*2)+.14*Math.sin(ph*3)+.09*Math.sin(ph*4)+.04*Math.sin(ph*5))*.67*Math.max(0,Math.min(1,t/.003,(n-i-1)/(sr*.009)))*Math.exp(-t/(beat*.33));}return a;}
// V7: deterministic masking proxy, frequency-dependent stereo placement and
// transient-aware ambience. These are engineering heuristics, not a hearing model.
export function psychoMix(sr,{amount=0,width=.65,presence=.55}={}){
 const safe=(v,def)=>clamp(Number.isFinite(v)?v:def,0,1);
 const a=safe(amount,0),w=safe(width,.65),p=safe(presence,.55);
 const coeff=hz=>1-Math.exp(-TAU*Math.min(hz,sr*.4)/sr);
 const low=coeff(220),mid=coeff(2200),attack=1-Math.exp(-1/(sr*.006)),release=1-Math.exp(-1/(sr*.09));
 let ll=0,lh=0,rl=0,rh=0,le=0,re=0,ke=0,fast=0,slow=0,sp=0,mp=0;
 const metrics={maxReplyCutDb:0,maxLeadCutDb:0,maxAmbienceDuckDb:0};
 return {active:a>0,metrics,l:0,r:0,run(lead,reply,kick,bass,echoL,echoR,pan){
  if(!a){this.l=lead*(.92+pan)+reply*.65+echoL;this.r=lead*(.65-pan)+reply*.92+echoR;return;}
  ll+=(lead-ll)*low;lh+=(lead-lh)*mid;rl+=(reply-rl)*low;rh+=(reply-rh)*mid;
  const lm=lh-ll,rm=rh-rl;
  const follow=(old,v)=>old+(v-old)*(v>old?attack:release);
  le=follow(le,Math.abs(lm));re=follow(re,Math.abs(rm));ke=follow(ke,Math.abs(kick)+Math.abs(bass)*.3);
  const overlap=clamp(Math.min(le,re)/.025,0,1);
  const leadCut=a*.18*overlap*clamp(re/(le+re+1e-8),0,1);
  const replyCut=a*.55*overlap*clamp(le/(le+re+1e-8),0,1);
  const lowCut=a*.28*clamp(ke/.15,0,1);
  const x=lead-lm*leadCut-ll*lowCut+(lead-lh)*a*p*.08;
  const y=reply-rm*replyCut-rl*lowCut;
  const peak=Math.max(Math.abs(x),Math.abs(y));fast+=(peak-fast)*attack;slow+=(peak-slow)*release;
  const onset=clamp((fast-slow)*12,0,1),duck=1-a*.55*onset;
  let m=(x+y)*.785+(echoL+echoR)*.5*duck;
  let side=((x-y)*.135+x*pan+(echoL-echoR)*.5*duck)*(1+a*(w-.5)*.8);
  mp+=(m*m-mp)*release;sp+=(side*side-sp)*release;
  const cap=sp>mp*.65?Math.sqrt((mp*.65+1e-12)/(sp+1e-12)):1;
  side*=1-a*(1-cap);
  this.l=m+side;this.r=m-side;
  metrics.maxReplyCutDb=Math.max(metrics.maxReplyCutDb,-20*Math.log10(1-replyCut));
  metrics.maxLeadCutDb=Math.max(metrics.maxLeadCutDb,-20*Math.log10(1-leadCut));
  metrics.maxAmbienceDuckDb=Math.max(metrics.maxAmbienceDuckDb,-20*Math.log10(duck));
 }};
}
// V8: seeded motif development, question/answer and phrase-level dynamics.
export const compositionProfiles=['classic','hypnotic','journey','ritual','fracture'];
export function composePhrases({seed=1977,bars=16,profile='journey',variation=.65}={}){
 if(![4,8,16].includes(bars)||!compositionProfiles.includes(profile))throw Error('Composition invalide');
 const depth=clamp(Number.isFinite(variation)?variation:.65,0,1),rand=random(seed^0x7f4a7c15),events=[],sections=[];
 const motifs=[[0,2,3,2],[0,1,4,3],[0,3,2,5],[0,2,4,1]],motif=motifs[Math.floor(rand()*motifs.length)],rhythms=[[2,5,8,14],[1,6,9,13],[2,6,10,15]];
 const rhythm=rhythms[Math.floor(rand()*rhythms.length)];
 for(let bar=0;bar<bars;bar++){
  const p=Math.floor(bar/4),phase=bar%4,final=bar===bars-1;
  const section=bars===4?'exposition':p===0?'exposition':p===1?'development':p===Math.ceil(bars/4)-1?'resolution':'contrast';
  const energy=section==='exposition'?.72:section==='development'?.92:section==='contrast'?.55:.86;
  sections.push({bar,section,energy});
  if(profile==='classic'){
   const hits=phase===3?[2,6,9,13,15]:phase===1?[2,5,10,14]:[2,5,8,14],theme=[0,2,3,2,4,3,1,0];
   for(const [j,step] of hits.entries())events.push({bar,step,voice:'lead',degree:theme[((bar%2)*4+j)%8]+(bar%8===7?2:0),duration:.72,velocity:step%4===0?.8:1,variant:p});
   if(phase>=2)for(const step of [3,11,15])events.push({bar,step,voice:'reply',degree:[4,3,5,2][phase],duration:.5,velocity:1,variant:0});
   continue;
  }
  let hits=[...rhythm],notes=[...motif];
  if(phase===1){notes[2]=(notes[2]+2)%7;hits=[rhythm[0],rhythm[1],rhythm[2]+(rhythm[2]<12?1:0),rhythm[3]];}
  if(phase===2){notes=motif.map((v,i)=>i===0?v:Math.max(-2,3-v));hits=profile==='hypnotic'?[2,8,14]:[1,6,10];}
  if(phase===3){hits=[2,7,11,14];notes=[motif[0],motif[2],1,final?0:4];}
  if(section==='contrast'&&phase!==3){hits=[2,10];notes=[motif[0],motif[2]];}
  if(profile==='ritual'&&phase!==3){hits=hits.filter((_,i)=>i!==1);}
  if(profile==='fracture'&&phase===1)hits=[1,4,7,10,13,15];
  if(profile==='hypnotic'&&phase===0)hits=[...rhythm];
  if(final){hits=[2,7,12];notes=[motif[2],1,0];}
  for(let j=0;j<hits.length;j++){
   let degree=notes[j%notes.length];
   if(!final&&section==='development'&&j>0&&rand()<depth*.45)degree+=rand()<.5?1:-1;
   const duration=clamp((profile==='ritual'?.65:.42)+rand()*.32+(j===0?.12:0),.3,.96);
   const velocity=clamp(energy*(.84+.16*rand())*(j===0?1.12:1),.35,1);
   events.push({bar,step:hits[j],voice:'lead',degree:clamp(degree,-3,9),duration,velocity,variant:p});
  }
  if(!final&&phase!==0){
   const candidates=[3,8,12,15].filter(s=>!hits.includes(s));
   const count=section==='contrast'?2:profile==='hypnotic'?1:2;
   for(let j=0;j<Math.min(count,candidates.length);j++){
    const step=candidates[(j+phase)%candidates.length];
    events.push({bar,step,voice:'reply',degree:clamp(4-motif[j%4]+(phase===3?1:0),-3,9),duration:profile==='ritual'?.72:.38,velocity:.65+.25*rand(),variant:p});
   }
  }
 }
 return {profile,seed:seed>>>0,motif,sections,events:events.sort((a,b)=>a.bar-b.bar||a.step-b.step||a.voice.localeCompare(b.voice))};
}
// Hybrid sample playback: resample to render rate, crop and fade to fit the slot.
export function sampleVoice(sample,{sr=44100,seconds=.1,pitch=1,highpass=0,peak=.2}={}){
 const n=Math.max(1,Math.round(sr*seconds)),out=new Float32Array(n);
 if(!sample||!(sample.pcm instanceof Float32Array)||!Number.isFinite(sample.sr)||sample.sr<8000||sample.sr>192000||!sample.pcm.length)return out;
 const step=sample.sr/sr*clamp(pitch,.25,4),hp=1-Math.exp(-TAU*Math.max(0,highpass)/sr);
 const anti=1-Math.exp(-TAU*Math.min(sr*.38,sample.sr*.38/Math.max(1,pitch))/sr);
 let z=0,low=0,max=0;
 for(let i=0;i<n;i++){const pos=i*step,k=Math.floor(pos);if(k>=sample.pcm.length)break;const f=pos-k,x=(sample.pcm[k]||0)*(1-f)+(sample.pcm[Math.min(sample.pcm.length-1,k+1)]||0)*f;z+=(x-z)*anti;low+=(z-low)*hp;
 const fade=Math.max(0,Math.min(1,i/(sr*.0015),(n-1-i)/(sr*.008),(sample.pcm.length-pos)/Math.max(1,step*sr*.005)));
 out[i]=(highpass>0?z-low:z)*fade;max=Math.max(max,Math.abs(out[i]));}
 const gain=Math.min(8,peak/Math.max(max,1e-8));for(let i=0;i<n;i++)out[i]*=gain;return out;
}
export function renderLoop({index=0,seed=1977,bpm=145,key=0,sr=44100,oversample=2,bars=16,space=0.25,texture='off',textureAmount=.45,donorIndex=null,modulation={},psycho={},composition={},sampleKit=null,factory={},genome=null,decimation='legacy',analogAmount=0}={}){
 if(![4,8,16].includes(bars)||bpm<125||bpm>195||!Number.isFinite(bpm)||!Number.isInteger(key)||key<0||key>11)throw Error('Boucle invalide');
 const p=genome?genomePatch(genome):patch(index,seed),beat=60/bpm,n=Math.round(bars*4*beat*sr),tracks=Object.fromEntries(['kick','bass','lead','reply','hat','clap','psyFx','atmosphere'].map(k=>[k,new Float32Array(n)]));
 const root=55*2**(key/12),k=kick(sr,beat,root),b=bass(sr,beat,root),r=random(seed),scale=[0,2,3,5,7,8,10],cache=new Map();
 const factoryProfile=factory.profile||'off',factoryAmount=factoryProfiles.includes(factoryProfile)?clamp(Number.isFinite(factory.amount)?factory.amount:.6,0,1):0;
 const makeFactory=(role,hz=root)=>factorySound(role+'-'+factoryProfile,{sr,hz,bpm,seed,bassEngine:factory.bassEngine}).pcm;
 if(factoryAmount){for(const [target,role] of [[k,'kick'],[b,'bass']]){const alt=makeFactory(role);for(let i=0;i<target.length;i++)target[i]=target[i]*(1-factoryAmount)+(alt[i]||0)*factoryAmount;}}
 const factoryFX=factoryAmount?{laser:makeFactory('laser',root*4),squelch:makeFactory('squelch',root*4),forest:makeFactory('forest',root*4),riser:makeFactory('riser',root*4),atmosphere:makeFactory('atmosphere',root*4)}:null;
 const kit=sampleKit||{},amount=clamp(Number.isFinite(kit.amount)?kit.amount:.6,0,1),slot=beat*.2275;
 const sampleReport={};
 if(kit.kick&&amount){
  const prepared=prepareSample(kit.kick,{role:'kick'});sampleReport.kick=prepared.report;
  if(kit.kickMode==='full'){
   const estimate=prepared.report.confidence>=.8?prepared.report.hz:null,reference=Number.isFinite(kit.kickHz)&&kit.kickHz>0?kit.kickHz:estimate;
   const alt=sampleVoice(prepared,{sr,seconds:slot,pitch:reference?clamp(root/reference,.5,2):1,peak:.82}),phase=matchPolarity(k,alt,sr);sampleReport.kick.polarity=phase;sampleReport.kick.tuned=!!reference;
   for(let i=0;i<k.length;i++)k[i]=k[i]*(1-amount)+(alt[i]||0)*amount*phase.sign;
  }else{const click=sampleVoice(prepared,{sr,seconds:Math.min(slot,.055),highpass:650,peak:.24});for(let i=0;i<click.length;i++)k[i]=clamp(k[i]+click[i]*amount,-.9,.9);}
 }
 if(kit.bass&&amount){
  const prepared=prepareSample(kit.bass,{role:'bass'}),estimate=prepared.report.confidence>=.8?prepared.report.hz:null,reference=kit.autoBass&&estimate?estimate:Number.isFinite(kit.bassHz)?clamp(kit.bassHz,20,500):55;
  const alt=sampleVoice(prepared,{sr,seconds:slot,pitch:clamp(root/reference,.5,2),peak:.55}),phase=matchPolarity(b,alt,sr);
  sampleReport.bass={...prepared.report,referenceHz:reference,polarity:phase};
  for(let i=0;i<b.length;i++)b[i]=b[i]*(1-amount)+(alt[i]||0)*amount*phase.sign;
 }
 const sampledHat=kit.hat&&amount?sampleVoice(kit.hat,{sr,seconds:beat*.42,highpass:2500,peak:.14}):null;
 const sampledClap=kit.clap&&amount?sampleVoice(kit.clap,{sr,seconds:beat*.65,highpass:220,peak:.2}):null;
 const note=(degree,reply=false,variant=0,duration=reply?.5:.72)=>{const id=degree+':'+reply+':'+variant+':'+duration.toFixed(3);if(!cache.has(id)){const pc=scale[((degree%7)+7)%7]+12*Math.floor(degree/7),f=root*4*2**(pc/12),original=reply?patch((index+49)%128,seed):p,q={...original,cut:original.cut*(1+.12*variant),morph:clamp(original.morph+.08*variant,0,1),indices:original.indices.map(x=>x*(1+.08*variant))};const dry=synthNote(q,{hz:f,seconds:beat*duration,sr,oversample,velocity:.85,bpm,phrase:variant,modulation,decimation,analogAmount});const donor=(texture==='spectral'||texture==='spectralHybrid')?synthNote(patch(donorIndex??((q.index+48)%128),seed),{hz:f,seconds:beat*duration,sr,oversample,velocity:.85,bpm,phrase:variant,decimation}):null;const shaped=textureNote(dry,{mode:texture,amount:textureAmount,sr,hz:f,bpm,donor,seed:seed^Math.imul(degree+17,127)^variant});
 if(factoryAmount){const role=reply?(factoryProfile==='forest'||factoryProfile==='dark'?'forest':'squelch'):'goa',alt=makeFactory(role,f),mix=factoryAmount*.35;for(let i=0;i<shaped.length;i++){const fade=Math.max(0,Math.min(1,(shaped.length-1-i)/(sr*.008)));shaped[i]=shaped[i]*(1-mix)+(alt[i]||0)*mix*fade*.45;}}
 cache.set(id,shaped);}return cache.get(id);};
 const score=composePhrases({seed,bars,profile:composition.profile??'classic',variation:composition.variation}),byStep=new Map();for(const ev of score.events){const id=ev.bar*16+ev.step;if(!byStep.has(id))byStep.set(id,[]);byStep.get(id).push(ev);}
 for(let bar=0;bar<bars;bar++)for(let step=0;step<16;step++){
  const offset=Math.round((bar*4+step/4)*beat*sr);
  if(step%4===0)add(tracks.kick,k,offset);
  else add(tracks.bass,b,offset,[0,.78,.70,.74][step%4]);
  if(step%4===2){const hn=Math.round(sr*.042),h=new Float32Array(hn);let prev=0;for(let i=0;i<hn;i++){const v=r()*2-1;h[i]=(v-prev)*Math.exp(-i/(sr*.011))*.12;prev=v;}add(tracks.hat,h,offset,sampledHat?1-amount:1);if(sampledHat)add(tracks.hat,sampledHat,offset,amount);}
  if(sampledClap&&step%8===4)add(tracks.clap,sampledClap,offset,amount*.65);
  if(factoryFX){
   if(bar%4===1&&step===15)add(tracks.psyFx,factoryFX.laser,offset,.12*factoryAmount);
   if(bar%4===2&&step===11)add(tracks.psyFx,factoryFX[factoryProfile==='forest'?'forest':'squelch'],offset,.13*factoryAmount);
   if(bar%4===3&&step===8)add(tracks.psyFx,factoryFX.riser,offset,.10*factoryAmount);
   if(bar%4===0&&step===0)add(tracks.atmosphere,factoryFX.atmosphere,offset,.10*factoryAmount);
  }
  for(const ev of byStep.get(bar*16+step)||[])add(tracks[ev.voice],note(ev.degree,ev.voice==='reply',ev.variant,ev.duration),offset,(ev.voice==='lead'?.34:.23)*ev.velocity);
 }
 const left=new Float32Array(n),right=new Float32Array(n);
 const wet=clamp(Number.isFinite(space)?space:0,0,.65),dL=new Float32Array(Math.max(1,Math.round(sr*beat*.75))),dR=new Float32Array(Math.max(1,Math.round(sr*beat*.5))),hp=1-Math.exp(-TAU*360/sr),lp=1-Math.exp(-TAU*Math.min(4800,sr*.4)/sr);
 let il=0,ir=0,low=0,dl=0,dr=0;const stage=psychoMix(sr,psycho);
 for(let i=0;i<n;i++){
  const center=tracks.kick[i]+tracks.bass[i]+tracks.hat[i]*.7+tracks.clap[i]*.65+tracks.psyFx[i]*.75+tracks.atmosphere[i]*.7,lead=tracks.lead[i],reply=tracks.reply[i],signal=lead+reply;
  low+=(signal-low)*hp;const hi=signal-low;dl+=(dL[il]-dl)*lp;dr+=(dR[ir]-dr)*lp;
  dL[il]=hi*.55+dr*.27;dR[ir]=hi*.45+dl*.27;il=(il+1)%dL.length;ir=(ir+1)%dR.length;
  const pan=.10*Math.sin(TAU*i/(sr*beat*16)),duck=1-.65*Math.min(1,Math.abs(signal)*3),fade=Math.max(0,Math.min(1,(n-i-1)/(sr*.035)));
  if(stage.active){
   stage.run(lead,reply,tracks.kick[i],tracks.bass[i],dl*wet*duck*fade,dr*wet*duck*fade,pan);
   left[i]=center+stage.l;right[i]=center+stage.r;
  }else{
   left[i]=center+lead*(.92+pan)+reply*.65+dl*wet*duck*fade;
   right[i]=center+lead*(.65-pan)+reply*.92+dr*wet*duck*fade;
  }
 }
 let peak=0;for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));const gain=Math.min(1,.89/Math.max(peak,1e-9));for(let i=0;i<n;i++){left[i]*=gain;right[i]*=gain;}
 return {left,right,tracks,sr,bpm,bars,patch:p,psychoReport:{enabled:stage.active,...stage.metrics},compositionReport:score,sampleReport};
}
// Technical shortlist, not a predictor of musical taste. Each family is
// assessed on an actual four-bar arrangement at the same seed and tempo.
export function searchPatches({seed=1977,bpm=145,budget=16}={}){
 const count=Math.max(8,Math.min(32,Math.round(budget/8)*8)),results=[];
 for(let i=0;i<count;i++){
  const index=(i%8)*16+Math.floor(i/8)*4+((seed>>>0)%4);
  const x=renderLoop({index,seed,bpm,sr:16000,oversample:2,bars:4,space:0}),a=x.tracks.lead;
  let e=0,peak=0,rough=0,low=0,lowE=0,prev=0,active=0;
  const alpha=1-Math.exp(-TAU*180/16000);
  for(const v of a){e+=v*v;peak=Math.max(peak,Math.abs(v));rough+=(v-prev)**2;prev=v;low+=(v-low)*alpha;lowE+=low*low;if(Math.abs(v)>.001)active++;}
  const rms=Math.sqrt(e/a.length),crest=peak/Math.max(rms,1e-9),brightness=rough/Math.max(e,1e-9),lowRatio=lowE/Math.max(e,1e-9),activity=active/a.length;
  const score=100-14*Math.abs(Math.log((rms+1e-8)/.045))-7*Math.abs(Math.log((brightness+1e-8)/.045))-25*lowRatio-4*Math.max(0,crest-8)-30*Math.max(0,.15-activity);
  results.push({index,name:x.patch.name,topology:x.patch.topology,score,rms,crest,brightness,lowRatio,activity});
 }
 return results.sort((a,b)=>b.score-a.score||a.index-b.index);
}
export function matchStereo(a,b,target=.13){
 const stats=x=>{let e=0,peak=0;for(let i=0;i<x.left.length;i++){const l=x.left[i],r=x.right[i];e+=(l*l+r*r)*.5;peak=Math.max(peak,Math.abs(l),Math.abs(r));}return {rms:Math.sqrt(e/x.left.length),peak};};
 const sa=stats(a),sb=stats(b),common=Math.min(target,.89*sa.rms/Math.max(sa.peak,1e-9),.89*sb.rms/Math.max(sb.peak,1e-9));
 return [[a,sa],[b,sb]].map(([x,s])=>{const gain=common/Math.max(s.rms,1e-9);return {...x,left:Float32Array.from(x.left,v=>v*gain),right:Float32Array.from(x.right,v=>v*gain),gain};});
}
export function wav(left,right=left,sr=44100){
 if(left.length!==right.length)throw Error('Canaux incompatibles');const n=left.length,b=new ArrayBuffer(44+n*6),v=new DataView(b);const s=(i,x)=>{for(const c of x)v.setUint8(i++,c.charCodeAt(0));};
 s(0,'RIFF');v.setUint32(4,b.byteLength-8,true);s(8,'WAVE');s(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*6,true);v.setUint16(32,6,true);v.setUint16(34,24,true);s(36,'data');v.setUint32(40,n*6,true);
 for(let i=0;i<n;i++)for(let c=0;c<2;c++){let a=Math.round(clamp((c?right:left)[i],-1,1)*8388607),o=44+i*6+c*3;v.setUint8(o,a&255);v.setUint8(o+1,(a>>8)&255);v.setUint8(o+2,(a>>16)&255);}
 return b;
}
