/* SPDX-License-Identifier: GPL-3.0-only */
const $=id=>document.getElementById(id);let worker=null,url=null,timer=null;
function finish(message){if(worker)worker.terminate();worker=null;clearTimeout(timer);$("render").disabled=false;$("stop").disabled=true;$("status").textContent=message}
$("stop").onclick=()=>finish("Rendu annulé.");
$("render").onclick=async()=>{
 if(worker||$("render").disabled)return;
 try{
  const f=$("rom").files[0];if(!f||!f.size||f.size>32*1024**2)throw Error("Choisis une ROM locale (32 Mio maximum).");
  const options=NikoGmr.settings({machine:$("machine").value,bpm:Number($("bpm").value),bars:Number($("bars").value),notes:$("notes").value.split(",").map(x=>x.trim()?Number(x):NaN)});
  $("render").disabled=true;$("stop").disabled=false;$("download").hidden=true;$("audio").removeAttribute("src");$("audio").load();if(url){URL.revokeObjectURL(url);url=null}
  worker=new Worker("./render-worker.js");const active=worker;
  timer=setTimeout(()=>finish("Temps maximal dépassé. Essaye une boucle plus courte."),180000);
  worker.onerror=e=>finish("Moteur non disponible : "+e.message);
  worker.onmessage=({data:d})=>{if(worker!==active)return;if(d.error){finish(d.error+" — vérifier les moteurs compilés et la ROM.");return}if(d.done){url=URL.createObjectURL(new Blob([d.bytes],{type:"audio/wav"}));$("audio").src=url;$("download").href=url;$("download").hidden=false;finish("WAV stéréo prêt · "+d.sr+" Hz · crête brute "+d.peak.toFixed(3));return}$("status").textContent=d.status||"Rendu "+Math.round(d.progress*100)+" %"};
  const rom=await f.arrayBuffer();if(worker===active)worker.postMessage({options,rom},[rom]);
 }catch(e){finish(e.message)}
};
