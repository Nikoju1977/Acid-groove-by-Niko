/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const C=window.NikoPadCore, FX=window.NikoPadFx, Samples=window.NikoPadSamples, Kits=window.NikoPadKits, $=id=>document.getElementById(id);
  const CT=window.AudioContext||window.webkitAudioContext, OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const colors=['#ffc864','#ffa9ab','#f4ac83','#efeca4','#d7ecac','#c3eed8','#a6ebec','#a8ddff','#b8c5ff','#bdb8f6','#e6bbec','#f5b5d5','#ffa795','#ffdda4','#c4f6c2','#a5efda'];
  const chokeRoles=['off','cut','tail'];
  const padNames=C.names.slice(), settings=C.names.map((_,i)=>({level:75,pan:0,tune:0,
    choke:i===3?'cut':i===4?'tail':'off',...FX.normalize(),...Samples.normalize()}));
  const liveChoke=new Set();
  const liveRacks=new Array(16), fxKeys=['filterType','verbType',...Object.keys(FX.ranges)];
  const recorderUrl=new URL('recorder-worklet.js',document.currentScript.src);
  let recorder, recorderModule, takeUrl;
  const bpmUrl=new URL('bpm.mjs',document.currentScript.src),aligned=new Array(16),sourceTempos=new Array(16),clipVersions=new Uint32Array(16);
  let aligning=false;
  const matrices=[C.demo(),C.blank(),C.blank(),C.blank()];
  const audio=new Array(16), sourceAudio=new Array(16), edited=new Array(16), custom=new Array(16).fill(false), voices=new Set(), lights=[], pads=[], labels=[], patternButtons=[], cells=[];
  let ctx, bus, loading, savedAudio, active=0, selected=0, running=false, armed=false, timer, origin=0, next=0,
    current=-1, exporting=false, importing=false, kitWriting=false;
  const key='niko-pad16.pattern.v1';
  const bpm=()=>C.clamp(Number($('tempo').value)||128,45,240), swing=()=>Number($('swing').value);
  const t=(s,vars)=>window.NikoLocale?.t(s,vars)??s;
  const say=s=>{$('status').textContent=s;};
  function recall(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(!data||!Array.isArray(data.m)||data.m.length!==4)return;
      if(data.m.every(m=>Array.isArray(m)&&m.length===16&&m.every(r=>Array.isArray(r)&&r.length===16&&r.every(x=>Number.isFinite(x)&&x>=0&&x<=1)))){
        data.m.forEach((m,i)=>matrices[i]=m);
        $('tempo').value=C.clamp(Number(data.bpm)||128,45,240);
        $('swing').value=C.clamp(Number(data.swing)||0,0,55);
      }
      if(Array.isArray(data.s)&&data.s.length===16)for(let i=0;i<16;i++){
        Object.assign(settings[i],FX.normalize(data.s[i]),Samples.normalize(data.s[i]));
        if(chokeRoles.includes(data.s[i]?.choke))settings[i].choke=data.s[i].choke;
        for(const [k,min,max] of [['level',0,100],['pan',-100,100],['tune',-24,24]]){
          const n=data.s[i]?.[k]; if(Number.isFinite(n))settings[i][k]=C.clamp(n,min,max);
        }
      }
    }catch{}
  }
  function persist(){
    if(kitWriting)return;
    try{localStorage.setItem(key,JSON.stringify({m:matrices,bpm:bpm(),swing:swing(),s:settings}));}catch{}
  }
  function kit(i){
    const data=C.synth(i,ctx.sampleRate), b=ctx.createBuffer(1,data.length,ctx.sampleRate);
    b.copyToChannel(data,0); audio[i]=b;invalidateClip(i);
  }
  const disk=Samples.all().then(records=>records.filter(Samples.valid)).catch(()=>[]);
  async function decode(file){
    const b=await ctx.decodeAudioData(await file.arrayBuffer());
    if(b.duration>Samples.maxDuration)throw Error('15 secondes décodées maximum par pad.');
    if(b.numberOfChannels>2)throw Error('Seuls les fichiers mono ou stéréo sont pris en charge.');
    return b;
  }
  async function hydrate(){
    for(const {i,name,audio:blob} of await disk){
      try{audio[i]=await decode(blob);sourceAudio[i]=blob;edited[i]=undefined;padNames[i]=name;custom[i]=true;rename(i);}
      catch{padNames[i]=C.names[i];rename(i);}
    }
  }
  async function ready(){
    if(!CT)throw Error('Web Audio n’est pas disponible dans ce navigateur.');
    if(!ctx){
      ctx=new CT();
      bus=ctx.createDynamicsCompressor(); bus.threshold.value=-10; bus.ratio.value=5; bus.connect(ctx.destination);
      for(let i=0;i<16;i++)kit(i);
      drawWave();savedAudio=hydrate();
    }
    if(ctx.state!=='running'){
      if(!loading)loading=ctx.resume().finally(()=>{loading=null;});
      await loading;
    }
    await savedAudio;
  }
  function cutVoice(hit,at){
    if(at>=hit.cutAt)return;
    if(at<=hit.when){hit.gain.gain.setValueAtTime(0,hit.when);hit.s.stop(hit.when);}
    else{
      const t=Math.max(at-hit.when,0), fade=Math.min(.006,t);
      // Start the short release at the choke event, not during the preceding hit.
      hit.gain.gain.cancelScheduledValues(at);
      hit.gain.gain.setValueAtTime(hit.level,at);
      hit.gain.gain.linearRampToValueAtTime(0,at+fade);
      hit.s.stop(at+fade);
    }
    hit.cutAt=at;
  }
  function voice(c,out,buffer,params,when,velocity,choke){
    const s=c.createBufferSource(), gain=c.createGain(), pan=c.createStereoPanner();
    const level=(params.level/100)*velocity*.42;
    const hit={s,gain,level,when,role:params.choke,cutAt:Infinity};
    s.buffer=buffer;s.playbackRate.value=2**(params.tune/12);
    pan.pan.value=params.pan/100;gain.gain.value=level;
    s.connect(gain);gain.connect(pan);pan.connect(out);
    s.onended=()=>{s.disconnect();gain.disconnect();pan.disconnect();voices.delete(s);choke.delete(hit);};
    s.start(when);
    if(c===ctx)voices.add(s);
    // Keep future triggers: a manual hit can arrive before an already queued sequencer event.
    if(hit.role==='cut'){
      for(const prev of choke)if(prev.role==='tail'&&prev.when<=when)cutVoice(prev,when);
      choke.add(hit);
    }else if(hit.role==='tail'){
      let next=Infinity;
      for(const prev of choke)if(prev.role==='cut'&&prev.when>=when)next=Math.min(next,prev.when);
      if(Number.isFinite(next))cutVoice(hit,next);
      choke.add(hit);
    }
  }
  function liveVoice(i,at,velocity){
    liveRacks[i]??=FX.rack(ctx,bus,settings[i]);
    edited[i]??=aligned[i]?.clip??Samples.slice(ctx,audio[i],settings[i]);
    voice(ctx,liveRacks[i].input,edited[i],settings[i],at,velocity,liveChoke);
  }
  function flash(i){
    pads[i].classList.add('hit');clearTimeout(lights[i]);lights[i]=setTimeout(()=>pads[i].classList.remove('hit'),120);
  }
  function recStep(){
    const x=ctx.currentTime-origin;
    const approx=Math.max(0,Math.round(x/C.step(bpm())));
    let at=approx;
    for(let n=Math.max(0,approx-1);n<=approx+1;n++){
      if(Math.abs(x-C.timeFor(n,bpm(),swing()))<Math.abs(x-C.timeFor(at,bpm(),swing())))at=n;
    }
    return at%16;
  }
  async function tap(i){
    select(i);
    try{
      await ready();liveVoice(i,ctx.currentTime,1);flash(i);
      if(armed&&running){const at=recStep();matrices[active][i][at]=1;syncCell(i,at);persist();}
    }catch(e){say('Audio indisponible : '+e.message);}
  }
  function tick(){
    if(!running)return;
    const now=ctx.currentTime, tempo=bpm(), groove=swing();
    while(origin+C.timeFor(next,tempo,groove)<now-.08)next++;
    while(origin+C.timeFor(next,tempo,groove)<now+.095){
      const when=Math.max(now,origin+C.timeFor(next,tempo,groove)), n=next%16;
      for(let i=0;i<16;i++){const vel=matrices[active][i][n];if(vel)liveVoice(i,when,vel);}
      next++;
    }
    let at=Math.max(0,Math.floor((now-origin)/C.step(tempo)));
    if(at>0&&origin+C.timeFor(at,tempo,groove)>now)at--;
    const n=at%16;
    if(n===current)return;
    for(let p=0;p<16;p++){
      if(current>=0)cells[p][current].classList.remove('cursor');
      cells[p][n].classList.add('cursor');
    }
    current=n;$('clock').textContent=String(n+1).padStart(2,'0');
  }
  async function play(){
    if(running)return;
    try{await ready();if(running)return;running=true;origin=ctx.currentTime+.06;next=0;timer=setInterval(tick,20);tick();
      $('play').disabled=true;$('stop').disabled=false;
      say(armed?'REC actif : les pads s’inscrivent sur la grille.':'Lecture du pattern '+ 'ABCD'[active]+'.');
    }catch(e){say('Impossible de démarrer : '+e.message);}
  }
  function stop(announce=true){
    running=false;clearInterval(timer);
    for(const s of voices){try{s.stop();}catch{}}
    liveChoke.clear();
    for(const rack of liveRacks)rack?.disconnect();
    liveRacks.fill(undefined);
    for(const row of cells)if(current>=0)row[current].classList.remove('cursor');
    current=-1;$('play').disabled=false;$('stop').disabled=true;$('clock').textContent='01';
    if(announce)say('Lecture arrêtée.');
  }
  function select(i){
    pads[selected].classList.remove('selected'); labels[selected].setAttribute('aria-pressed','false');
    selected=i;pads[i].classList.add('selected'); labels[i].setAttribute('aria-pressed','true');
    $('padNumber').textContent='PAD '+String(i+1).padStart(2,'0');$('sampleName').textContent=padNames[i];
    for(const k of ['level','pan','tune']){$(k).value=settings[i][k];readout(k);}
    $('choke').value=settings[i].choke;$('loopSourceBpm').value=sourceTempos[i]??'';
    renderFx();renderTrim();renderBpm();drawWave();
  }
  function readout(k){
    const n=Number($(k).value);$(k+'Value').textContent=k==='level'?n+' %':k==='tune'?(n>0?'+':'')+n+' st':n===0?'C':Math.abs(n)+(n<0?' G':' D');
  }
  function renderFx(){
    const p=settings[selected], hasFilter=p.filterType!=='off';
    for(const k of fxKeys){
      $(k).value=p[k];
      const out=$(k+'Value');
      if(out)out.textContent=k==='cutoff'?FX.cutoffHz(p[k])+' Hz':k==='tremRate'?(p[k]/10).toLocaleString('fr-FR')+' Hz':
        k==='eqGain'?(p[k]>0?'+':'')+p[k]+' dB':k==='crush'?(p[k]?FX.bits(p[k])+' bits':'Off'):p[k]+(k==='delayTime'?' ms':' %');
    }
    const shelf=p.filterType==='lowshelf'||p.filterType==='highshelf', gain=shelf||p.filterType==='peaking';
    $('cutoff').disabled=!hasFilter;$('resonance').disabled=!hasFilter||shelf;$('eqGain').disabled=!gain;
    const tags=[hasFilter?'Filtre':'',p.drive?'Saturation':'',p.crush?'Lo-fi':'',p.tremDepth?'Tremolo':'',p.delayMix?'Écho':'',p.verbMix?'Réverb':''].filter(Boolean);
    $('fxBadge').textContent=tags.length?tags.length+(tags.length===1?' actif':' actifs'):'';
    $('fxBadge').title=tags.join(' · ');
  }
  function updateFx(){
    liveRacks[selected]?.apply(settings[selected],true);
    renderFx();persist();
  }
  for(const k of fxKeys)$(k).oninput=()=>{
    settings[selected][k]=k==='filterType'||k==='verbType'?$(k).value:Number($(k).value);updateFx();
  };
  $('fxPreset').onchange=()=>{
    const preset=FX.presets[$('fxPreset').value];
    if(preset){Object.assign(settings[selected],FX.normalize(preset));updateFx();say('Préréglage appliqué au pad '+(selected+1)+'.');}
    $('fxPreset').value='';
  };
  $('resetFx').onclick=()=>{Object.assign(settings[selected],FX.normalize());updateFx();say('Effets réinitialisés sur le pad '+(selected+1)+'.');};
  function renderSliceTargets(){
    const count=Number($('sliceCount').value), picker=$('sliceFirst'), earlier=picker.value;
    picker.replaceChildren();
    for(let i=0;i+count<=16;i++){
      if(i<=selected&&selected<i+count)continue;
      picker.add(new Option('Pads '+(i+1)+' à '+(i+count),String(i)));
    }
    if(Array.from(picker.options).some(o=>o.value===earlier))picker.value=earlier;
    else{
      const next=Array.from(picker.options).find(o=>Number(o.value)>selected);
      if(next)picker.value=next.value;
    }
    $('assignSlices').disabled=!picker.options.length||importing;
  }
  $('sliceCount').onchange=renderSliceTargets;
  $('assignSlices').onclick=async()=>{
    if(importing||!$('sliceFirst').value)return;
    const source=selected, count=Number($('sliceCount').value), first=Number($('sliceFirst').value);
    if(first<=source&&source<first+count)return;
    const settingsAtClick={...settings[source]};
    importing=true;renderSliceTargets();
    try{
      await ready();const name=padNames[source].slice(0,37), clips=Samples.split(ctx,audio[source],settingsAtClick,count);
      const occupied=clips.map((_,i)=>first+i).filter(i=>custom[i]).map(i=>i+1);
      if(!confirm(t('Remplacer les sons des pads {first} à {last} ?',{first:first+1,last:first+count})+
        (occupied.length?' '+t('Samples personnels sur les pads {pads}.',{pads:occupied.join(', ')}):'')+' '+t('Le pad source ne changera pas.')))return;
      const records=clips.map((b,k)=>({i:first+k,name:name+' · '+(k+1),
        audio:new Blob([C.pcmWav(Array.from({length:b.numberOfChannels},(_,ch)=>b.getChannelData(ch)),b.sampleRate,'Niko Studio Design',1)],{type:'audio/wav'})}));
      if(!records.every(Samples.valid))throw Error('Les tranches dépassent la taille maximale du sampler.');
      await Samples.saveSlices(records);
      for(const [k,{i,name,audio:blob}] of records.entries()){
        audio[i]=clips[k];sourceAudio[i]=blob;custom[i]=true;padNames[i]=name;sourceTempos[i]=undefined;invalidateClip(i);
        Object.assign(settings[i],Samples.normalize());rename(i);
      }
      persist();say(count+' tranches sur les pads '+(first+1)+' à '+(first+count)+'. Pad source inchangé.');
    }catch(e){say('Découpe non appliquée : '+e.message);}finally{importing=false;renderSliceTargets();}
  };
  function renderTrim(){
    const p=settings[selected],buffer=audio[selected];
    const format=n=>buffer?Math.round(buffer.duration*n)+' ms':(n/10).toLocaleString('fr-FR')+' %';
    $('trimStart').max=p.trimEnd-5;$('trimEnd').min=p.trimStart+5;
    $('trimStart').value=p.trimStart;$('trimEnd').value=p.trimEnd;$('reverse').checked=p.reverse;
    $('trimStartValue').textContent=format(p.trimStart);$('trimEndValue').textContent=format(p.trimEnd);renderSliceTargets();
  }
  function invalidateClip(i){
    clipVersions[i]++;
    edited[i]=undefined;
    aligned[i]=undefined;
  }
  function renderBpm(){
    const state=aligned[selected], tempo=bpm();
    $('loopTargetBpm').textContent=tempo;
    $('alignLoop').disabled=aligning; $('unwarpLoop').disabled=!state;
    $('loopAlignState').textContent=state
      ? ('Calage actif : '+state.target+' BPM · '+state.clip.duration.toFixed(2)+' s.'+
         (state.target!==tempo?' Recale la boucle au nouveau tempo si nécessaire.':' Valable pour cette session.'))
      : 'L’original reste intact. Le calage est conservé jusqu’au rechargement.';
  }
  $('loopSourceBpm').oninput=()=>{sourceTempos[selected]=$('loopSourceBpm').value;};
  $('alignLoop').onclick=async()=>{
    if(aligning||importing)return;
    const i=selected, source=Number($('loopSourceBpm').value), target=bpm();
    if(!$('loopSourceBpm').value||!$('loopSourceBpm').checkValidity()){
      say('Renseigne le tempo source de la boucle (45 à 240 BPM).');
      $('loopSourceBpm').focus();return;
    }
    aligning=true;renderBpm();
    try{
      await ready();
      const version=clipVersions[i];
      const original=Samples.slice(ctx,audio[i],settings[i]);
      const {alignSample}=await import(bpmUrl.href);
      say('Calage de la boucle du pad '+(i+1)+'…');
      const clip=await alignSample(original,source,target);
      if(clipVersions[i]!==version){
        say('Le sample ou sa découpe a changé. Le calage n’a pas été appliqué.');return;
      }
      aligned[i]={clip,target};edited[i]=undefined;
      say('Boucle calée à '+target+' BPM sur le pad '+(i+1)+'.');
    }catch(e){say('Calage impossible : '+e.message);}
    finally{aligning=false;renderBpm();}
  };
  $('unwarpLoop').onclick=()=>{
    invalidateClip(selected);renderBpm();say('Calage annulé : lecture de la découpe d’origine.');
  };
  function applyTrim(p){
    Object.assign(settings[selected],Samples.normalize(p));
    invalidateClip(selected);renderTrim();renderBpm();drawWave();persist();
  }
  for(const k of ['trimStart','trimEnd','reverse'])$(k).oninput=()=>{
    applyTrim({...settings[selected],[k]:k==='reverse'?$(k).checked:Number($(k).value)});
  };
  $('resetTrim').onclick=()=>applyTrim();
  $('auditionClip').onclick=async()=>{
    const i=selected;
    try{await ready();renderTrim();liveVoice(i,ctx.currentTime,1);flash(i);}
    catch(e){say('Préécoute indisponible : '+e.message);}
  };
  function drawWave(){
    const canvas=$('wave'), g=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
    g.clearRect(0,0,w,h);g.fillStyle='#111719';g.fillRect(0,0,w,h);g.strokeStyle='#4b6067';g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
    if(!audio[selected])return;
    const data=audio[selected].getChannelData(0), stride=data.length/w;
    g.strokeStyle=colors[selected];g.beginPath();
    for(let x=0;x<w;x++){
      let m=0;for(let i=Math.floor(x*stride);i<Math.min(data.length,Math.ceil((x+1)*stride));i++)m=Math.max(m,Math.abs(data[i]));
      g.moveTo(x,h*.5-m*h*.44);g.lineTo(x,h*.5+m*h*.44);
    }
    g.stroke();
    const {trimStart,trimEnd}=settings[selected], from=trimStart*w/1000,to=trimEnd*w/1000;
    g.fillStyle='rgba(4,8,10,.72)';g.fillRect(0,0,from,h);g.fillRect(to,0,w-to,h);
    g.strokeStyle='#ffcb73';g.beginPath();g.moveTo(from,0);g.lineTo(from,h);g.moveTo(to-.5,0);g.lineTo(to-.5,h);g.stroke();
  }
  function button(text,cls,fn){const b=document.createElement('button');b.type='button';b.textContent=text;if(cls)b.className=cls;b.onclick=fn;return b;}
  function syncCell(p,n){cells[p][n].setAttribute('aria-pressed',String(Boolean(matrices[active][p][n])));}
  function syncGrid(){for(let p=0;p<16;p++)for(let n=0;n<16;n++)syncCell(p,n);}
  function rename(i){
    pads[i].querySelector('span').textContent=padNames[i];pads[i].setAttribute('aria-label','Jouer '+padNames[i]+' · pad '+(i+1));
    labels[i].textContent=padNames[i];
    for(let n=0;n<16;n++)cells[i][n].setAttribute('aria-label',padNames[i]+' : pas '+(n+1));
    if(i===selected)select(i);
  }
  function page(){
    const head=document.createElement('div');head.className='track nums';head.setAttribute('aria-hidden','true');
    for(let i=0;i<=16;i++){const s=document.createElement('span');s.textContent=i?String(i):'PAD';head.append(s);}
    $('sequence').append(head);
    for(let i=0;i<16;i++){
      const p=button('','pad',()=>tap(i)), k=document.createElement('small'), name=document.createElement('span');
      k.textContent=String(i+1).padStart(2,'0')+' / '+C.keys[i].toUpperCase();
      p.style.setProperty('--pad',colors[i]);p.append(k,name);pads[i]=p;$('pads').append(p);
      const row=document.createElement('div');row.className='track';
      labels[i]=button('','track-label',()=>select(i));labels[i].setAttribute('aria-pressed','false');row.append(labels[i]);cells[i]=[];
      for(let n=0;n<16;n++){
        const b=button('','cell',()=>{matrices[active][i][n]=matrices[active][i][n]?0:1;syncCell(i,n);select(i);persist();});
        cells[i][n]=b;row.append(b);
      }
      $('sequence').append(row);rename(i);
    }
    for(let i=0;i<4;i++){const b=button('ABCD'[i],'',()=>{active=i;patternButtons.forEach((d,j)=>d.setAttribute('aria-pressed',String(i===j)));syncGrid();say('Pattern '+ 'ABCD'[i]+' sélectionné.');});b.setAttribute('aria-label','Pattern '+ 'ABCD'[i]);b.setAttribute('aria-pressed',String(i===0));patternButtons.push(b);$('patterns').append(b);}
    select(0);syncGrid();
  }
  $('play').onclick=play;$('stop').onclick=()=>stop();
  $('rec').onclick=()=>{armed=!armed;$('rec').setAttribute('aria-pressed',String(armed));say(armed?'REC armé. Lance la lecture, puis joue des pads.':'REC désarmé.');};
  $('tempo').oninput=()=>{if(running)stop(false);renderBpm();};$('tempo').onchange=()=>{$('tempo').value=bpm();renderBpm();persist();};
  $('swing').oninput=()=>{$('swingValue').textContent=swing()+' %';if(running)stop(false);persist();};
  for(const k of ['level','pan','tune'])$(k).oninput=()=>{settings[selected][k]=Number($(k).value);readout(k);persist();};
  $('choke').onchange=()=>{const role=$('choke').value;if(chokeRoles.includes(role)){settings[selected].choke=role;persist();}};
  $('sample').onchange=async e=>{
    const f=e.target.files[0], target=selected;e.target.value='';
    if(!f||importing)return;
    if(f.size>Samples.maxBytes){say('Fichier trop lourd : 12 Mo maximum.');return;}
    importing=true;
    try{
      await ready();const b=await decode(f);
      const name=f.name.replace(/\.[^.]*$/,'').replace(/[\u0000-\u001f\u007f]/gu,'').trim().slice(0,45)||'Sample';
      const original=f.slice(0,f.size,f.type);
      let saved=true;
      try{await Samples.save({i:target,name,audio:original});}
      catch{
        saved=false;
        try{await Samples.remove(target);}catch{}
      }
      audio[target]=b;sourceAudio[target]=original;custom[target]=true;padNames[target]=name;
      sourceTempos[target]=undefined;invalidateClip(target);
      Object.assign(settings[target],Samples.normalize());persist();rename(target);
      say('Sample chargé sur le pad '+(target+1)+'.'+(saved?'':' Stockage indisponible : valable pour cette session.'));
    }catch(e){say('Import impossible : '+e.message);}finally{importing=false;}
  };
  $('resetPad').onclick=async()=>{
    const i=selected;if(importing)return;
    importing=true;
    try{
      await ready();if(!custom[i])return;
      let removed=true;
      try{await Samples.remove(i);}catch{removed=false;}
      kit(i);sourceAudio[i]=undefined;sourceTempos[i]=undefined;custom[i]=false;padNames[i]=C.names[i];
      Object.assign(settings[i],Samples.normalize());persist();rename(i);
      say('Son d’origine rétabli.'+(removed?'':' Le stockage local n’a pas pu être mis à jour.'));
    }catch(e){say(e.message);}finally{importing=false;}
  };
  $('clear').onclick=()=>{if(!matrices[active].some(r=>r.some(Boolean)))return;if(!confirm(t('Vider le pattern {letter} ?',{letter:'ABCD'[active]})))return;matrices[active]=C.blank();syncGrid();persist();say('Pattern vidé.');};
  $('demo').onclick=()=>{if(matrices[active].some(r=>r.some(Boolean))&&!confirm(t('Remplacer ce pattern par la démo ?')))return;matrices[active]=C.demo();syncGrid();persist();say('Groove de démo chargé.');};
  const patchStore=window.NikoAudioPatch;
  let offeredClip;
  async function checkPatchClip(){
    try{offeredClip=await patchStore?.get('toPad');}catch{offeredClip=null;}
    $('patchInbox').hidden=!offeredClip;
    $('patchInboxNote').textContent=offeredClip?offeredClip.name+' · '+offeredClip.bpm+' BPM · extrait reçu.':'';
  }
  window.addEventListener('pageshow',checkPatchClip);window.addEventListener('focus',checkPatchClip);
  checkPatchClip();
  $('receivePreview').onclick=async()=>{
    if(importing||!offeredClip)return;
    const target=selected;
    if(custom[target]&&!confirm(t('Remplacer le sample du pad {pad} par l’extrait reçu ?',{pad:target+1})))return;
    importing=true;$('receivePreview').disabled=true;
    try{
      const r=await patchStore.get('toPad');
      if(!r)throw Error('Aucun extrait local disponible.');
      await ready();const b=await decode(r.audio);
      await Samples.save({i:target,name:r.name,audio:r.audio});
      audio[target]=b;sourceAudio[target]=r.audio;custom[target]=true;padNames[target]=r.name;
      sourceTempos[target]=r.bpm<=240?String(r.bpm):undefined;invalidateClip(target);
      Object.assign(settings[target],Samples.normalize());persist();rename(target);
      say('Extrait ACID GROOVE chargé sur le pad '+(target+1)+'.');
    }catch(e){say('Réception impossible : '+e.message);}
    finally{importing=false;$('receivePreview').disabled=false;}
  };
  async function renderPattern(sendToGroove){
    if(exporting||importing)return;
    const m=matrices[active].map(row=>row.slice()), snapshot=settings.map(p=>({...p})),tempo=bpm(),groove=swing(),bars=Number($('bars').value),letter='ABCD'[active];
    if(!m.some(row=>row.some(Boolean))){say('Ajoute des notes au pattern avant de l’exporter.');return;}
    if(!OC){say('L’export audio n’est pas disponible dans ce navigateur.');return;}
    if(sendToGroove&&(![1,2,4].includes(bars)||!Number.isInteger(tempo)||tempo<90||tempo>240)){
      say('Pour le patch : choisis 1, 2 ou 4 mesures et un tempo entier entre 90 et 240 BPM.');return;
    }
    exporting=true;$('export').disabled=true;$('sendGroove').disabled=true;
    try{
      await ready();const rate=44100,len=Math.ceil(C.timeFor(bars*16,tempo,groove)*rate),o=new OC(2,len,rate);
      const out=o.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=5;out.connect(o.destination);
      const racks=[],clips=[],choke=new Set(),alignedCopies=aligned.slice();
      for(const [at,p,vel] of C.schedule(m,tempo,groove,bars)){
        racks[p]??=FX.rack(o,out,snapshot[p]);
        clips[p]??=alignedCopies[p]?.clip??Samples.slice(o,audio[p],snapshot[p]);
        voice(o,racks[p].input,clips[p],snapshot[p],at,vel,choke);
      }
      say('Rendu WAV en cours…');
      const b=await o.startRendering(), data=[b.getChannelData(0),b.getChannelData(1)];
      // Keep exactly N measures for DAW looping; soften the last 5 ms to avoid a boundary click.
      for(const ch of data)for(let i=1;i<=220&&i<=ch.length;i++)ch[ch.length-i]*=(i-1)/219;
      const audioFile=new Blob([C.pcmWav(data,rate)],{type:'audio/wav'});
      if(sendToGroove){
        const record={direction:'toGroove',name:'PAD 16 · Pattern '+letter,bars,bpm:tempo,audio:audioFile};
        await patchStore.readLoop(record); // Reject silence and malformed length before changing inbox.
        await patchStore.send(record);
        $('patchVisitGroove').hidden=false;
        say('Groove envoyé à ACID GROOVE : '+bars+' mesure(s) à '+tempo+' BPM.');
      }else{
        const u=URL.createObjectURL(audioFile), a=document.createElement('a');
        a.href=u;a.download='niko-pad16-'+letter.toLowerCase()+'-'+tempo+'bpm.wav';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);
        say('WAV exporté : '+bars+' mesure'+(bars===1?'':'s')+' à '+tempo+' BPM.');
      }
    }catch(e){say('Export indisponible : '+e.message);}
    finally{exporting=false;$('export').disabled=false;$('sendGroove').disabled=false;}
  }
  $('export').onclick=()=>renderPattern(false);$('sendGroove').onclick=()=>renderPattern(true);
  const recButton=$('recordAudio'), recTime=$('recTime'), recProgress=$('recProgress'), recMax=600;
  const clockText=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  function drawRecordTime(frames=0){
    const seconds=Math.min(recMax,Math.floor(frames/(ctx?.sampleRate||44100)));
    if(recProgress.value!==seconds){recProgress.value=seconds;recTime.textContent=clockText(seconds)+' / 10:00';}
  }
  function closeRecorder(take){
    if(recorder!==take)return false;
    recorder=null;bus.disconnect(take.node);take.node.disconnect();take.node.port.close();
    recButton.disabled=false;recButton.setAttribute('aria-pressed','false');recButton.textContent='● REC audio';
    return true;
  }
  function finishTake(take,{limited=false,partial=false}={}){
    if(!closeRecorder(take))return;
    if(!take.frames){say(partial?'Le navigateur a interrompu la prise avant de recevoir du son.':'Prise trop courte. Relance REC audio puis joue quelques pads.');return;}
    drawRecordTime(take.frames);
    try{
      const wav=new Blob(C.captureWavParts(take.chunks,ctx.sampleRate),{type:'audio/wav'});
      const nextUrl=URL.createObjectURL(wav), player=$('takeAudio'), download=$('takeDownload');
      player.pause();
      if(takeUrl)URL.revokeObjectURL(takeUrl);
      takeUrl=nextUrl;player.src=takeUrl;download.href=takeUrl;
      download.download='niko-pad16-prise-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.wav';
      $('take').hidden=false;
      const duration=(take.frames/ctx.sampleRate).toFixed(1);
      say('Prise WAV prête : '+duration+' s'+(limited?' (arrêt à 10 minutes).':partial?' (prise partielle récupérée).':'.'));
    }catch(e){say('Impossible de préparer le WAV : '+e.message);}
  }
  recButton.onclick=async()=>{
    if(kitWriting)return say('Restauration du kit en cours.');
    if(recorder){
      recButton.disabled=true;
      const take=recorder;
      try{await ready();if(recorder===take)take.node.port.postMessage('stop');}
      catch(e){finishTake(take,{partial:true});}
      return;
    }
    recButton.disabled=true;
    try{
      await ready();
      if(!ctx.audioWorklet||!window.AudioWorkletNode)throw Error('ouvre le sampler en HTTPS ou sur localhost dans un navigateur compatible.');
      try{await (recorderModule??=ctx.audioWorklet.addModule(recorderUrl.href));}
      catch(e){recorderModule=null;throw e;}
      const node=new AudioWorkletNode(ctx,'niko-pad-recorder',{channelCount:2,channelCountMode:'explicit',
        outputChannelCount:[1],processorOptions:{seconds:recMax}});
      const take={node,chunks:[],frames:0};recorder=take;drawRecordTime();
      node.port.onmessage=({data})=>{
        if(recorder!==take)return;
        if(data.done){finishTake(take,data);return;}
        if(!(data.pcm instanceof ArrayBuffer)){finishTake(take,{partial:true});return;}
        take.chunks.push(data.pcm);take.frames+=data.pcm.byteLength/4;drawRecordTime(take.frames);
      };
      node.onprocessorerror=()=>finishTake(take,{partial:true});
      bus.connect(node);node.connect(ctx.destination); // This branch captures the bus but outputs silence.
      recButton.setAttribute('aria-pressed','true');recButton.textContent='■ Arrêter la prise';
      say('Prise audio en cours. Garde le sampler ouvert et télécharge le WAV avant de quitter.');
    }catch(e){if(recorder)closeRecorder(recorder);say('REC audio indisponible : '+e.message);}
    finally{recButton.disabled=false;}
  };
  const kitFile=$('kitFile'), kitPreview=$('kitPreview'), kitRestore=$('kitRestore'), kitSave=$('kitSave');
  let pendingKit, kitPreviewSeq=0;
  function padForKit(raw,i){
    const p={choke:chokeRoles.includes(raw.choke)?raw.choke:(i===3?'cut':i===4?'tail':'off'),...FX.normalize(raw),...Samples.normalize(raw)};
    for(const [k,min,max,def] of [['level',0,100,75],['pan',-100,100,0],['tune',-24,24,0]])
      p[k]=Number.isFinite(raw[k])?C.clamp(Math.round(raw[k]),min,max):def;
    return p;
  }
  function clearKitPreview(){pendingKit=undefined;kitPreview.hidden=true;kitRestore.disabled=true;}
  function busyForKit(){return importing||exporting||Boolean(recorder)||recButton.disabled;}
  function lockKit(locked){importing=locked;kitSave.disabled=locked;kitFile.disabled=locked;kitRestore.disabled=locked||!pendingKit;}
  kitSave.onclick=async()=>{
    if(busyForKit())return say('Termine la prise, l’import ou l’export en cours.');
    lockKit(true);
    try{
      await ready();
      const records=sourceAudio.flatMap((audio,i)=>audio?[{i,name:padNames[i],audio}]:[]);
      const file=Kits.pack({m:matrices,bpm:bpm(),swing:swing(),s:settings},records,padForKit,Samples.maxBytes);
      const u=URL.createObjectURL(file), a=document.createElement('a');
      a.href=u;a.download='niko-pad16-kit-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.nikokit';
      a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);
      say('Kit enregistré : quatre patterns, réglages et '+records.length+' sample(s).');
    }catch(e){say('Sauvegarde du kit impossible : '+e.message);}finally{lockKit(false);}
  };
  kitFile.onchange=async()=>{
    const f=kitFile.files[0], seq=++kitPreviewSeq;kitFile.value='';clearKitPreview();
    if(!f)return;
    try{
      const candidate=await Kits.open(f,padForKit,Samples.maxBytes);
      if(seq!==kitPreviewSeq)return;
      pendingKit=candidate;
      $('kitSummary').textContent='Kit à '+candidate.config.bpm+' BPM · quatre patterns · '+candidate.records.length+' sample(s) importé(s).';
      kitPreview.hidden=false;kitRestore.disabled=importing;
      say('Kit lu. Rien n’a changé : confirme pour le restaurer.');
    }catch(e){if(seq===kitPreviewSeq)say('Kit refusé : '+e.message);}
  };
  $('kitCancel').onclick=()=>{++kitPreviewSeq;clearKitPreview();say('Restauration annulée.');};
  kitRestore.onclick=async()=>{
    if(!pendingKit)return;
    if(busyForKit())return say('Termine la prise, l’import ou l’export en cours.');
    const candidate=pendingKit;
    clearKitPreview();lockKit(true);
    try{
      await ready();
      const decoded=new Map();
      for(const r of candidate.records)decoded.set(r.i,await decode(r.audio));
      if(recorder||exporting||recButton.disabled)throw Error('Attends la fin de la prise ou de l’export.');
      // Validator, decoding, and storage availability all precede changes to the playing kit.
      kitWriting=true;
      const previous=localStorage.getItem(key);
      localStorage.setItem(key,JSON.stringify(candidate.config));
      try{await Samples.replaceAll(candidate.records);}
      catch(e){if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);throw e;}
      stop(false);
      armed=false;$('rec').setAttribute('aria-pressed','false');
      const recs=new Map(candidate.records.map(r=>[r.i,r]));
      for(let i=0;i<16;i++){
        const r=recs.get(i);sourceAudio[i]=r?.audio;custom[i]=Boolean(r);padNames[i]=r?.name??C.names[i];
        Object.assign(settings[i],candidate.config.s[i]);
        sourceTempos[i]=undefined;
        if(r){audio[i]=decoded.get(i);invalidateClip(i);}else kit(i);
        rename(i);
      }
      candidate.config.m.forEach((m,i)=>matrices[i]=m);
      $('tempo').value=candidate.config.bpm;$('swing').value=candidate.config.swing;$('swingValue').textContent=swing()+' %';
      active=0;patternButtons.forEach((d,i)=>d.setAttribute('aria-pressed',String(i===0)));
      syncGrid();select(0);say('Kit restauré et conservé dans ce navigateur.');
    }catch(e){say('Restauration du kit refusée : '+e.message);}finally{kitWriting=false;lockKit(false);}
  };
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const i=C.keys.indexOf(e.key.toLowerCase());if(i<0)return;e.preventDefault();tap(i);
  });
  recall();$('swingValue').textContent=swing()+' %';page();
  disk.then(records=>{
    if(ctx)return;
    for(const {i,name} of records){padNames[i]=name;rename(i);}
  });
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
