'use strict';
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const {pcmWav}=require('../sampler/core.js'), kits=require('../sampler/kits.js');
const base=process.env.NIKO_BASE||'http://127.0.0.1:8765/';
async function getFile(page,id){
  const d=page.waitForEvent('download');await page.locator('#'+id).click();
  return fs.readFile(await (await d).path());
}
const openPanel=page=>page.locator('#kitPanel summary').click();
const setRange=(page,id,value)=>page.locator('#'+id).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
(async()=>{
 const b=await chromium.launch({headless:true});
 try{
   const sender=await b.newPage({...devices['Galaxy S9+'],acceptDownloads:true});
   const receiver=await b.newPage({...devices['Galaxy S9+'],acceptDownloads:true});
   const errors=[], outside=[];
   for(const p of [sender,receiver]){
     p.on('pageerror',e=>errors.push(e.message));
     p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(base).origin)outside.push(r.url());});
     await p.goto(new URL('sampler/',base).href);
   }
   const mono=Float32Array.from({length:4410},(_,i)=>Math.sin(i*2*Math.PI*313/44100)*.45);
   const bytes=Buffer.from(pcmWav([mono],44100));
   await sender.locator('#sample').setInputFiles({name:'Mon son test.wav',mimeType:'audio/wav',buffer:bytes});
   await sender.getByText('Sample chargé sur le pad 1.',{exact:true}).waitFor();
   await sender.locator('#tempo').fill('135');await sender.locator('#tempo').blur();
   await setRange(sender,'swing',30);await setRange(sender,'tune',-2);
   await sender.locator('#fxPanel summary').click();
   await setRange(sender,'drive',40);await sender.locator('#filterType').selectOption('lowpass');
   await sender.locator('.track').nth(1).locator('.cell').nth(1).click();
   await sender.locator('#bars').selectOption('1');
   const original=await getFile(sender,'export');
   await openPanel(sender);
   const kit=await getFile(sender,'kitSave');
   const unpacked=await kits.open(new Blob([kit]),x=>x,12*1024*1024);
   assert.deepEqual(Buffer.from(await unpacked.records[0].audio.arrayBuffer()),bytes,'original audio file is unchanged');
   await openPanel(receiver);
   const load=(file)=>receiver.locator('#kitFile').setInputFiles({name:'Mon kit.nikokit',mimeType:'application/octet-stream',buffer:file});
   await load(kit.slice(0,-1));await receiver.getByText(/^Kit refusé/).waitFor();
   assert(await receiver.locator('#kitPreview').isHidden());
   await load(kit);await receiver.getByText(/^Kit à 135 BPM/).waitFor();
   assert.equal(await receiver.locator('#sampleName').textContent(),'Kick');
   await receiver.locator('#kitCancel').click();
   await receiver.getByText('Restauration annulée.').waitFor();
   assert.equal(await receiver.locator('#tempo').inputValue(),'128');
   await load(kit);
   await receiver.locator('#kitRestore').click();
   await receiver.getByText('Kit restauré et conservé dans ce navigateur.').waitFor();
   assert.equal(await receiver.locator('#sampleName').textContent(),'Mon son test');
   assert.equal(await receiver.locator('#tempo').inputValue(),'135');
   assert.equal(await receiver.locator('#swing').inputValue(),'30');
   assert.equal(await receiver.locator('#tune').inputValue(),'-2');
   assert.equal(await receiver.locator('#drive').inputValue(),'40');
   assert.equal(await receiver.locator('.track').nth(1).locator('.cell').nth(1).getAttribute('aria-pressed'),'true');
   await receiver.locator('#bars').selectOption('1');
   const restored=await getFile(receiver,'export');
   const dataBytes=original.readUInt32LE(40);
   assert.deepEqual(restored.subarray(0,44),original.subarray(0,44));
   assert.deepEqual(restored.subarray(44+dataBytes),original.subarray(44+dataBytes));
   let peakDelta=0,energy=0;
   for(let i=44;i<44+dataBytes;i+=2){
     const sample=original.readInt16LE(i);
     peakDelta=Math.max(peakDelta,Math.abs(restored.readInt16LE(i)-sample));energy+=Math.abs(sample);
   }
   assert(energy>100000&&peakDelta<=2,'parité PCM16, variation du rendu navigateur ≤ 2 LSB : '+peakDelta);
   await receiver.reload();
   await receiver.getByRole('button',{name:'Jouer Mon son test · pad 1'}).waitFor();
   assert.equal(await receiver.locator('#tempo').inputValue(),'135');
   assert.equal(await receiver.locator('#tune').inputValue(),'-2');
   assert.equal(await receiver.locator('#drive').inputValue(),'40');
   // A well-shaped container with invalid audio must never replace any pad.
   const prefix=kit.subarray(0,12), metaLen=prefix.readUInt32LE(8), malformed=Buffer.from(kit);
   malformed.fill(0,12+metaLen);
   await openPanel(receiver);
   await load(malformed);
   await receiver.locator('#kitRestore').click();
   await receiver.getByText(/^Restauration du kit refusée/).waitFor();
   assert.equal(await receiver.locator('#sampleName').textContent(),'Mon son test');
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   console.log('Kit mobile : aperçu, annulation, transfert entre navigateurs, parité PCM16, persistance et rejets validés.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
