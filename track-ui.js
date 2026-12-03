'use strict';

const $ = id => document.getElementById(id);
const style = $('autoStyle'), length = $('autoLength'), bpm = $('autoBpm');
const seed = $('autoSeed'), bank = $('soundBank'), format = $('exportFormat');
const preview = $('previewAudio'), dryPreview = $('previewDryAudio'), result = $('resultAudio'), status = $('status'), progress = $('progress');
const grainControls=['grainEnabled','grainRegister','grainDensity','grainMs','grainSpread','grainMix','morphEnabled','morphRichness','morphMaterial','morphMotion','morphMix','spectralMode','spectralBrightness','spectralHold','spectralMix','convRoom','convSize','convDamping','convWidth','convDelay','convMix'].map($);
const settings = [style, length, bpm, seed, bank, format, $('newSeed'), ...grainControls];
const inspiration = $('inspiration');
const artistSearch = $('artistSearch');
settings.push(inspiration, artistSearch);
const artistLabels = [...inspiration.options].filter(o=>o.value).map(o=>[o.value,o.textContent]);
const fold = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const catalogue = new Map((globalThis.NikoArtistIndex || []).map(([id,name,genres])=>[id,{name,genres}]));
const familyLabel = {techno:'Techno', house:'House', dnb:'Drum & Bass', ambient:'Ambient',
  hardstyle:'Hardstyle', ebm:'EBM', afro:'Afro house', psy:'Psytrance', electro:'Electro house'};
