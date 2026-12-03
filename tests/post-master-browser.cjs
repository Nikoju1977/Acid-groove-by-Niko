'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sr=44100,frames=Math.floor(sr*2.35);
function fixture(){
 const b=Buffer.alloc(44+frames*4);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);
 b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);
 b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);
 b.write('data',36);b.writeUInt32LE(frames*4,40);
 for(let i=0;i<frames;i++){const x=Math.round(11000*Math.sin(i*2*Math.PI*440/sr));b.writeInt16LE(x,44+i*4);b.writeInt16LE(x/2,46+i*4);}
 return b;
}
function read(b){
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.readUInt32LE(4),b.length-8);
 assert.equal(b.readUInt16LE(20),1);assert.equal(b.readUInt16LE(22),2);
 assert.equal(b.readUInt16LE(34),16);
 const sr=b.readUInt32LE(24),chunks=new Map();
 for(let i=12;i+8<=b.length;){const n=b.readUInt32LE(i+4);chunks.set(b.toString('ascii',i,i+4),b.subarray(i+8,i+8+n));i+=8+n+(n%2);}
 const info=chunks.get('LIST');assert.equal(info.toString('ascii',0,8),'INFOIART');
 assert.equal(info.subarray(12,12+info.readUInt32LE(8)-1).toString(),'Niko Studio Design');
 assert.equal(info.length,12+info.readUInt32LE(8)+(info.readUInt32LE(8)%2));
 return {sr,pcm:chunks.get('data')};
}
function rms(out,t0,t1,ch=0){
 const {sr,pcm}=out;let energy=0;
 const a=Math.round(t0*sr),z=Math.round(t1*sr);for(let i=a;i<z;i++){const v=pcm.readInt16LE(i*4+ch*2);energy+=v*v;}
 return Math.sqrt(energy/(z-a));
}
(async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({...devices['Galaxy S9+'],acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const remote=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(process.env.NIKO_BASE||'http://127.0.0.1:8767'))remote.push(r.url());});
  await page.goto(process.env.NIKO_BASE||'http://127.0.0.1:8767/');
  const dry=fixture(),base64=dry.toString('base64');
  const source=await page.evaluate(s=>{const a=Uint8Array.from(atob(s),x=>x.charCodeAt(0));
   const u=URL.createObjectURL(new Blob([a],{type:'audio/wav'}));document.getElementById('autoAudio').src=u;return u;
  },base64);
  await page.locator('#postUse').click();
  await page.waitForFunction(()=>!document.getElementById('postRec').disabled);
  await page.locator('#postRec').click();
  await page.waitForFunction(()=>document.getElementById('postStatus').textContent.startsWith('REC'));
  await page.waitForTimeout(800);
  await page.locator('#postFilter').evaluate(input=>{input.value='-100';input.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForTimeout(620);
  await page.locator('#postGain').evaluate(input=>{input.value='-16';input.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(()=>!document.getElementById('postSave').hidden,{},{timeout:10000});
  const dl=page.waitForEvent('download');await page.locator('#postSave').click();const take=await dl;
  assert.equal(take.suggestedFilename(),'NIKO-Nouveau-Master.wav');
  const out=read(await fs.readFile(await take.path())),d=out.pcm.length/4/out.sr;
  assert(d>2.30&&d<2.8,`duration ${d}`);
  const loud=rms(out,.38,.66),filtered=rms(out,1.04,1.27),quiet=rms(out,1.72,2.1);
  assert(loud>3000&&filtered/loud>.25&&filtered/loud<.65&&quiet/loud<.16,`modulation ${loud} / ${filtered} / ${quiet}`);
  assert(rms(out,.40,.73,1)<loud*.58&&rms(out,.40,.73,1)>loud*.4);
  const position=await page.locator('#autoAudio').getAttribute('src');assert.equal(position,source);
  await page.evaluate(async({source,base64})=>{
   const a=new Uint8Array(await(await fetch(source)).arrayBuffer()),b=atob(base64);
   if(a.length!==b.length||a.some((x,i)=>x!==b.charCodeAt(i)))throw Error('Master original modifié');
  },{source,base64});
  await page.locator('#postReset').click();
  await page.locator('#postRec').click();
  await page.waitForFunction(()=>document.getElementById('postStatus').textContent.startsWith('REC'));
  await page.waitForTimeout(350);
  await page.locator('#postStop').click();
  await page.waitForFunction(()=>document.getElementById('postStatus').textContent.startsWith('Prise partielle'));
  assert.equal(await page.locator('#postSave').getAttribute('download'),'NIKO-Prise-Partielle.wav');
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  console.log(`Post-master validé: ${d.toFixed(3)}s, modulation RMS ${loud.toFixed(0)}→${filtered.toFixed(0)}→${quiet.toFixed(0)}, source intacte, aucun réseau externe.`);
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
