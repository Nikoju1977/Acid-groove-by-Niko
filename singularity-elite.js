'use strict';
// Original deterministic quality-diversity search; measures the actual rendering voice in three registers.
function eliteFactory(){
 const tau=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),n=1024,levels=[1,2,4,8,16,32];
 const sin=Array.from({length:32},(_,h)=>Float32Array.from({length:n},(_,i)=>Math.sin(tau*(h+1)*i/n)));
 const cos=Array.from({length:32},(_,h)=>Float32Array.from({length:n},(_,i)=>Math.cos(tau*(h+1)*i/n)));
 function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
 function genome(g){return Array.from({length:8},(_,i)=>clamp(Number.isFinite(g?.[i])?g[i]:.5,0,1));}
 function validGenome(g){return Array.isArray(g)&&g.length===8&&g.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1);}
 function spectrum(g){const a=new Float64Array(32);let sum=0;for(let i=0;i<32;i++){const h=i+1;a[i]=h**(-.75-2*g[0])*(h%2?1:.1+.9*g[1])*(.3+.7*Math.exp(-((h-(1+g[2]*18))**2)/(2*(1+g[3]*5)**2)))*(1-.8*g[7]*(.5+.5*Math.cos(tau*h/3)));sum+=a[i];}for(let i=0;i<32;i++)a[i]/=sum;return a;}
 function voice(sr,g,mix=35){g=genome(g);const weights=spectrum(g),acc=new Float32Array(n),tables=[];let next=0;
  for(let h=0;h<32;h++){const phase=g[6]*Math.PI*((h*h)%7)/7,sa=Math.sin(phase)*weights[h],ca=Math.cos(phase)*weights[h];for(let i=0;i<n;i++)acc[i]+=sin[h][i]*ca+cos[h][i]*sa;if(h+1===levels[next]){tables.push(acc.slice());next++;}}
  let ph=0,env=0;const a=1-Math.exp(-1/(sr*(.004+g[4]*.09))),r=1-Math.exp(-1/(sr*(.03+g[5]*.22)));
  return {mix:clamp(Number.isFinite(+mix)?+mix:35,0,100)/100,reset(){ph=0;env=0;},run(hz,amp){hz=clamp(Number.isFinite(hz)?hz:220,140,sr*.3);amp=clamp(Number.isFinite(amp)?amp:0,0,.2);env+=(amp-env)*(amp>env?a:r);ph=(ph+hz/sr)%1;const l=clamp(Math.floor(Math.log2(sr*.43/hz)),0,5),t=tables[l],p=ph*n,i=Math.floor(p),f=p-i;return(t[i]+(t[(i+1)%n]-t[i])*f)*env;}};
 }
 function measure(g){
  const sr=12000,len=3600,v=voice(sr,g),registers=[];
  for(const hz of [220,440,880]){v.reset();let energy=0,delta=0,peak=0,prev=0,early=0,late=0;
   for(let i=0;i<len;i++){const y=v.run(hz,i<sr*.12?.2:0)*5;energy+=y*y;delta+=(y-prev)**2;peak=Math.max(peak,Math.abs(y));prev=y;if(i<len/3)early+=y*y;if(i>=len*2/3)late+=y*y;}
   const rms=Math.sqrt(energy/len);registers.push({hz,rms,peak,crest:peak/Math.max(rms,1e-12),brightness:clamp(Math.sqrt(delta/Math.max(energy,1e-12))/Math.min(1.8,tau*hz/sr*5),0,1),persistence:clamp(late/Math.max(early,1e-12),0,1)});
  }
  const avg=k=>registers.reduce((s,x)=>s+x[k],0)/registers.length,rms=avg('rms'),peak=Math.max(...registers.map(x=>x.peak)),crest=Math.max(...registers.map(x=>x.crest)),brightness=avg('brightness'),persistence=avg('persistence');
  const balance=Math.min(...registers.map(x=>x.rms))/Math.max(1e-12,...registers.map(x=>x.rms)),score=clamp(1-Math.abs(rms-.18)*1.5-Math.max(0,crest-5)*.1-.2*(1-balance),0,1);
  return {rms,peak,crest,brightness,persistence,balance,score,registers,valid:Number.isFinite(score)&&registers.every(x=>x.rms>.01&&x.peak<=1.00001)};
 }
 function search(seed,budget=24,target=.5,sustain=.5,parents=[]){budget=[12,24,48].includes(+budget)?+budget:24;const random=rng(seed^0x9f4ab123),cells=new Map(),heritage=Array.isArray(parents)?parents.slice(0,8).filter(validGenome).map(g=>g.slice()):[];
  for(let i=0;i<budget;i++){let g;if(i<heritage.length)g=heritage[i];else if(heritage.length&&i<heritage.length+4){const p=heritage[(i-heritage.length)%heritage.length],q=heritage[(i-heritage.length+1)%heritage.length];g=p.map((v,j)=>clamp((random()<.5?v:q[j])+(random()*2-1)*.18,0,1));}else if(i<6||!cells.size)g=Array.from({length:8},random);else{const list=[...cells.values()],p=list[Math.floor(random()*list.length)].g,q=list[Math.floor(random()*list.length)].g;g=p.map((v,j)=>clamp((random()<.3?q[j]:v)+(random()*2-1)*.25,0,1));}g=genome(g);const m=measure(g);if(!m.valid)continue;const key=Math.min(5,Math.floor(m.brightness*6))+':'+Math.min(5,Math.floor(m.persistence*6));const old=cells.get(key);if(!old||m.score>old.m.score)cells.set(key,{g,m,key});}
  const archive=[...cells.values()];target=clamp(Number.isFinite(target)?target:.5,0,1);sustain=clamp(Number.isFinite(sustain)?sustain:.5,0,1);const rank=x=>x.m.score-.7*Math.abs(x.m.brightness-target)-.45*Math.abs(x.m.persistence-sustain);archive.sort((a,b)=>rank(b)-rank(a));if(!archive.length)throw Error('No valid elite instrument');return {best:archive[0],archive,evaluations:budget};
 }
 return {search,measure,voice,validGenome};
}
globalThis.NikoElite=eliteFactory();
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.NikoElite;
