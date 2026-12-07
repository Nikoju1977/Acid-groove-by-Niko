// Experimental phase-reset bandlimited rolling bass. 2x synthesis, pair-average decimation.
// Independent sound design; no external samples or model.
export function rollingBass({sr=44100,hz=55,bpm=145,variant=0}={}){
 if(!Number.isInteger(sr)||sr<8000||sr>96000||!Number.isFinite(hz)||hz<30||hz>1500||!Number.isFinite(bpm)||bpm<100||bpm>220||!Number.isInteger(variant)||variant<0||variant>3)throw Error('Invalid rolling bass settings');
 const n=Math.max(16,Math.round(sr*60/bpm*.2275)),a=new Float32Array(n),rate=sr*2,tau=2*Math.PI;
 const profiles=[[12,3,32,.21],[15,4,25,.15],[8,2.4,40,.12],[17,3.8,43,.27]], [start,end,decay,res]=profiles[variant];
 const harmonics=Math.min(32,Math.max(1,Math.floor(sr*.39/hz)));
 let phase=0,z1=0,z2=0,avg=0,peak=0;
 for(let j=0;j<n*2;j++){
  const t=j/rate;
  phase=(phase+hz/rate)%1;
  let raw=0;for(let h=1;h<=harmonics;h++)raw+=Math.sin(tau*h*phase)*(h%2===0?-1:1)/h;
  const fc=Math.min(sr*.32,hz*(end+(start-end)*Math.exp(-t*decay)));
  const g=Math.tan(Math.PI*fc/rate),k=2-res*1.6,c1=1/(1+g*(g+k)),c2=g*c1,c3=g*c2;
  const v3=raw-z2,v1=c1*z1+c2*v3,v2=z2+c2*z1+c3*v3;z1=2*v1-z1;z2=2*v2-z2;
  const y=Math.tanh((v2*.9+Math.sin(tau*phase)*.24)*1.5);
  avg+=y*.5;
  if(j%2===1){
   const i=j>>1,attack=Math.min(1,i/(sr*.003)),release=Math.min(1,(n-1-i)/(sr*.008)),env=attack*release*Math.exp(-i/sr/(60/bpm*.38));
   a[i]=avg*env;avg=0;peak=Math.max(peak,Math.abs(a[i]));
  }
 }
 const gain=.64/Math.max(peak,1e-10);for(let i=0;i<n;i++)a[i]*=gain;
 a[0]=0;a[n-1]=0;return a;
}
