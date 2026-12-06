// NIKO Psytrance Director — original set planner, no external code.
export const styles=Object.freeze({
 "Goa Trance":{bpm:145,scale:"Hijaz",drive:.42,motion:70,color:75,mix:35,form:"Festival"},
 "Full On Psy":{bpm:145,scale:"Minor",drive:.65,motion:80,color:65,mix:35,form:"Club"},
 "Progressive Psy":{bpm:137,scale:"Dorian",drive:.35,motion:35,color:40,mix:22,form:"Hypnotic"},
 "Forest Psy":{bpm:152,scale:"Phrygian",drive:.73,motion:90,color:55,mix:42,form:"Hypnotic"},
 "Dark Psy":{bpm:160,scale:"Harmonic",drive:.82,motion:85,color:85,mix:40,form:"Cinematic"},
 "Hi-Tech Psy":{bpm:185,scale:"Phrygian",drive:.91,motion:95,color:80,mix:48,form:"Festival"},
 "Psycore":{bpm:195,scale:"Locrian",drive:.96,motion:100,color:90,mix:45,form:"Festival"}
});
export const sonicDNA=Object.freeze({
 "Goa Trance":["Cosmic Lead","Hypnotic Acid"],
 "Full On Psy":["Liquid Squelch","Alien Voice"],
 "Progressive Psy":["Ethereal Atmosphere","Cosmic Lead"],
 "Forest Psy":["Organic Jungle","Alien Voice"],
 "Dark Psy":["Alien Voice","Fractal Glitch"],
 "Hi-Tech Psy":["Metallic Arp","Psy Laser"],
 "Psycore":["Fractal Glitch","Metallic Arp"]
});
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
function random(seed,index,revision=0){
 let a=(seed^Math.imul(index+1,0x9e3779b1)^Math.imul(revision,0x85ebca6b))>>>0;
 return ()=>{a=(a+0x6d2b79f5)>>>0;let z=Math.imul(a^(a>>>15),a|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296};
}
export function planSet({style="Full On Psy",seed=1977,count=4,minutes=7,arc="journey",artist="Thelovestronautes",title="NIKO Psytrance",revisions={}}={}){
 if(!Object.hasOwn(styles,style)||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(count)||count<1||count>24||!Number.isFinite(minutes)||minutes<1||minutes>10||!["journey","rise","peak"].includes(arc))throw Error("Paramètres de set invalides");
 const p=styles[style],tracks=[];
 for(let i=0;i<count;i++){
 const identity=random(seed,i),revision=revisions[i]??0;
 if(!Number.isInteger(revision)||revision<0||revision>4294967295)throw Error("Révision invalide");
 const timbre=random(seed,i,revision),x=count===1?.5:i/(count-1);
 const energy=arc==="journey"?.44+.52*Math.sin(Math.PI*x):arc==="rise"?.4+.56*x:.82+.1*Math.sin(Math.PI*x);
 const bpm=Math.round(clip(p.bpm+Math.round((energy-.65)*8)+Math.round(identity()*2-1),90,300));
 const key=(Math.floor(identity()*12)+i*5)%12;
 const trackSeed=Math.floor(timbre()*4294967296)||1;
 tracks.push({number:i+1,revision,energy:Number(energy.toFixed(3)),title:String(title).slice(0,100)+" "+String(i+1).padStart(2,"0"),opts:{style,bpm,key,scale:p.scale,psyLowEnd:true,form:p.form,psyDialogue:true,psyDNA:{enabled:true,lead:sonicDNA[style][0],counter:sonicDNA[style][1],mix:62,motion:p.motion,color:p.color},psyFM:{enabled:true,amount:Math.round(25+p.color*.65),motion:p.motion,mix:Math.round(p.mix*.65)},psyMotion:{enabled:true,motion:p.motion,color:p.color,mix:p.mix},granular:{enabled:true,density:Math.round(8+p.motion*.18),ms:Math.round(120-p.motion*.65),spread:65,mix:Math.round(p.mix*.65),register:style==='Forest Psy'?'Deep':'Wide'},clarity:{enabled:true,separation:65,depth:50,transients:85},seed:trackSeed,seconds:Math.round(minutes*60),exactDuration:true,masterpiece:true,energy:Math.round(energy*100),complexity:Math.round(45+45*energy),analog:Math.round(p.drive*100),master:'Club',adaptiveMix:true,masterX:true}});
 }
 return {schema:"niko-psy-set-v1",artist:String(artist).slice(0,100),label:"Studio Niko",title:String(title).slice(0,100),style,seed,arc,tracks};
}
export function reviseTrack(set,index){
 if(!Number.isInteger(index)||index<0||index>=set.tracks.length)throw Error("Piste invalide");
 const revisions=Object.fromEntries(set.tracks.map((t,i)=>[i,t.revision+(i===index?1:0)]));
 return planSet({style:set.style,seed:set.seed,count:set.tracks.length,minutes:set.tracks[0].opts.seconds/60,arc:set.arc,artist:set.artist,title:set.title,revisions});
}
