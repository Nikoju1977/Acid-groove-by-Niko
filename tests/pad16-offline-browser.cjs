'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),path=require('node:path');
const sources=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.txt':'text/plain'};

async function fixture() {
  let missing=0;
  const server=http.createServer(async(req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const relative=pathname.replace(/^\/(partial\/)?/,'');
    if(req.method!=='GET'||!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]*$/.test(relative)||relative.split('/').includes('..')){
      res.writeHead(404).end();return;
    }
    const asset=relative+(relative===''||relative.endsWith('/')?'index.html':'');
    if(pathname.startsWith('/partial/')&&asset==='instrument-txclavi.js'){
      missing++;res.writeHead(404).end();return;
    }
    try {
      const bytes=await fs.readFile(path.join(sources,asset));
      res.writeHead(200,{'Content-Type':mime[path.extname(asset)]||'application/octet-stream','Cache-Control':'no-store'}).end(bytes);
    } catch {res.writeHead(404).end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  return {base:new URL('http://127.0.0.1:'+server.address().port+'/'),missing:()=>missing,close:()=>new Promise(resolve=>server.close(resolve))};
}

(async()=>{
  const site=await fixture();
  let browser;
  try {
    browser=await chromium.launch();
    for(const prefix of ['', 'partial/']) {
      const base=new URL(prefix,site.base);
      const context=await browser.newContext({...devices['Galaxy S9+'],acceptDownloads:true});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      // Open the sampler first, as from a shared link or home-screen shortcut.
      await page.goto(new URL('sampler/',base).href);
      assert.equal(await page.locator('#pads button').count(),16);
      await page.waitForFunction(()=>navigator.serviceWorker.controller,{},{timeout:20000});
      const registration=await page.evaluate(async()=> {
        const current=await navigator.serviceWorker.ready;
        return {scope:current.scope,script:current.active.scriptURL};
      });
      assert.equal(registration.scope,base.href);
      assert.equal(registration.script,new URL('sw.js',base).href);
      await context.setOffline(true);
      await page.reload();
      assert.equal(await page.locator('#pads button').count(),16);
      const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
      const wav=await fs.readFile(await download.path());
      assert.equal(wav.toString('ascii',0,4),'RIFF');
      assert(wav.subarray(44).some(Boolean),'the offline pad export contains audio');
      await page.locator('#bars').selectOption('2');
      await page.locator('#sendGroove').click();
      await page.locator('#patchVisitGroove').click();
      await page.waitForURL(base.href);
      await page.locator('#patchLoad:not([disabled])').click();
      if(prefix) {
        assert(site.missing()>0,'the service worker saw a real HTTP 404');
        assert(await page.locator('#instrumentBank option[value="txclavi"]').evaluate(option=>option.disabled));
        assert.equal(await page.locator('#instrumentBank option[value="txpiano"]').evaluate(option=>option.disabled),false);
      }
      await page.locator('#preview:not([disabled])').click();
      await page.locator('#previewAudio').waitFor({state:'visible',timeout:120000});
      assert.deepEqual(errors,[]);
      await context.close();
    }
    console.log('PAD 16 direct, mode avion : WAV et transfert vérifiés avec trois banques, puis avec Clavisynth manquante.');
  }finally{try {await browser?.close();} finally {await site.close();}}
})().catch(error=>{console.error(error);process.exitCode=1;});