const nameOf = key => catalogue.get(key)?.name || artistLabels.find(([id])=>id===key)?.[1]?.split(' · ')[0] || '';
const artistLabel = key => {
  const match = catalogue.get(key);
  return match ? match.name + ' · ' + match.genres.map(g=>familyLabel[g] || g).join(' / ') : artistLabels.find(([id])=>id===key)?.[1];
};
artistSearch.oninput = () => {
  const prior = inspiration.value;
  const query = fold(artistSearch.value);
  const hits = artistLabels.filter(([,label]) => fold(label.split(' · ')[0]).includes(query)).map(([id])=>id);
  if (query) {
    const featured = new Set(artistLabels.map(([id])=>fold(nameOf(id)).replace(/[^a-z0-9]/g,'')));
    for (const [key,record] of catalogue) {
      const normalized = fold(record.name);
      if (!featured.has(normalized.replace(/[^a-z0-9]/g,'')) && normalized.includes(query)) hits.push(key);
    }
  }
  const visible = hits.slice(0,30);
  if (prior && !visible.includes(prior)) visible.push(prior);
  inspiration.replaceChildren(new Option('Style libre',''), ...visible.map(key=>new Option(artistLabel(key),key)));
  inspiration.value = prior;
  $('artistMatches').hidden = !query;
  $('artistMatches').textContent = hits.length
    ? hits.length + (hits.length === 1 ? ' inspiration trouvée.' : ' inspirations trouvées.') +
      (hits.length>30 ? ' Affine ta recherche pour voir d’autres noms.' : '')
    : 'Aucun profil pour ce nom. Tu peux toujours choisir un style libre.';
};
const directions = {
  genetrick: {style:'Progressive Psy',bpm:138,bank:'Psy Precision',rhythm:'Rolling',timbre:'Pulse',
    scale:'Phrygian',form:'Hypnotic',interpretation:'Hypnotic',energy:78,emotion:64,variations:71,
    note:'Basse roulante, pulsation continue et transitions progressives.'},
  gesaffelstein: {style:'Dark Industrial EBM',bpm:124,bank:'EBM Machine',rhythm:'Syncopated',timbre:'Metal',
    scale:'Minor',form:'Hypnotic',interpretation:'Hypnotic',energy:78,emotion:40,variations:46,
    note:'Impact sec, synthés métalliques et motifs courts répétés.'},
  justice: {style:'French House',bpm:124,bank:'Vintage',rhythm:'Four',timbre:'Fold',
    scale:'Dorian',form:'Festival',interpretation:'Peak Time',energy:95,emotion:68,variations:80,
    note:'Accords saturés, accents de batterie et relances franches.'},
  'black-coffee': {style:'Organic Afro House',bpm:120,bank:'Afro Organic',rhythm:'Tribal',timbre:'Soft',
    scale:'Dorian',form:'Hypnotic',interpretation:'Signature',energy:65,emotion:72,variations:55,
    note:'Percussions organiques, groove syncopé et grave rond.'},
  keinemusik: {style:'Deep Organic House',bpm:120,bank:'Tribal Organic',rhythm:'Tribal',timbre:'Soft',
    scale:'Pentatonic',form:'Cinematic',interpretation:'Emotional',energy:68,emotion:87,variations:73,
    note:'Percussions souples, mélodie ample et progression par paliers.'}
};
// Database matches suggest a genre recipe; they are not custom profiles or training data.
const familyDirections = {
  techno: {style:'Hard Techno',bank:'Warehouse Rumble',form:'Hypnotic',timbre:'Saw'},
  house: {style:'Deep Organic House',bank:'Deep Warm',form:'Club',scale:'Dorian'},
};
const currentDirection = () => {
  const preset = directions[inspiration.value];
  if (preset) return preset;
  const artist = catalogue.get(inspiration.value);
  if (!artist) return null;
  const genre = artist.genres[0];
  const recipe = familyDirections[genre];
  return recipe ? {...recipe,note:'Profil de genre suggéré : ' + familyLabel[genre] + ' (source : Wikidata). Pas un profil sonore individuel.'} : null;
};
const freeNote = $('inspirationNote').textContent;
const tempos = new Map();
let engine, job = null, loaded = false, approval = null, fileName = '';
const patchStore=globalThis.NikoAudioPatch;
// Keep the French source; the live locale observer can then retranslate
// the same playing preview on any subsequent language switch.
const localText=(text,vars)=>text.replace(/\{(\w+)\}/g,(_,k)=>vars?.[k]??'');
const patchPlaceLabel={all:'Tout le morceau',drops:'Drops seulement',breaks:'Breaks seulement'};
let variant='B';
function selectVariant(next){
  if(variant===next||!dryPreview.getAttribute('src'))return;
  const from=variant==='A'?dryPreview:preview, to=next==='A'?dryPreview:preview;
  const position=from.ended?0:from.currentTime, playing=!from.paused&&!from.ended;
  from.pause();
  variant=next;
  from.hidden=true;to.hidden=false;
  to.currentTime=Number.isFinite(to.duration)?Math.min(position,Math.max(0,to.duration-.08)):position;
  $('previewDry').setAttribute('aria-pressed',String(next==='A'));
  $('previewWet').setAttribute('aria-pressed',String(next==='B'));
  if(playing)to.play().catch(()=>{});
}
$('previewDry').onclick=()=>selectVariant('A');
$('previewWet').onclick=()=>selectVariant('B');
let offeredGroove, groovePatch, offeredPreview, patchBusy=false;
function refreshPatch(){
  // Do not approve a stale dry preview while a local patch is being read.
  $('preview').disabled=!loaded||!!job||patchBusy;
  $('approve').disabled=!approval?.listened||!!job||patchBusy;
  $('patchPanel').hidden=!offeredGroove&&!groovePatch;
  $('patchLoad').hidden=!!groovePatch||!offeredGroove;
  $('patchLoad').disabled=!loaded||!!job||patchBusy;
  $('patchRemove').hidden=!groovePatch;$('patchRemove').disabled=!!job||patchBusy;
  $('patchLevelWrap').hidden=!groovePatch;$('patchLevel').disabled=!!job;
  $('patchPlacementWrap').hidden=!groovePatch;$('patchPlacement').disabled=!!job||patchBusy;
  const item=groovePatch||offeredGroove;
  $('patchStatus').textContent=!item?'':groovePatch
    ? localText('{name} · {bars} mesure(s) à {bpm} BPM · {placement}.',{...item,placement:patchPlaceLabel[$('patchPlacement').value]})
    : item.name+' · '+item.bars+' mesure(s) à '+item.bpm+' BPM · prêt à charger.';
  $('sendPreviewRow').hidden=!offeredPreview;
  $('sendPreview').disabled=!!job||patchBusy;
}
async function checkGroove(){
  try{offeredGroove=await patchStore?.get('toGroove');}catch{offeredGroove=null;}
  refreshPatch();
}
$('patchLoad').onclick=async()=>{
  if(patchBusy||job)return;
  patchBusy=true;refreshPatch();
  try{
    const item=await patchStore.get('toGroove');
    if(!item)throw Error('Aucun groove à charger.');
    const layer=await patchStore.readLoop(item);
    groovePatch={...layer,name:item.name};
    bpm.value=item.bpm;changed();
    status.textContent='Groove du PAD chargé. Lance une préécoute du mix.';
  }catch(e){status.textContent='Patch indisponible : '+e.message;}
  finally{patchBusy=false;refreshPatch();}
};
$('patchRemove').onclick=()=>{
  if(job)return;groovePatch=null;changed();refreshPatch();
};
$('patchPlacement').onchange=()=>{changed();refreshPatch();};
$('patchLevel').oninput=()=>{
  $('patchLevelRead').textContent=$('patchLevel').value+' %';changed();
};
$('sendPreview').onclick=async()=>{
  if(patchBusy||!offeredPreview)return;
  patchBusy=true;refreshPatch();
  try{
    await patchStore.send(offeredPreview);
    $('patchVisitPad').hidden=false;
    status.textContent='Extrait envoyé au PAD 16. Choisis le pad de destination avant de le charger.';
  }catch(e){status.textContent='Envoi impossible : '+e.message;}
  finally{patchBusy=false;refreshPatch();}
};
window.addEventListener('pageshow',checkGroove);
window.addEventListener('focus',checkGroove);


