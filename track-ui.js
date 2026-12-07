'use strict';

const $ = id => document.getElementById(id);
const style = $('autoStyle'), length = $('autoLength'), bpm = $('autoBpm');
const seed = $('autoSeed'), bank = $('soundBank'), instruments = $('instrumentBank'), format = $('exportFormat');
const preview = $('previewAudio'), dryPreview = $('previewDryAudio'), result = $('resultAudio'), status = $('status'), progress = $('progress');
const grainControls=['grainEnabled','grainRegister','grainDensity','grainMs','grainSpread','grainMix','morphEnabled','morphRichness','morphMaterial','morphMotion','morphMix','spectralMode','spectralBrightness','spectralHold','spectralMix','convRoom','convSize','convDamping','convWidth','convDelay','convMix','convAsset','sampleAsset','sampleEnabled','samplePitch','sampleMix','waveModel','waveMaterial','waveMotion','waveDecay','waveMix','clarityEnabled','claritySeparation','clarityDepth','clarityTransients','fidelityFactor','eliteBudget','eliteTarget','eliteSustain','eliteMix'].map($);
const agentBudget=$('agentBudget'), adaptiveMix=$('adaptiveMix');
let agentCandidates=[];
const DNA_KEY='niko-sonic-dna-v1',dnaMode=$('dnaMode'),dnaLibrary=$('dnaLibrary');
let dnaBank=[],approvedDNA=null;
const validDNA=g=>Array.isArray(g)&&g.length===8&&g.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1);
try{
 const raw=JSON.parse(localStorage.getItem(DNA_KEY)||'[]');
 if(Array.isArray(raw))dnaBank=raw.slice(0,512).filter(x=>x&&typeof x.name==='string'&&validDNA(x.genome)).map(x=>({name:x.name.slice(0,80),genome:x.genome.slice()}));
}catch{}
function redrawDNA(){
 const previous=dnaLibrary.value;
 dnaLibrary.replaceChildren(new Option('Aucun instrument sauvegardé',''),...dnaBank.map((x,i)=>new Option(x.name,String(i))));
 if(previous!==''&&Number(previous)<dnaBank.length)dnaLibrary.value=previous;
 $('dnaExport').disabled=!dnaBank.length;
 $('dnaForget').disabled=!!job||dnaLibrary.value==='';
}
function persistDNA(next){
 try{localStorage.setItem(DNA_KEY,JSON.stringify(next));dnaBank=next;redrawDNA();return true;}
 catch{$('dnaNotice').textContent='Stockage local indisponible : banque inchangée.';return false;}
}
dnaMode.onchange=()=>{changed();refresh();};
dnaLibrary.onchange=()=>{changed();refresh();};
$('dnaSave').onclick=()=>{
 if(!approvedDNA||job)return;
 const name=approvedDNA.name;
 if(dnaBank.some(x=>x.genome.every((v,i)=>v===approvedDNA.genome[i]))){$('dnaNotice').textContent='Ce génome est déjà mémorisé.';return;}
 if(dnaBank.length>=512){$('dnaNotice').textContent='Banque pleine (512). Retire un timbre avant de continuer.';return;}
 if(persistDNA([...dnaBank,{name,genome:approvedDNA.genome.slice()}])){$('dnaNotice').textContent='Timbre mémorisé : '+name;$('dnaSave').disabled=true;}
};
$('dnaForget').onclick=()=>{
 if(job||dnaLibrary.value==='')return;
 if(persistDNA(dnaBank.filter((_,i)=>i!==Number(dnaLibrary.value)))){dnaLibrary.value='';changed();refresh();}
};
$('dnaExport').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,instruments:dnaBank},null,2)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='niko-sonic-dna.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};

