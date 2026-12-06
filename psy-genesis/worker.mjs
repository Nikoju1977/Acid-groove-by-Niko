import {patch,synthNote,renderLoop,matchLevel,matchStereo,searchPatches,textureNote,wav} from './genesis.mjs';
self.onmessage=({data:m})=>{try{
 const {index,seed,bpm,oversample}=m;const texture={texture:m.texture||'off',textureAmount:m.textureAmount};
 if(m.type==='note'){const a=synthNote(patch(index,seed),{hz:220,seconds:1,oversample}),b=synthNote(patch(m.compare,seed),{hz:220,seconds:1,oversample});const [x,y]=matchLevel(textureNote(a,{mode:texture.texture,amount:texture.textureAmount,bpm,seed}),textureNote(b,{mode:texture.texture,amount:texture.textureAmount,bpm,seed}));const A=wav(x),B=wav(y);self.postMessage({type:'note',A,B},[A,B]);}
 else if(m.type==='search'){self.postMessage({type:'search',results:searchPatches({seed,bpm,budget:16})});}
 else if(m.type==='compareTexture'){const [a,b]=matchStereo(renderLoop({index,seed,bpm,oversample,space:m.space,texture:'off'}),renderLoop({index,seed,bpm,oversample,space:m.space,...texture}));const A=wav(a.left,a.right,a.sr),B=wav(b.left,b.right,b.sr);self.postMessage({type:'compareTexture',A,B},[A,B]);}
 else if(m.type==='compareLoops'){const [a,b]=matchStereo(renderLoop({index,seed,bpm,oversample,space:m.space,...texture}),renderLoop({index:m.compare,seed,bpm,oversample,space:m.space,...texture}));const A=wav(a.left,a.right,a.sr),B=wav(b.left,b.right,b.sr);self.postMessage({type:'compareLoops',A,B},[A,B]);}
 else if(m.type==='loop'){const a=renderLoop({index,seed,bpm,oversample,space:m.space,...texture}),b=wav(a.left,a.right,a.sr),stems={};for(const [k,v] of Object.entries(a.tracks))stems[k]=wav(v,v,a.sr);self.postMessage({type:'loop',audio:b,stems},[b,...Object.values(stems)]);}
 }catch(e){self.postMessage({type:'error',message:String(e.message||e)});}};
