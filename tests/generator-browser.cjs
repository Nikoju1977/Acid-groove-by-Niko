'use strict';

const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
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

    assert(await page.locator('#elitePanel').isVisible());
    assert(await page.locator('#eliteStart').isEnabled());
    assert.equal(await page.locator('#eliteAutoRender').isChecked(),false);
    await page.locator('#autoLength').selectOption('10');
    await page.locator('#eliteCompute').selectOption('light');
    await page.locator('#eliteStart').click();
    await page.locator('#previewAudio').waitFor({timeout:180000});
    assert.equal(await page.locator('#eliteBudget').inputValue(),'12');
    assert.equal(await page.locator('#eliteStep2').getAttribute('aria-current'),'step');
    assert(await page.locator('#approveWithoutEnd').isVisible());
    const selectedSeed=await page.locator('#autoSeed').inputValue();
    assert.match(await page.locator('#eliteStatus').textContent(),new RegExp(selectedSeed+'
    assert(await page.locator('#previewAudio').isHidden());
    await page.locator('#morphEnabled').evaluate(el=>{el.value='off';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#clarityEnabled').evaluate(el=>{el.value='off';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#artistSearch').fill('armand van helden');
    await page.locator('#inspiration').selectOption({label:'Armand Van Helden · House'});
    assert.match(await page.locator('#inspirationNote').textContent(),/Profil de genre suggéré : House/);
    assert.equal(await page.locator('#autoStyle').inputValue(),'Deep Organic House');
    await page.locator('#artistSearch').fill('trick');
    assert.match(await page.locator('#artistMatches').textContent(),/1 inspiration/);
    await page.locator('#inspiration').selectOption('genetrick');
    assert.equal(await page.locator('#autoStyle').inputValue(),'Progressive Psy');
    await page.locator('summary').click();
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
    assert.deepEqual(errors,[]);
    console.log('Mobile Chromium : recherche, préécoute, WAV 16/24, MP3 et métadonnées vérifiés.');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
));
    await page.locator('#approveWithoutEnd').click();
    await page.locator('#download').waitFor({timeout:180000});
    assert.equal(await page.locator('#eliteStep3').getAttribute('data-done'),'true');
    assert(await page.locator('#eliteReport').isVisible());
    assert.match(await page.locator('#eliteLufs').textContent(),/LUFS/);
    await page.locator('#eliteAutoRender').check();
    await page.locator('#eliteStart').click();
    await page.locator('#download').waitFor({timeout:180000});
    assert.equal(await page.locator('#eliteStep3').getAttribute('data-done'),'true');
    assert(await page.locator('#eliteReport').isVisible());
    await page.locator('#eliteReset').click();
    assert.equal(await page.locator('#eliteBudget').inputValue(),'0');
    assert.equal(await page.locator('#eliteAutoRender').isChecked(),false);
    assert(await page.locator('#previewAudio').isHidden());
    await page.locator('#morphEnabled').evaluate(el=>{el.value='off';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#clarityEnabled').evaluate(el=>{el.value='off';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#artistSearch').fill('armand van helden');
    await page.locator('#inspiration').selectOption({label:'Armand Van Helden · House'});
    assert.match(await page.locator('#inspirationNote').textContent(),/Profil de genre suggéré : House/);
    assert.equal(await page.locator('#autoStyle').inputValue(),'Deep Organic House');
    await page.locator('#artistSearch').fill('trick');
    assert.match(await page.locator('#artistMatches').textContent(),/1 inspiration/);
    await page.locator('#inspiration').selectOption('genetrick');
    assert.equal(await page.locator('#autoStyle').inputValue(),'Progressive Psy');
    await page.locator('summary').click();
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
    assert.deepEqual(errors,[]);
    console.log('Mobile Chromium : recherche, préécoute, WAV 16/24, MP3 et métadonnées vérifiés.');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