const layerControls=['bassLayer','stabLayer','sampleBassMix','sampleStabMix','modPreset','modMorph','modFM','modMotion','modRes','modTone','modDrive','modMix','kxPreset','kxTune','rxPreset','kxPitch','kxTail','kxDrive','kxClick','kxSweep','rxDecay','rxTone','rxMix','rxDuck','ixPreset','ixTarget','ixPitch','ixMaterial','ixDamp','ixStrike','ixDrive','ixMix','fgPreset','fgSource','fgSize','fgDensity','fgScatter','fgColor','fgMotion','fgWidth','fgMix','a4Preset','a4Motion','a4Depth','a4Width','a4Reflect','a4Mix','masterX'].map($);
const settings = [style, length, bpm, seed, bank, instruments, format,...layerControls, agentBudget, adaptiveMix, dnaMode, dnaLibrary, $('newSeed'), ...grainControls];

const importedAssets={convAsset:null,sampleAsset:null};
let assetBusy=false;
let techSamples=null;
const machineBanks={},rackControls=['rackPalette','rackRole','rackMachine','rackRom','rackLoad','rackClear'].map($);settings.push(...rackControls);
const rackStatus=$('rackStatus');
function describeRack(){rackStatus.textContent=Object.entries(machineBanks).map(([role,b])=>role+' : '+b.machine+' (notes échantillonnées)').join(' · ')||'Aucune banque échantillonnée chargée. Les timbres originaux ne nécessitent aucune ROM.';}
for(const id of ['rackPalette','rackRole','rackMachine','rackRom'])$(id).addEventListener('change',()=>{changed();refresh()});
$('rackClear').onclick=()=>{if(job||assetBusy)return;for(const k of Object.keys(machineBanks))delete machineBanks[k];$('rackRom').value='';describeRack();changed();refresh()};
function sampleMachine(machine,rom,note){return new Promise((resolve,reject)=>{const worker=new Worker('./legendary/gearmulator/render-worker.js');let timer;const finish=(error,value)=>{clearTimeout(timer);worker.terminate();error?reject(error):resolve(value)};timer=setTimeout(()=>finish(Error('Délai de rendu dépassé : '+machine)),180000);worker.onerror=e=>finish(Error(e.message||'Erreur moteur'));worker.onmessage=({data:d})=>{if(d.error)finish(Error(d.error));else if(d.done)finish(null,d.bytes)};worker.postMessage({options:{machine,bpm:120,bars:1,notes:[note],events:[{tick:0,bytes:[144,note,100]},{tick:720,bytes:[128,note,0]}]},rom});});}
$('rackLoad').onclick=async()=>{if(job||assetBusy)return;const f=$('rackRom').files[0],machine=$('rackMachine').value,role=$('rackRole').value;if(!f||!f.size||f.size>32*1024**2||/\\.(mp3|wav|flac|ogg|m4a|opus|aac|mp4)$/i.test(f.name)){rackStatus.textContent='Choisis le firmware ROM autorisé, pas un morceau audio.';return;}assetBusy=true;refresh();try{const rom=await f.arrayBuffer(),roots=[];for(const note of [36,48,60,72,84]){rackStatus.textContent='Rendu authentique '+machine+' · '+(roots.length+1)+'/5';const raw=await sampleMachine(machine,rom,note),b=readSingularityWav(raw,5),n=Math.min(96000,Math.floor(b.left.length*24000/b.rate)),data=new Float32Array(n);let peak=0;for(let i=0;i<n;i++){const p=i*b.rate/24000,j=Math.floor(p),k=Math.min(j+1,b.left.length-1),t=p-j;data[i]=((b.left[j]+b.right[j])*(1-t)+(b.left[k]+b.right[k])*t)*.5;peak=Math.max(peak,Math.abs(data[i]));}if(!Number.isFinite(peak)||peak<.0001)throw Error('Note ROM silencieuse : essaie un autre firmware compatible.');for(let i=0;i<n;i++)data[i]*=Math.min(1,(n-1-i)/480);roots.push({note,data});}machineBanks[role]={machine,roots};describeRack();}catch(e){rackStatus.textContent=e.message;}finally{$('rackRom').value='';assetBusy=false;changed();refresh()}};
async function prepareRack(opts){const sources={};const choice=$('rackPalette').value;const auto=choice==='auto';if(choice!=='native'&&(!auto||opts.instrumentBank==='original')){const {trackPalette,originalBank}=await import('./legendary/engine.mjs');const palette=trackPalette(opts.style,choice);for(const [role,preset] of Object.entries(palette))sources[role]=originalBank(preset);}for(const [role,bank] of Object.entries(machineBanks))sources[role]={roots:bank.roots};if(Object.keys(sources).length)opts.machineSamples=sources;}

