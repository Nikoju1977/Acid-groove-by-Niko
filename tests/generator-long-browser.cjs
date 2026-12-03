'use strict';

const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const base = process.env.NIKO_BASE || 'http://127.0.0.1:8765/';

(async () => {
  const format = process.env.NIKO_LONG_FORMAT || 'wav24';
  assert(['wav24', 'mp3'].includes(format));
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({...devices['Galaxy S9+'],acceptDownloads:true});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    if (format==='mp3' && process.env.NIKO_LAME_TEST_ASSET) {
      await page.route('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js',
        async route => route.fulfill({ path: process.env.NIKO_LAME_TEST_ASSET, contentType:'text/javascript' }));
    }
    await page.goto(base);
    await page.locator('#preview:not([disabled])').waitFor();
    await page.locator('#autoLength').selectOption('600');
    await page.locator('#exportFormat').selectOption(format);
    assert.match(await page.locator('#trackSize').textContent(),format==='wav24'?/158,8 Mo/:/24 Mo/);
    await page.locator('summary').click();
    await page.locator('#autoBpm').fill('175');
    await page.locator('#preview').click();
    const preview=page.locator('#previewAudio');
    await preview.waitFor();
    assert(await page.locator('#approve').isDisabled());
    await preview.evaluate(async a=>{ a.playbackRate=8; await a.play(); });
    await page.locator('#approve:not([disabled])').waitFor();
    const start=Date.now();
    await page.locator('#approve').click();
    await page.waitForFunction(()=>!document.querySelector('#downloadRow').hidden ||
      document.querySelector('#status').textContent.startsWith('Rendu impossible'),{},{timeout:420000});
    assert(await page.locator('#download').isVisible(),await page.locator('#status').textContent());
    const dl=page.waitForEvent('download');
    await page.locator('#download').click();
    const download=await dl, f=await fs.readFile(await download.path());
    if(format==='wav24'){
      assert.equal(f.toString('ascii',0,4),'RIFF');
      assert.equal(f.readUInt32LE(4),f.length-8);
      assert.equal(f.readUInt32LE(24),44100);
      assert.equal(f.readUInt16LE(22),2);
      assert.equal(f.readUInt16LE(34),24);
      assert.equal(f.readUInt32LE(40),600*44100*6);
      for(const s of [1,300,599]){
        const i=44+s*44100*6;
        let peak=0;
        for(let j=i;j<i+44100*6;j+=6*17)peak=Math.max(peak,Math.abs(f.readIntLE(j,3)),Math.abs(f.readIntLE(j+3,3)));
        assert(peak>10000,'audible PCM at '+s+' s');
      }
      assert.match(f.subarray(44+f.readUInt32LE(40)).toString('ascii'),/INFOIART....Niko Studio Design/);
    }else{
      assert.equal(f.toString('ascii',0,3),'ID3');
      assert.equal(f.toString('ascii',10,14),'TPE1');
      assert(f.length>23990000&&f.length<24010000);
      const duration=await page.locator('#resultAudio').evaluate(audio=>Number.isFinite(audio.duration)?audio.duration:
        new Promise((ok,fail)=>{audio.addEventListener('loadedmetadata',()=>ok(audio.duration),{once:true});audio.addEventListener('error',fail,{once:true});}));
      assert(Math.abs(duration-600)<.18,'MP3 duration: '+duration);
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({format,bytes:f.length,targetSeconds:600,elapsedRenderSeconds:(Date.now()-start)/1000}));
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
