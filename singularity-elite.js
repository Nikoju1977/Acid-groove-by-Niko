'use strict';
// Original deterministic quality-diversity instrument search. No API or model.
function eliteFactory(){
 const tau=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
 function genome(g){return Array.from({length:6},(_,i)=>clamp(Number.isFinite(g?.[i])?g[i]:.5,0,1));}
 function spectrum(g,n=32){const a=new Float64Array(n);let sum=0;for(let i=0;i<n;i++){const h=i+1;a[i]=h**(-.75-2*g[0])*(h%2?1:.1+.9*g[1])*(.3+.7*Math.exp(-((h-(1+g[2]*18))**2)/(2*(1+g[3]*5)**2)));sum+=a[i];}for(let i=0;i<n;i++)a[i]/=sum;return a;}
 function measure(g){
  const sr=12000,n=3600,hz=220,weights=spectrum(g,Math.min(32,Math.floor(sr*.43/hz))),attack=.004+g[4]*.09,release=.03+g[5]*.22;
  let energy=0,delta=0,peak=0,prev=0,early=0,late=0;
  for(let i=0;i<n;i++){const t=i/sr,env=Math.min(1,t/attack)*Math.exp(-Math.max(0,t-.11)/release);let v=0;for(let h=0;h<weights.length;h++)v+=weights[h]*Math.sin(tau*(h+1)*hz*t);v*=env;energy+=v*v;delta+=(v-prev)**2;peak=Math.max(peak,Math.abs(v));prev=v;if(i<n/3)early+=v*v;if(i>=n*2/3)late+=v*v;}
  const rms=Math.sqrt(energy/n),crest=peak/Math.max(rms,1e-12),brightness=clamp(Math.sqrt(delta/Math.max(energy,1e-12))/1.3,0,1),persistence=clamp(late/Math.max(early,1e-12),0,1);
  const score=clamp(1-Math.abs(rms-.22)*1.5-Math.max(0,crest-5)*.1,0,1);
  return {rms,peak,crest,brightness,persistence,score,valid:Number.isFinite(score)&&rms>.015&&peak<=1.00001};
 }
 function search(seed,budget=24,target=.5){budget=[12,24,48].includes(+budget)?+budget:24;const random=rng(seed^0x9f4ab123),cells=new Map();
  for(let i=0;i<budget;i++){let g;if(i<6||!cells.size)g=Array.from({length:6},random);else{const list=[...cells.values()],p=list[Math.floor(random()*list.length)].g;g=p.map(v=>clamp(v+(random()*2-1)*.25,0,1));}g=genome(g);const m=measure(g);if(!m.valid)continue;const key=Math.min(5,Math.floor(m.brightness*6))+':'+Math.min(5,Math.floor(m.persistence*6));const old=cells.get(key);if(!old||m.score>old.m.score)cells.set(key,{g,m,key});}
  const archive=[...cells.values()];target=clamp(Number.isFinite(target)?target:.5,0,1);archive.sort((a,b)=>(b.m.score-.7*Math.abs(b.m.brightness-target))-(a.m.score-.7*Math.abs(a.m.brightness-target)));if(!archive.length)throw Error('No valid elite instrument');return {best:archive[0],archive,evaluations:budget};
 }
 function voice(sr,g,mix=35){g=genome(g);const weights=spectrum(g),n=1024,levels=[1,2,4,8,16,32];const tables=levels.map(count=>{const out=new Float32Array(n);for(let i=0;i<n;i++)for(let h=0;h<count;h++)out[i]+=weights[h]*Math.sin(tau*(h+1)*i/n);return out;});let ph=0,env=0;const a=1-Math.exp(-1/(sr*(.004+g[4]*.09))),r=1-Math.exp(-1/(sr*(.03+g[5]*.22)));return {mix:clamp(mix,0,100)/100,run(hz,amp){hz=clamp(Number.isFinite(hz)?hz:220,140,sr*.3);amp=clamp(Number.isFinite(amp)?amp:0,0,.2);env+=(amp-env)*(amp>env?a:r);ph=(ph+hz/sr)%1;const l=clamp(Math.floor(Math.log2(sr*.43/hz)),0,5),t=tables[l],p=ph*n,i=Math.floor(p),f=p-i;return(t[i]+(t[(i+1)%n]-t[i])*f)*env;}};}
 return {search,measure,voice};
}
globalThis.NikoElite=eliteFactory();
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.NikoElite;
