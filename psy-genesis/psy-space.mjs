// Optional melodic-bus mid/side spatial processor; not a final master limiter.
export function createPsySpace(sr,{amount=0,width=.65}={}){
 if(!Number.isFinite(sr)||sr<8000||sr>192000)throw Error('Invalid sample rate');
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),a=clamp(Number.isFinite(amount)?amount:0,0,1),w=clamp(Number.isFinite(width)?width:.65,0,1);
 const coef=hz=>1-Math.exp(-2*Math.PI*hz/sr),lo=coef(230),fast=1-Math.exp(-1/(sr*.004)),slow=1-Math.exp(-1/(sr*.09));
 let sideLow=0,midPower=0,sidePower=0,detector=0,duck=1;
 return {active:a>0,l:0,r:0,run(l,r,kick=0,bass=0){
  if(!a){this.l=l;this.r=r;return;}
  const m=(l+r)*.5,s=(l-r)*.5;sideLow+=(s-sideLow)*lo;
  const target=Math.min(1,Math.abs(kick)*2+Math.abs(bass));
  detector+=(target-detector)*(target>detector?fast:slow);
  const desired=1-a*.45*detector;duck+=(desired-duck)*(desired<duck?fast:slow);
  let side=(s-a*sideLow)*(1+a*(w-.5)*.8)*duck;
  midPower+=(m*m-midPower)*slow;sidePower+=(side*side-sidePower)*slow;
  const cap=Math.min(1,Math.sqrt((midPower*.65+1e-12)/(sidePower+1e-12)));
  side*=1-a*(1-cap);
  this.l=m+side;this.r=m-side;
 }};
}
