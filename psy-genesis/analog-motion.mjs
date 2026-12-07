// Seeded low-rate voice drift. Adds bounded modulation, not a circuit emulation.
export function createAnalogMotion({seed=1977,amount=0,phrase=0}={}){
 const depth=Number.isFinite(amount)?Math.min(1,Math.max(0,amount)):0;
 let state=(seed>>>0)^Math.imul((Math.trunc(phrase)||0)+1,0x9e3779b1);state=state>>>0||1;
 const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
 const phase=Array.from({length:6},()=>rand()*Math.PI*2);
 const rate=Array.from({length:6},()=>.18+rand()*.83),out=new Float64Array(8);
 const tau=2*Math.PI;
 return {active:depth>0,at(t,bpm,base){
  const beat=t*bpm/60;
  const slow=Math.sin(tau*t*rate[0]+phase[0]),drift=Math.sin(tau*t*rate[1]+phase[1]),breath=Math.sin(tau*beat*.25+phase[2]);
  const flutter=Math.sin(tau*t*(5.2+rate[3])+phase[3]),swirl=Math.sin(tau*t*rate[4]+phase[4]),bias=Math.sin(tau*t*rate[5]+phase[5]);
  const d=[.13*slow+.07*breath,.07*swirl,.12*breath+.05*bias,.17*swirl,.16*drift+.025*flutter,.13*bias,.12*slow,.075*breath];
  for(let i=0;i<8;i++)out[i]=Math.max(-1,Math.min(1,(base?.[i]??0)+depth*d[i]));
  return out;
 }};
}
