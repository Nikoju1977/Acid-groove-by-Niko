// Advisory pitch and quality diagnostics, no external dependencies.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function inspectSample(sample,{role='bass'}={}){
 const x=sample?.pcm,sr=sample?.sr;if(!(x instanceof Float32Array)||!Number.isFinite(sr)||sr<8000||sr>192000||x.length<64)throw Error('Sample invalide');
 let peak=0,sum=0,e=0,clipped=0,first=x.length,last=0;
 for(let i=0;i<x.length;i++){const v=x[i];if(!Number.isFinite(v))throw Error('Sample non fini');peak=Math.max(peak,Math.abs(v));sum+=v;e+=v*v;if(Math.abs(v)>=.999)clipped++;}
 for(let i=0;i<x.length;i++)if(Math.abs(x[i])>peak*.015){first=Math.min(first,i);last=i;}
 const start=first===x.length?0:first,end=Math.min(x.length,last+1);
 const step=Math.max(1,Math.floor(sr/4000)),rate=sr/step,body=[];
 const lo=role==='kick'?Math.min(end,start+Math.floor((end-start)*.25)):start;
 const hi=Math.min(end,lo+Math.floor(sr*.35));let lp=0;const alpha=1-Math.exp(-2*Math.PI*350/sr);
 for(let i=lo;i<hi;i++){lp+=(x[i]-lp)*alpha;if((i-lo)%step===0)body.push(lp);}
 let hz=null,confidence=0;const mean=body.reduce((a,b)=>a+b,0)/Math.max(1,body.length);for(let i=0;i<body.length;i++)body[i]-=mean;
 const minLag=Math.max(2,Math.floor(rate/350)),maxLag=Math.min(Math.floor(rate/30),Math.floor(body.length/3)),corr=new Float64Array(maxLag+2);
 for(let lag=minLag;lag<=maxLag;lag++){let ab=0,aa=0,bb=0;for(let i=0;i<body.length-lag;i++){const a=body[i],b=body[i+lag];ab+=a*b;aa+=a*a;bb+=b*b;}corr[lag]=ab/Math.max(1e-12,Math.sqrt(aa*bb));}
 let best=0;for(let lag=minLag+1;lag<maxLag;lag++)if(corr[lag]>corr[lag-1]&&corr[lag]>=corr[lag+1]&&corr[lag]>.65){if(!best||corr[lag]>corr[best]+.08)best=lag;}
 if(best){const l=corr[best-1],m=corr[best],r=corr[best+1],den=l-2*m+r,delta=Math.abs(den)>1e-9?clamp(.5*(l-r)/den,-.5,.5):0;hz=rate/(best+delta);confidence=m;}
 return {peak,rms:Math.sqrt(e/x.length),dc:sum/x.length,clipped,seconds:x.length/sr,activeSeconds:Math.max(0,end-start)/sr,leadingSamples:start,hz,confidence};
}
export function prepareSample(sample,{role='bass'}={}){
 const report=inspectSample(sample,{role}),start=report.peak>0?Math.max(0,report.leadingSamples-Math.round(sample.sr*.001)):0;
 return {...sample,pcm:Float32Array.from(sample.pcm.subarray(start),v=>v-report.dc),report};
}
export function matchPolarity(reference,candidate,sr){
 let a=0,b=0,ab=0,aa=0,bb=0;const c=1-Math.exp(-2*Math.PI*180/sr),n=Math.min(reference.length,candidate.length);
 for(let i=0;i<n;i++){a+=(reference[i]-a)*c;b+=(candidate[i]-b)*c;ab+=a*b;aa+=a*a;bb+=b*b;}
 const correlation=ab/Math.max(1e-12,Math.sqrt(aa*bb));return {sign:correlation<-.15?-1:1,correlation};
}

// Filename categorization is a suggestion, not audio content recognition.
export function classifySampleName(name){
 const n=String(name).toLowerCase().replace(/[_-]/g,' ');
 if(/\b(kick|kicks|bd|bass drum)\b/.test(n))return 'kick';
 if(/\b(bass|basses|rolling|sub)\b/.test(n))return 'bass';
 if(/\b(hat|hats|hihat|hi hat|chh|ohh)\b/.test(n))return 'hat';
 if(/\b(clap|claps|snare)\b/.test(n))return 'clap';
 return 'other';
}
export function rankSamples(items,role,{bpm=145}={}){
 const slot=60/bpm*.2275;
 return items.filter(x=>x.role===role&&x.report?.peak>.015&&Number.isFinite(x.report.rms)).map(x=>{
  const q=x.report,clip=q.clipped/Math.max(1,q.seconds*x.sample.sr),crest=q.peak/Math.max(q.rms,1e-8);
  const lowEnd=role==='kick'||role==='bass';
  const fit=lowEnd?Math.abs(Math.log(Math.max(.015,q.activeSeconds)/slot)):Math.max(0,q.activeSeconds-.4);
  const pitch=lowEnd&&q.hz&&q.confidence>=.8?Math.max(0,1-Math.abs(Math.log2(q.hz/55))*.3):0;
  const score=100-18*fit-200*Math.min(1,clip*20)-Math.min(15,Math.abs(q.dc)*100)-Math.max(0,crest-9)*2+(lowEnd?10*pitch:0);
  return {...x,score};
 }).sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id)));
}
