const CACHE='acid-groove-v70-legendary-rack1';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon.svg','./track-worker.js','./singularity-elite.js','./machine-dsp.js','./recorded-conga.js','./recorded-shaker.js','./recorded-snare.js','./recorded-clave.js','./recorded-techno.js','./instrument-piano.js','./instrument-marimba.js','./instrument-vibes.js','./instrument-txclavi.js','./instrument-txpiano.js','./instrument-latelybass.js','./track-ui.js','./legendary/engine.mjs','./audio-patch.js','./locale.js','./locale-data.js','./artist-index.js','./sampler/','./sampler/style.css','./sampler/core.js','./sampler/app.js','./sampler/fx.js','./sampler/samples.js','./sampler/kits.js','./sampler/bpm.mjs','./sampler/vendor/SignalsmithStretch.mjs','./sampler/vendor/SignalsmithStretch.LICENSE.txt','./sampler/vendor/SignalsmithLinear.LICENSE.txt','./sampler/recorder-worklet.js','./sampler/LICENSE.txt'];
const optionalInstrument=pathname=>/\/instrument-(txclavi|txpiano|latelybass)\.js$/.test(pathname);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.filter(asset=>!optionalInstrument(asset)));
  // A missing bonus bank must not prevent the sampler or base instruments from working offline.
  await Promise.allSettled(ASSETS.filter(optionalInstrument).map(asset=>cache.add(asset)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('acid-groove-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  event.respondWith((async()=>{
    const optional=optionalInstrument(url.pathname);
    try {
      const response=await fetch(request);
      if(optional&&response.ok){
        try {const cache=await caches.open(CACHE);await cache.put(request,response.clone());} catch {}
      }else if(optional){
        const cached=await caches.match(request);
        if(cached)return cached;
      }
      return response;
    } catch {return (await caches.match(request))||Response.error();}
  })());
});
