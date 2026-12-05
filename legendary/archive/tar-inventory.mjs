// Streaming read-only tar inventory. No filesystem writes or execution.
const decoder=new TextDecoder();
const string=a=>decoder.decode(a).split("\0")[0];
function number(a){if(a[0]&128){if(a[0]&64)throw Error("Taille TAR négative");let n=a[0]&127;for(const x of a.slice(1))n=n*256+x;if(!Number.isSafeInteger(n))throw Error("Taille TAR excessive");return n}const s=string(a).trim();if(!s)return 0;if(!/^[0-7]+$/.test(s))throw Error("En-tête TAR invalide");return parseInt(s,8)}
function pax(bytes){const obj={};let p=0;while(p<bytes.length){let end=bytes.indexOf(32,p);if(end<0)throw Error("PAX invalide");let n=Number(decoder.decode(bytes.subarray(p,end)));if(!Number.isSafeInteger(n)||n<=end-p+2||p+n>bytes.length)throw Error("PAX invalide");let s=decoder.decode(bytes.subarray(end+1,p+n-1)),eq=s.indexOf("=");if(eq>=0&&["path","size"].includes(s.slice(0,eq)))obj[s.slice(0,eq)]=s.slice(eq+1);p+=n}return obj}
export async function inventory(stream,{limit=2*1024**3,maxEntries=100000}={}){
 const reader=stream.getReader();let chunk=new Uint8Array(),pos=0,total=0;
 async function consume(n,keep=false){if(!Number.isSafeInteger(n)||n<0||total+n>limit)throw Error("Limite de décompression dépassée");const out=keep?new Uint8Array(n):null;let i=0;while(i<n){if(pos===chunk.length){const q=await reader.read();if(q.done)throw Error("Archive TAR tronquée");chunk=q.value;pos=0;continue}const m=Math.min(n-i,chunk.length-pos);if(out)out.set(chunk.subarray(pos,pos+m),i);i+=m;pos+=m;total+=m}return out}
 const files=[];let longName=null,local={},global={},ended=false;
 try{for(let count=0;count<maxEntries;count++){const h=await consume(512,true);if(h.every(x=>x===0)){const second=await consume(512,true);if(!second.every(x=>x===0))throw Error("Fin TAR invalide");ended=true;break}
 let check=0;for(let i=0;i<512;i++)check+=i>=148&&i<156?32:h[i];if(check!==number(h.subarray(148,156)))throw Error("Checksum TAR invalide");
 const type=String.fromCharCode(h[156]||48),rawSize=number(h.subarray(124,136));let size=rawSize,name=string(h.subarray(0,100)),prefix=string(h.subarray(345,500));if(prefix&&string(h.subarray(257,263))==="ustar"&&h[262]===0)name=prefix+"/"+name;
 if(["x","g","L","K"].includes(type)){if(size>1048576)throw Error("Métadonnées TAR excessives");const data=await consume(size,true);if(type==="x")local=pax(data);if(type==="g")global={...global,...pax(data)};if(type==="L")longName=string(data);await consume((512-size%512)%512);continue}
 const meta={...global,...local};name=meta.path||longName||name;if(meta.size!==undefined){if(!/^\d+$/.test(meta.size))throw Error("Taille PAX invalide");size=Number(meta.size)}
 local={};longName=null;
 if(name.startsWith("/")||name.split("/").includes("..")||name.includes("\\"))throw Error("Chemin TAR non sûr");
 if(type==="S")throw Error("Archive TAR sparse non prise en charge");
 if(type==="0"||type==="7")files.push({path:name,bytes:size});
 await consume(size);await consume((512-size%512)%512);
 }if(!ended)throw Error("Nombre maximal d'entrées atteint");
 // Drain zero padding and verify the XZ stream checksum to EOF.
 while(true){if(pos<chunk.length){const tail=chunk.subarray(pos);if(tail.some(x=>x!==0))throw Error("Données inattendues après fin TAR");total+=tail.length;if(total>limit)throw Error("Limite de décompression dépassée");pos=chunk.length}const q=await reader.read();if(q.done)break;chunk=q.value;pos=0}
 return files;
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
export function summarize(files){const candidates=files.filter(f=>/(?:^|\/)(?:CMakeLists\.txt|README[^/]*|LICENSE[^/]*|COPYING[^/]*|[^/]*\.wasm|[^/]*(?:worklet|wrapper|emscripten|webassembly)[^/]*)$/i.test(f.path));return {fileCount:files.length,wasm:files.filter(f=>/\.wasm$/i.test(f.path)),cppCount:files.filter(f=>/\.(?:cpp|cc|c|h|hpp)$/i.test(f.path)).length,buildCandidates:candidates.slice(0,5000),truncated:candidates.length>5000}}
