// SPDX-License-Identifier: GPL-3.0-only
export const PPQ=480, BAR=1920;
export const MACHINES=Object.freeze(["osirus","ostirus","vavra","xenia","je8086","nodalred2x"]);
export const ROLES=Object.freeze(["bass","lead","texture","pad","chords","pluck"]);
export const STYLES=Object.freeze({
 acidcore:{bpm:150,root:36,scale:[0,1,3,5,7,8,10],density:.85},
 industrial:{bpm:145,root:38,scale:[0,1,3,6,7,8,10],density:.8},
 psytrance:{bpm:145,root:41,scale:[0,2,3,5,7,8,10],density:.92},
 ebm:{bpm:124,root:38,scale:[0,2,3,5,7,8,10],density:.75},
 afro:{bpm:122,root:41,scale:[0,2,3,5,7,8,10],density:.6},
 melodic:{bpm:128,root:45,scale:[0,2,3,5,7,8,10],density:.65},
 dnb:{bpm:174,root:38,scale:[0,2,3,5,7,8,10],density:.8},
 ambient:{bpm:90,root:48,scale:[0,2,3,5,7,9,10],density:.35},
 hardtechno:{bpm:155,root:36,scale:[0,1,3,5,7,8,10],density:.9}
});
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function config(o={}){
 const c={style:"acidcore",minutes:7,energy:85,complexity:80,emotion:75,analog:90,variation:85,seed:1977,machines:[...MACHINES],...o};
 if(!Object.hasOwn(STYLES,c.style)||!Number.isInteger(c.minutes)||c.minutes<1||c.minutes>15||!Number.isSafeInteger(c.seed)||c.seed<0||c.seed>4294967295)throw Error("Configuration invalide");
 for(const k of ["energy","complexity","emotion","analog","variation"])if(!Number.isInteger(c[k])||c[k]<0||c[k]>100)throw Error("Paramètre invalide : "+k);
 if(!Array.isArray(c.machines)||!c.machines.length||new Set(c.machines).size!==c.machines.length||c.machines.some(m=>!MACHINES.includes(m)))throw Error("Rack invalide");
 return c;
}
export function compose(options={}){
 const c=config(options),style=STYLES[c.style],bpm=style.bpm,bars=Math.round(c.minutes*bpm/4),random=rng(c.seed);
 const cuts=[0,.12,.32,.44,.60,.84,1].map(x=>Math.round(x*bars));
 const sections=["intro","groove","break","build","peak","outro"].map((name,i)=>({name,start:cuts[i],end:cuts[i+1]}));
 const progression=c.emotion>=60?[0,5,3,6]:[0,0,3,4];
 const degree=(d)=>style.scale[(d%7+7)%7]+12*Math.floor(d/7);
 const tracks=c.machines.map((machine,i)=>({machine,role:ROLES[MACHINES.indexOf(machine)],channel:i,notes:[]}));
 for(const track of tracks){
  const role=track.role;
  for(let b=0;b<bars;b++){
   const sec=sections.find(s=>b>=s.start&&b<s.end)?.name;
   const root=progression[Math.floor(b/4)%4],base=b*BAR,accent=sec==="peak"?1:sec==="break"?.45:.8;
   if((sec==="intro"||sec==="outro")&&!["bass","pad","texture"].includes(role))continue;
   if(sec==="break"&&role==="bass")continue;
   const add=(start,length,n,v)=>track.notes.push({tick:base+start,duration:Math.min(length,BAR-start),note:clip(n,0,127),velocity:clip(Math.round(v),1,127)});
   if(role==="pad"||role==="chords"){
    const chord=[root,root+2,root+4];if(c.complexity>=75)chord.push(root+6);
    const interval=role==="pad"?BAR:480;
    for(let t=0;t<BAR;t+=interval)if(role==="pad"||random()<.45+c.energy/220)for(const d of chord)add(t,interval-60,style.root+24+degree(d),48+accent*c.energy*.35);
   }else{
    const steps=role==="bass"?16:role==="texture"?4:8,step=BAR/steps;
    for(let s=0;s<steps;s++){
     const probability=clip(style.density*(.4+c.energy/125)*accent,.12,.98);
     if(s!==0&&random()>probability)continue;
     const variation=random()<c.variation/150?Math.floor(random()*(1+c.complexity/15)):0;
     const d=root+(role==="bass"?[0,0,4,0][s%4]:[0,2,4,6][s%4])+variation;
     const octave=role==="bass"?0:role==="texture"?24:36;
     const velocity=58+c.energy*.40+(s%4===0?8:0)+(random()-.5)*(100-c.analog)*.25;
     add(s*step,Math.max(30,Math.floor(step*(role==="texture"?.9:.45+c.analog/250))),style.root+octave+degree(d),velocity);
    }
   }
  }
 }
 return {config:c,bpm,bars,durationSeconds:bars*240/bpm,sections,tracks};
}
export function preview(score,bars=4){
 if(!Number.isInteger(bars)||bars<1||bars>4)throw Error("Aperçu de 1 à 4 mesures");
 const peak=score.sections.find(s=>s.name==="peak"),start=peak.start*BAR,end=start+bars*BAR;
 return score.tracks.map(t=>({...t,notes:t.notes.filter(n=>n.tick>=start&&n.tick<end).map(n=>({...n,tick:n.tick-start,duration:Math.min(n.duration,end-n.tick)}))}));
}
export function events(notes,channel=0){
 return notes.flatMap(n=>[{tick:n.tick,bytes:[144|channel,n.note,n.velocity]},{tick:n.tick+n.duration,bytes:[128|channel,n.note,0]}]).sort((a,b)=>a.tick-b.tick||a.bytes[0]-b.bytes[0]||a.bytes[1]-b.bytes[1]);
}
const vlq=n=>{const a=[n&127];while((n>>>=7)>0)a.unshift((n&127)|128);return a};
const be=(n,size)=>Array.from({length:size},(_,i)=>(n>>>(8*(size-1-i)))&255);
const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
function chunk(data){return [...ascii("MTrk"),...be(data.length,4),...data]}
export function midi(score){
 const tempo=Math.round(60000000/score.bpm),len=score.bars*BAR,tracks=[];
 tracks.push(chunk([0,255,81,3,...be(tempo,3),0,255,88,4,4,2,24,8,...vlq(len),255,47,0]));
 for(const t of score.tracks){
  const name=ascii(t.machine+" "+t.role),data=[0,255,3,...vlq(name.length),...name];let prev=0;
  for(const e of events(t.notes,t.channel)){data.push(...vlq(e.tick-prev),...e.bytes);prev=e.tick}
  data.push(...vlq(len-prev),255,47,0);tracks.push(chunk(data));
 }
 const result=[...ascii("MThd"),...be(6,4),0,1,...be(tracks.length,2),...be(PPQ,2)];
 for(const t of tracks)for(const b of t)result.push(b);
 return Uint8Array.from(result);
}
