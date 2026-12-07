import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {planSet} from './director.mjs';
import {createLongGenesis} from '../psy-genesis/long-bridge.mjs';
import {evolveTimbres} from '../psy-genesis/genesis.mjs';
import {createPeakAudit} from '../psy-genesis/peak-audit.mjs';
let output=null,preview=null,failure=null,quality=null;
const ctx=vm.createContext({Blob,NikoGenesisBridge:createLongGenesis,NikoPeakAudit:createPeakAudit,self:{postMessage(m){
 if(m.type==='done')output=m.blob;
 if(m.type==='quality')quality=m.quality;
 if(m.type==='approvalPreview')preview=m;
 if(m.type==='error')failure=m.message;
 if(m.type==='progress'&&m.value%10===0)console.log(m.phase,m.value);
}}});
for(const p of ['machine-dsp.js','singularity-elite.js','track-worker.js'])vm.runInContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),ctx);
const useGenesis=process.env.NIKO_GENESIS_RENDER==='1';
const genome=useGenesis?evolveTimbres({index:17,seed:1977,target:'liquid',generations:2,population:5}).candidates[0].genome:null;
const opts={...planSet({count:1,minutes:7,style:'Full On Psy',seed:1977}).tracks[0].opts,psyBeauty:{enabled:true,amount:65,warmth:55,air:52,space:55,smoothness:70,masterpiece:true,search:true,richness:88,motion:85,depth:78},...(useGenesis?{psyGenesis:{enabled:true,index:17,genome,profile:'fullon',mix:65,lowMix:45,texture:'spectral',motion:'cosmic',decimation:'fir',bassEngine:'rolling-v2',analogAmount:.6,evolutionAmount:.8,spaceAmount:.6,spaceWidth:.65,peakAudit:true}}:{})};
ctx.message={type:'approvalPreview',opts};
vm.runInContext('self.onmessage({data:message})',ctx);
if(failure)throw Error(failure);assert.ok(preview?.blob?.size>0,'Expected preview');
assert.ok(preview.beautyReport?.settings?.masterpiece===true,'Expected Masterpiece X selection');
ctx.message={type:'render',format:'wav24',opts:{...opts,psyBeauty:preview.beautyReport.settings,seed:preview.seed,mixCorrection:preview.mixReport?.correction??null,masterXCorrection:preview.masterXReport?.correction??null}};
vm.runInContext('self.onmessage({data:message})',ctx);
if(failure)throw Error(failure);assert.ok(output,'Expected master WAV');
const wav=Buffer.from(await output.arrayBuffer());
assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.readUInt16LE(22),2);
assert.equal(wav.readUInt32LE(24),44100);assert.equal(wav.readUInt16LE(34),24);
assert.equal(wav.readUInt32LE(40),420*44100*6);assert.equal(wav.length,44+420*44100*6);
let peak=0,power=0,clips=0,quietSeconds=0,secondPower=0;
for(let i=44,n=0;i<wav.length;i+=3,n++){
 const s=wav.readIntLE(i,3)/8388608;peak=Math.max(peak,Math.abs(s));power+=s*s;secondPower+=s*s;if(Math.abs(s)>=.99999)clips++;
 if(n%88200===88199){if(secondPower/88200<1e-8)quietSeconds++;secondPower=0;}
}
assert.ok(peak>.01&&peak<1);assert.equal(clips,0);assert.ok(quietSeconds<42);
assert.ok(quality);assert.equal(quality.nonfinite,0);if(useGenesis)assert.ok(Number.isFinite(quality.firPeakEstimateDbfs));
fs.mkdirSync('psy-render',{recursive:true});fs.writeFileSync('psy-render/NIKO-Full-On-7min.wav',wav);
fs.writeFileSync('psy-render/metrics.json',JSON.stringify({seconds:420,rate:44100,bits:24,peakDbfs:20*Math.log10(peak),rmsDbfs:10*Math.log10(power/(420*88200)),clips,quietSeconds,psyBeauty:preview.beautyReport.settings,beautySelection:preview.beautyReport,psyGenesis:opts.psyGenesis??null,quality,artisticQuality:'not assessed'},null,2));
console.log('Full render gate passed with Psy Beautifier',JSON.stringify(preview.beautyReport.settings));
