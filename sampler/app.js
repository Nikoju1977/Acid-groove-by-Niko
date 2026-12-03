/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const C=window.NikoPadCore, $=id=>document.getElementById(id);
  const CT=window.AudioContext||window.webkitAudioContext, OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const colors=['#ffc864','#ffa9ab','#f4ac83','#efeca4','#d7ecac','#c3eed8','#a6ebec','#a8ddff','#b8c5ff','#bdb8f6','#e6bbec','#f5b5d5','#ffa795','#ffdda4','#c4f6c2','#a5efda'];
  const padNames=C.names.slice(), settings=C.names.map(()=>({level:75,pan:0,tune:0}));
  const matrices=[C.demo(),C.blank(),C.blank(),C.blank()];
  const audio=new Array(16), custom=new Array(16).fill(false), voices=new Set(), lights=[], pads=[], labels=[], patternButtons=[], cells=[];
  let ctx, bus, loading, active=0, selected=0, running=false, armed=false, timer, origin=0, next=0,
    current=-1, exporting=false, importing=false;
  const key='niko-pad16.pattern.v1';
  const bpm=()=>C.clamp(Number($('tempo').value)||128,45,240), swing=()=>Number($('swing').value);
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
        for(const [k,min,max] of [['level',0,100],['pan',-100,100],['tune',-24,24]]){
          const n=data.s[i]?.[k]; if(Number.isFinite(n))settings[i][k]=C.clamp(n,min,max);
        }
      }
    }catch{}
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify({m:matrices,bpm:bpm(),swing:swing(),s:settings}));}catch{}
  }
  function kit(i){
    const data=C.synth(i,ctx.sampleRate), b=ctx.createBuffer(1,data.length,ctx.sampleRate);
    b.copyToChannel(data,0); audio[i]=b;
  }
  async function ready(){
    if(!CT)throw Error('Web Audio n’est pas disponible dans ce navigateur.');
    if(!ctx){
      ctx=new CT();
      bus=ctx.createDynamicsCompressor(); bus.threshold.value=-10; bus.ratio.value=5; bus.connect(ctx.destination);
      for(let i=0;i<16;i++)kit(i);
      drawWave();
    }
    if(ctx.state!=='running'){
      if(!loading)loading=ctx.resume().finally(()=>{loading=null;});
      await loading;
    }
  }
  function voice(c,out,buffer,params,when,velocity){
    const s=c.createBufferSource(), gain=c.createGain(), pan=c.createStereoPanner();
    s.buffer=buffer;s.playbackRate.value=2**(params.tune/12);
    pan.pan.value=params.pan/100;
    gain.gain.value=(params.level/100)*velocity*.42;
    s.connect(gain);gain.connect(pan);pan.connect(out);
    s.onended=()=>{s.disconnect();gain.disconnect();pan.disconnect();voices.delete(s);};
    s.start(when);
    if(c===ctx)voices.add(s);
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
      await ready();voice(ctx,bus,audio[i],settings[i],ctx.currentTime,1);flash(i);
      if(armed&&running){const at=recStep();matrices[active][i][at]=1;syncCell(i,at);persist();}
    }catch(e){say('Audio indisponible : '+e.message);}
  }
  function tick(){
    if(!running)return;
    const now=ctx.currentTime, tempo=bpm(), groove=swing();
    while(origin+C.timeFor(next,tempo,groove)<now-.08)next++;
    while(origin+C.timeFor(next,tempo,groove)<now+.095){
      const when=Math.max(now,origin+C.timeFor(next,tempo,groove)), n=next%16;
      for(let i=0;i<16;i++){const vel=matrices[active][i][n];if(vel)voice(ctx,bus,audio[i],settings[i],when,vel);}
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
    for(const row of cells)if(current>=0)row[current].classList.remove('cursor');
    current=-1;$('play').disabled=false;$('stop').disabled=true;$('clock').textContent='01';
    if(announce)say('Lecture arrêtée.');
  }
  function select(i){
    pads[selected].classList.remove('selected'); labels[selected].setAttribute('aria-pressed','false');
    selected=i;pads[i].classList.add('selected'); labels[i].setAttribute('aria-pressed','true');
    $('padNumber').textContent='PAD '+String(i+1).padStart(2,'0');$('sampleName').textContent=padNames[i];
    for(const k of ['level','pan','tune']){$(k).value=settings[i][k];readout(k);}
    drawWave();
  }
  function readout(k){
    const n=Number($(k).value);$(k+'Value').textContent=k==='level'?n+' %':k==='tune'?(n>0?'+':'')+n+' st':n===0?'C':Math.abs(n)+(n<0?' G':' D');
  }
  function drawWave(){
    const canvas=$('wave'), g=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
    g.clearRect(0,0,w,h);g.fillStyle='#111719';g.fillRect(0,0,w,h);g.strokeStyle='#4b6067';g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
    if(!audio[selected])return;
    const data=audio[selected].getChannelData(0), stride=Math.max(1,Math.floor(data.length/w));
    g.strokeStyle=colors[selected];g.beginPath();
    for(let x=0;x<w;x++){
      let m=0;for(let i=x*stride;i<Math.min(data.length,(x+1)*stride);i++)m=Math.max(m,Math.abs(data[i]));
      g.moveTo(x,h*.5-m*h*.44);g.lineTo(x,h*.5+m*h*.44);
    }
    g.stroke();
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
  $('tempo').oninput=()=>{if(running)stop(false);};$('tempo').onchange=()=>{$('tempo').value=bpm();persist();};
  $('swing').oninput=()=>{$('swingValue').textContent=swing()+' %';if(running)stop(false);persist();};
  for(const k of ['level','pan','tune'])$(k).oninput=()=>{settings[selected][k]=Number($(k).value);readout(k);persist();};
  $('sample').onchange=async e=>{
    const f=e.target.files[0], target=selected;e.target.value='';
    if(!f||importing)return;
    if(f.size>12*1024*1024){say('Fichier trop lourd : 12 Mo maximum.');return;}
    importing=true;
    try{await ready();const b=await ctx.decodeAudioData(await f.arrayBuffer());
      if(b.duration>15)throw Error('15 secondes décodées maximum par pad.');
      if(b.numberOfChannels>2)throw Error('Seuls les fichiers mono ou stéréo sont pris en charge.');
      audio[target]=b;custom[target]=true;padNames[target]=f.name.replace(/\.[^.]*$/,'').trim().slice(0,45)||'Sample';
      rename(target);say('Sample chargé sur le pad '+(target+1)+'.');
    }catch(e){say('Import impossible : '+e.message);}finally{importing=false;}
  };
  $('resetPad').onclick=async()=>{const i=selected;if(!custom[i])return;try{await ready();kit(i);custom[i]=false;padNames[i]=C.names[i];rename(i);say('Son d’origine rétabli.');}catch(e){say(e.message);}};
  $('clear').onclick=()=>{if(!matrices[active].some(r=>r.some(Boolean)))return;if(!confirm('Vider le pattern '+ 'ABCD'[active]+' ?'))return;matrices[active]=C.blank();syncGrid();persist();say('Pattern vidé.');};
  $('demo').onclick=()=>{if(matrices[active].some(r=>r.some(Boolean))&&!confirm('Remplacer ce pattern par la démo ?'))return;matrices[active]=C.demo();syncGrid();persist();say('Groove de démo chargé.');};
  $('export').onclick=async()=>{
    if(exporting)return;
    const m=matrices[active].map(row=>row.slice()),tempo=bpm(),groove=swing(),bars=Number($('bars').value),letter='ABCD'[active];
    if(!m.some(r=>r.some(Boolean))){say('Le pattern est vide. Place au moins un pas avant l’export.');return;}
    if(!OC){say('L’export audio n’est pas disponible dans ce navigateur.');return;}
    exporting=true;$('export').disabled=true;
    try{
      await ready();const rate=44100,len=Math.ceil(C.timeFor(bars*16,tempo,groove)*rate),o=new OC(2,len,rate);
      const out=o.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=5;out.connect(o.destination);
      for(const [at,p,vel] of C.schedule(m,tempo,groove,bars))voice(o,out,audio[p],settings[p],at,vel);
      say('Rendu WAV en cours…');
      const b=await o.startRendering(), data=[b.getChannelData(0),b.getChannelData(1)];
      // Keep exactly N measures for DAW looping; soften the last 5 ms to avoid a boundary click.
      for(const ch of data)for(let i=1;i<=220&&i<=ch.length;i++)ch[ch.length-i]*=(i-1)/219;
      const wav=C.pcmWav(data,rate);
      const u=URL.createObjectURL(new Blob([wav],{type:'audio/wav'})), a=document.createElement('a');
      a.href=u;a.download='niko-pad16-'+letter.toLowerCase()+'-'+tempo+'bpm.wav';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);
      say('WAV exporté : '+bars+' mesure'+(bars===1?'':'s')+' à '+tempo+' BPM.');
    }catch(e){say('Export indisponible : '+e.message);}finally{exporting=false;$('export').disabled=false;}
  };
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const i=C.keys.indexOf(e.key.toLowerCase());if(i<0)return;e.preventDefault();tap(i);
  });
  recall();$('swingValue').textContent=swing()+' %';page();
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
