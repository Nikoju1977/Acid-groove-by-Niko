'use strict';
// Local audio DSP. This is not a neural model and never sends audio off device.
const MAX_BYTES=140*1024*1024, FRAME_CHUNK=16384, PCM_MAX=8388607;
const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
const gain=dB=>10**(dB/20);
const db=v=>20*Math.log10(Math.max(v,1e-8));
const tag=(d,o)=>String.fromCharCode(d.getUint8(o),d.getUint8(o+1),d.getUint8(o+2),d.getUint8(o+3));

async function wavLayout(blob){
 if(!(blob instanceof Blob)||blob.size<44||blob.size>MAX_BYTES)throw Error('WAV trop volumineux (140 Mio maximum) ou invalide.');
 const d=new DataView(await blob.slice(0,262144).arrayBuffer());
 if(tag(d,0)!=='RIFF'||tag(d,8)!=='WAVE'||d.getUint32(4,true)+8!==blob.size)throw Error('Conteneur WAV incomplet.');
 let fmt=null,offset=0,length=0;
 for(let p=12;p+8<=d.byteLength;){
  const n=d.getUint32(p+4,true),at=p+8,t=tag(d,p);
  if(at+n>blob.size)throw Error('Bloc WAV tronqué.');
  if(t==='fmt '&&n>=16&&at+16<=d.byteLength){
   fmt={type:d.getUint16(at,true),channels:d.getUint16(at+2,true),rate:d.getUint32(at+4,true),stride:d.getUint16(at+12,true),bits:d.getUint16(at+14,true)};
  }
  if(t==='data'){offset=at;length=n;break;}
  p=at+n+(n%2);
 }
 if(!fmt||fmt.type!==1||fmt.channels!==2||fmt.bits!==24||fmt.stride!==6||![44100,48000].includes(fmt.rate)||!length||length%6)throw Error('Ce mode attend le master WAV 24 bits stéréo de NIKO.');
 return {...fmt,offset,frames:length/6};
}
function wavHeader(rate,frames){
 const a=new Uint8Array(44),d=new DataView(a.buffer);
 for(const [p,s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<4;i++)a[p+i]=s.charCodeAt(i);
 d.setUint32(4,36+frames*6,true);d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,2,true);
 d.setUint32(24,rate,true);d.setUint32(28,rate*6,true);d.setUint16(32,6,true);d.setUint16(34,24,true);d.setUint32(40,frames*6,true);
 return a;
}
function settings(stage,prompt){
 const text=String(prompt).slice(0,1600).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),tags=[];
 const check=(regex,name)=>{if(!regex.test(text))return false;tags.push(name);return true;};
 if(stage===2){
  const warm=check(/\b(warm|chaleur|chaud|chaude|dub|rounded|profond)\b/,'chaleur'),
        bright=check(/\b(bright|brillant|brillance|clair|clarte|aigus|airy|clarify)\b/,'brillance'),
        wide=check(/\b(wide|large|espace|spatial|stereo|elargir)\b/,'largeur'),
        mono=check(/\b(mono|centre|centered|centred)\b/,'grave centré'),
        drive=check(/\b(grit|gritty|raw|rugueux|saturation|drive)\b/,'saturation légère'),
        tight=check(/\b(dry|sec|seche|tight|resserre)\b/,'grave resserré'),
        organic=check(/\b(organic|organique|tactile|hand-percussion|natural)\b/,'percussions adoucies');
  return {tags,low:gain((warm?2.3:0)-(tight?1.8:0)),high:gain((bright?2.8:0)-(warm?1.2:0)-(organic?.45:0)),width:wide?1.24:organic?1.11:1.04,mono,drive:drive?.24:0};
 }
 const soft=check(/\b(soft|doux|douceur|dynamique|dynamic|streaming|gentle)\b/,'dynamique'),
       club=check(/\b(club|fort|loud|punch|puissant|transient|transients)\b/,'impact'),
       bright=check(/\b(bright|brillant|brillance|clair|clarte|aigus|clarify)\b/,'aigus'),
       dark=check(/\b(dark|sombre|warm|chaleur|brittle|soften)\b/,'aigus adoucis'),
       mono=check(/\b(mono|centre|centered|centred)\b/,'grave centré');
 return {tags,boost:gain(soft?0:club?3.5:1.4),threshold:gain(soft?-5:club?-12:-8),ratio:soft?1.45:club?2.6:1.85,high:gain((bright?1.7:0)-(dark?1.5:0)),ceiling:gain(soft?-1.5:-1),mono};
}
function read24(a,i){const v=a[i]|(a[i+1]<<8)|(a[i+2]<<16);return ((v<<8)>>8)/8388608;}
function write24(a,i,v){const n=Math.round(bound(v,-1,1)*PCM_MAX);a[i]=n;a[i+1]=n>>8;a[i+2]=n>>16;}
async function renderMobile(blob,stage,prompt,preview,report=()=>{}){
 if(stage!==2&&stage!==3)throw Error('Étape audio inconnue.');
 const w=await wavLayout(blob),p=settings(stage,prompt);
 const frames=preview?Math.min(w.frames,12*w.rate):w.frames, start=preview?Math.min(w.frames-frames,Math.floor(w.frames*.15)):0;
 const parts=[wavHeader(w.rate,frames)], bass=1-Math.exp(-2*Math.PI*180/w.rate), high=1-Math.exp(-2*Math.PI*2600/w.rate),
 attack=1-Math.exp(-1/(.012*w.rate)),release=1-Math.exp(-1/(.15*w.rate));
 let lBass=0,rBass=0,lHigh=0,rHigh=0,env=0,peak=0,square=0,previous=-1;
 for(let from=0;from<frames;from+=FRAME_CHUNK){
  const n=Math.min(FRAME_CHUNK,frames-from),off=w.offset+(start+from)*6;
  const block=new Uint8Array(await blob.slice(off,off+n*6).arrayBuffer());
  if(block.length!==n*6)throw Error('Lecture WAV interrompue.');
  for(let i=0;i<n;i++){
   const j=i*6;let l=read24(block,j),r=read24(block,j+3);
   lHigh+=(l-lHigh)*high;rHigh+=(r-rHigh)*high;
   if(stage===2){
    lBass+=(l-lBass)*bass;rBass+=(r-rBass)*bass;
    const common=(lBass+rBass)*.5;
    const lUpper=l-lBass,rUpper=r-rBass,mid=(lUpper+rUpper)*.5,side=(lUpper-rUpper)*.5*p.width;
    l=mid+side+(p.mono?common:lBass)*p.low+(l-lHigh)*(p.high-1);
    r=mid-side+(p.mono?common:rBass)*p.low+(r-rHigh)*(p.high-1);
    l=.91*l/(1+p.drive*Math.abs(l));r=.91*r/(1+p.drive*Math.abs(r));
   }else{
    const lTop=l-lHigh,rTop=r-rHigh;
    if(p.mono){lBass+=(l-lBass)*bass;rBass+=(r-rBass)*bass;const lowSide=(lBass-rBass)*.5;l-=lowSide;r+=lowSide;}
    l=(l+lTop*(p.high-1))*p.boost;r=(r+rTop*(p.high-1))*p.boost;
    const mx=Math.max(Math.abs(l),Math.abs(r));env+=(mx-env)*(mx>env?attack:release);
    const comp=env>p.threshold?(env/p.threshold)**(1/p.ratio-1):1;
    const outGain=Math.min(comp,p.ceiling/Math.max(mx,1e-8));
    l*=outGain;r*=outGain;
   }
   if(preview){const fade=bound(Math.min(from+i,frames-1-from-i)/(w.rate*.014),0,1);l*=fade;r*=fade;}
   l=bound(l,-.995,.995);r=bound(r,-.995,.995);
   peak=Math.max(peak,Math.abs(l),Math.abs(r));square+=l*l+r*r;
   write24(block,j,l);write24(block,j+3,r);
  }
  parts.push(block);
  const pct=Math.floor((from+n)/frames*20)*5;if(pct!==previous){report(pct);previous=pct;}
 }
 if(peak<=1e-7)throw Error('Source silencieuse : aucun master créé.');
 return {blob:new Blob(parts,{type:'audio/wav'}),qc:{candidate:{seconds:frames/w.rate,rate:w.rate,bits:24,peak_db:db(peak),rms_db:db(Math.sqrt(square/(frames*2)))},tags:p.tags}};
}
if(typeof self!=='undefined')self.onmessage=async({data})=>{
 try{const r=await renderMobile(data.source,data.stage,data.prompt,data.preview,pct=>self.postMessage({type:'progress',pct}));self.postMessage({type:'done',...r});}
 catch(e){self.postMessage({type:'error',message:e.message||'Traitement impossible.'});}
};
if(typeof module!=='undefined')module.exports={renderMobile,wavLayout,settings,wavHeader};
