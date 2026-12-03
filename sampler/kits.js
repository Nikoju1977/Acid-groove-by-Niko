/* SPDX-License-Identifier: MIT */
'use strict';
((root)=>{
  const magic='NIKOKIT1', prefixSize=12, headerMax=64*1024;
  const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const within=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  const patterns=m=>Array.isArray(m)&&m.length===4&&m.every(p=>Array.isArray(p)&&p.length===16
    &&p.every(row=>Array.isArray(row)&&row.length===16&&row.every(v=>within(v,0,1))));
  function project(raw,normalizePad){
    if(!object(raw)||!within(raw.bpm,45,240)||!within(raw.swing,0,55)||!patterns(raw.m)
      ||!Array.isArray(raw.s)||raw.s.length!==16)throw Error('Réglages ou séquences du kit invalides.');
    const s=raw.s.map((p,i)=>{
      if(!object(p))throw Error('Réglages de pad invalides.');
      const clean=normalizePad(p,i);
      for(const [k,v] of Object.entries(clean)){
        if(Object.hasOwn(p,k)&&p[k]!==v)throw Error('Réglage de pad invalide : '+k+'.');
      }
      // Older kits can lack a setting introduced in a later sampler release.
      return clean;
    });
    return {m:raw.m,bpm:raw.bpm,swing:raw.swing,s};
  }
  const maxSize=maxSample=>prefixSize+headerMax+16*maxSample;
  function pack(raw,records,normalizePad,maxSample){
    const meta=project(raw,normalizePad);
    const pads=records.map(({i,name,audio})=>({i,name,bytes:audio.size}));
    checkPads(pads,maxSample);
    const header=encoder.encode(JSON.stringify({project:meta,pads}));
    if(header.byteLength>headerMax)throw Error('En-tête de kit trop volumineux.');
    const prefix=new ArrayBuffer(prefixSize);
    new Uint8Array(prefix).set(encoder.encode(magic));new DataView(prefix).setUint32(8,header.byteLength,true);
    return new Blob([prefix,header,...records.map(r=>r.audio)],{type:'application/octet-stream'});
  }
  function checkPads(pads,maxSample){
    const seen=new Set();
    if(!Array.isArray(pads)||pads.length>16)throw Error('Liste des samples invalide.');
    for(const p of pads){
      if(!object(p)||!Number.isInteger(p.i)||p.i<0||p.i>=16||seen.has(p.i)
        ||typeof p.name!=='string'||!p.name.trim()||p.name.length>45||/[\u0000-\u001f\u007f]/u.test(p.name)
        ||!Number.isInteger(p.bytes)||p.bytes<1||p.bytes>maxSample)throw Error('Entrée de sample invalide.');
      seen.add(p.i);
    }
  }
  async function open(file,normalizePad,maxSample){
    if(!(file instanceof Blob)||file.size<prefixSize||file.size>maxSize(maxSample))throw Error('Taille du fichier kit invalide.');
    const prefix=await file.slice(0,prefixSize).arrayBuffer(), length=new DataView(prefix).getUint32(8,true);
    if(decoder.decode(prefix.slice(0,8))!==magic||length===0||length>headerMax||length+prefixSize>file.size)
      throw Error('Ouvre un fichier .nikokit créé par NIKO PAD 16.');
    let meta;
    try{meta=JSON.parse(decoder.decode(await file.slice(prefixSize,prefixSize+length).arrayBuffer()));}
    catch{throw Error('En-tête du kit illisible.');}
    if(!object(meta))throw Error('En-tête du kit invalide.');
    const config=project(meta.project,normalizePad);checkPads(meta.pads,maxSample);
    const expected=meta.pads.reduce((n,p)=>n+p.bytes,prefixSize+length);
    if(expected!==file.size)throw Error('Taille des données audio incohérente.');
    let pos=prefixSize+length;
    const records=meta.pads.map(({i,name,bytes})=>{
      const audio=file.slice(pos,pos+bytes);pos+=bytes;return {i,name,audio};
    });
    return {config,records};
  }
  const api={pack,open};
  if(typeof module==='object')module.exports=api;else root.NikoPadKits=api;
})(globalThis);
