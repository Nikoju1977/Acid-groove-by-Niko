import xzPackage from "xz-decompress";const {XzReadableStream}=xzPackage;
import {inventory,summarize} from "./tar-inventory.mjs";
const $=id=>document.getElementById(id);
const expected="bef905c648db1f669b77f7e839af5cef4d8e1cc691c2866daa619611a281402b";
let reportUrl;
$("audit").onclick=async()=>{const f=$("archive").files[0];$("report").hidden=true;$("results").textContent="";if(reportUrl)URL.revokeObjectURL(reportUrl);if(!f||!f.name.toLowerCase().endsWith(".tar.xz")||f.size>256*1024**2){$("status").textContent="Sélectionne un .tar.xz de 256 Mio maximum.";return}
$("audit").disabled=true;$("archive").disabled=true;
try{const magic=new Uint8Array(await f.slice(0,6).arrayBuffer());if(magic.join(",")!=="253,55,122,88,90,0")throw Error("Signature XZ invalide");
$("status").textContent="Calcul SHA-256…";if(!crypto.subtle)throw Error("Ouvre la page dans un contexte HTTPS ou un navigateur autorisant Web Crypto local.");
const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await f.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");
$("status").textContent="Décompression et inventaire (aucune extraction sur disque)…";const files=await inventory(new XzReadableStream(f.stream()));const summary=summarize(files);
const report={schema:1,archiveBytes:f.size,sha256:hash,matchesPinnedSource:hash===expected,...summary};$("results").textContent=JSON.stringify(report,null,2);reportUrl=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));$("report").href=reportUrl;$("report").hidden=false;$("status").textContent=hash===expected?"Archive conforme à l’empreinte officielle. Inventaire terminé.":"Inventaire terminé. Empreinte différente de la version officielle attendue ; aucune exécution autorisée.";
}catch(e){$("status").textContent="Échec : "+e.message}finally{$("audit").disabled=false;$("archive").disabled=false}};