const techImport=$('techImport'),techImportRole=$('techImportRole');settings.push(techImport,techImportRole);techImportRole.onchange=()=>{changed();refresh();};
techImport.onchange=async()=>{
 if(job||assetBusy)return;
 const chosen=[...techImport.files],role=techImportRole.value;if(!chosen.length)return;
 assetBusy=true;refresh();
 try{
  if(chosen.length>12)throw Error('12 notes maximum.');
  const roots=[];
  for(const file of chosen){
   const m=/^([A-Ga-g])([#b]?)(-?\d)\.wav$/i.exec(file.name);
   if(!m)throw Error('Nomme chaque note : C4.wav, G4.wav, C5.wav…');
   const note=(Number(m[3])+1)*12+({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1].toUpperCase()])+(m[2]==='#'?1:m[2].toLowerCase()==='b'?-1:0);
   if(note<0||note>127||roots.some(x=>x.note===note))throw Error('Notes invalides ou dupliquées.');
   if(file.size>5*96000*8+65536)throw Error('WAV trop volumineux.');
   const b=readSingularityWav(await file.arrayBuffer(),5),n=Math.max(2,Math.floor(b.left.length*24000/b.rate)),data=new Float32Array(n);
   let peak=0;for(let i=0;i<n;i++){const pos=i*b.rate/24000,j=Math.min(b.left.length-1,Math.floor(pos)),k=Math.min(b.left.length-1,j+1),t=pos-j;data[i]=((b.left[j]+b.right[j])*(1-t)+(b.left[k]+b.right[k])*t)*.5;peak=Math.max(peak,Math.abs(data[i]));}
   if(!Number.isFinite(peak)||peak<.0001)throw Error('Note silencieuse.');
   for(let i=0;i<n;i++)data[i]*=Math.min(1,(n-1-i)/Math.max(1,Math.min(240,n/2)));
   roots.push({note,data});
  }
  roots.sort((a,b)=>a.note-b.note);
  if(role==='legacy'){techSamples={roots};instruments.querySelector('option[value="tech-import"]').disabled=false;instruments.value='tech-import';}
  else if(['bass','lead','stabs'].includes(role)){machineBanks[role]={machine:'WAV importés',roots};describeRack();}
  else throw Error('Destination inconnue.');
  $('techImportStatus').textContent=roots.length+' notes WAV chargées · '+role+' · banque prête.';
 }catch(e){$('techImportStatus').textContent=e.message;}finally{techImport.value='';assetBusy=false;changed();refresh();}
};

// Decode bounded RIFF PCM locally, without expanding arbitrary compressed audio.
function readSingularityWav(buffer,maxSeconds){
 const v=new DataView(buffer),str=(p,n)=>String.fromCharCode(...new Uint8Array(buffer,p,n));
 if(v.byteLength<44||str(0,4)!=='RIFF'||str(8,4)!=='WAVE')throw Error('WAV PCM requis.');
 const end=v.getUint32(4,true)+8;if(end>v.byteLength||end<44)throw Error('WAV incomplet.');
 let fmt=null,data=null;
 for(let p=12;p+8<=end;){const id=str(p,4),len=v.getUint32(p+4,true),at=p+8;if(at+len>end)throw Error('WAV incomplet.');
  if(id==='fmt '&&len>=16&&!fmt)fmt={code:v.getUint16(at,true),channels:v.getUint16(at+2,true),rate:v.getUint32(at+4,true),align:v.getUint16(at+12,true),bits:v.getUint16(at+14,true)};
  if(id==='data'&&!data)data={at,len};p=at+len+(len%2);
 }
 if(!fmt||!data||fmt.code!==1||![1,2].includes(fmt.channels)||![16,24,32].includes(fmt.bits)||fmt.rate<8000||fmt.rate>96000||fmt.align!==fmt.channels*fmt.bits/8||data.len%fmt.align)throw Error('WAV PCM 16/24/32 bits mono ou stéréo requis.');
 const n=data.len/fmt.align;if(n<1||n>maxSeconds*fmt.rate)throw Error('Durée WAV hors limite.');
 const left=new Float32Array(n),right=new Float32Array(n),width=fmt.bits/8;
 function sample(p){if(width===2)return v.getInt16(p,true)/32768;if(width===4)return v.getInt32(p,true)/2147483648;let x=v.getUint8(p)|(v.getUint8(p+1)<<8)|(v.getUint8(p+2)<<16);if(x&0x800000)x-=0x1000000;return x/8388608;}
 let energy=0;for(let i=0;i<n;i++){const p=data.at+i*fmt.align;left[i]=sample(p);right[i]=fmt.channels===2?sample(p+width):left[i];energy+=left[i]*left[i]+right[i]*right[i];}
 if(!energy)throw Error('WAV silencieux.');
 return {rate:fmt.rate,left,right};
}
for(const [id,max] of [['convAsset',2],['sampleAsset',10]])$(id).onchange=async()=>{
 if(job||assetBusy)return;
 const input=$(id),file=input.files?.[0],label=$(id+'Status');importedAssets[id]=null;changed();
 if(!file){label.textContent='';return;}
 assetBusy=true;refresh();
 try{
  if(file.size>max*96000*8+65536)throw Error('Fichier WAV trop volumineux.');
  importedAssets[id]=readSingularityWav(await file.arrayBuffer(),max);
  label.textContent=file.name+' · '+(importedAssets[id].left.length/importedAssets[id].rate).toFixed(2)+' s';
  if(id==='convAsset')$('convRoom').value='Imported';else $('sampleEnabled').value='on';
 }catch(e){label.textContent=e.message;input.value='';if(id==='convAsset'&&$('convRoom').value==='Imported')$('convRoom').value='off';if(id==='sampleAsset')$('sampleEnabled').value='off';}
 finally{assetBusy=false;changed();refresh();}
};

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
const recordedByStyle=new Map();
const recordedLabels={
 'shaker,conga':'Prises studio : shaker et congas.',
 'shaker,clave':'Prises studio : shaker et claves.',
 'shaker,snare':'Prises studio : shaker et caisse claire.',
 'snare,clave':'Prises studio : caisse claire et claves.'
};
function showRecordedInstruments(){
 const hint=$('recordedInstruments');if(!hint)return;
 const key=(recordedByStyle.get(style.value)||[]).join(',');
 const label=bank.value.startsWith('Niko Techno · ')?'Niko Techno Essentials : kicks, charleys, claps et percussions CC0.':bank.value==='Machines par style'?recordedLabels[key]:null;
 hint.hidden=!label;
 hint.textContent=label||'';
}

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
  refreshPatch();
}
$('previewDry').onclick=()=>selectVariant('A');
$('previewWet').onclick=()=>selectVariant('B');
let offeredGroove, groovePatch, offeredPreview, patchBusy=false;
function refreshPatch(){
  // Do not approve a stale dry preview while a local patch is being read.
  $('preview').disabled=!loaded||!!job||patchBusy||assetBusy;
  const blocked=!loaded||!!job||patchBusy||assetBusy||variant!=='B';
  $('approve').disabled=blocked||!approval?.listened;
  const manual=$('approveWithoutEnd');
  if(manual){manual.hidden=blocked||!approval||approval.listened;manual.disabled=manual.hidden;}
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
  approvedDNA=null;$('dnaReport').hidden=true;$('dnaSave').disabled=true;
  for(const id of ['adaptiveMixReport','finalQualityReport','masterXReport']){$(id).hidden=true;$(id).textContent='';}
  agentCandidates=[];$('agentReport').hidden=true;$('agentReport').textContent='';$('agentDownload').hidden=true;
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
  showRecordedInstruments();
  updateFileSize();
  $('preview').disabled = !loaded || !!job;
  $('approve').disabled = !approval?.listened || !!job;
  $('cancel').hidden = !job;
  progress.hidden = !job;
  settings.forEach(control => { control.disabled = !!job || !loaded || assetBusy; });
  $('dnaSave').disabled=!!job||!approvedDNA;
  $('dnaForget').disabled=!!job||dnaLibrary.value==='';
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
      for (const {name, bpm: tempo, recorded} of message.styles) {
        recordedByStyle.set(name,recorded);
        tempos.set(name, tempo);
        style.add(new Option(name, name));
      }
      style.value = tempos.has(current) ? current : 'Acidcore';
      const available=new Set(message.sampleBanks||[]),ids=['piano','marimba','vibes','txclavi','txpiano','latelybass'];
      let missing=false;for(const control of [instruments,$('bassLayer'),$('stabLayer')]){for(const opt of control.options){if(ids.includes(opt.value)){opt.disabled=!available.has(opt.value);missing||=opt.disabled;}}if(control.selectedOptions[0]?.disabled)control.value=control===instruments?'original':'auto';}
      loaded = true;
      status.textContent = missing?'Certaines banques enregistrées sont indisponibles. Les synthétiseurs restent utilisables.':'Choisis tes réglages puis appuie sur Préécouter.';
      refresh();
    }
    if (!job) return;
    if (message.type === 'progress') {
      progress.value = message.value;
      status.textContent = (message.phase || 'Génération') + ' · ' + message.value + ' %';
    }
    if(message.type==='candidate' && job.type==='preview'){
      const c=message.candidate;
      agentCandidates.push(Object.fromEntries(['seed','valid','score','technicalScore','structureScore','arrangementScore','peakDbfs','rmsDbfs','crestDb','monoLossDb','bassRatio','quiet','contrast'].map(k=>[k,c[k]])));
      progress.value=Math.round(100*message.index/message.total);
      status.textContent='Agents · '+message.index+'/'+message.total+' variantes évaluées';
    }
    if (message.type === 'approvalPreview' && job.type === 'preview') {
      if(job.opts.candidates){
        if(!Number.isInteger(message.seed)||!agentCandidates.some(c=>c.valid&&c.seed===message.seed)){
          job=null;status.textContent='Sélection agentique invalide. Relance la préécoute.';refresh();return;
        }
        job.opts={...job.opts,seed:message.seed};
        seed.value=String(message.seed);
        const best=agentCandidates.find(c=>c.seed===message.seed);
        $('agentReport').textContent='Seed retenue : '+best.seed+' · Signal '+best.technicalScore.toFixed(1)+' / 100 · Motifs '+best.structureScore.toFixed(1)+' / 100 · Arrangement '+best.arrangementScore.toFixed(1)+' / 100 · '+agentCandidates.filter(c=>c.valid).length+'/'+agentCandidates.length+' valides.';
        $('agentReport').hidden=false;$('agentDownload').hidden=false;
        $('agentDownload').onclick=()=>{
          const blob=new Blob([JSON.stringify({version:1,style:approval?.opts.style??style.value,bpm:+bpm.value,selectedSeed:best.seed,candidates:agentCandidates},null,2)],{type:'application/json'});
          const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='acid-groove-agent-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        };
      }
      if(job.opts.adaptiveMix){
        const report=message.mixReport;
        if(!report||![0,.5,1].includes(report.selectedStrength)){
          job=null;status.textContent='Rapport de mix invalide.';refresh();return;
        }
        job.opts={...job.opts,mixCorrection:report.correction};
        const before=report.trials.find(t=>t.strength===0), after=report.trials.find(t=>t.strength===report.selectedStrength);
        $('adaptiveMixReport').textContent='Mix '+(report.selectedStrength===0?'original conservé':'corrigé à '+Math.round(report.selectedStrength*100)+' %')+' · Signal court : '+before.technicalScore.toFixed(1)+' → '+after.technicalScore.toFixed(1)+' / 100.';
        $('adaptiveMixReport').hidden=false;
      }
      if(job.opts.masterX){
        const report=message.masterXReport;
        if(!report||![0,.5,1].includes(report.selectedStrength)||!Array.isArray(report.trials)){job=null;status.textContent='Rapport MASTER X invalide.';refresh();return;}
        job.opts={...job.opts,masterXCorrection:report.correction};
        const before=report.trials.find(t=>t.strength===0),after=report.trials.find(t=>t.strength===report.selectedStrength);
        $('masterXReport').textContent='MASTER X · '+(report.selectedStrength?'Correction '+Math.round(report.selectedStrength*100)+' % · sous-grave '+report.correction.sub.toFixed(1)+' dB · bas-médiums '+report.correction.mud.toFixed(1)+' dB · présence '+report.correction.presence.toFixed(1)+' dB':'Master original conservé')+' · pénalité spectrale proxy '+before.penalty.toFixed(2)+' → '+after.penalty.toFixed(2);
        $('masterXReport').hidden=false;
      }
      if(job.opts.elite.enabled){
        if(!message.dna||!validDNA(message.dna.genome)){job=null;status.textContent='Génome absent ou invalide.';refresh();return;}
        job.opts={...job.opts,elite:{...job.opts.elite,genome:message.dna.genome.slice()}};
        $('dnaReport').textContent='SONIC DNA · 8 paramètres · brillance '+Math.round(message.dna.metrics.brightness*100)+' % · persistance '+Math.round(message.dna.metrics.persistence*100)+' %.';
        $('dnaReport').hidden=false;
      }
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
      status.textContent = message.dryBlob?localText('Compare A et B. En B, écoute l’extrait ou valide sans attendre.')
        :'Extrait prêt. Écoute-le ou valide sans attendre.';
      refresh();
    }
    if(message.type==='quality'&&job.type==='render')job.quality=message.quality;
    if (message.type === 'done' && job.type === 'render') {
      const q=job.quality;
      if(q){
        const loud=Number.isFinite(q.lufsEstimate)?q.lufsEstimate.toFixed(1)+' LUFS estimés':'niveau non mesurable';
        $('finalQualityReport').textContent='Master complet · '+loud+' · Crête '+q.samplePeakDbfs.toFixed(1)+' dBFS · Dynamique (crest) '+q.crestDb.toFixed(1)+' dB · '+q.clippedFrames+' trames écrêtées.';
        $('finalQualityReport').hidden=false;
      }
      result.src = URL.createObjectURL(message.blob);
      const slug = job.opts.style.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      fileName = 'niko-' + slug + '-' + job.opts.seed + '.' + message.format;
      result.hidden = false;
      if(job.opts.elite.enabled&&validDNA(job.opts.elite.genome)){
        approvedDNA={name:job.opts.style+' · '+job.opts.seed+' · DNA',genome:job.opts.elite.genome.slice()};
      }
      $('downloadRow').hidden = false;
      job = null;
      status.textContent = 'Ton morceau est prêt : ' + fileSize(message.blob.size) + '.';
      refresh();
    }
    if (message.type === 'error') {
      const mp3 = job.format === 'mp3';
      $('agentDownload').hidden=true;$('agentReport').hidden=true;agentCandidates=[];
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
  showRecordedInstruments();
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
for (const control of [length, bpm, seed, bank, instruments, format, agentBudget, adaptiveMix, ...layerControls, ...grainControls]) control.addEventListener('input', changed);
$('newSeed').onclick = () => {
  seed.value = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  changed();
};
$('preview').onclick = async () => {
  if (!loaded || job || patchBusy || assetBusy || !bpm.reportValidity() || !seed.reportValidity()) return;
  if(grainControls.some(control=>!control.reportValidity()))return;
  if(($('convRoom').value==='Imported'&&!importedAssets.convAsset)||($('sampleEnabled').value==='on'&&!importedAssets.sampleAsset)){status.textContent='Importe le WAV correspondant avant la préécoute.';return;}
  if (!bpm.value || !seed.value) { status.textContent = 'Indique un BPM et une seed.'; return; }
  if(groovePatch&&+bpm.value!==groovePatch.bpm){
    status.textContent='Avec ce groove, règle le tempo à '+groovePatch.bpm+' BPM ou retire-le du mix.';return;
  }
  clearAudio();
  const { note, bank: defaultBank, ...direction } = currentDirection() || {};
  const opts = {energy:85, complexity:80, emotion:70, analog:90, variations:75,
    form:'Club', interpretation:'Signature', ...direction, style:style.value, bpm:+bpm.value, seconds:+length.value, seed:+seed.value,
    soundBank:bank.value, instrumentBank:instruments.value, masterpiece:true, master:'Club', exactDuration:true, granular:{enabled:$('grainEnabled').value==='on',register:$('grainRegister').value,density:+$('grainDensity').value,ms:+$('grainMs').value,spread:+$('grainSpread').value,mix:+$('grainMix').value},morph:{enabled:$('morphEnabled').value==='on',richness:+$('morphRichness').value,material:+$('morphMaterial').value,motion:+$('morphMotion').value,mix:+$('morphMix').value},spectral:{enabled:$('spectralMode').value!=='off',mode:$('spectralMode').value,brightness:+$('spectralBrightness').value,hold:+$('spectralHold').value,mix:+$('spectralMix').value},convolution:{enabled:$('convRoom').value!=='off',room:$('convRoom').value,size:+$('convSize').value,damping:+$('convDamping').value,width:+$('convWidth').value,predelay:+$('convDelay').value,mix:+$('convMix').value,asset:$('convRoom').value==='Imported'?importedAssets.convAsset:null},sampleGrains:{enabled:$('sampleEnabled').value==='on',asset:$('sampleEnabled').value==='on'?importedAssets.sampleAsset:null,pitch:+$('samplePitch').value,mix:+$('sampleMix').value,density:+$('grainDensity').value,ms:+$('grainMs').value,spread:+$('grainSpread').value},waveguide:{enabled:$('waveModel').value!=='off',model:$('waveModel').value,material:+$('waveMaterial').value,motion:+$('waveMotion').value,decay:+$('waveDecay').value,mix:+$('waveMix').value},clarity:{enabled:$('clarityEnabled').value==='on',separation:+$('claritySeparation').value,depth:+$('clarityDepth').value,transients:+$('clarityTransients').value},fidelity:{factor:+$('fidelityFactor').value},elite:{enabled:+$('eliteBudget').value>0,budget:+$('eliteBudget').value,target:+$('eliteTarget').value,sustain:+$('eliteSustain').value,mix:+$('eliteMix').value}};
  if(groovePatch){opts.padLoop={bpm:groovePatch.bpm,bars:groovePatch.bars,pcm:groovePatch.pcm,level:+$('patchLevel').value,placement:$('patchPlacement').value};}
  opts.bassLayer=$('bassLayer').value;opts.stabLayer=$('stabLayer').value;
  opts.masterX=$('masterX').value==='on';
  opts.acoustic4D={preset:$('a4Preset').value,motion:+$('a4Motion').value,depth:+$('a4Depth').value,width:+$('a4Width').value,reflection:+$('a4Reflect').value,mix:+$('a4Mix').value};
  opts.fusionX={preset:$('fgPreset').value,source:$('fgSource').value,size:+$('fgSize').value,density:+$('fgDensity').value,scatter:+$('fgScatter').value,color:+$('fgColor').value,motion:+$('fgMotion').value,width:+$('fgWidth').value,mix:+$('fgMix').value};
  opts.industrialX={preset:$('ixPreset').value,target:$('ixTarget').value,pitch:+$('ixPitch').value,material:+$('ixMaterial').value,damp:+$('ixDamp').value,strike:+$('ixStrike').value,drive:+$('ixDrive').value,mix:+$('ixMix').value};
  opts.kickX={preset:$('kxPreset').value,tune:$('kxTune').value==='on',pitch:+$('kxPitch').value,tail:+$('kxTail').value,drive:+$('kxDrive').value,click:+$('kxClick').value,sweep:+$('kxSweep').value};
  opts.rumbleX={preset:$('rxPreset').value,decay:+$('rxDecay').value,tone:+$('rxTone').value,mix:+$('rxMix').value,duck:+$('rxDuck').value};
  opts.modular={preset:$('modPreset').value,morph:+$('modMorph').value,fm:+$('modFM').value,motion:+$('modMotion').value,resonance:+$('modRes').value,tone:+$('modTone').value,drive:+$('modDrive').value,mix:+$('modMix').value};
  opts.sampleBassMix=+$('sampleBassMix').value;opts.sampleStabMix=+$('sampleStabMix').value;
  if(opts.stabLayer==='tech-import'||(instruments.value==='tech-import'&&opts.stabLayer==='auto')){if(!techSamples){status.textContent='Importe une banque WAV.';return;}opts.techSamples=techSamples;}
  opts.candidates=Number(agentBudget.value)||0;
  opts.adaptiveMix=adaptiveMix.value==='on';
  if(dnaMode.value==='recall'||dnaMode.value==='evolve'){
    const parent=dnaLibrary.value===''?null:dnaBank[Number(dnaLibrary.value)];
    if(!parent){status.textContent='Choisis un instrument mémorisé.';return;}
    opts.elite={...opts.elite,enabled:true,budget:opts.elite.budget||12};
    if(dnaMode.value==='recall')opts.elite.genome=parent.genome.slice();
    else opts.elite.parents=[parent,...dnaBank.filter(x=>x!==parent).slice(-7)].map(x=>x.genome.slice());
  }
  assetBusy=true;refresh();try{await prepareRack(opts)}catch(e){status.textContent='Rack : '+e.message;return}finally{assetBusy=false;refresh()}
  job = {type:'preview', opts, format:format.value};
  progress.value = 0;
  refresh();
  engine.postMessage({type:'approvalPreview', opts, optimize:opts.candidates>0});
};
preview.onended = () => {
  if (!approval || job || variant!=='B') return;
  approval.listened = true;
  status.textContent = 'Extrait écouté. Génère le fichier ou change les réglages.';
  refresh();
};
function beginRender(requireEnded) {
  if (!loaded || job || patchBusy || assetBusy || variant!=='B' || !approval || (requireEnded && !approval.listened)) return;
  preview.pause();dryPreview.pause();
  job = {type:'render', opts:approval.opts, format:approval.format};
  approval = null;
  progress.value = 0;
  refresh();
  engine.postMessage({type:'render',opts:job.opts,format:job.format,publicExport:true});
}
$('approve').onclick = () => beginRender(true);
$('approveWithoutEnd')?.addEventListener('click',()=>beginRender(false));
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

redrawDNA();
connect();
checkGroove();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
