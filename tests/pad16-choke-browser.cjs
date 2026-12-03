'use strict';
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pcmWav}=require('../sampler/core.js');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const base=process.env.NIKO_BASE||'http://127.0.0.1:8765/';
function rms(wav,start,end){
  const rate=wav.readUInt32LE(24), channels=wav.readUInt16LE(22), frames=wav.readUInt32LE(40)/(channels*2);
  const a=Math.round(start*rate),b=Math.round(end*rate);
  assert(b<=frames, 'measurement window fits in the WAV');
  let power=0;
  for(let i=a;i<b;i++)power+=(wav.readInt16LE(44+i*channels*2)/32768)**2;
  return Math.sqrt(power/(b-a));
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({...devices['Galaxy S9+'],acceptDownloads:true});
    await page.goto(new URL('sampler/',base).href);
    const play4=page.getByRole('button',{name:'Jouer Hat fermé · pad 4'}), play5=page.getByRole('button',{name:'Jouer Tenue · pad 5'});
    await page.locator('#patterns button').nth(1).click();
    await page.getByRole('button',{name:'Hat ouvert : pas 1',exact:true}).click();
    const tone=Float32Array.from({length:44100},(_,i)=>.5*Math.sin(i*Math.PI*2*191/44100));
    await page.locator('#sample').setInputFiles({name:'Tenue.wav',mimeType:'audio/wav',buffer:Buffer.from(pcmWav([tone],44100))});
    await play5.waitFor();assert.equal(await page.locator('#choke').inputValue(),'tail');
    const closedStep=i=>page.getByRole('button',{name:'Hat fermé : pas '+i,exact:true});
    await closedStep(3).click();
    assert.equal(await page.locator('#choke').inputValue(),'cut');
    await page.locator('#bars').selectOption('1');
    const take=async id=>{const d=page.waitForEvent('download');await page.locator(id).click();return fs.readFile(await (await d).path());};
    const cut=await take('#export');
    assert(rms(cut,.12,.19)>.02, 'open sample still plays before the cut');
    assert(rms(cut,.5,.8)<.0002, 'closed pad stops the open sample in the offline render');
    await page.locator('#choke').selectOption('off');
    const free=await take('#export');
    assert(rms(free,.5,.8)>.02, 'disabled choke audio persists in the offline render');
    const rec=page.locator('#recordAudio');
    async function capture(){
      await rec.click();await page.locator('#recordAudio[aria-pressed=true]').waitFor();
      await play5.click();await page.waitForTimeout(160);await play4.click();await page.waitForTimeout(590);
      await rec.click();await page.getByText(/^Prise WAV prête/).waitFor();
      return take('#takeDownload');
    }
    const liveFree=await capture();
    assert(rms(liveFree,.55,.7)>.02, 'unmuted sample persists in the actual recorded bus');
    await play4.click();await page.locator('#choke').selectOption('cut');
    const liveCut=await capture();
    assert(rms(liveCut,.09,.14)>.01, 'open sample is audible before live choke');
    assert(rms(liveCut,.55,.7)<.0002, 'live choke cuts the sample in the actual recorded bus');
    await closedStep(3).click();await closedStep(1).click();
    const simultaneous=await take('#export');
    assert(rms(simultaneous,.008,.03)>.003, 'closed pad still plays on the simultaneous step');
    assert(rms(simultaneous,.12,.19)<.0002, 'closed pad wins on the simultaneous step');
    await page.locator('#choke').selectOption('off');
    await page.reload();await play4.click();assert.equal(await page.locator('#choke').inputValue(),'off');
    console.log('Choke charley : PCM direct et export, priorité au même pas, rôle mémorisé.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