function clearPlayer(player) {
  const url = player.getAttribute('src');
  player.pause();
  player.removeAttribute('src');
  player.load();
  player.hidden = true;
  if (url) URL.revokeObjectURL(url);
}

function clearAudio() {
  approval = null;offeredPreview=null;$('patchVisitPad').hidden=true;refreshPatch();
  clearPlayer(preview);clearPlayer(dryPreview);
  variant='B';$('previewCompare').hidden=true;$('previewPassage').hidden=true;
  $('previewDry').setAttribute('aria-pressed','false');$('previewWet').setAttribute('aria-pressed','true');
  clearPlayer(result);
  $('approve').disabled = true;
  $('downloadRow').hidden = true;
}

const fileSize = bytes => (bytes >= 1000000
  ? (bytes / 1000000).toLocaleString('fr-FR',{maximumFractionDigits:1}) + ' Mo'
  : Math.ceil(bytes / 1000) + ' ko');
function updateFileSize() {
  const bps = format.value === 'mp3' ? 40000 : 44100 * 2 * (format.value === 'wav24' ? 3 : 2);
  const bytes = (+length.value || 0) * bps;
  $('trackSize').textContent = 'Taille estimée : ' + fileSize(bytes) + '.'
    + (bytes >= 100000000 ? ' Garde cet onglet ouvert pendant le rendu.' : '');
}
function refresh() {
  updateFileSize();
  $('preview').disabled = !loaded || !!job;
  $('approve').disabled = !approval?.listened || !!job;
  $('cancel').hidden = !job;
  progress.hidden = !job;
  settings.forEach(control => { control.disabled = !!job || !loaded; });
  refreshPatch();
}

function connect() {
  loaded = false;
  refresh();
  try { engine = new Worker('./track-worker.js'); }
  catch { status.textContent = 'Le générateur ne peut pas démarrer. Recharge la page.'; return; }
  const worker = engine;
  worker.onmessage = ({ data: message }) => {
    if (worker !== engine) return;
    if (message.type === 'styles') {
      const current = style.value;
      style.replaceChildren();
      for (const {name, bpm: tempo} of message.styles) {
        tempos.set(name, tempo);
        style.add(new Option(name, name));
      }
      style.value = tempos.has(current) ? current : 'Acidcore';
      loaded = true;
      status.textContent = 'Choisis tes réglages puis appuie sur Préécouter.';
      refresh();
    }
    if (!job) return;
    if (message.type === 'progress') {
      progress.value = message.value;
      status.textContent = (message.phase || 'Génération') + ' · ' + message.value + ' %';
    }
    if (message.type === 'approvalPreview' && job.type === 'preview') {
      approval = { opts: job.opts, format: job.format, listened: false };
      offeredPreview={direction:'toPad',name:('AG · '+job.opts.style).slice(0,45),bpm:job.opts.bpm,audio:message.blob};
      preview.src = URL.createObjectURL(message.blob);
      preview.hidden = false;
      if(message.dryBlob){
        dryPreview.src=URL.createObjectURL(message.dryBlob);
        $('previewCompare').hidden=false;
        $('previewPassage').textContent=localText('Même passage pour A et B : {section}.',{section:message.section});
        $('previewPassage').hidden=false;
      }
      job = null;
      status.textContent = message.dryBlob?localText('Compare A et B, puis écoute B avec le PAD jusqu’à la fin pour valider.')
        :'Écoute cet extrait jusqu’à la fin pour valider la génération.';
      refresh();
    }
    if (message.type === 'done' && job.type === 'render') {
      result.src = URL.createObjectURL(message.blob);
      const slug = job.opts.style.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      fileName = 'niko-' + slug + '-' + job.opts.seed + '.' + message.format;
      result.hidden = false;
      $('downloadRow').hidden = false;
      job = null;
      status.textContent = 'Ton morceau est prêt : ' + fileSize(message.blob.size) + '.';
      refresh();
    }
    if (message.type === 'error') {
      const mp3 = job.format === 'mp3';
      job = null;
      status.textContent = 'Rendu impossible : ' + message.message + (mp3 ? ' Vérifie la connexion ou choisis WAV.' : '');
      refresh();
    }
  };
  worker.onerror = event => {
    if (worker !== engine) return;
    event.preventDefault();
    job = null;
    loaded = false;
    status.textContent = 'Le générateur s’est arrêté. Recharge la page pour réessayer.';
    refresh();
  };
  worker.postMessage({type:'styles'});
}

