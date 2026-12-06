import {patch,synthNote,renderLoop,matchLevel,matchStereo,searchPatches,wav} from './genesis.mjs';
self.onmessage=({data:m})=>{try{
 const {index,seed,bpm,oversample}=m;
 if(m.type==='note'){const a=synthNote(patch(index,seed),{hz:220,seconds:1,oversample}),b=synthNote(patch(m.compare,seed),{hz:220,seconds:1,oversample});const [x,y]=matchLevel(a,b);const A=wav(x),B=wav(y);self.postMessage({type:'note',A,B},[A,B]);}
 else if(m.type==='search'){self.postMessage({type:'search',results:searchPatches({seed,bpm,budget:16})});}
 else if(m.type==='compareLoops'){const [a,b]=matchStereo(renderLoop({index,seed,bpm,oversample,space:m.space}),renderLoop({index:m.compare,seed,bpm,oversample,space:m.space}));const A=wav(a.left,a.right,a.sr),B=wav(b.left,b.right,b.sr);self.postMessage({type:'compareLoops',A,B},[A,B]);}
 else if(m.type==='loop'){const a=renderLoop({index,seed,bpm,oversample,space:m.space}),b=wav(a.left,a.right,a.sr),stems={};for(const [k,v] of Object.entries(a.tracks))stems[k]=wav(v,v,a.sr);self.postMessage({type:'loop',audio:b,stems},[b,...Object.values(stems)]);}
 }catch(e){self.postMessage({type:'error',message:String(e.message||e)});}};
