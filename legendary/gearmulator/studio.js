/* SPDX-License-Identifier: GPL-3.0-only */
const $=id=>document.getElementById(id);let worker=null,url=null,timer=null,last=null;
function finish(message){if(worker)worker.terminate();worker=null;clearTimeout(timer);$("render").disabled=false;$("stop").disabled=true;$("probe").disabled=false;$("status").textContent=message}
$("stop").onclick=()=>finish("Rendu annulé.");
$("render").onclick=async()=>{
 if(worker||$("render").disabled)return;
 try{
  const f=$("rom").files[0];if(!f||!f.size||f.size>32*1024**2)throw Error("Choisis une ROM locale (32 Mio maximum).");
  const options=NikoGmr.settings({machine:$("machine").value,bpm:Number($("bpm").value),bars:Number($("bars").value),notes:$("notes").value.split(",").map(x=>x.trim()?Number(x):NaN)});
  $("render").disabled=true;$("probe").disabled=true;$("stop").disabled=false;$("download").hidden=true;last=null;$("toPad").disabled=true;$("toGroove").disabled=true;$("patchStatus").textContent="";$("audio").removeAttribute("src");$("audio").load();if(url){URL.revokeObjectURL(url);url=null}
  worker=new Worker("./render-worker.js");const active=worker;
  timer=setTimeout(()=>finish("Temps maximal dépassé. Essaye une boucle plus courte."),180000);
  worker.onerror=e=>finish("Moteur non disponible : "+e.message);
  worker.onmessage=({data:d})=>{if(worker!==active)return;if(d.error){finish(d.error+" — vérifier les moteurs compilés et la ROM.");return}if(d.done){last={bytes:d.bytes,options};$("toPad").disabled=false;$("toGroove").disabled=false;url=URL.createObjectURL(new Blob([d.bytes],{type:"audio/wav"}));$("audio").src=url;$("download").href=url;$("download").hidden=false;finish("WAV stéréo prêt · "+d.sr+" Hz · crête brute "+d.peak.toFixed(3));return}$("status").textContent=d.status||"Rendu "+Math.round(d.progress*100)+" %"};
  const rom=await f.arrayBuffer();if(worker===active)worker.postMessage({options,rom},[rom]);
 }catch(e){finish(e.message)}
};

$("probe").onclick=()=>{if(worker||$("render").disabled)return;try{const options={machine:$("machine").value,bpm:120,bars:1,notes:[60]};$("probe").disabled=true;$("render").disabled=true;$("stop").disabled=false;$("status").textContent="Initialisation…";worker=new Worker("./render-worker.js");const active=worker;timer=setTimeout(()=>finish("Délai moteur dépassé."),30000);worker.onerror=e=>finish("Moteur non disponible : "+e.message);worker.onmessage=({data:d})=>{if(worker!==active)return;if(d.error)finish(d.error);else if(d.probe)finish("Moteur WASM initialisé — ROM nécessaire pour produire le son.");else $("status").textContent=d.status||"Initialisation…"};worker.postMessage({options,probe:true});}catch(e){finish(e.message)}};
for(const [id,direction,target] of [["toPad","toPad","PAD 16"],["toGroove","toGroove","générateur"]]){
 $(id).onclick=async()=>{if(!last)return;const current=last;$(id).disabled=true;try{if(!window.NikoAudioPatch)throw Error("Installe le studio dans ACID GROOVE pour activer le transfert local.");const {options,bytes}=current;const record={direction,name:"Gearmulator "+options.machine,bpm:options.bpm,bars:options.bars,audio:NikoGmrPatch.loop(bytes,options)};if(direction==="toGroove")await NikoAudioPatch.readLoop(record);if(await NikoAudioPatch.get(direction)&&!confirm("Remplacer le précédent extrait en attente ?"))return;await NikoAudioPatch.send(record);$("patchStatus").textContent="Boucle envoyée au "+target+" — ouvre-le pour charger l’extrait.";}catch(e){$("patchStatus").textContent=e.message;}finally{$(id).disabled=!last;}};
}
