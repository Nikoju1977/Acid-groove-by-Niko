// SPDX-License-Identifier: AGPL-3.0-or-later
const el = id => document.getElementById(id);
let worker=null, url=null, approved=null;
const config = () => ({style:el("style").value,bpm:Number(el("bpm").value),seed:Number(el("seed").value)});
const stop = () => {worker?.terminate();worker=null;el("preview").disabled=false;el("cancel").disabled=true;el("render").disabled=!approved;};
const clearAudio = () => {el("audio").pause();el("audio").removeAttribute("src");el("audio").load();el("download").hidden=true;if(url) URL.revokeObjectURL(url);url=null;};
function launch(seconds, settings) {
  if(worker || !el("settings").reportValidity()) return;
  if(seconds===420 && JSON.stringify(config())!==JSON.stringify(approved)) return;
  clearAudio();
  if(seconds!==420) approved=null;
  el("preview").disabled=el("render").disabled=true;el("cancel").disabled=false;el("log").textContent="";
  el("status").textContent="Initialisation…";
  const active = new Worker("./worker.mjs",{type:"module"});worker=active;
  active.onmessage=({data})=>{
    if(worker!==active) return;
    if(data.type==="status") el("status").textContent=data.message;
    if(data.type==="error"){el("status").textContent=data.message+" — vérifier la compilation locale.";stop();}
    if(data.type==="done"){
      url=URL.createObjectURL(new Blob([data.wav],{type:"audio/wav"}));
      el("audio").src=url;el("download").href=url;el("download").hidden=false;
      el("log").textContent=data.log;
      el("status").textContent=seconds===420?"Master généré.":"Écouter la préécoute jusqu'au bout pour autoriser le rendu long.";
      el("audio").onended=()=>{if(seconds===24 && JSON.stringify(config())===JSON.stringify(settings)){approved=settings;el("render").disabled=!!worker;}};
      stop();
    }
  };
  active.onerror=e=>{if(worker===active){el("status").textContent=e.message||"Erreur worker";stop();}};
  active.postMessage({...settings,seconds});
}
el("settings").onsubmit=e=>{e.preventDefault();launch(24,config());};
el("render").onclick=()=>{if(approved) launch(420,approved);};
el("cancel").onclick=()=>{stop();el("status").textContent="Rendu annulé.";};
el("settings").oninput=()=>{approved=null;el("render").disabled=true;};
window.addEventListener("pagehide",()=>{stop();if(url)URL.revokeObjectURL(url);});
