'use strict';

const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const sources = path.resolve(__dirname, '..');

// Worker importScripts need a real HTTP failure: Playwright page routing does
// not reliably intercept this class of dedicated worker subresource.
async function startMissingBankFixture(){
  let failedRequests=0;
  const server=http.createServer(async(req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const asset=pathname==='/'?'index.html':pathname.slice(1);
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.mjs':'text/javascript'};
    const type=mime[path.extname(asset)];
    if(req.method!=='GET'||!type||!(/^[a-zA-Z0-9._-]+$/.test(asset)||asset==='legendary/engine.mjs')){res.writeHead(404).end();return;}
    if(asset==='instrument-txclavi.js'){failedRequests++;res.writeHead(404).end();return;}
    try {const bytes=await fs.readFile(path.join(sources,asset));res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(bytes);}
    catch {res.writeHead(404).end();}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  return {url:'http://127.0.0.1:'+server.address().port+'/',missingRequests:()=>failedRequests,
    close:()=>new Promise(resolve=>server.close(resolve))};
}

const base = process.env.NIKO_BASE || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({...devices['Galaxy S9+'],acceptDownloads:true});
    const errors = [], external = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', req => {
      if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== new URL(base).origin) external.push(req.url());
    });
    if (process.env.NIKO_LAME_TEST_ASSET) {
      await page.route('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js',
        async route => route.fulfill({ path: process.env.NIKO_LAME_TEST_ASSET, contentType:'text/javascript' }));
    }
    await page.goto(base);
    await page.waitForFunction(()=>document.querySelector('#autoStyle').options.length===216);
    assert.equal(await page.locator('#soundBank option').count(),31);
    assert.equal(await page.locator('#neuralConfig,#postMaster,#tripleChain,#synths,#studioMixer').count(),0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));

    await page.locator('#artistSearch').fill('armand van helden');
    await page.locator('#inspiration').selectOption({label:'Armand Van Helden · House'});
    assert.match(await page.locator('#inspirationNote').textContent(),/Profil de genre suggéré : House/);
    assert.equal(await page.locator('#autoStyle').inputValue(),'Deep Organic House');
    await page.locator('#artistSearch').fill('trick');
    assert.match(await page.locator('#artistMatches').textContent(),/1 inspiration/);
    await page.locator('#inspiration').selectOption('genetrick');
    assert.equal(await page.locator('#autoStyle').inputValue(),'Progressive Psy');
    await page.locator('#trackSettingsSummary').click();
    assert(await page.locator('#legendaryRackSummary').isVisible());
    assert.equal(await page.locator('#rackPalette').inputValue(),'auto');
    assert.equal(await page.locator('#autoBpm').inputValue(),'138');
    assert.equal(await page.locator('#soundBank').inputValue(),'Psy Precision');
    await page.locator('#artistSearch').fill('nom absent');
    assert.match(await page.locator('#artistMatches').textContent(),/Aucun profil/);
    assert.equal(await page.locator('#inspiration').inputValue(),'genetrick');
    await page.locator('#autoLength').selectOption('10');
    const start = async () => {
      await page.locator('#preview').click();
      await page.locator('#previewAudio').waitFor();
      assert(await page.locator('#approve').isDisabled());
    };
    async function render(kind) {
      await page.locator('#exportFormat').selectOption(kind);
      await start();
      await page.locator('#previewAudio').evaluate(async a=>{ a.playbackRate=8; await a.play(); });
      await page.waitForFunction(()=>!document.querySelector('#approve').disabled);
      await page.locator('#approve').click();
      await page.waitForFunction(()=>!document.querySelector('#downloadRow').hidden ||
        document.querySelector('#status').textContent.startsWith('Rendu impossible'),{},{timeout:90000});
      assert(await page.locator('#download').isVisible(), await page.locator('#status').textContent());
      const dl = page.waitForEvent('download');
      await page.locator('#download').click();
      const download = await dl;
      const output = await fs.readFile(await download.path());
      if (process.env.NIKO_TEST_EXPORTS) await fs.writeFile(process.env.NIKO_TEST_EXPORTS + '/niko-' + kind,output);
      return output;
    }

    assert(await page.locator('#approveWithoutEnd').isHidden());
    await start();
    assert(await page.locator('#approveWithoutEnd').isVisible());
    await page.locator('#autoStyle').selectOption({label:'Acidcore'});
    assert(await page.locator('#previewAudio').isHidden());
    assert(await page.locator('#approveWithoutEnd').isHidden());
    assert.equal(await page.locator('#inspiration').inputValue(),'');
    for (const [kind,bits] of [['wav24',24],['wav',16]]) {
      const file = await render(kind);
      assert.equal(file.toString('ascii', 0, 4), 'RIFF');
      assert.equal(file.readUInt32LE(4), file.length-8);
      assert.equal(file.readUInt16LE(22), 2);
      assert.equal(file.readUInt32LE(24), 44100);
      assert.equal(file.readUInt16LE(34), bits);
      assert(file.subarray(44, 44 + file.readUInt32LE(40)).some(x=>x!==0));
      assert.match(file.subarray(44 + file.readUInt32LE(40)).toString('ascii'), /INFOIART....Niko Studio Design/);
    }
    await page.locator('#autoStyle').selectOption('Afro House');
    await page.locator('#soundBank').selectOption('Machines par style');
    await page.getByText('Prises studio : shaker et congas.',{exact:true}).waitFor();
    await page.locator('#exportFormat').selectOption('wav24');
    await start();
    assert(await page.locator('#previewAudio').evaluate(audio=>audio.paused && audio.currentTime===0));
    await page.locator('#approveWithoutEnd').click();
    await page.locator('#download:visible').waitFor({timeout:90000});
    const [approvedDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
    const approvedWav=await fs.readFile(await approvedDownload.path());
    assert.equal(approvedWav.toString('ascii',0,4),'RIFF');
    assert.equal(approvedWav.readUInt16LE(34),24);
    assert.equal(approvedWav.readUInt32LE(40),44100*2*3*10);
    assert(approvedWav.subarray(44,100000).some(x=>x!==0));
    await page.locator('#autoStyle').selectOption('Hypnotic Techno');
    await page.locator('#soundBank').selectOption('Niko Techno · Hypnotic');
    await page.getByText('Niko Techno Essentials : kicks, charleys, claps et percussions CC0.',{exact:true}).waitFor();
    await page.locator('#exportFormat').selectOption('wav24');
    await start();
    await page.locator('#approveWithoutEnd').click();
    await page.locator('#download:visible').waitFor({timeout:90000});
    const [technoDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
    const technoWav=await fs.readFile(await technoDownload.path());
    assert.equal(technoWav.readUInt32LE(40),44100*2*3*10);
    assert(technoWav.subarray(44,100000).some(x=>x!==0));
    if(process.env.NIKO_TEST_EXPORTS)await fs.writeFile(process.env.NIKO_TEST_EXPORTS+'/niko-techno.wav',technoWav);
    await page.locator('#rackPalette').selectOption('native');
    await page.locator('#instrumentBank').selectOption('piano');
    await start();
    await page.locator('#instrumentBank').selectOption('vibes');
    assert(await page.locator('#previewAudio').isHidden());
    const instrumentWav = await render('wav24');
    assert.equal(instrumentWav.readUInt32LE(40),44100*2*3*10);
    assert.notDeepEqual(instrumentWav,technoWav);
    assert.deepEqual(external,[]);
    const mp3 = await render('mp3');
    assert.equal(mp3.toString('ascii',0,3),'ID3');
    assert.equal(mp3.toString('ascii',10,14),'TPE1');
    assert.equal(mp3.toString('ascii',21,10+mp3[9]),'Niko Studio Design');
    assert.equal(mp3[10+mp3[9]],255);
    assert(mp3.length>100000);
    // Real candidate screening, report and exact approved seed replay.
    await page.locator('#rackPalette').selectOption('auto');
    await page.locator('#autoStyle').selectOption('Acidcore');
    await page.locator('#instrumentBank').selectOption('original');
    await page.locator('#exportFormat').selectOption('wav24');
    await page.locator('#agentBudget').selectOption('4');
    await page.locator('#preview').click();
    await page.locator('#agentReport').waitFor({timeout:180000});
    const winner=Number(await page.locator('#autoSeed').inputValue());
    const [reportDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#agentDownload').click()]);
    const report=JSON.parse(await fs.readFile(await reportDownload.path(),'utf8'));
    assert.equal(report.selectedSeed,winner);
    assert.equal(report.candidates.length,4);
    assert(report.candidates.some(c=>c.seed===winner&&c.valid));
    await page.locator('#approveWithoutEnd').click();
    await page.locator('#download:visible').waitFor({timeout:90000});
    const [agentWavDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
    assert(agentWavDownload.suggestedFilename().endsWith('-'+winner+'.wav'));
    const agentWav=await fs.readFile(await agentWavDownload.path());
    await page.locator('#agentBudget').selectOption('0');
    assert(await page.locator('#agentReport').isHidden());
    const replay=await render('wav24');
    assert.deepEqual(replay,agentWav,'Approved agent seed must exactly reproduce in Direct mode');
    // Real mobile UI regression: all bundled FM banks must be selectable.
    for(const id of ['txclavi','txpiano','latelybass']) {
      assert.equal(await page.locator('#instrumentBank option[value="'+id+'"]').evaluate(option=>option.disabled),false,id);
    }
    await page.locator('#rackPalette').selectOption('native');
    await page.locator('#autoStyle').selectOption('Industrial Techno');
    await page.locator('#soundBank').selectOption('Studio');
    await page.locator('#autoSeed').fill('1977');
    const studio={instrumentBank:'tech-industrial-0',bassLayer:'latelybass',stabLayer:'txclavi',modPreset:'mod-5',kxPreset:'hard',kxTune:'on',rxPreset:'warehouse',ixPreset:'ix-0',fgPreset:'fx-0',fgSource:'hybrid',a4Preset:'warehouse',eliteBudget:'12',adaptiveMix:'on',masterX:'on'};
    for(const [id,value] of Object.entries(studio)) await page.locator('#'+id).selectOption(value);
    await page.locator('#preview').click();
    await page.waitForFunction(()=>!document.querySelector('#previewAudio').hidden||document.querySelector('#status').textContent.startsWith('Rendu impossible'),{},{timeout:240000});
    assert(await page.locator('#previewAudio').isVisible(),await page.locator('#status').textContent());
    for(const id of ['adaptiveMixReport','masterXReport','dnaReport'])assert(await page.locator('#'+id).isVisible(),id);
    await page.locator('#approveWithoutEnd').click();
    await page.locator('#download:visible').waitFor({timeout:180000});
    const [studioDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
    const studioWav=await fs.readFile(await studioDownload.path());
    assert.equal(studioWav.readUInt32LE(40),44100*2*3*10);
    assert.equal(studioWav.readUInt16LE(34),24);
    assert(studioWav.subarray(44,100000).some(x=>x!==0));
    assert.match(await page.locator('#finalQualityReport').textContent(),/0 trames écrêtées/);
    // Verify the guard in a fresh context without service-worker cache.
    const missingBank=await startMissingBankFixture();
    let unavailable;
    try {
      unavailable=await browser.newPage({...devices['Galaxy S9+'],serviceWorkers:'block'});
      await unavailable.goto(missingBank.url);
      await unavailable.waitForFunction(()=>!document.querySelector('#preview').disabled);
      assert(await unavailable.locator('#instrumentBank option[value="txclavi"]').evaluate(option=>option.disabled));
      assert(await unavailable.locator('#stabLayer option[value="txclavi"]').evaluate(option=>option.disabled));
      assert.equal(await unavailable.locator('#instrumentBank option[value="txpiano"]').evaluate(option=>option.disabled),false);
      assert.match(await unavailable.locator('#status').textContent(),/indisponibles/);
      assert(missingBank.missingRequests()>0,'the worker requested the missing sample bank');
      await unavailable.locator('#preview').click();
      await unavailable.locator('#previewAudio').waitFor({state:'visible',timeout:120000});
    } finally {try {await unavailable?.close();} finally {await missingBank.close();}}
    assert.deepEqual(errors,[]);
    console.log('Mobile Chromium : recherche, préécoute, WAV 16/24, MP3 et métadonnées vérifiés.');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
