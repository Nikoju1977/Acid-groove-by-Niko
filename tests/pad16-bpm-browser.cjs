'use strict';
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const base=process.env.NIKO_BASE||'http://127.0.0.1:8765/';
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const context=await browser.newContext({...devices['Galaxy S9+'],acceptDownloads:true});
    const page=await context.newPage(), errors=[], external=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==new URL(base).origin)external.push(req.url());});
    await page.goto(new URL('sampler/',base).href);
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));
    const samples=await page.evaluate(()=>{
      const C=window.NikoPadCore,rate=48000, n=rate*3/2;
      const left=new Float32Array(n),right=new Float32Array(n);
      for(const [pad,t,g] of [[0,0,.55],[3,.13,.65],[1,.375,.8],[3,.5625,.6],[0,.75,.55],[3,.9375,.6],[1,1.125,.8],[3,1.3125,.6]]){
        const synth=C.synth(pad,rate),at=Math.round(t*rate);
        for(let i=0;i<synth.length&&at+i<n;i++){
          left[at+i]+=synth[i]*g;
          right[at+i]+=synth[i]*g*(pad===3?.28:.85);
        }
      }
      return Array.from(new Uint8Array(C.pcmWav([left,right],rate)));
    });
    await page.locator('#sample').setInputFiles({name:'Break-local.wav',mimeType:'audio/wav',buffer:Buffer.from(samples)});
    await page.getByText('Sample chargé sur le pad 1.',{exact:true}).waitFor();
    await page.locator('#bpmPanel summary').click();
    // First BPM use while offline; vendor/worklet must be in the PWA cache.
    await context.setOffline(true);
    await page.locator('#loopSourceBpm').fill('160');
    await page.locator('#alignLoop').click();
    await page.getByText('Boucle calée à 128 BPM sur le pad 1.',{exact:true}).waitFor({timeout:18000});
    assert.match(await page.locator('#loopAlignState').textContent(),/128 BPM · 1\.88 s/);
    await page.locator('#patterns button').nth(1).click();
    await page.locator('.track').nth(1).locator('.cell').first().click();
    await page.locator('#bars').selectOption('2');
    async function exportWav(){
      const dl=page.waitForEvent('download');await page.locator('#export').click();return fs.readFile(await (await dl).path());
    }
    const wet=await exportWav();
    await page.locator('#unwarpLoop').click();await page.getByText(/Calage annulé/).waitFor();
    const dry=await exportWav();
    assert.notDeepEqual(wet,dry,'export uses the aligned sample');
    assert.match(await page.locator('#sampleName').textContent(),/^Break-local$/);
    function energy(wav,t,d=.025){
      let acc=0;
      for(let i=Math.round((t-d)*44100);i<Math.round((t+d)*44100);i++)acc+=Math.abs(wav.readInt16LE(44+4*i));
      return acc;
    }
    // Second snare moves from 1.125 s to 1.406 s, not just its tail.
    assert(energy(wet,1.43)>energy(dry,1.43)*3);
    assert(energy(dry,1.15)>energy(wet,1.15)*2);
    const tone=await page.evaluate(async()=>{
      const {alignSample,stretchPlan}=await import('./bpm.mjs'),rate=48000;
      let invalid=false;try{stretchPlan(rate,rate,45,240);}catch{invalid=true;}
      const context=new OfflineAudioContext(2,128,rate),input=context.createBuffer(2,rate,rate);
      for(let i=0;i<rate;i++){
        input.getChannelData(0)[i]=.55*Math.sin(2*Math.PI*440*i/rate);
        input.getChannelData(1)[i]=.25*Math.sin(2*Math.PI*660*i/rate);
      }
      const output=await alignSample(input,160,128);
      const pitch=channel=>{
        const a=output.getChannelData(channel),start=9600,end=48000;let count=0;
        for(let i=start+1;i<end;i++)if(a[i]>0&&a[i-1]<=0)count++;
        return count*rate/(end-start);
      };
      return {len:output.length,ch:output.numberOfChannels,notes:[pitch(0),pitch(1)],original:input.length,invalid};
    });
    assert.equal(tone.len,60000);assert.equal(tone.ch,2);assert.equal(tone.original,48000);assert(tone.invalid);
    assert(Math.abs(tone.notes[0]-440)<2);assert(Math.abs(tone.notes[1]-660)<2);
    assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
    console.log('BPM hors-ligne : UI mobile, break 1,50 → 1,875 s, transitoires repositionnés, export/rétablissement, 440 et 660 Hz préservés.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
