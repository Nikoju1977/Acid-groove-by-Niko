'use strict';
(()=>{
 const existing=document.getElementById('autoTrack'),original=document.getElementById('autoAudio');
 if(!existing||!original)return;
 existing.insertAdjacentHTML('afterend',`<section id="postMaster" aria-labelledby="postTitle">
 <h2 id="postTitle">RACK POST-MASTER · PERFORMANCE &amp; REC</h2>
 <p>Écoute le master à travers le rack, ou enregistre tes gestes dans un nouveau WAV stéréo. L’original ne change pas.</p>
 <div class="row">
  <button id="postUse" type="button">PRENDRE LE MASTER GÉNÉRÉ</button>
  <label>IMPORTER UN MASTER <input id="postFile" type="file" accept="audio/*,.wav,.mp3,.flac,.m4a,.ogg"></label>
 </div>
 <div class="row">
  <label>Filtre DJ <input id="postFilter" type="range" min="-100" max="100" step="1" value="0"></label>
  <label>Saturation <input id="postDrive" type="range" min="0" max="100" step="1" value="0"></label>
  <label>Écho <input id="postEcho" type="range" min="0" max="100" step="1" value="0"></label>
  <label>Temps écho (ms) <input id="postTime" type="range" min="80" max="800" step="10" value="280"></label>
  <label>Sortie (dB) <input id="postGain" type="range" min="-24" max="0" step="1" value="0"></label>
 </div>
 <div class="row">
  <button id="postPlay" type="button" disabled>▶ ÉCOUTER</button>
  <button id="postRec" type="button" class="primary" disabled>● REC DEPUIS LE DÉBUT</button>
  <button id="postStop" type="button" disabled>■ ARRÊTER</button>
  <button id="postReset" type="button">NEUTRE</button>
  <a id="postSave" download="NIKO-Nouveau-Master.wav" hidden>TÉLÉCHARGER LE NOUVEAU MASTER</a>
 </div>
 <p id="postStatus" role="status" aria-live="polite">Choisis un master audio. Enregistrement local, huit minutes maximum.</p>
 </section>`);
 const $=id=>document.getElementById(id);
 const ids=['postFilter','postDrive','postEcho','postTime','postGain'],neutral=[0,0,0,280,0];
 const media=new Audio();media.preload='metadata';
 let picked=null,sourceURL='',outputURL='',ctx=null,nodes=null,init=null,active=null,idSeq=0,busy=false;
 const notice=t=>{$('postStatus').textContent=t;};
 function buttons(){
  $('postUse').disabled=busy||!!active;
  $('postFile').disabled=busy||!!active;
  $('postPlay').disabled=!picked||busy||!!active;
  $('postRec').disabled=!picked||busy||!!active;
  $('postStop').disabled=!active&&media.paused;
 }
 const vu=()=>ids.map(id=>+$(id).value);
 function smooth(p,v){if(Number.isFinite(v))p.setTargetAtTime(v,ctx.currentTime,.016);}
 function curve(){
  const data=new Float32Array(4097);
  for(let i=0;i<data.length;i++){const x=2*i/(data.length-1)-1;
   data[i]=Math.sign(x)*(Math.abs(x)<=.70?Math.abs(x):.70+.187*Math.tanh((Math.abs(x)-.70)/.187));
  }
  return data;
 }
 async function startGraph(){
  if(!ctx){if(!window.AudioContext||!window.AudioWorkletNode)throw Error('AudioWorklet indisponible sur ce navigateur.');
   ctx=new AudioContext({sampleRate:48000});
  }
  const resumed=ctx.resume();
  if(!init)init=(async()=>{
   await ctx.audioWorklet.addModule('./post-master-worklet.js');
   const src=ctx.createMediaElementSource(media);
   const hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter();
   hp.type='highpass';hp.frequency.value=18;hp.Q.value=.707;
   lp.type='lowpass';lp.frequency.value=Math.min(21700,ctx.sampleRate*.46);lp.Q.value=.707;
   const satIn=ctx.createGain(),sat=ctx.createWaveShaper(),satWet=ctx.createGain(),dry=ctx.createGain();
   dry.gain.value=1;satWet.gain.value=0;satIn.gain.value=1;
   sat.oversample='2x';sat.curve=curve();
   const mix=ctx.createGain();
   const output=ctx.createGain(),safety=ctx.createWaveShaper();safety.curve=curve();
   const capture=new AudioWorkletNode(ctx,'niko-post-master-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});
   src.connect(hp).connect(lp);
   lp.connect(dry).connect(mix);lp.connect(satIn).connect(sat).connect(satWet).connect(mix);
   mix.connect(output);
   output.connect(safety).connect(capture).connect(ctx.destination);
   capture.port.onmessage=event=>receive(event.data);
   capture.onprocessorerror=()=>{media.pause();if(active){clearTimeout(active.timeout);active.reject?.(Error('Erreur de capture'));active=null;}
    notice('Le moteur de capture s’est arrêté. Recharge avant une nouvelle prise.');buttons();};
   nodes={hp,lp,satIn,satWet,dry,mix,output,capture};resetEcho();update();
  })().catch(e=>{init=null;throw e;});
  await Promise.all([resumed,init]);
 }
 function resetEcho(){
  if(nodes.echo){
   nodes.mix.disconnect(nodes.echo);
   for(const node of [nodes.echo,nodes.low,nodes.feedback,nodes.wet])node.disconnect();
  }
  const echo=ctx.createDelay(1),feedback=ctx.createGain(),wet=ctx.createGain(),low=ctx.createBiquadFilter();
  echo.delayTime.value=+$('postTime').value/1000;feedback.gain.value=0;wet.gain.value=0;
  low.type='lowpass';low.frequency.value=3300;low.Q.value=.707;
  nodes.mix.connect(echo).connect(low);low.connect(wet).connect(nodes.output);low.connect(feedback).connect(echo);
  Object.assign(nodes,{echo,feedback,wet,low});
 }
 function update(){
  if(!nodes)return;
  const [filter,drive,echo,time,gain]=vu(),d=drive/100,w=echo/100;
  const top=Math.min(21700,ctx.sampleRate*.46);
  smooth(nodes.hp.frequency,filter>0?18*2**(filter/100*6.9):18);
  smooth(nodes.lp.frequency,filter<0?top/2**(-filter/100*6.25):top);
  smooth(nodes.satIn.gain,1+5*d);
  smooth(nodes.satWet.gain,d*.55);smooth(nodes.dry.gain,1-d*.55);
  smooth(nodes.echo.delayTime,time/1000);smooth(nodes.feedback.gain,.58*w);
  smooth(nodes.wet.gain,.62*w);smooth(nodes.output.gain,10**(gain/20));
 }
 function wavHeader(frames,sr){
  const artist='Niko Studio Design\0',n=artist.length,aligned=n+n%2;
  const b=new ArrayBuffer(44+20+aligned),v=new DataView(b),mark=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
  const u=(p,x)=>v.setUint32(p,x,true);
  mark(0,'RIFF');u(4,b.byteLength-8+frames*4);mark(8,'WAVE');mark(12,'fmt ');u(16,16);
  v.setUint16(20,1,true);v.setUint16(22,2,true);u(24,sr);u(28,sr*4);v.setUint16(32,4,true);v.setUint16(34,16,true);
  mark(36,'LIST');u(40,12+aligned);mark(44,'INFO');mark(48,'IART');u(52,n);mark(56,artist);
  mark(56+aligned,'data');u(60+aligned,frames*4);return b;
 }
 function receive(m){
  if(!active||m.id!==active.id)return;
  if(m.type==='started'){clearTimeout(active.timeout);active.resolve();return;}
  if(m.type==='pcm'){active.parts.push(m.pcm);return;}
  if(m.type!=='done')return;
  const take=active;active=null;media.pause();
  clearTimeout(take.timeout);
  if(!take.framesStarted||!m.frames||take.parts.reduce((n,b)=>n+b.byteLength,0)!==m.frames*4){
   notice('Aucune prise complète à enregistrer. L’original est intact.');buttons();return;
  }
  if(outputURL)URL.revokeObjectURL(outputURL);
  outputURL=URL.createObjectURL(new Blob([wavHeader(m.frames,ctx.sampleRate),...take.parts],{type:'audio/wav'}));
  const link=$('postSave');link.href=outputURL;link.hidden=false;
  link.download=m.capped||take.partial?'NIKO-Prise-Partielle.wav':'NIKO-Nouveau-Master.wav';
  notice(`${m.capped||take.partial?'Prise partielle':'Nouveau master'} prêt · ${(m.frames/ctx.sampleRate).toFixed(2)} s · WAV stéréo. L’original est intact.`);
  buttons();
 }
 function stop(partial=true){
  media.pause();
  if(active){active.partial=partial;
   nodes.capture.port.postMessage({type:'stop',id:active.id});
  }else if(picked){notice('Lecture stoppée.');buttons();}
 }
 function load(blob){
  if(!blob.size||blob.size>250*1024*1024)throw Error('Fichier vide ou supérieur à 250 Mio.');
  if(sourceURL)URL.revokeObjectURL(sourceURL);
  picked=blob;
  if(outputURL){URL.revokeObjectURL(outputURL);outputURL='';$('postSave').hidden=true;$('postSave').removeAttribute('href');}
  media.pause();sourceURL=URL.createObjectURL(blob);media.src=sourceURL;media.load();
  notice('Master chargé. Écoute avec le rack ou démarre une nouvelle prise.');buttons();
 }
 $('postUse').onclick=async()=>{
  if(busy||active)return;
  const src=original.currentSrc||original.getAttribute('src');
  if(!src?.startsWith('blob:')){notice('Génère d’abord un master ou importe un fichier audio.');return;}
  busy=true;buttons();
  try{const r=await fetch(src);if(!r.ok)throw Error('Master introuvable.');load(await r.blob());}
  catch(e){notice(e.message||'Import impossible.');}
  finally{busy=false;buttons();}
 };
 $('postFile').onchange=e=>{const f=e.currentTarget.files?.[0];if(f&&!active&&!busy)try{load(f);}catch(err){notice(err.message);}};
 $('postReset').onclick=()=>{ids.forEach((id,i)=>{$(id).value=neutral[i];});update();};
 ids.forEach(id=>$(id).oninput=update);
 $('postPlay').onclick=async()=>{if(busy||active||!picked)return;busy=true;buttons();
  try{await startGraph();if(media.ended)media.currentTime=0;await media.play();notice('Écoute à travers le rack.');}
  catch(e){notice(e.message||'Lecture impossible.');}
  finally{busy=false;buttons();}
 };
 $('postRec').onclick=async()=>{if(busy||active||!picked)return;busy=true;buttons();
  try{
   await startGraph();media.pause();resetEcho();update();media.currentTime=0;
   if(Number.isFinite(media.duration)&&media.duration>480)throw Error('Le bouton REC accepte les masters de huit minutes maximum.');
   const take={id:++idSeq,parts:[],partial:false,framesStarted:false};
   active=take;
   await new Promise((resolve,reject)=>{
    take.resolve=resolve;take.reject=reject;take.timeout=setTimeout(()=>reject(Error('Le moteur REC ne répond pas.')),2000);
    nodes.capture.port.postMessage({type:'start',id:take.id,limit:Math.min(Math.ceil(ctx.sampleRate*480),Math.floor(96*1024*1024/4))});
   });
   await media.play();take.framesStarted=true;notice('REC en cours. Module les effets en direct.');
  }catch(e){if(active)stop(true);notice(e.message||'Impossible de démarrer REC.');}
  finally{busy=false;buttons();}
 };
 $('postStop').onclick=()=>stop(true);
 media.addEventListener('ended',()=>{if(active)stop(false);else{notice('Écoute terminée.');buttons();}});
 media.addEventListener('error',()=>{if(active)stop(true);picked=null;notice('Ce format audio ne peut pas être lu ici.');buttons();});
 buttons();
})();
