// PSYGENESIS DSP diagnostics — local, no network or third-party dependencies.
// Run: node psy-genesis/dsp-audit.mjs > psygenesis-dsp-report.json
// REA is a separate optional static analysis tool, not a DSP measurement engine.
import { renderLoop, synthNote, patch } from './genesis.mjs';
import { performance } from 'node:perf_hooks';

function measure(a, sr) {
  let peak=0,sum=0,energy=0,delta=0,clips=0,invalid=0,prev=0;
  for (let i=0;i<a.length;i++) {
    const v=a[i];
    if (!Number.isFinite(v)) {invalid++;continue;}
    peak=Math.max(peak,Math.abs(v));sum+=v;energy+=v*v;
    if(i>0) delta+=(v-prev)**2;
    prev=v;if(Math.abs(v)>=1) clips++;
  }
  const n=Math.max(1,a.length-invalid),rms=Math.sqrt(energy/n);
  return {samples:a.length,durationSec:a.length/sr,peak,rms,dc:sum/n,
    crestDb:rms>0?20*Math.log10(peak/rms):null,
    differenceEnergyRatio:energy>0?delta/energy:null,clips,invalid};
}
function pair(a,b) {
  if(a.length!==b.length)throw Error('Different lengths');
  let aa=0,bb=0,ab=0,err=0,overlap=0;
  for(let i=0;i<a.length;i++){
    const x=a[i],y=b[i];aa+=x*x;bb+=y*y;ab+=x*y;
    err+=(x-y)**2;if(Math.abs(x)>1e-5&&Math.abs(y)>1e-5)overlap++;
  }
  return {correlation:aa*bb>0?ab/Math.sqrt(aa*bb):null,
    relativeDifference:aa>0?Math.sqrt(err/aa):null,
    overlapFraction:overlap/Math.max(1,a.length)};
}

const sr=44100,bpm=145,seed=1977;
const opts={sr,bpm,seed,bars:4,index:17,oversample:2};
const cases=[
  ['baseline',{...opts,texture:'off',modulation:{profile:'off'}}],
  ['spectral',{...opts,texture:'spectral',donorIndex:48,modulation:{profile:'cosmic'}}],
  ['alternate-patch',{...opts,index:48,texture:'off',modulation:{profile:'off'}}]
];
const results=[], renders=[];
for(const [name,settings] of cases){
  const t=performance.now(),r=renderLoop(settings);
  const tracks=Object.fromEntries(Object.entries(r.tracks).map(([k,a])=>[k,measure(a,sr)]));
  results.push({name,settings,elapsedMs:performance.now()-t,left:measure(r.left,sr),right:measure(r.right,sr),
    stereo:pair(r.left,r.right),kickBass:pair(r.tracks.kick,r.tracks.bass),tracks});
  renders.push(r);
}
const p=patch(17,seed);
const notes=[55,220,1760].map(hz=>{
  const opts={hz,sr,bpm,seconds:.35};
  const reference=synthNote(p,{...opts,oversample:8});
  return {hz,oversampling:[1,2,4,8].map(oversample=>{
    const a=oversample===8?reference:synthNote(p,{...opts,oversample});
    return {oversample,metrics:measure(a,sr),against8x:pair(reference,a)};
  })};
});
const errors=[];
for(const r of results)for(const [name,m] of Object.entries({left:r.left,right:r.right,...r.tracks})){
  if(m.invalid||m.clips)errors.push(r.name+': '+name+' nonfinite or full-scale samples');
}
for(const n of notes)for(const o of n.oversampling)if(o.metrics.invalid||o.metrics.clips)errors.push('note '+n.hz+' oversample '+o.oversample);
const invariance=Object.fromEntries(['kick','bass','hat'].map(k=>[k,pair(renders[0].tracks[k],renders[1].tracks[k])]));
for(const [k,v] of Object.entries(invariance))if(v.relativeDifference!==0&&v.relativeDifference!==null)errors.push('unexpected rhythm change: '+k);
console.log(JSON.stringify({version:1,sr,bpm,seed,results,notes,invariance,errors,
  limitations:['Difference energy is a brightness proxy, not an aliasing measurement.','8x is a comparison reference, not ground truth.','Sample peak is not true peak or LUFS.','Four bars do not validate a seven-minute arrangement.','Listening and level-matched A/B remain necessary.']},null,2));
if(errors.length)process.exitCode=1;
