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
  let sum=0;for(let i=44;i<44+44100*4;i+=2)sum+=Math.abs(wet.readInt16LE(i)-dry.readInt16LE(i));
  assert(sum/88200>150,'the PAD layer must audibly change PCM');
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log('Patch aller-retour : extrait assigné au pad 16, groove PAD transféré à 175 BPM, WAV différent au-dessus du seuil, aucune requête externe.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