function changed() {
  updateFileSize();
  if (job || !loaded) return;
  clearAudio();
  status.textContent = 'Réglages mis à jour. Lance une nouvelle préécoute.';
}

inspiration.onchange = () => {
  const d = currentDirection();
  if (d) {
    style.value = d.style;
    bpm.value = groovePatch?.bpm ?? d.bpm ?? tempos.get(d.style);
    bank.value = d.bank;
  }
  $('inspirationNote').textContent = d?.note || freeNote;
  changed();
};
style.onchange = () => {
  bpm.value = groovePatch?.bpm ?? tempos.get(style.value);
  inspiration.value = '';
  $('inspirationNote').textContent = freeNote;
  changed();
};
for (const control of [length, bpm, seed, bank, format, ...grainControls]) control.addEventListener('input', changed);
$('newSeed').onclick = () => {
  seed.value = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  changed();
};
$('preview').onclick = () => {
  if (!loaded || job || patchBusy || !bpm.reportValidity() || !seed.reportValidity()) return;
  if(grainControls.some(control=>!control.reportValidity()))return;
  if (!bpm.value || !seed.value) { status.textContent = 'Indique un BPM et une seed.'; return; }
  if(groovePatch&&+bpm.value!==groovePatch.bpm){
    status.textContent='Avec ce groove, règle le tempo à '+groovePatch.bpm+' BPM ou retire-le du mix.';return;
  }
  clearAudio();
  const { note, bank: defaultBank, ...direction } = currentDirection() || {};
  const opts = {energy:85, complexity:80, emotion:70, analog:90, variations:75,
    form:'Club', interpretation:'Signature', ...direction, style:style.value, bpm:+bpm.value, seconds:+length.value, seed:+seed.value,
    soundBank:bank.value, masterpiece:true, master:'Club', exactDuration:true, granular:{enabled:$('grainEnabled').value==='on',register:$('grainRegister').value,density:+$('grainDensity').value,ms:+$('grainMs').value,spread:+$('grainSpread').value,mix:+$('grainMix').value},morph:{enabled:$('morphEnabled').value==='on',richness:+$('morphRichness').value,material:+$('morphMaterial').value,motion:+$('morphMotion').value,mix:+$('morphMix').value},spectral:{enabled:$('spectralMode').value!=='off',mode:$('spectralMode').value,brightness:+$('spectralBrightness').value,hold:+$('spectralHold').value,mix:+$('spectralMix').value},convolution:{enabled:$('convRoom').value!=='off',room:$('convRoom').value,size:+$('convSize').value,damping:+$('convDamping').value,width:+$('convWidth').value,predelay:+$('convDelay').value,mix:+$('convMix').value}};
  if(groovePatch){opts.padLoop={bpm:groovePatch.bpm,bars:groovePatch.bars,pcm:groovePatch.pcm,level:+$('patchLevel').value,placement:$('patchPlacement').value};}
  job = {type:'preview', opts, format:format.value};
  progress.value = 0;
  refresh();
  engine.postMessage({type:'approvalPreview', opts});
};
preview.onended = () => {
  if (!approval || job || variant!=='B') return;
  approval.listened = true;
  status.textContent = 'Extrait écouté. Génère le fichier ou change les réglages.';
  refresh();
};
$('approve').onclick = () => {
  if (job || patchBusy || !approval?.listened) return;
  preview.pause();dryPreview.pause();
  job = {type:'render', opts:approval.opts, format:approval.format};
  approval = null;
  progress.value = 0;
  refresh();
  engine.postMessage({type:'render',opts:job.opts,format:job.format,publicExport:true});
};
$('cancel').onclick = () => {
  if (!job) return;
  engine.terminate();
  job = null;
  clearAudio();
  connect();
};
$('download').onclick = () => {
  if (result.hidden) return;
  const link = document.createElement('a');
  link.href = result.src;
  link.download = fileName;
  link.click();
};
dryPreview.onended=()=>{if(approval&&!approval.listened)status.textContent=localText('Passe à B avec le PAD pour valider le morceau.');};
preview.onplay=()=>{result.pause();dryPreview.pause();};
dryPreview.onplay=()=>{result.pause();preview.pause();};
result.onplay=()=>{preview.pause();dryPreview.pause();};

connect();
checkGroove();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
