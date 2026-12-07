// Local-only bounded ZIP reader and IndexedDB bank persistence.
export const MAX_FILES=64,MAX_FILE=20*1024*1024,MAX_ZIP=100*1024*1024,MAX_PCM=32*1024*1024;
const audioName=/\.(wav|flac|aif|aiff|ogg|mp3|m4a)$/i;
export function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
export function zipDirectory(buffer){
 const a=new Uint8Array(buffer),v=new DataView(buffer);if(a.length>MAX_ZIP||a.length<22)throw Error('ZIP invalide ou trop volumineux (100 Mo)');
 let end=-1;for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===a.length){end=i;break;}
 if(end<0||v.getUint16(end+4,true)||v.getUint16(end+6,true))throw Error('ZIP fractionné ou invalide');
 const count=v.getUint16(end+10,true),size=v.getUint32(end+12,true),offset=v.getUint32(end+16,true);if(count===65535||count>4096||offset+size>end)throw Error('ZIP64 ou répertoire ZIP non pris en charge');
 const entries=[];let p=offset;
 for(let i=0;i<count;i++){
  if(p+46>offset+size||v.getUint32(p,true)!==0x02014b50)throw Error('Répertoire ZIP corrompu');
  const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),compressed=v.getUint32(p+20,true),length=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),local=v.getUint32(p+42,true),next=p+46+nl+extra+comment;
  if(next>offset+size)throw Error('Entrée ZIP tronquée');
  const name=new TextDecoder().decode(a.subarray(p+46,p+46+nl));p=next;
  if(!audioName.test(name)||name.startsWith('__MACOSX/')||name.split('/').includes('..')||name.includes('\\')||name.startsWith('/')||(flags&1)||![0,8].includes(method)||!length||length>MAX_FILE||compressed>MAX_FILE||length/Math.max(1,compressed)>250)continue;
  if(local+30>offset||v.getUint32(local,true)!==0x04034b50)throw Error('En-tête ZIP invalide');
  const start=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);if(start+compressed>offset)throw Error('Données ZIP tronquées');
  entries.push({name,method,crc,length,compressed,start});if(entries.length>=MAX_FILES)break;
 }
 return entries;
}
export async function* unpackAudioZip(buffer,{limit=MAX_FILES,inflate=null}={}){
 const entries=zipDirectory(buffer).slice(0,limit);let total=0;
 for(const e of entries){if(total+e.length>MAX_ZIP)break;const packed=new Uint8Array(buffer,e.start,e.compressed);let bytes;
  if(e.method===0)bytes=packed.slice();else if(inflate)bytes=await inflate(packed,e.length);else{
   if(typeof DecompressionStream==='undefined')throw Error('Ce navigateur ne décompresse pas les ZIP : extraire les sons avant import.');
   let stream;try{stream=new DecompressionStream('deflate-raw');}catch{throw Error('Décompression ZIP indisponible sur ce navigateur.');}
   const reader=new Blob([packed]).stream().pipeThrough(stream).getReader(),chunks=[];let len=0;try{while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>e.length||len>MAX_FILE)throw Error('Décompression ZIP excessive');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
   bytes=new Uint8Array(len);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.length;}
  }
  if(bytes.length!==e.length||crc32(bytes)!==e.crc)throw Error('Contrôle CRC ZIP échoué : '+e.name);
  total+=bytes.length;yield {name:e.name.split('/').at(-1),type:'audio/unknown',size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
 }
}
export function bankBytes(items){return [...items].reduce((n,x)=>n+(x.sample?.pcm?.byteLength||0),0);}
function openBank(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('Stockage local indisponible'));return;}const r=indexedDB.open('niko-genesis-bank',1);r.onupgradeneeded=()=>r.result.createObjectStore('bank');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Stockage occupé'));});}
async function transact(mode,fn){const db=await openBank();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('bank',mode),store=tx.objectStore('bank');const req=fn(store);tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Transaction annulée'));});}finally{db.close();}}
export async function saveBank(items,selection){const entries=[...items];if(entries.length>MAX_FILES||bankBytes(entries)>MAX_PCM)throw Error('Limite de stockage atteinte');await transact('readwrite',s=>s.put({entries,selection},'snapshot'));}
export async function readBank(){const x=await transact('readonly',s=>s.get('snapshot'));if(!x)return {entries:[],selection:{}};if(!Array.isArray(x.entries)||x.entries.length>MAX_FILES||bankBytes(x.entries)>MAX_PCM)throw Error('Banque locale invalide');return x;}
export async function clearBank(){await transact('readwrite',s=>s.delete('snapshot'));}

export function selectedBankKit(snapshot,selection=snapshot?.selection||{}){
 const kit={},metadata={};
 for(const role of ['kick','bass','hat','clap']){
  const id=selection[role];if(!id)continue;
  const entry=snapshot?.entries?.find(x=>x.id===id&&x.role===role),sample=entry?.sample;
  if(!sample||!(sample.pcm instanceof Float32Array)||!Number.isFinite(sample.sr)||sample.sr<8000||sample.sr>192000||sample.pcm.length<64||sample.pcm.length>sample.sr*2||!sample.pcm.every(Number.isFinite))throw Error('Sample local invalide : '+role);
  kit[role]={pcm:sample.pcm.slice(),sr:sample.sr};
  metadata[role]={id,name:String(entry.name).slice(0,200),sr:sample.sr,frames:sample.pcm.length};
 }
 return {kit,metadata};
}
