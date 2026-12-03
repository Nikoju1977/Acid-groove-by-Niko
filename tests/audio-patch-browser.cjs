'use strict';
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const base=process.env.NIKO_BASE||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  const c=await browser.newContext({...devices['Galaxy S9+'],acceptDownloads:true});
  const p=await c.newPage(),errors=[],outside=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==new URL(base).origin)outside.push(req.url());});
  await p.goto(base);await p.waitForFunction(()=>document.querySelector('#autoStyle').options.length===216);
  await p.locator('#autoLength').selectOption('10');
  await p.locator('#preview').click();await p.locator('#previewAudio').waitFor();
  await p.locator('#sendPreview').click();await p.locator('#patchVisitPad').click();
  await p.waitForURL('**/sampler/');await p.locator('#patchInbox').waitFor();
  await p.locator('.track-label').last().click();await p.locator('#receivePreview').click();
  await p.getByText('Extrait ACID GROOVE chargé sur le pad 16.',{exact:true}).waitFor();
  assert.match(await p.locator('#sampleName').textContent(),/^AG · Acidcore$/);
  await p.locator('#bpmPanel summary').click();assert.equal(await p.locator('#loopSourceBpm').inputValue(),'175');
  await p.locator('#tempo').fill('175');await p.locator('#tempo').dispatchEvent('change');
  await p.locator('#bars').selectOption('2');await p.locator('#sendGroove').click();
  await p.getByText('Groove envoyé à ACID GROOVE : 2 mesure(s) à 175 BPM.',{exact:true}).waitFor();
  await p.locator('#patchVisitGroove').click();
  await p.locator('#patchLoad:not([disabled])').waitFor();
  await p.evaluate(()=>{
    const api=window.NikoAudioPatch, original=api.readLoop;
    api.readLoop=async r=>{await new Promise(ok=>setTimeout(ok,600));return original(r);};
  });
  await p.locator('#patchLoad').click();
  assert(await p.locator('#preview').isDisabled(),'no dry preview while the local groove is loading');
  await p.locator('#patchRemove').waitFor();await p.locator('#autoLength').selectOption('10');await p.locator('#exportFormat').selectOption('wav');
  await p.locator('#patchPlacement').selectOption('breaks');
  await p.locator('#preview').click();await p.locator('#previewCompare').waitFor();
  assert.match(await p.locator('#previewPassage').textContent(),/Break/);
  const previewURL=await p.locator('#previewAudio').getAttribute('src');
  await p.locator('[data-niko-lang]').selectOption('en');
  await p.getByRole('button',{name:'A · Without PAD'}).waitFor();
  await p.getByText('Same passage in A and B: Break.',{exact:true}).waitFor();
  await p.getByText(/2 bar\(s\) at 175 BPM · Breaks only\./).waitFor();
  assert.equal(await p.locator('#previewAudio').getAttribute('src'),previewURL,'changing language keeps the existing preview');
  await p.locator('[data-niko-lang]').selectOption('fr');
  await p.getByText('Même passage pour A et B : Break.',{exact:true}).waitFor();

  const variants=await p.evaluate(async()=>{
    const [a,b]=await Promise.all(['previewDryAudio','previewAudio'].map(async id=>new Uint8Array(await (await fetch(document.getElementById(id).src)).arrayBuffer())));
    return {equalLength:a.length===b.length,changed:a.some((x,i)=>x!==b[i])};
  });
  assert(variants.equalLength&&variants.changed);
  await p.locator('#previewWet').waitFor();await p.locator('#previewDry').click();
  await p.locator('#previewDryAudio').evaluate(async a=>{a.playbackRate=8;await a.play();});
  await p.getByText('Passe à B avec le PAD pour valider le morceau.',{exact:true}).waitFor();
  assert(await p.locator('#approve').isDisabled());
  assert(await p.locator('#approveWithoutEnd').isHidden());
  await p.locator('#previewWet').click();
  assert(await p.locator('#approveWithoutEnd').isVisible());
  assert.equal(await p.locator('#previewAudio').evaluate(a=>a.currentTime),0);
  await p.locator('#previewAudio').evaluate(a=>{a.currentTime=.24;});
  await p.locator('#previewDry').click();
  assert(Math.abs(await p.locator('#previewDryAudio').evaluate(a=>a.currentTime)-.24)<.07,'A and B keep the playback position');

  await p.locator('#patchPlacement').selectOption('drops');assert(await p.locator('#previewCompare').isHidden());

  const render=async()=>{
    await p.locator('#preview').click();await p.locator('#previewAudio').waitFor();
    assert(await p.locator('#approve').isDisabled());
    await p.locator('#previewAudio').evaluate(async a=>{a.playbackRate=8;await a.play();});
    await p.locator('#approve:not([disabled])').waitFor();await p.locator('#approve').click();
    await p.locator('#download').waitFor({timeout:90000});const job=p.waitForEvent('download');await p.locator('#download').click();
    return fs.readFile(await (await job).path());
  };
  const wet=await render();
  await p.locator('#patchRemove').click();const dry=await render();
  assert.equal(wet.toString('ascii',0,4),'RIFF');assert.equal(dry.toString('ascii',0,4),'RIFF');
  assert.equal(wet.readUInt32LE(40),dry.readUInt32LE(40));
  const dropFrame=await p.evaluate(()=>new Promise((resolve,reject)=>{
    const w=new Worker('./track-worker.js');
    w.onerror=reject;w.onmessage=({data:{plan}})=>{
      w.terminate();resolve(Math.round(44100*240*plan.sections.find(s=>s.name==='Drop I').start/plan.bpm));
    };
    w.postMessage({type:'plan',opts:{style:'Acidcore',bpm:175,seconds:10,seed:1,masterpiece:true,exactDuration:true,form:'Club'}});
  }));
  let sum=0;const start=44+dropFrame*4;
  for(let i=start;i<start+44100*4;i+=2)sum+=Math.abs(wet.readInt16LE(i)-dry.readInt16LE(i));
  assert(sum/88200>150,'the PAD layer must audibly change PCM in the drop');
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log('Patch aller-retour : extrait assigné au pad 16, groove PAD transféré à 175 BPM, WAV différent au-dessus du seuil, aucune requête externe.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
