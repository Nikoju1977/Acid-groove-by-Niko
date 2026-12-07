// Deterministic phrase-scale timbre arc, sampled only at note onset.
export function evolutionState({seconds=0,bpm=145,amount=0,seed=1977,role=0}={}){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const depth=Number.isFinite(amount)?clamp(amount,0,1):0;
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0;
 const tempo=Number.isFinite(bpm)?clamp(bpm,100,220):145;
 const phrase=Math.floor(t*tempo/60/16);
 const stage=phrase%32;
 const u=stage/31;
 const arc=.5-.5*Math.cos(2*Math.PI*u);
 const wave=Math.sin(2*Math.PI*(stage%8)/8);
 let x=((seed>>>0)^Math.imul(stage+1,0x9e3779b1)^Math.imul(role+1,0x45d9f3b))>>>0;
 x^=x<<13;x^=x>>>17;x^=x<<5;const noise=(x>>>0)/4294967296*2-1;
 return {stage,phrase,cut:1+depth*(.29*arc+.13*wave+.07*noise),morph:depth*(.16*wave+.08*noise),pm:1+depth*(.21*arc+.12*noise),texture:clamp(.45+depth*(.18*arc+.08*wave),0,1),motion:depth*(.35+.3*arc),energy:arc};
}
